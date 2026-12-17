#!/usr/bin/env bash
# Select only the intended Compose project, independently of the checkout name.
set -euo pipefail
cd "$(dirname "$0")/.."
case ${1:-} in
  reuse) project=proxitech-student-management-system; file=.env ;;
  fresh) project=proxitech-fresh; file=.env.fresh ;;
  *) echo "Usage: bash ops/stack.sh reuse|fresh COMMAND ..." >&2; exit 2 ;;
esac
shift
[[ -f $file && ! -L $file ]] || { echo "Expected regular file $file" >&2; exit 1; }
unset POSTGRES_PASSWORD DEMO_MODE DEMO_PASSWORD HTTP_PORT COMPOSE_FILE COMPOSE_PROJECT_NAME
exec sudo docker compose --env-file "$file" -f docker-compose.yml -p "$project" "$@"
