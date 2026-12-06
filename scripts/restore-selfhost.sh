#!/usr/bin/env bash
set -euo pipefail

archive=${1:-}
confirmation=${2:-}

if [ -z "$archive" ] || [ ! -f "$archive" ]; then
  echo "Usage: $0 <backup.tar.gz> --yes" >&2
  exit 1
fi

if [ "$confirmation" != "--yes" ]; then
  echo "Restore replaces current SQLite metadata and object files." >&2
  echo "Run again with --yes after taking a fresh backup." >&2
  exit 1
fi

if ! tar -tzf "$archive" >/dev/null 2>&1; then
  echo "Backup archive is not a readable tar.gz file" >&2
  exit 1
fi

if ! docker compose run --rm --no-deps -T teloshare sh -c '
if grep -Eq " /data/[^ ]+ " /proc/mounts; then
  echo "restore-selfhost.sh does not support nested mounts inside /data" >&2
  exit 2
fi
'; then
  exit 1
fi

echo "Stopping teloshare before restoring..."
docker compose stop teloshare >/dev/null

echo "Extracting the backup into a staging directory inside the data volume..."
if ! cat "$archive" | docker compose run --rm --no-deps -T teloshare sh -c '
set -e
rm -rf /data/.restore-new
mkdir -p /data/.restore-new
cd /data/.restore-new
tar -xzf -
test -f teloshare.db
'; then
  echo "Restore failed before touching current data; service will remain stopped" >&2
  docker compose run --rm --no-deps -T teloshare rm -rf /data/.restore-new >/dev/null 2>&1 || true
  exit 1
fi

echo "Swapping restored data into place while preserving the previous data as .restore-old..."
if ! docker compose run --rm --no-deps -T teloshare sh -c '
set -e
cd /data
rm -rf .restore-old
mkdir .restore-old
for item in * .[!.]* ..?*; do
  [ -e "$item" ] || continue
  case "$item" in
    .restore-new|.restore-old) continue ;;
  esac
  mv "$item" .restore-old/
done
for item in .restore-new/* .restore-new/.[!.]* .restore-new/..?*; do
  [ -e "$item" ] || continue
  mv "$item" .
done
rmdir .restore-new
rm -rf .restore-old
'; then
  echo "Restore failed during final swap; previous data is preserved in /data/.restore-old and service remains stopped" >&2
  exit 1
fi

echo "Starting teloshare..."
docker compose start teloshare >/dev/null
echo "Restore complete"
