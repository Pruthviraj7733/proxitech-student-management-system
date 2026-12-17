#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mode=${1:?Specify reuse or fresh}
stack(){ bash ops/stack.sh "$mode" "$@"; }
stack ps
services=$(stack config --services)
for service in $services; do
  id=$(stack ps -q "$service")
  [[ -n $id && $(sudo docker inspect -f '{{.State.Health.Status}}' "$id") == healthy ]] ||
    { echo "$service is not healthy"; exit 1; }
done
stack exec -T proxitech-nginx nginx -t
stack exec -T proxitech-api bash -ec 'test -w /app/uploads'
db(){ stack exec -T proxitech-db psql -U postgres -d sms -v ON_ERROR_STOP=1 "$@"; }
db -Atc 'SELECT "MigrationId" FROM "__EFMigrationsHistory" ORDER BY 1' | python3 ops/history.py after
db <<'SQL'
SELECT current_database(), current_setting('server_version');
SELECT "Role",count(*) FROM "Accounts" GROUP BY 1 ORDER BY 1;
SELECT "Kind",count(*) FROM "Records" GROUP BY 1 ORDER BY 1;
SELECT count(*) AS registered_files FROM "Records" WHERE "FileKey" IS NOT NULL;
SQL
python3 ops/routes.py
df -h /
sudo docker system df
