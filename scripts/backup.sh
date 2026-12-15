#!/usr/bin/env bash
# Database aur uploads ka backup. Server par rozana chalega (cron se).
set -euo pipefail
cd "$(dirname "$0")/.."

mkdir -p backups
STAMP=$(date +%Y%m%d-%H%M%S)

# Database (custom format: chhota aur restore ke liye accha)
docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' \
  > "backups/backup-$STAMP.dump"

# Uploaded documents
docker compose exec -T api tar -czf - -C /app uploads \
  > "backups/backup-uploads-$STAMP.tgz"

# Sirf pichhle 14 backup rakho
ls -1t backups/backup-*.dump 2>/dev/null | tail -n +15 | xargs -r rm --
ls -1t backups/backup-uploads-*.tgz 2>/dev/null | tail -n +15 | xargs -r rm --

echo "Backup done: $STAMP"
