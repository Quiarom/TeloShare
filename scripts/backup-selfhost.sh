#!/usr/bin/env bash
set -euo pipefail
umask 077

backup_dir=${1:-backups}
mkdir -p "$backup_dir"
chmod 700 "$backup_dir" 2>/dev/null || true

timestamp=$(date -u +%Y%m%dT%H%M%SZ)
db_name="teloshare-backup-${timestamp}.db"
output="${backup_dir%/}/teloshare-selfhost-${timestamp}.tar.gz"

cleanup() {
  docker compose exec -T teloshare rm -f "/data/$db_name" >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "Creating a consistent SQLite backup inside the teloshare container..."
docker compose exec -T -e BACKUP_DB_PATH="/data/$db_name" teloshare node -e '
const Database = require("better-sqlite3");
const db = new Database("/data/teloshare.db", { readonly: true });
db.backup(process.env.BACKUP_DB_PATH)
  .then(() => db.close())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
'

echo "Exporting SQLite backup and object files to $output..."
docker compose exec -T -e BACKUP_DB_NAME="$db_name" teloshare sh -c '
cd /data &&
if [ -d objects ]; then
  tar -czf - "$BACKUP_DB_NAME" objects
else
  tar -czf - "$BACKUP_DB_NAME"
fi
' > "$output"

chmod 600 "$output"
tar -tzf "$output" | awk -v name="$db_name" '$0 == name { found=1 } END { exit !found }'
echo "Backup written to $output"
