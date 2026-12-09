#!/usr/bin/env bash
set -e

# ==========================================
# VoterAction Automated PostgreSQL Backup
# ==========================================

BACKUP_DIR="/var/backups/voteraction"
HOURLY_DIR="${BACKUP_DIR}/hourly"
DAILY_DIR="${BACKUP_DIR}/daily"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
DATE_DAY=$(date +"%Y%m%d")

mkdir -p "${HOURLY_DIR}"
mkdir -p "${DAILY_DIR}"

# 1. Take Hourly Dump
DUMP_FILE="${HOURLY_DIR}/voteraction_${TIMESTAMP}.sql.gz"
PGPASSWORD="VoterAction_Secure_PgPass_2026" pg_dump -U voteraction_user -h localhost -d voteraction_db | gzip > "${DUMP_FILE}"
chmod 600 "${DUMP_FILE}"

# 2. Daily Snapshot (if not already taken today)
DAILY_FILE="${DAILY_DIR}/voteraction_daily_${DATE_DAY}.sql.gz"
if [ ! -f "${DAILY_FILE}" ]; then
    cp "${DUMP_FILE}" "${DAILY_FILE}"
fi

# 3. Retention: Keep last 24 hourly backups
find "${HOURLY_DIR}" -type f -name "*.sql.gz" -mmin +1440 -delete

# 4. Retention: Keep last 30 daily backups
find "${DAILY_DIR}" -type f -name "*.sql.gz" -mtime +30 -delete

echo "[$(date)] Backup completed successfully: ${DUMP_FILE}"
