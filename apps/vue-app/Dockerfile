# syntax=docker/dockerfile:1

# ============================================================================
# 智云 vue-app（博客管理系统）— multi-stage Dockerfile (dev + prod)
#
# Build context 必须是仓库根（vue-app 依赖 @zhiyun/eslint-config workspace:*）：
#   dev:  docker build -f apps/vue-app/Dockerfile --target dev  -t zhiyun-vue-app:dev  .
#   prod: docker build -f apps/vue-app/Dockerfile --target prod -t zhiyun-vue-app:prod .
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

# 此层约 1.1G：deps 阶段全量安装的 Linux node_modules（7 个 workspace 完整依赖，
# 含 shell 的 next.js、react-app 全套等），非宿主 node_modules 泄漏。
# 宿主 node_modules 已被根 .dockerignore 的 **/node_modules 排除（ignore 文件必须放
# build context 根；Docker ≥29 嵌套路径需 **/ 前缀）。
# 验证无泄漏：docker history 中下一层 COPY . . 仅 ~1MB。
COPY --from=deps /app/ /app/
COPY . .

# 直接跑包自身 build 脚本（vue-tsc -b && vite build），不用 turbo：单包无并行收益，镜像里不留 .turbo 缓存
# 产物：apps/vue-app/dist/vue-app.js（Vite lib 模式不产出 index.html）
RUN pnpm --filter @zhiyun/vue-app build

# ---------- Stage: dev — Vite dev server + HMR ----------
FROM base AS dev

COPY --from=deps /app/ /app/
COPY . .

EXPOSE 3002
# http.ts dev 分支读取此变量（缺省 http://localhost:8800/api/v1）；
# host.docker.internal 可让容器访问宿主机上的 FastAPI（Docker Desktop Windows/Mac）
ENV VITE_API_BASE_URL=http://host.docker.internal:8800/api/v1
# 必须绑 0.0.0.0，否则容器外不可达
CMD ["pnpm", "--filter", "@zhiyun/vue-app", "exec", "vite", "--host", "0.0.0.0", "--port", "3002"]

# ---------- Stage: prod — nginx 静态托管 + API 反代 ----------
# nginx:1.26-alpine 与 docker-compose.yml 引用的版本一致
FROM nginx:1.26-alpine AS prod

# 官方镜像入口 /docker-entrypoint.d/20-envsubst-on-templates.sh 会把这些 template
# envsubst 到 /etc/nginx/conf.d/：只替换环境中已定义的变量，nginx 运行时变量($uri/$host)永不被污染
COPY apps/vue-app/docker/nginx.conf /etc/nginx/templates/default.conf.template

# UMD 产物，挂到 /vue-app/（apps/shell/src/lib/micro-apps.ts 的 prodEntry）
COPY --from=build /app/apps/vue-app/dist/ /usr/share/nginx/html/vue-app/

# 运行时可覆盖：docker run -e API_PROXY_PASS=http://host.docker.internal:8800 ...
ENV API_PROXY_PASS=http://backend:8800

EXPOSE 80
