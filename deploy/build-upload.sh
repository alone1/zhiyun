#!/usr/bin/env bash
# 智云独立部署 - 本地构建 + 上传（Windows Git Bash 可运行；无 rsync，用 scp / tar|ssh）
# 用法: bash deploy/build-upload.sh <user>@<server_ip> [frontend|backend|all]
# 例:   bash deploy/build-upload.sh root@1.2.3.4 all
# 注意: 上传的 backend 刻意排除本地 .env（本地是开发值），服务器 .env 必须由模板生成
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SERVER="${1:?用法: bash deploy/build-upload.sh <user>@<server_ip> [frontend|backend|all]}"
STAGE="${2:-all}"

if [ "$STAGE" = all ] || [ "$STAGE" = frontend ]; then
  echo "== 构建前端 =="
  (cd "$ROOT" && pnpm build:react && pnpm build:vue)
  echo "== 上传 react-app dist -> /opt/zhiyun/www =="
  scp -r "$ROOT/apps/react-app/dist/." "$SERVER:/opt/zhiyun/www/"
  echo "== 上传 vue-app dist -> /opt/zhiyun/www/admin =="
  scp -r "$ROOT/apps/vue-app/dist/." "$SERVER:/opt/zhiyun/www/admin/"
  ssh "$SERVER" "chown -R zhiyun:zhiyun /opt/zhiyun/www"
fi

if [ "$STAGE" = all ] || [ "$STAGE" = backend ]; then
  echo "== 上传 backend（排除缓存/测试/venv/.env）=="
  tar czf - -C "$ROOT/backend" \
    --exclude='__pycache__' --exclude='.pytest_cache' --exclude='tests' \
    --exclude='.venv' --exclude='.env' \
    . | ssh "$SERVER" 'tar xzf - -C /opt/zhiyun/backend'
  ssh "$SERVER" "chown -R zhiyun:zhiyun /opt/zhiyun/backend"
fi

echo "== 上传完成 =="
