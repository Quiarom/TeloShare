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

echo "Stopping teloshare briefly for a consistent backup..."
docker compose stop teloshare >/dev/null
trap restart_service EXIT

echo "Exporting the quiescent data volume to $output..."
if ! docker compose run --rm --no-deps -T teloshare sh -c '
set -e
object_root=${FILE_STORAGE_ROOT:-/data/objects}
case "$object_root" in
  /data|/data/*) ;;
  *)
    echo "backup-selfhost.sh only supports FILE_STORAGE_ROOT under /data" >&2
    exit 2
    ;;
esac
cd /data
tar -czf - .
' > "$output"; then
  echo "Backup failed; service will be restarted and the partial archive removed" >&2
  rm -f "$output"
  exit 1
fi

chmod 600 "$output"
tar -tzf "$output" | awk '/(^|\/)teloshare\.db$/ { found=1 } END { exit !found }'
echo "Backup written to $output"
