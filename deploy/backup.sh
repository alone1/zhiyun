#!/usr/bin/env bash
# 智云数据库每日备份（服务器侧）：pg_dump -> gzip -> /opt/zhiyun/backups，保留 14 天
# cron 示例（root crontab -e）：
# 0 3 * * * PGPASSWORD='<DB_PASSWORD>' /bin/bash /opt/zhiyun/deploy/backup.sh >> /var/log/zhiyun-backup.log 2>&1
set -euo pipefail
BACKUP_DIR=/opt/zhiyun/backups
mkdir -p "$BACKUP_DIR"
pg_dump -U zhiyun -h 127.0.0.1 zhiyun | gzip > "$BACKUP_DIR/zhiyun-$(date +%F).sql.gz"
find "$BACKUP_DIR" -name 'zhiyun-*.sql.gz' -mtime +14 -delete
echo "$(date '+%F %T') 备份完成: $BACKUP_DIR/zhiyun-$(date +%F).sql.gz"
