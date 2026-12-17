#!/usr/bin/env bash
# Run after the database is healthy, with the application stopped.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mode=${1:?Specify reuse or fresh}
stack(){ bash ops/stack.sh "$mode" "$@"; }
case $mode in
  reuse) project=proxitech-student-management-system ;;
  fresh) project=proxitech-fresh ;;
  *) exit 2 ;;
esac
running=$(stack ps --services --status running)
if grep -qx proxitech-api <<<"$running"; then
  echo "Stop proxitech-api before taking a coordinated backup." >&2; exit 1
fi
grep -qx proxitech-db <<<"$running" || { echo 'Start proxitech-db first.' >&2; exit 1; }
db(){ stack exec -T proxitech-db "$@"; }
db pg_isready -U postgres -d sms
sudo docker volume inspect "${project}_documents" >/dev/null
dir=$(mktemp -d "$HOME/proxitech-$mode-XXXXXXXX")
echo "Private backup directory $dir"
db pg_dump -U postgres -d sms -Fc >"$dir/sms.dump"
db pg_restore --list <"$dir/sms.dump" >/dev/null
sudo docker run --rm --network none --entrypoint tar \
  -v "${project}_documents:/files:ro" nginx:1.27-alpine -C /files -czf - . >"$dir/documents.tgz"
tar -tzf "$dir/documents.tgz" >/dev/null
git rev-parse HEAD >"$dir/checkout.txt"
(cd "$dir" && sha256sum sms.dump documents.tgz >SHA256SUMS && sha256sum -c SHA256SUMS)
echo 'Archives readable. Test restoration separately before relying on this backup.'
