#!/usr/bin/env bash
set -euo pipefail
umask 077

backup_dir=${1:-backups}
mkdir -p "$backup_dir"
chmod 700 "$backup_dir" 2>/dev/null || true

timestamp=$(date -u +%Y%m%dT%H%M%SZ)
output="${backup_dir%/}/teloshare-selfhost-${timestamp}.tar.gz"

restart_service() {
  docker compose start teloshare >/dev/null 2>&1 || true
}

preflight_script='
set -e
object_root=${FILE_STORAGE_ROOT:-/data/objects}
case "$object_root" in
  /data|/data/*) ;;
  *)
    echo "backup-selfhost.sh only supports FILE_STORAGE_ROOT under /data" >&2
    exit 2
    ;;
esac
if grep -Eq " /data/[^ ]+ " /proc/mounts; then
  echo "backup-selfhost.sh does not support nested mounts inside /data" >&2
  exit 2
fi
'

if ! docker compose run --rm --no-deps -T teloshare sh -c "$preflight_script"; then
  exit 1
fi

echo "Stopping teloshare briefly for a consistent backup..."
docker compose stop teloshare >/dev/null
trap restart_service EXIT

echo "Exporting the quiescent data volume to $output..."
backup_failed=0
if ! docker compose run --rm --no-deps -T teloshare sh -c 'cd /data && tar -czf - .' > "$output"; then
  echo "Backup export failed; the partial archive will be removed" >&2
  backup_failed=1
fi

trap - EXIT
if ! docker compose start teloshare >/dev/null; then
  echo "Backup finished or failed, but teloshare could not be restarted" >&2
  exit 1
fi

if [ "$backup_failed" -ne 0 ]; then
  rm -f "$output"
  exit 1
fi

chmod 600 "$output"
tar -tzf "$output" | awk '/(^|\/)teloshare\.db$/ { found=1 } END { exit !found }'
echo "Backup written to $output"
