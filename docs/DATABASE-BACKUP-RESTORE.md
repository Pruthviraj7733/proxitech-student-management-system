# PostgreSQL, files and recovery

PostgreSQL 16 Alpine runs as proxitech-db on the private Compose network. The sms database contains Accounts, Records, ContentVersions and __EFMigrationsHistory. Profiles and photos live in PostgreSQL. Documents are stored separately under /app/uploads and linked by FileKey. Keep both archives, the original deployment revision and the correct private environment file together in encrypted storage. Never add backups to Git.

| Mode | Environment | Database volume | Document volume |
|---|---|---|---|
| reuse | .env | proxitech-student-management-system_database | proxitech-student-management-system_documents |
| fresh | .env.fresh | proxitech-fresh_database | proxitech-fresh_documents |

Use the same mode throughout a session. The flags below target only this project. The clean deployment automatically performs the reuse backup. For manual maintenance first take an EBS snapshot or independent offline copy if you suspect corruption. Confirm both volume names before mounting. The initial deploy helper checks the PostgreSQL major version before startup. If it is missing or different, stop and use the original major version for export on an isolated copy.

## Coordinated backup and pre-migration checks

Run from the checkout. Select fresh only for an already initialized B installation. For a running application first use `stack stop proxitech-nginx proxitech-api` after defining stack. Skip that stop when no application containers exist. Prevent other writers until both archives are finished.

```bash
mode=reuse
stack() { bash ops/stack.sh "$mode" "$@"; }
stack up -d --no-build --wait --wait-timeout 180 proxitech-db
```

Continue only after startup succeeds. No running database is assumed before the preceding command. The backup script checks service status and pg_isready before pg_dump.

```bash
(
  set -euo pipefail
  stack exec -T proxitech-db sh -ec 'PGPASSWORD="$POSTGRES_PASSWORD" psql -h proxitech-db -U postgres -d sms -v ON_ERROR_STOP=1 -c "SELECT 1"'
  bash ops/backup.sh "$mode"
  stack exec -T proxitech-db psql -U postgres -d sms -At -v ON_ERROR_STOP=1 \
    -c 'SELECT "MigrationId" FROM "__EFMigrationsHistory" ORDER BY 1' | python3 ops/history.py before
)
```

Expect SELECT 1 to return 1, two checksum checks to print OK and a recognized migration list. The backup directory contains sms.dump (custom pg_dump format), documents.tgz, SHA256SUMS and checkout.txt. checkout.txt records the checkout at backup time, which can differ from the original deployed revision. Verify off-host copies and rehearse restoration. The helper checks archive readability, not every row. Never run migrations against an unexpected history.

## Startup and compatibility

EF applies pending migrations in order at API startup. No external dotnet ef invocation is needed.

1. 20260101000000_Initial creates records, accounts, relationships and unique indexes.
2. 20261218000000_AccountProfiles adds usernames, application links, session revisions and content versions.
3. 20261218000001_DepartmentProfiles adds personal details and employee codes.
4. 20261218000002_Avatars adds profile photos.

Use one API instance. With DEMO_MODE=true the seeder skips account fixtures if any account exists. A pristine installation creates 24 logins across nine roles, 16 students, five courses, five batches and 35 published modules. Curriculum installation uses a version marker and exact original course names. Existing institutions can have different counts. Existing password hashes survive upgrades. Changing POSTGRES_PASSWORD after initial cluster creation does not change the database password.

## Restore rehearsal without overwriting the original

The following creates a unique isolated Compose project with two new volumes. It does not publish a gateway. Use trusted archives only. Run from the matching source revision with the correct environment file. In the first line choose .env.fresh for a B backup if needed.

```bash
file=.env
read -r -p 'Absolute backup directory: ' backup
recovery="proxitech-restore-$(date +%Y%m%d%H%M%S)"
restore() { sudo docker compose --env-file "$file" -f docker-compose.yml -p "$recovery" "$@"; }
(
  set -euo pipefail
  (cd "$backup" && sha256sum -c SHA256SUMS)
  existing=$(sudo docker volume ls -q)
  if grep -Eq "^${recovery}_(database|documents)$" <<<"$existing"; then exit 1; fi
  restore up -d --wait --wait-timeout 180 proxitech-db
  restore exec -T proxitech-db pg_restore --no-owner --single-transaction --exit-on-error -U postgres -d sms < "$backup/sms.dump"
  sudo docker volume create --label "com.docker.compose.project=$recovery" --label com.docker.compose.volume=documents "${recovery}_documents" >/dev/null
  sudo docker run --rm -i --network none --entrypoint tar -v "${recovery}_documents:/files" nginx:1.27-alpine -C /files -xzf - < "$backup/documents.tgz"
  restore exec -T proxitech-db psql -U postgres -d sms -c 'SELECT count(*) FROM "Accounts"; SELECT count(*) FROM "Records"; SELECT count(*) FROM "__EFMigrationsHistory";'
  echo "Recovery project $recovery"
)
```

Compare counts with the snapshot. Check upload ownership for the API image's app user. On a trusted recovery volume only, correct permissions if required with `sudo docker run --rm --network none -v "${recovery}_documents:/files" --entrypoint sh mcr.microsoft.com/dotnet/aspnet:8.0 -c 'chown -R app /files'`. Do not run this on original volumes. Verify several known documents through the portal before accepting recovery.

For an approved cutover, stop the old gateway and writers, verify 9091 is free and run `restore --parallel 1 build --pull --no-cache` then `restore up -d --wait` and `python3 ops/routes.py`. Record the recovery project name and environment path. Continue using restore with that exact name, since the two ordinary wrappers target the original projects. For a rehearsal alone use `restore stop`. Retain all volumes until explicit deletion approval. Do not roll older application code onto a newer schema without testing compatibility.
