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

tmp_dir=$(mktemp -d)
cleanup() {
  rm -rf "$tmp_dir"
}
trap cleanup EXIT

tar -xzf "$archive" -C "$tmp_dir"
db_file=$(find "$tmp_dir" -maxdepth 1 -type f -name '*.db' | head -n 1)
if [ -z "$db_file" ]; then
  echo "Backup archive does not contain a SQLite database backup" >&2
  exit 1
fi

echo "Stopping teloshare before restoring..."
docker compose stop teloshare >/dev/null

echo "Restoring SQLite metadata..."
cat "$db_file" | docker compose run --rm --no-deps -T teloshare sh -c '
rm -f /data/teloshare.db /data/teloshare.db-journal /data/teloshare.db-wal /data/teloshare.db-shm &&
cat > /data/teloshare.db
'

echo "Restoring object files..."
if [ -d "$tmp_dir/objects" ]; then
  tar -C "$tmp_dir" -cf - objects | docker compose run --rm --no-deps -T teloshare sh -c 'rm -rf /data/objects && cd /data && tar -xf -'
else
  docker compose run --rm --no-deps -T teloshare rm -rf /data/objects
fi

echo "Starting teloshare..."
docker compose start teloshare >/dev/null
echo "Restore complete"
