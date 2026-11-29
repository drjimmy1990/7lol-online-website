#!/usr/bin/env bash
set -euo pipefail

# Daily backup for PostgreSQL + uploaded WebP media (Docker Compose prod stack)
# Cron example (03:15 daily): 15 3 * * * /opt/7lol-online-web/scripts/backup-db.sh >> /var/log/7lol-backup.log 2>&1

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/7lol-online}"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

if [[ -f "${APP_DIR}/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${APP_DIR}/.env"
  set +a
fi

PG_USER="${POSTGRES_USER:-sevenlol}"
PG_DB="${POSTGRES_DB:-sevenlol_cms}"

mkdir -p "${BACKUP_DIR}"

echo "[${STAMP}] Backing up PostgreSQL (${PG_DB})..."
docker exec 7lol-postgres pg_dump -U "${PG_USER}" "${PG_DB}" | gzip > "${BACKUP_DIR}/db-${STAMP}.sql.gz"

echo "[${STAMP}] Backing up uploaded WebP media volume..."
docker run --rm \
  -v 7lol-online-web_7lol_uploads:/source:ro \
  -v "${BACKUP_DIR}:/backup" \
  alpine tar -czf "/backup/uploads-${STAMP}.tar.gz" -C /source .

echo "[${STAMP}] Pruning backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -type f -mtime +"${RETENTION_DAYS}" -delete

echo "[${STAMP}] Backup complete -> ${BACKUP_DIR}"
