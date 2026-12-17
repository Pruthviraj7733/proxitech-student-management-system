# Diagnose and recover a deployment

Start in the repository. Set mode=fresh for option B. Never share raw logs, environment files, screenshots of credentials or full Docker inspection output. Inspect logs privately and redact personal data before sharing.

```bash
cd /opt/proxitech-student-management-system
mode=reuse
stack() { bash ops/stack.sh "$mode" "$@"; }
stack ps -a
stack config --services
sudo docker stats --no-stream
sudo docker system df
df -h /
df -i /
free -h
sudo ss -ltnp 'sport = :9091'
```

For a service that exists, inspect its state. Substitute another service from config --services as needed.

```bash
for service in proxitech-db proxitech-api proxitech-website proxitech-admin proxitech-portal proxitech-nginx; do
  stack logs --tail=40 "$service"
done
```

| Symptom | Action |
|---|---|
| Git pull blocked | Run git status -sb, git branch -vv and git log --oneline --left-right HEAD...origin/main. Keep local work. Review and commit intended changes on a separate branch or arrange a private backup. Do not reset or force-pull. Switch to main only with a clean tree. If a merge is already in progress, resolve it with its owner before continuing. |
| Invalid Compose or missing variables | Run bash ops/deploy.sh "$mode" check. Check the selected private file and single quotes for literal dollar signs. Do not regenerate an initialized database password. Check docker compose version and docker buildx version. |
| Pull or build fails | Check outbound DNS, proxy, trusted certificates, npm/NuGet registry access and disk. Retry stack --parallel 1 build --pull --no-cache proxitech-api or the affected frontend. Use the repository root. Do not disable certificate checks. |
| Disk or memory pressure | Check DockerRootDir and free inodes. A build may need more than final image size. Serialize builds, enlarge the EBS filesystem or schedule a larger host. Exit 137 can indicate an OOM kill. Never clean up KIND or run global prune. |
| Port 9091 occupied | Identify the listening service with ss and sudo docker ps. Do not kill another application. Release the port through its owner or coordinate a new port and adjust the validator, probes, tunnel and URLs together. |
| PostgreSQL unhealthy | Verify PG_VERSION and volume ownership. Check database logs for incompatible major versions or lack of space. pg_isready alone does not check passwords. Test TCP as below. Recover the original secret if it fails. |
| Migration fails | Stop proxitech-api to prevent repeated attempts. Check database history and backup checksums. Unknown migrations or tables require review against the deployed revision. Never delete history rows. Restore to a separate project if needed. |
| Login fails | Use the correct path and the stored account password. A changed .env does not rotate old hashes. DEMO_MODE must be true. Clear site cookies and sign in again after a rebuild or credential change. There is no JWT secret. Use separate browser profiles. A pending applicant must be admitted. |
| 502 or unhealthy gateway | Wait for the API and web health checks. Test DNS and upstream responses below. After replacing upstream containers, recreate only proxitech-nginx to refresh DNS and mounted configuration. |
| Blank UI or API returns HTML | Keep trailing slashes on /admin/ and /portal/. Hard-refresh and inspect browser Network for JS content types, asset base paths and JSON calls. Rebuild all three targets from the same commit. Avoid stale cached pages. |
| Missing files or upload failure | Verify the documents mount, FileKey metadata and API write permissions. The API accepts PDF up to 5,000,000 bytes. A database-only restore cannot restore files. |
| Refused remote connection | First check local health, then the SSH tunnel. Allow SSH only from trusted IPs. Leave 5432 and the raw application port closed to public traffic. |

Run only the probes for running services. The commands use non-interactive database checks without printing credentials.

```bash
stack exec -T proxitech-db pg_isready -U postgres -d sms
stack exec -T proxitech-db sh -ec 'PGPASSWORD="$POSTGRES_PASSWORD" psql -h proxitech-db -U postgres -d sms -c "SELECT 1"'
stack exec -T proxitech-db psql -U postgres -d sms -c 'SELECT "MigrationId" FROM "__EFMigrationsHistory" ORDER BY 1'
stack exec -T proxitech-nginx nginx -t
stack exec -T proxitech-nginx sh -ec 'for upstream in proxitech-api:8080/health proxitech-website/ proxitech-admin/ proxitech-portal/; do echo "$upstream"; wget -Y off -T 5 -O /dev/null "http://$upstream"; done'
stack exec -T proxitech-api bash -ec 'test -w /app/uploads && echo writable'
python3 ops/routes.py
```

For a transient failure use `stack restart proxitech-api` and wait for healthy status. For changed settings or topology use `stack up -d --wait` and `stack up -d --force-recreate --wait proxitech-nginx`. Recheck with `bash ops/verify.sh "$mode"`. For damaged storage follow [recovery](DATABASE-BACKUP-RESTORE.md).
