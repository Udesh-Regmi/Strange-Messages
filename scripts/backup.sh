#!/usr/bin/env bash
# Mongo backup with rotation (keep the newest 7 dumps).
# Usage: ./scripts/backup.sh [MONGODB_URI] [backup-dir]
# Restore: mongorestore --uri "$MONGODB_URI" --dir backups/<timestamp>/anonymous_message
set -euo pipefail

URI="${1:-${MONGODB_URI:?Set MONGODB_URI or pass it as the first argument}}"
DEST="${2:-backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$DEST/$STAMP"
mongodump --uri "$URI" --out "$DEST/$STAMP"
echo "[backup] wrote $DEST/$STAMP"
# Rotate: keep newest 7 timestamped folders.
ls -1dt "$DEST"/*/ 2>/dev/null | tail -n +8 | while read -r old; do
  echo "[backup] rotating out $old"
  rm -rf "$old"
done
echo "[backup] done"
