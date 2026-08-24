# 智云前后端代码更新部署手册（日常更新）

> 适用：**已完成首次部署**后的日常代码更新（服务器 IP：`180.76.144.25`，Ubuntu 24.04）
> 首次部署见 [README.md](README.md)。本文所有本地命令均在 **Git Bash** 中执行（不要用 cmd/PowerShell，`bash` 会被 WSL 桩劫持）。

---

## 0. 更新前：先判断本次改动类型，决定要做哪些步骤

| 本次改了什么 | 上传 | 重启服务 | 额外动作 |
|---|---|---|---|
| 只改了前端代码 | ✅ 前端 | ❌ 不需要 | 浏览器强刷（Ctrl+F5） |
| 只改了后端 .py | ✅ 后端 | ✅ `systemctl restart zhiyun-fastapi` | 无 |
| 改了 `requirements.txt` / `pyproject.toml` | ✅ 后端 | ✅ | **必跑** `pip install -r requirements.txt` |
| 新增了 `migrations/versions/` 文件 | ✅ 后端 | ✅ | **必跑** `alembic upgrade head` |

> ⚠️ 数据库迁移只改表结构**不动数据**；种子数据只创建缺失文章、不覆盖已有内容。正常更新**不需要**重跑 seed（seed 仅首次初始化用）。

---

## 1. 更新前备份（建议，1 分钟）

```bash
ssh root@180.76.144.25

# ① 文件备份
tar czf /opt/zhiyun/backups/www-$(date +%F-%H%M).tgz -C /opt/zhiyun www
tar czf /opt/zhiyun/backups/backend-$(date +%F-%H%M).tgz -C /opt/zhiyun backend --exclude=.venv --exclude=.env

# ② 数据库备份（<DB_PASSWORD> = setup 时设的 PG 密码）
PGPASSWORD='<DB_PASSWORD>' /bin/bash /opt/zhiyun/deploy/backup.sh   # 若 backup.sh 已部署
# 或手动：
# PGPASSWORD='<DB_PASSWORD>' pg_dump -U zhiyun -h 127.0.0.1 zhiyun | gzip > /opt/zhiyun/backups/db-$(date +%F-%H%M).sql.gz
```

---

## 2. 前端更新

### 2.1 本地构建（Git Bash）

```bash
cd /c/VSCodeProject/demo/zhiyun
pnpm build:react && pnpm build:vue
```

确认产物存在：`apps/react-app/dist/`（博客站）、`apps/vue-app/dist/`（管理后台）。

### 2.2 上传 —— 二选一

**方式 A：脚本（推荐，一条命令）**

```bash
bash deploy/build-upload.sh root@180.76.144.25 frontend
```

**方式 B：WinSCP 图形界面**

1. WinSCP 连接：协议 **SFTP**，主机 `180.76.144.25`，端口 `22`，用户名 `root`，密码
2. 左侧打开 `apps/react-app/dist/` → **Ctrl+A 全选 → 拖到右侧 `/opt/zhiyun/www/`**（⚠️ 拖的是 dist **里面的文件**，不是 dist 文件夹本身，否则会变成 `/opt/zhiyun/www/dist/`）
3. 左侧打开 `apps/vue-app/dist/` → 全选拖到右侧 `/opt/zhiyun/www/admin/`
4. 全部选择"覆盖/替换"

### 2.3 验证

```bash
curl -sI http://127.0.0.1:8080/ | head -3            # 200 text/html
curl -sI http://127.0.0.1:8080/admin/ | head -3      # 200 text/html
curl -s  http://127.0.0.1:8080/ | grep -oE 'assets/[^"]+\.(js|css)' | head
```

浏览器打开 `http://180.76.144.25:8080`，**强刷（Ctrl+F5）**，确认页面 JS/CSS 文件名（带 hash）已变化 = 新版本生效。

---

## 3. 后端更新

### 3.1 上传 —— 二选一

**方式 A：脚本（推荐）**

```bash
bash deploy/build-upload.sh root@180.76.144.25 backend
```

**方式 B：WinSCP 图形界面**

1. 左侧打开 `backend/`，把 **`app/`、`migrations/`、`scripts/`、`seed_data/`、`alembic.ini`、`requirements.txt`、`pyproject.toml`、`Dockerfile`** 拖到右侧 `/opt/zhiyun/backend/`（覆盖）
2. ⚠️ **绝不拖 `backend/.env`**（本地是开发值，覆盖会毁掉服务器配置）
3. ⚠️ **不要传 `.venv/`**（本地虚拟环境，与服务器无关）
4. WinSCP 上传后文件属主变成 root，**必须**执行下面第 3.2 步的 chown（systemd 服务以 `zhiyun` 用户运行，属主不对会启动失败）

### 3.2 服务器：修复属主 + 重启（必做）

```bash
ssh root@180.76.144.25
chown -R zhiyun:zhiyun /opt/zhiyun/backend      # WinSCP 上传后必做；脚本方式已自动做
systemctl restart zhiyun-fastapi
curl -s http://127.0.0.1:8800/health            # {"status":"healthy"}
```

### 3.3 按需：依赖 / 迁移

```bash
cd /opt/zhiyun/backend

# 仅当改了 requirements.txt：安装新依赖（国内源慢可加 -i https://pypi.tuna.tsinghua.edu.cn/simple）
./.venv/bin/pip install -r requirements.txt

# 仅当有新的 migrations 文件（必须 cd 到 backend/，.env 按 CWD 加载）
./.venv/bin/python -m alembic upgrade head
```

> 顺序：**先 chown → pip/alembic → 最后 restart**，或 3.2 的 restart 放在 3.3 全部完成后执行亦可。

---

## 4. 完整验证清单

```bash
# 后端
curl -s http://127.0.0.1:8800/health                       # {"status":"healthy"}
journalctl -u zhiyun-fastapi -n 50 --no-pager              # 无 ERROR / Traceback

# 经 nginx
curl -sI http://127.0.0.1:8080/ | head -3                  # 200
curl -sI http://127.0.0.1:8080/admin/ | head -3            # 200
curl -s  http://127.0.0.1:8080/api/v1/blog | head -c 400   # 文章列表
curl -s  -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/blog/some-slug   # 200 SPA 深链
```

浏览器：首页渲染正常 → 登录 ZhiYun → 管理后台 → 文章列表/新建/编辑 → 图片上传（验证七牛）。

---

## 5. 回滚（出问题时）

```bash
ssh root@180.76.144.25
# 解包备份覆盖
tar xzf /opt/zhiyun/backups/www-<备份时间戳>.tgz -C /opt/zhiyun
tar xzf /opt/zhiyun/backups/backend-<备份时间戳>.tgz -C /opt/zhiyun
systemctl restart zhiyun-fastapi
nginx -s reload
```

数据库回滚（如迁移导致问题）：`zcat /opt/zhiyun/backups/db-<时间戳>.sql.gz | psql -U zhiyun -h 127.0.0.1 zhiyun`（谨慎，会覆盖现有数据）。

---

## 6. 已知坑汇总

| 坑 | 规避 |
|---|---|
| `bash` 命令被 WSL 桩劫持报 `execvpe(/bin/bash) failed` | 一律在 **Git Bash**（MINGW64）里跑 |
| scp/拖拽把 dist 文件夹本身传上去（出现 `/opt/zhiyun/www/dist/`） | 传 **dist 里面的内容**，目标 `/opt/zhiyun/www/` 结尾带 `/` |
| WinSCP 上传后文件属主变 root，服务起不来 | 上传后必跑 `chown -R zhiyun:zhiyun /opt/zhiyun/backend` |
| 误把本地 `.env`（开发值）覆盖到服务器 | 永不拖 `.env`；服务器 `.env` 是唯一配置源 |
| 改了 requirements.txt 忘装依赖（如 python-multipart） | 依赖变更必跑 `pip install -r`，否则启动崩溃循环 |
| alembic 报找不到配置/连接错库 | 必须 `cd /opt/zhiyun/backend` 后执行（.env 按 CWD 加载） |
| 浏览器显示旧页面 | 强刷 Ctrl+F5（index.html 可能被缓存） |
