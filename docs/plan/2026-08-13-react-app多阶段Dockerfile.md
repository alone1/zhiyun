# react-app Node 版本与依赖锁定：多阶段 Dockerfile + 项目层锁定

## Context

用户希望锁定 react-app 的 Node 版本与依赖版本，问是否可用 Dockerfile 实现。已确认两个决策：

1. **Dockerfile 同时服务开发与部署**（multi-stage：dev 目标跑 Vite HMR，prod 目标用 nginx 托管构建产物 + 反代 API）
2. **项目层同步锁定**（`engines` / `packageManager` 字段 + lockfile 强制校验，而非只在 Docker 内锁定）

现状关键事实（已核实）：

- pnpm 10 + Turborepo monorepo；根目录已有 git 跟踪的 `pnpm-lock.yaml`（v9，含全部 7 个 workspace importer）
- 根 [package.json](package.json) 已有 `packageManager: pnpm@10.0.0`（精确）和 `engines: node >=20.0.0`；**本地 Node v22.12.0 / pnpm 10.0.0**，与 Docker 选型完全对齐
- react-app 是 **qiankun UMD 微前端**（[vite.config.ts:20-28](apps/react-app/vite.config.ts#L20-L28)）：`vite build` 产出 `dist/{react-app.js, react-app.css, favicon.ico}`，**无 index.html**；shell 的 `prodEntry: '/react-app/'`（apps/shell/src/lib/micro-apps.ts:44）决定 prod 静态路径
- react-app 唯一的 workspace 依赖是 dev 的 `@zhiyun/eslint-config`（无构建步骤）→ **build context 必须是仓库根**
- 仓库内无 `.dockerignore` / `.nvmrc` / CI；backend 已有 `python:3.12-slim` 单阶段 Dockerfile 可作放置惯例参考
- `src/api/http.ts:63-65`：dev 用 `VITE_API_BASE_URL`（缺省 `http://localhost:8800/api/v1`），prod 用相对 `/api/v1`

## 方案概览

- **Docker 锁定**：`node:22-alpine`（活跃 LTS，满足 Vite 8 ≥22.12，与本地 22.12.0 一致）+ `npm install -g pnpm@10.0.0`（**不用 corepack**，已废弃）+ `pnpm install --frozen-lockfile`（lockfile 强制校验，漂移即构建失败）
- **项目层锁定**：根 engines 提升为 `>=22.0.0`，react-app 补 engines；新增 `.nvmrc`（`22`）；lockfile 已存在，无需生成
- **compose 集成**：dev profile 服务（源码 bind mount + HMR）；prod 用文档化 `docker build/run` 命令（compose 目前只建模开发基础设施，加 prod 服务会引用不存在的 `backend` 主机名）

## 文件清单

**新建：**
1. [apps/react-app/Dockerfile](apps/react-app/Dockerfile) — 四阶段（base / deps / build / dev / prod）
2. [apps/react-app/docker/nginx.conf](apps/react-app/docker/nginx.conf) — prod 阶段 nginx 配置模板
3. [.dockerignore](.dockerignore) — 仓库根（build context = 仓库根）
4. [.nvmrc](.nvmrc) — 内容一行：`22`
5. [.gitattributes](.gitattributes) — 强制两个新文件 LF（Windows CRLF 会破坏 nginx 模板解析）

**修改：**
6. [package.json](package.json) — engines 提升
7. [apps/react-app/package.json](apps/react-app/package.json) — 补 engines
8. [docker-compose.yml](docker-compose.yml) — 加 dev profile 服务

**不动：** `pnpm-lock.yaml`、`pnpm-workspace.yaml`、`turbo.json`、`tsconfig.base.json`、`vite.config.ts`、`http.ts`

---

## 1. package.json 修改

根 [package.json](package.json)：

```diff
   "engines": {
-    "node": ">=20.0.0",
+    "node": ">=22.0.0",
     "pnpm": ">=10.0.0"
   },
```

[apps/react-app/package.json](apps/react-app/package.json)：在 `devDependencies` 块后加：

```json
  "engines": {
    "node": ">=22.0.0",
    "pnpm": ">=10.0.0"
  }
```

`packageManager` 保持根已有的 `pnpm@10.0.0` 精确锁定。engines/packageManager 不进 lockfile，无 lockfile 变更。

## 2. .nvmrc / .gitattributes

`.nvmrc`：一行 `22`（nvm-windows ≥1.1.12 可 `nvm use` 自动切换）。

`.gitattributes`（仅作用两个新文件，避免全仓 renormalize）：

```
apps/react-app/Dockerfile text eol=lf
apps/react-app/docker/nginx.conf text eol=lf
```

## 3. .dockerignore（仓库根）

```dockerignore
# --- VCS ---
.git

# --- 依赖（任意深度匹配） ---
node_modules
.pnpm-store

# --- 构建产物 / 缓存 ---
dist
.next
.turbo
.vite
*.tsbuildinfo
coverage

# --- Python 后端不进 react-app 镜像 ---
/backend

# --- 密钥 / 本地环境 ---
.env
.env.local
.env.*.local

# --- 日志 / 编辑器 / 系统噪音 ---
*.log
.vscode
.idea
.DS_Store
Thumbs.db
```

要点：`*.tsbuildinfo` 必须排除（宿主机上有 Windows 路径的 `tsconfig.tsbuildinfo`，进镜像会让 `tsc -b` 误读）；`node_modules` 无斜杠匹配任意深度，保住根 + 各子包；绝不能排除 `package.json`/`pnpm-lock.yaml`/`pnpm-workspace.yaml`/`apps/`/`packages/`/`tsconfig.base.json`（`tsc -b` 继承链需要）。

## 4. apps/react-app/Dockerfile

```dockerfile
# syntax=docker/dockerfile:1

# ============================================================================
# 智云 react-app — multi-stage Dockerfile (dev + prod)
#
# Build context 必须是仓库根（react-app 依赖 @zhiyun/eslint-config workspace:*）：
#   dev:  docker build -f apps/react-app/Dockerfile --target dev  -t zhiyun-react-app:dev  .
#   prod: docker build -f apps/react-app/Dockerfile --target prod -t zhiyun-react-app:prod .
#
# 版本锁定：
#   - Node : node:22-alpine（活跃 LTS；匹配 .nvmrc + engines；满足 Vite 8 的 >=22.12）
#   - pnpm : 精确 10.0.0，npm 全局安装 —— 不用 corepack（已废弃/新 Node 已移除）
#   - deps : pnpm install --frozen-lockfile 对照已提交的 pnpm-lock.yaml（漂移即失败）
# ============================================================================

# ---------- Stage: base — 固定工具链，dev/build 共用 ----------
FROM node:22-alpine AS base

# 先关闭官方镜像自带的 corepack shim，再安装精确版本 pnpm（版本会打进构建日志）
RUN corepack disable 2>/dev/null || true \
 && npm install -g pnpm@10.0.0 \
 && pnpm --version \
 && node --version

WORKDIR /app

# ---------- Stage: deps — 按 lockfile 安装 workspace 依赖 ----------
FROM base AS deps

# 根 package.json 有 "prepare": "husky"（husky 9.1.7）。.git 已被 .dockerignore
# 排除，husky 装不了钩子；HUSKY=0 是 husky 官方开关，保证 no-op 且其余生命周期脚本照常跑。
ENV HUSKY=0

# 只 COPY 清单 + lockfile，此层缓存直到清单变化才失效
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# frozen-lockfile 要求全部 7 个 workspace 成员的 package.json 在场（lockfile 含全部 importer）
COPY apps/react-app/package.json              apps/react-app/
COPY apps/shell/package.json                  apps/shell/
COPY apps/vue-app/package.json                apps/vue-app/
COPY packages/eslint-config/package.json      packages/eslint-config/
COPY packages/shared-types/package.json       packages/shared-types/
COPY packages/shared-utils/package.json       packages/shared-utils/
COPY packages/shared-ui/package.json          packages/shared-ui/

# --frozen-lockfile：lockfile 漂移硬失败（pnpm 的 npm-ci 等价物）
# 不用 --filter：过滤安装会重写 importer 集，与 frozen-lockfile 不兼容；仓库小，全量安装便宜且永远正确
# pnpm store 放 BuildKit cache mount（重建复用、不进镜像）；虚拟 store(node_modules/.pnpm)
# 烘焙进本层，经 COPY --from 传给后续阶段（相对符号链接在 COPY 后保持有效）
RUN --mount=type=cache,id=pnpm-store-10.0.0,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir=/pnpm/store

# ---------- Stage: build — 编译 qiankun UMD 产物 ----------
FROM base AS build

COPY --from=deps /app/ /app/
COPY . .

# 直接跑包自身 build 脚本（tsc -b && vite build），不用 turbo：单包无并行收益，镜像里不留 .turbo 缓存
# 产物：apps/react-app/dist/{react-app.js, react-app.css, favicon.ico}（Vite lib 模式不产出 index.html）
RUN pnpm --filter @zhiyun/react-app build

# ---------- Stage: dev — Vite dev server + HMR ----------
FROM base AS dev

COPY --from=deps /app/ /app/
COPY . .

EXPOSE 3001
# http.ts dev 分支读取此变量（缺省 http://localhost:8800/api/v1）；
# host.docker.internal 可让容器访问宿主机上的 FastAPI（Docker Desktop Windows/Mac）
ENV VITE_API_BASE_URL=http://host.docker.internal:8800/api/v1
# 必须绑 0.0.0.0，否则容器外不可达
CMD ["pnpm", "--filter", "@zhiyun/react-app", "exec", "vite", "--host", "0.0.0.0", "--port", "3001"]

# ---------- Stage: prod — nginx 静态托管 + API 反代 ----------
# nginx:1.26-alpine 与 docker-compose.yml 引用的版本一致
FROM nginx:1.26-alpine AS prod

# 官方镜像入口 /docker-entrypoint.d/20-envsubst-on-templates.sh 会把这些 template
# envsubst 到 /etc/nginx/conf.d/：只替换环境中已定义的变量，nginx 运行时变量($uri/$host)永不被污染
COPY apps/react-app/docker/nginx.conf /etc/nginx/templates/default.conf.template

# UMD 产物，挂到 /react-app/（apps/shell/src/lib/micro-apps.ts 的 prodEntry）
COPY --from=build /app/apps/react-app/dist/ /usr/share/nginx/html/react-app/

# 运行时可覆盖：docker run -e API_PROXY_PASS=http://host.docker.internal:8800 ...
ENV API_PROXY_PASS=http://backend:8800

EXPOSE 80
```

缓存说明：deps 层只在清单/lockfile 变化时失效；build/dev 的 `COPY . .` 层随源码变化失效（符合预期）。`RUN --mount` 需要 BuildKit（Docker Desktop 默认）；用 legacy builder 时去掉 `--mount` 与 `--store-dir` 即可（仅失去 store 缓存）。

## 5. apps/react-app/docker/nginx.conf

```nginx
# 被 COPY 为 /etc/nginx/templates/default.conf.template（见 Dockerfile 说明）
# ${API_PROXY_PASS} 在容器启动时替换；nginx 运行时变量（$uri/$host/...）不受影响

server {
    listen       80;
    server_name  _;

    gzip on;
    gzip_min_length 1000;
    gzip_types text/plain text/css application/json application/javascript image/svg+xml;

    # 健康探针（验证用）
    location = /healthz {
        access_log off;
        add_header Content-Type text/plain;
        return 200 'ok';
    }

    # ---- qiankun 子应用 UMD 产物 ----
    location /react-app/ {
        alias /usr/share/nginx/html/react-app/;
        # 跨域：shell 从不同 origin 加载本应用 JS；"always" 让 4xx/5xx 也带响应头
        add_header Access-Control-Allow-Origin  * always;
        add_header Access-Control-Allow-Methods "GET, OPTIONS" always;
        # react-app.js / react-app.css 无内容哈希 —— 禁缓存，qiankun 永远拿到最新构建
        add_header Cache-Control "no-cache" always;
    }

    # ---- FastAPI 反代 ----
    # 值为 scheme://host:port，不带尾斜杠、不带 URI 段（否则 proxy_pass 改写语义会剥离 /api/v1）
    location /api/v1/ {
        proxy_pass ${API_PROXY_PASS};
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

机制选型：用官方 `/etc/nginx/templates/` 机制而非自定义 `CMD envsubst ...`——官方脚本只替换**已定义**的环境变量，裸 `envsubst < conf` 会清空所有 nginx 运行时变量；`default.conf.template` 同时干净地替换掉镜像自带的 80 端口默认 server。

## 6. docker-compose.yml（在 redis 与注释掉的 nginx 块之间插入）

```yaml
  # ==================== React 子应用 (Docker dev, HMR) ====================
  # 启动: docker compose --profile dev up -d react-app
  # 前提: FastAPI 后端跑在宿主机 8800（通过 host.docker.internal 访问）
  react-app:
    build:
      context: .
      dockerfile: apps/react-app/Dockerfile
      target: dev
    profiles: ["dev"]
    container_name: zhiyun-react-app
    restart: unless-stopped
    init: true
    ports:
      - "3001:3001"
    environment:
      VITE_API_BASE_URL: http://host.docker.internal:8800/api/v1
    volumes:
      - .:/app                    # 绑定宿主机源码 → 容器内 HMR
      # 匿名卷遮蔽宿主机 node_modules：Windows 的 pnpm 符号链接/junction 与
      # Linux 原生二进制（esbuild/rollup musl）不兼容，必须用镜像内装的 Linux 依赖
      - /app/node_modules
      - /app/apps/react-app/node_modules
      - /app/packages/eslint-config/node_modules
```

- `profiles: ["dev"]` 保证现有 `docker compose up -d`（postgres + redis）行为不变
- `init: true` 提供正经 PID-1（vite 信号转发 + 子进程回收）
- 依赖变更后匿名卷不会自动刷新：`docker compose --profile dev rm -sv react-app` 再 `up -d --build`；**不要** `down -v`（会连带删 postgres_data/redis_data）
- prod 不做 compose 服务：本 compose 只建模开发基础设施，prod 服务会引用不存在的 `backend` 主机名。prod 命令见验证节，将来有完整部署拓扑时按 dev 服务样式加 6 行即可

## 7. 关键坑（执行时注意）

1. **build context 必须仓库根**：`docker build -f apps/react-app/Dockerfile .`；在 `apps/react-app` 下构建会因缺 `pnpm-workspace.yaml`/lockfile 失败
2. **`--frozen-lockfile` 不能与 `--filter` 同用**（部分 importer 集与 lockfile 不匹配）→ deps 阶段全量安装；新增 workspace 成员时需在 Dockerfile 加对应 `COPY` 行
3. **宿主 Windows node_modules vs Linux 容器**：compose bind mount 会把宿主机依赖带进容器 → 靠 3 个匿名卷遮蔽（见第 6 节）
4. **`VITE_API_BASE_URL` 由浏览器消费**：值必须对浏览器可解析；`host.docker.internal` 在 Docker Desktop Windows 可用，若浏览器解析不了改为 `http://localhost:8800/api/v1`
5. **pnpm 10 默认禁用依赖 postinstall**（与本地行为一致）；若构建报缺失原生二进制，在根 package.json 加 `"pnpm": {"onlyBuiltDependencies": [...]}`，不要先上 `--ignore-scripts`
6. 宿主 3001 端口与本地 `pnpm dev:react` 冲突，二选一运行
7. 后续若 shell 注册 qiankun 生产入口（当前注册代码仍被注释），需补 `apps/react-app/public/index.html`（`<script src="/react-app/react-app.js"></script>`）供 import-html-entry 消费——本次不在范围内

## 8. 验证

全部在仓库根执行（Git Bash）：

**工具链锁定（构建日志即证据）：**
```bash
docker build -f apps/react-app/Dockerfile --target dev -t zhiyun-react-app:dev .
# 日志应输出：10.0.0（pnpm --version）、v22.x.y >= 22.12（node --version）
```

**dev 容器：**
```bash
docker run --rm -p 3001:3001 zhiyun-react-app:dev
# 另一终端：
curl -s -D - -o /dev/null http://localhost:3001/            # 200 + access-control-allow-origin: *
curl -s http://localhost:3001/@vite/client | head -c 100    # HMR client 在
# 编辑 apps/react-app/src 下文件，日志应出现 vite reload
```

**compose dev：**
```bash
docker compose --profile dev up -d --build react-app
docker compose --profile dev logs -f react-app              # "VITE v8.x ready"
curl -s -D - -o /dev/null http://localhost:3001/            # ACAO: *
# 起宿主机后端（pnpm dev:backend）后浏览器开 http://localhost:3001 走一遍 API 调用
```

**prod 容器：**
```bash
docker build -f apps/react-app/Dockerfile -t zhiyun-react-app:prod .
docker run -d --name react-prod-test -p 8080:80 \
  -e API_PROXY_PASS=http://host.docker.internal:8800 zhiyun-react-app:prod

curl -s http://localhost:8080/healthz                                     # ok
curl -s -D - -o /dev/null http://localhost:8080/react-app/react-app.js    # 200; ACAO: *; cache-control: no-cache
curl -s -D - -o /dev/null http://localhost:8080/react-app/favicon.ico     # 200
# 模板替换证明：无 $placeholder 残留
docker exec react-prod-test grep -E "proxy_pass|listen" /etc/nginx/conf.d/default.conf
# 宿主机后端运行时：curl -s -D - -o /dev/null http://localhost:8080/api/v1/<任一 GET 端点>

docker rm -f react-prod-test
```

**锁定强制证明：**
```bash
pnpm install --frozen-lockfile                                   # 本地必须成功（lockfile 同步）
# 漂移测试：临时把 react-app package.json 的 react 改成 ^19.3.0 → 重新构建
# 预期：ERR_PNPM_OUTDATED_LOCKFILE "Cannot install with frozen-lockfile" → 还原后恢复绿色
```

## 可选后续（本次不含）

- 根 `.npmrc` 加 `engine-strict=true`（把 engines 警告变硬失败，会影响所有协作者安装）
- 完整生产拓扑（backend/shell 容器 + 共享网络）落地后补 prod compose 服务
