#!/usr/bin/env bash
# 智云独立部署 - 服务器一次性初始化（Ubuntu 24.04，root 或 sudo 执行）
# 用法: bash setup-server.sh '<PG_PASSWORD>'
# 说明: PG_PASSWORD 会被写入 PostgreSQL 的 zhiyun 用户，后续需填进 /opt/zhiyun/backend/.env
set -euo pipefail
PG_PASSWORD="${1:?用法: bash setup-server.sh '<PG_PASSWORD>'}"
export DEBIAN_FRONTEND=noninteractive

echo "== 1/8 apt 安装 =="
apt-get update
apt-get install -y nginx postgresql-16 redis-server python3.12 python3.12-venv ufw curl

echo "== 2/8 2G swap（2G 内存偏紧，OOM 兜底）=="
if ! swapon --show | grep -q swapfile; then
  # XFS 云盘上 fallocate 会失败，退化为 dd（见 README）
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "== 3/8 用户与目录 =="
id -u zhiyun >/dev/null 2>&1 || useradd --system --home /opt/zhiyun --shell /usr/sbin/nologin zhiyun
mkdir -p /opt/zhiyun/backend /opt/zhiyun/www /opt/zhiyun/backups /opt/zhiyun/deploy

echo "== 4/8 PostgreSQL 用户 + 库 =="
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='zhiyun'" | grep -q 1 \
  || sudo -u postgres psql -c "CREATE USER zhiyun WITH PASSWORD '$PG_PASSWORD';"
sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='zhiyun'" | grep -q 1 \
  || sudo -u postgres psql -c "CREATE DATABASE zhiyun OWNER zhiyun;"

echo "== 5/8 Redis：AOF 持久化（bind 127.0.0.1 为 Ubuntu 24.04 默认）=="
sed -i 's/^appendonly no$/appendonly yes/' /etc/redis/redis.conf || true
grep -q '^appendonly yes' /etc/redis/redis.conf || echo 'appendonly yes' >> /etc/redis/redis.conf
systemctl restart redis-server

echo "== 6/8 ufw：仅 22 + 8080（8800/5432/6379 不对外）=="
ufw allow OpenSSH
ufw allow 8080/tcp
ufw --force enable

echo "== 7/8 服务自启 =="
systemctl enable --now nginx redis-server postgresql

echo "== 8/8 完成 =="
echo "PG 用户 zhiyun / 库 zhiyun 就绪，密码已设置为传入值"
echo "下一步见 deploy/README.md：上传 backend -> venv -> .env -> alembic -> seed -> systemd -> 前端 -> nginx"
