# 智云博客独立部署运行手册（无微前端）

部署目标：百度云 BCC 经济型 e1（2 核 / 2GiB / 40GiB，**Ubuntu 24.04**，裸机不跑 Docker）
架构：`用户 → nginx :8080` → `/`（react-app 博客静态站）、`/admin/`（vue-app 管理后台）、`/api/v1/*` → FastAPI :8800（systemd + uvicorn 2 workers）
ICP 备案前用 `http://<IP>:8080` 验收；备案后改 80/443 + certbot（见文末）。

## 目录布局

| 路径 | 内容 |
|---|---|
| `/opt/zhiyun/backend` | 后端代码 + `.venv` + `.env` |
| `/opt/zhiyun/www` | react-app dist（站点根） |
| `/opt/zhiyun/www/admin` | vue-app dist（管理后台，base=/admin/） |
| `/opt/zhiyun/backups` | 每日 pg_dump |
| `/etc/nginx/sites-available/zhiyun` | nginx 站点配置 |
| `/etc/systemd/system/zhiyun-fastapi.service` | FastAPI 服务 |

## 一、服务器初始化（root）

```bash
# 1. 上传并执行（PG_PASSWORD 自行生成强密码并记住）
scp deploy/setup-server.sh root@<IP>:/tmp/
ssh root@<IP> "bash /tmp/setup-server.sh '<PG_PASSWORD>'"

# 2. 验证
ssh root@<IP> "redis-cli ping"          # PONG
ssh root@<IP> "ss -tlnp | grep -E ':(5432|6379|8080)'"
```

## 二、上传后端（本地 Windows Git Bash）

```bash
bash deploy/build-upload.sh root@<IP> backend
```

## 三、服务器：venv + 依赖

```bash
ssh root@<IP>
python3.12 -m venv /opt/zhiyun/backend/.venv
/opt/zhiyun/backend/.venv/bin/pip install --upgrade pip
# 国内源慢时追加: -i https://pypi.tuna.tsinghua.edu.cn/simple
/opt/zhiyun/backend/.venv/bin/pip install -r /opt/zhiyun/backend/requirements.txt
```

## 四、写 .env（配置唯一来源）

```bash
cp /opt/zhiyun/backend/.env.example /opt/zhiyun/backend/.env   # 模板来自仓库 deploy/backend.env.example
vi /opt/zhiyun/backend/.env
# 必改项：
#   DATABASE_URL      → 填 PG_PASSWORD（= setup 步骤的密码）
#   JWT_SECRET_KEY    → openssl rand -hex 32
#   CORS_ORIGINS      → ["http://<IP>:8080"]（JSON 数组，逗号分隔会启动即崩）
#   QINIU_* 四键      → 照抄本地 backend/.env
#   ZHIYUN_ADMIN_PASSWORD → 首次 seed 建管理员用（只生效一次）
```

## 五、迁移 + 种子（必须 cd 到 backend/，.env 按 CWD 加载）

```bash
cd /opt/zhiyun/backend
./.venv/bin/python -m alembic upgrade head          # 在线模式，勿用 offline（alembic.ini 是开发地址）
ZHIYUN_ADMIN_PASSWORD='<管理员密码>' ./.venv/bin/python -m scripts.seed_blog
```

## 六、systemd 启动

```bash
cp /opt/zhiyun/backend/../deploy/systemd/zhiyun-fastapi.service /etc/systemd/system/   # 或从仓库上传
chown -R zhiyun:zhiyun /opt/zhiyun
systemctl daemon-reload && systemctl enable --now zhiyun-fastapi
journalctl -u zhiyun-fastapi -f        # 观察启动日志
curl -s http://127.0.0.1:8800/health   # {"status":"healthy"}
# 若 OOM：systemctl edit zhiyun-fastapi 将 --workers 2 降为 1
```

## 七、上传前端 + nginx

```bash
# 本地
bash deploy/build-upload.sh root@<IP> frontend
# 服务器
cp /opt/zhiyun/deploy/nginx.conf /etc/nginx/sites-available/zhiyun 2>/dev/null || \
  scp deploy/nginx.conf root@<IP>:/etc/nginx/sites-available/zhiyun
ln -sf /etc/nginx/sites-available/zhiyun /etc/nginx/sites-enabled/zhiyun
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
```

## 八、验证清单

```bash
# 后端直连
curl -s http://127.0.0.1:8800/health                     # {"status":"healthy"}
# 经 nginx
curl -sI http://127.0.0.1:8080/ | head -3                # 200 text/html
curl -s  http://127.0.0.1:8080/ | grep -oE 'assets/[^"]+\.(js|css)' | head
curl -s  http://127.0.0.1:8080/admin/ | grep -oE '/admin/assets/[^"]+' | head   # 必须带 /admin/ 前缀
curl -s http://127.0.0.1:8080/api/v1/blog | head -c 400  # 种子博客列表
curl -s -X POST http://127.0.0.1:8080/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"user_name":"ZhiYun","password":"<管理员密码>"}'   # code=200 + access/refresh token
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/blog/some-slug  # 200（SPA 深链）
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/admin/posts      # 200
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/docs             # 403
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/assets/nonexistent.js  # 404
```

浏览器 `http://<IP>:8080`：
1. 首页/博客渲染正常，导航只有「首页/归档」，无死链
2. 深链 `/blog/<slug>` 直接打开
3. 登录 ZhiYun → 出现「管理后台」→ 新标签 `/admin/` → 跳 `/admin/login` → dashboard → 文章列表/新建/编辑 → 图片上传（验证七牛签名）
4. 刷新页面 token 恢复，登出正常

## 九、可选：每日备份

```bash
ssh root@<IP>
cp deploy/backup.sh /opt/zhiyun/deploy/backup.sh
crontab -e   # 追加: 0 3 * * * PGPASSWORD='<DB_PASSWORD>' /bin/bash /opt/zhiyun/deploy/backup.sh >> /var/log/zhiyun-backup.log 2>&1
```

## 十、回滚

```bash
# 上传前在服务器备份
tar czf /opt/zhiyun/backups/www-$(date +%F-%H%M).tgz -C /opt/zhiyun www
tar czf /opt/zhiyun/backups/backend-$(date +%F-%H%M).tgz -C /opt/zhiyun backend
# 回滚 = 解包覆盖 + 重启
systemctl restart zhiyun-fastapi
nginx -s reload
```

## 十一、备案后切 80/443（未来）

1. 购买域名 → ICP 备案 → ufw allow 80,443
2. nginx 加 server 块监听 443 + certbot（`apt install certbot python3-certbot-nginx`）
3. 改 `CORS_ORIGINS=["https://<域名>"]` + 重启服务

## 已知坑（排查用）

- `CORS_ORIGINS` 必须是 JSON 数组格式，否则后端启动即崩
- `proxy_pass http://127.0.0.1:8800;` 不能带尾斜杠，否则 /api/v1 前缀被剥掉全部 404
- alembic/seed 必须 `cd /opt/zhiyun/backend` 后执行（.env 按 CWD 加载）
- 未知路由返回 index.html（HTTP 200 + 应用内 404 页）是预期行为；未知文件才真 404
- backend 上传用 `bash deploy/build-upload.sh <user>@<ip> backend`，若 tar|ssh 失败改走本地 tar → scp → 服务器解包
