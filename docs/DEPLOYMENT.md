# Clean deployment to the existing Ubuntu instance

Run the following **on EC2**, in order, as the owner of the checkout. The existing KIND nodes remain running. No application container, network, image or build cache is required. These instructions assume Docker Engine, Compose v2 or later with BuildKit and --wait, Bash, Python 3, Git, tar, curl, ss and sudo. For an empty machine see [Installation](INSTALLATION.md). This is a private client demonstration.

## 1. Inspect and synchronize main

Use a private SSH shell. Do not enable shell tracing or paste credentials into a URL. This check accepts the HTTPS and SSH GitHub remotes, prints a sanitized URL, checks tracked and untracked changes, and refuses to merge over local commits. Git may prompt for credentials through your configured helper.

```bash
cd /opt/proxitech-student-management-system
(
  set -e
  remote=$(git remote get-url origin)
  case "${remote%.git}" in
    https://github.com/Pruthviraj7733/proxitech-student-management-system|git@github.com:Pruthviraj7733/proxitech-student-management-system)
      echo 'Verified github.com/Pruthviraj7733/proxitech-student-management-system' ;;
    *) echo 'Unexpected origin. Review privately.'; exit 1 ;;
  esac
  git branch --show-current
  git status --short --branch
  test -z "$(git status --porcelain)"
  test "$(git branch --show-current)" = main
  git fetch origin
  git merge-base --is-ancestor HEAD origin/main
  git pull --ff-only origin main
  git fetch origin main
  test "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)"
  git log -1 --format='SYNCHRONIZED %H'
)
```

**Stop unless SYNCHRONIZED appears.** If Git reports changes or a different branch, see [Troubleshooting](TROUBLESHOOTING.md). Never discard local work. The repository ignores the secret files.

## 2. Check prerequisites and capacity

```bash
sudo docker version --format '{{.Server.Version}}'
sudo docker compose version
sudo docker buildx version
python3 --version
df -h / "$(sudo docker info --format '{{.DockerRootDir}}')"
free -h
sudo docker system df
sudo docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
sudo docker volume ls --format '{{.Name}}' | grep '^proxitech'
sudo ss -H -ltn 'sport = :9091'
```

Expect the original database and documents volumes and no port 9091 listener. The reported 23 GB free is a starting estimate. Allow space for the archives, image extraction, BuildKit cache and runtime. Builds are serialized for a shared host. Do not stop KIND or prune resources. Use only one of the following paths. Stop on any error.

## 3A. Retain records and documents (recommended)

Use the **original** .env. Back up the file securely. The check below verifies effective variables and port without displaying values. If it fails, see the [configuration table](INSTALLATION.md). Edit only incorrect settings privately. Do not generate a new PostgreSQL password for an initialized volume.

```bash
cd /opt/proxitech-student-management-system
test -f .env && chmod 600 .env && bash ops/deploy.sh reuse check
```

Only after configuration passes, run the complete deployment.

```bash
bash ops/deploy.sh reuse
```

The project is proxitech-student-management-system. Both original volumes must exist. Before PostgreSQL starts, a read-only helper checks PG_VERSION for 16. The script starts only proxitech-db, waits for readiness and checks password-based TCP authentication. It then archives the database and uploads while the API is absent. Save the printed backup directory path privately. It checks for a recognized prefix of the four EF migrations before starting the API. A recognized version and history are prerequisites, not proof of intact schema. Stop on unexpected history or migration errors. See [Backup and restore](DATABASE-BACKUP-RESTORE.md) for verification.

## 3B. Start with an empty database and empty uploads

This alternative uses the separate project proxitech-fresh with new proxitech-fresh_database and proxitech-fresh_documents volumes, a separate default network and .env.fresh. The original pair and .env remain untouched. Old records and files will not appear in this new portal. Deleting either original volume could permanently lose records or documents. No deletion is required or authorized here. Only one gateway can use 9091.

```bash
cd /opt/proxitech-student-management-system
python3 ops/new-env.py .env.fresh &&
  bash ops/deploy.sh fresh check &&
  bash ops/deploy.sh fresh
```

The generator refuses to overwrite a file. If a previous attempt created .env.fresh, keep it and follow the resume procedure. New credentials belong in your private password manager. The API applies all migrations and inserts fixtures on first startup. Use [the login directory](../README.md#login-directory).

## 4. What the deployment command executes

The scripts are in [ops](../ops/README.md). The following commands explain the sequence and are also useful for resuming. **Do not repeat them after a successful deployment.** Set mode to fresh only for option B. Run from the repository root.

```bash
mode=reuse
stack() { bash ops/stack.sh "$mode" "$@"; }
stack config -q
stack pull proxitech-db proxitech-nginx
stack --parallel 1 build --pull --no-cache
stack up -d --no-build --wait --wait-timeout 180 proxitech-db
```

BuildKit pulls the Node, .NET SDK, .NET runtime and Nginx bases through --pull. The first up creates the project network and database volume if needed. After PostgreSQL is healthy, the reuse path runs the backup and history checks detailed in the backup guide. Only then does the following command start the remaining services, including the documents mount. No manual network creation is needed.

```bash
stack up -d --no-build --wait --wait-timeout 240
bash ops/verify.sh "$mode"
```

## 5. Verify and demonstrate

The automated deployment runs verify.sh. Expect six healthy services, a valid Nginx configuration, writable uploads, four migrations, role and record counts, 200 for each page, JavaScript asset, nested route, catalogue, syllabus, OpenAPI and health, and 401 for unauthenticated /api/data. Check the printed disk usage. Empty published content needs investigation on a customized deployment.

```bash
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:9091/health
python3 ops/auth-check.py
```

Repeat the interactive check with an admin, student and trainer. Passwords are hidden. Open the [testing guide](../tests/README.md) and [client checklist](DEMO-CHECKLIST.md) for browser, authorization and persistence checks.

On your **laptop**, replace the key path and EC2 address and leave the session open.

```bash
ssh -i /path/to/key.pem -N -L 9091:127.0.0.1:9091 ubuntu@EC2_PUBLIC_IP
```

Visit http://localhost:9091/, http://localhost:9091/admin/, http://localhost:9091/portal/ and http://localhost:9091/api/swagger/index.html. Compose publishes 9091 on host interfaces. Restrict inbound traffic with the security group. Do not expose 5432 or send logins over public HTTP.

## Resume and future updates

A failed build before any project containers exist can be retried with the same mode and file. If the database alone exists, do not rerun the initial guard. Inspect status, verify the matching volumes and complete the [backup and history checks](DATABASE-BACKUP-RESTORE.md) before section 4's final up. A partially initialized fresh project is now a database to preserve. If migration failed, stop the API and diagnose first. Never start an incompatible database or guess which project is active.

For later updates, schedule downtime. Save the current Git commit, stop the gateway and API, back up as documented, repeat section 1 and validate the environment. Repeat the pull and clean build in section 4. Run the final up and then `stack up -d --force-recreate --wait proxitech-nginx` to refresh DNS and bind-mounted configuration. Rerun verification. A failed update may require the old application revision together with the matching pre-update data.
