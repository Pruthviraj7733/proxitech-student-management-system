#!/usr/bin/env bash
# Initial EC2 deployment only. No deletion, global pruning or cluster commands.
set -euo pipefail
cd "$(dirname "$0")/.."
mode=${1:-}
case $mode in
  reuse) project=proxitech-student-management-system ;;
  fresh) project=proxitech-fresh ;;
  *) echo 'Usage: bash ops/deploy.sh reuse|fresh'; exit 2 ;;
esac
stack(){ bash ops/stack.sh "$mode" "$@"; }
sudo -v
stack config -q
stack config --format json | python3 ops/check-config.py
[[ ${2:-} != check ]] || exit 0
[[ $# == 1 ]] || exit 2
containers=$(stack ps -aq)
[[ -z $containers ]] || { echo 'Existing project containers detected. See the resume procedure.'; exit 1; }
listeners=$(sudo ss -H -ltn 'sport = :9091')
[[ -z $listeners ]] || { echo 'Port 9091 is busy. Check the owner.'; exit 1; }
volumes=$(sudo docker volume ls -q)
for suffix in database documents; do
  volume="${project}_$suffix"
  if [[ $mode == reuse ]]; then
    sudo docker volume inspect "$volume" >/dev/null
    attached=$(sudo docker ps -q --filter "volume=$volume")
    [[ -z $attached ]] || { echo "$volume is in active use."; exit 1; }
  elif grep -Fxq "$volume" <<<"$volumes"; then
    echo "Refusing to reuse existing $volume in fresh mode."; exit 1
  fi
done
df -h /
stack pull proxitech-db proxitech-nginx
if [[ $mode == reuse ]]; then
  major=$(sudo docker run --rm --network none --entrypoint cat \
    -v "${project}_database:/old:ro" nginx:1.27-alpine /old/PG_VERSION)
  [[ $major == 16 ]] || { echo "Stop. Existing volume is not PostgreSQL 16."; exit 1; }
fi
stack --parallel 1 build --pull --no-cache
stack up -d --no-build --wait --wait-timeout 180 proxitech-db
db(){ stack exec -T proxitech-db "$@"; }
db sh -ec 'PGPASSWORD="$POSTGRES_PASSWORD" psql -h proxitech-db -U postgres -d sms -v ON_ERROR_STOP=1 -c "SELECT 1"'
if [[ $mode == reuse ]]; then
  bash ops/backup.sh reuse
  db psql -U postgres -d sms -At -v ON_ERROR_STOP=1 \
    -c 'SELECT "MigrationId" FROM "__EFMigrationsHistory" ORDER BY 1' |
    python3 ops/history.py before
fi
stack up -d --no-build --wait --wait-timeout 240
bash ops/verify.sh "$mode"
