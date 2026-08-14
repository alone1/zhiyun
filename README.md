# 智云 ZhiYun

> 全栈工程师个人作品集网站 — 展示技术能力，沉淀技术积累

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-15.2-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-61dafb)](https://react.dev/)
[![Vue](https://img.shields.io/badge/Vue-3.5-4fc08d)](https://vuejs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.12-3776ab)](https://www.python.org/)

---

## 🏗️ 架构概览

```
┌──────────────────────────────────────────────┐
│                  Nginx (:80)                  │
├──────────────────────────────────────────────┤
│  /api/v1/*  →  FastAPI Backend (:8800)       │
│  /*         →  Next.js Shell/BFF (:3300)     │
│                  ├─ qiankun 微前端宿主        │
│                  ├─ React 子应用 (:3001)       │
│                  └─ Vue 子应用 (:3002)         │
└──────────────────────────────────────────────┘
```

### 核心技术栈

| 层级             | 技术                                                 |
| ---------------- | ---------------------------------------------------- |
| **前端宿主**     | Next.js 15 + React 19 + TypeScript + Tailwind CSS    |
| **React 子应用** | React 19 + Vite + React Router + Zustand             |
| **Vue 子应用**   | Vue 3 + Vite + Vue Router + Pinia                    |
| **微前端**       | qiankun                                              |
| **后端**         | Python FastAPI + SQLAlchemy 2.0 + PostgreSQL + Redis |
| **基础设施**     | pnpm Monorepo + Turborepo + Docker + GitHub Actions  |

### 核心特性

- 🔐 **BFF 架构** — Next.js API Routes 作为 Backend for Frontend 层
- 👥 **RBAC 权限** — admin / editor / viewer 三级角色，页面+按钮级权限控制
- 🔑 **双Token认证** — Access Token (15min, 内存) + Refresh Token (7d, HttpOnly Cookie)
- 🧩 **微前端** — qiankun 集成 React 19 和 Vue 3 两个子应用
- 🔍 **SEO优化** — SSG / SSR / ISR 混合渲染策略
- 🤖 **AI 预留** — 架构支持未来接入 AI Chat 和 Agent

---

## 🚀 快速开始

### 前置要求

- **Node.js** >= 22（可用 `nvm use` 按 [.nvmrc](.nvmrc) 自动切换）
- **pnpm** >= 10 (`npm i -g pnpm`)
- **Python** >= 3.12
- **Poetry** (可选，`pip install poetry`)
- **Docker** + Docker Compose

### 一键初始化

```bash
# 克隆项目
git clone <repo-url> && cd zhiyun

# 运行初始化脚本
bash scripts/setup.sh

# 或手动初始化
pnpm install                # 前端依赖
cd backend && poetry install && cd ..  # 后端依赖
cp .env.example .env         # 环境变量（编辑填写实际值）
```

### 启动开发环境

```bash
# 1. 启动基础设施
docker compose up -d          # PostgreSQL + Redis

# 2. 启动后端
pnpm dev:backend              # FastAPI → http://localhost:8800

# 3. 启动前端（新开终端）
pnpm dev:shell                # Next.js → http://localhost:3300
pnpm dev:react                # React → http://localhost:3001
pnpm dev:vue                  # Vue → http://localhost:3002

# 或一键启动所有
pnpm dev                      # Turbo 并行启动
```

---

## 📁 项目结构

```
zhiyun/
├── apps/
│   ├── shell/            # Next.js 15 宿主 (BFF + 微前端壳)
│   ├── react-app/        # React 19 子应用 (博客读者端)
│   └── vue-app/          # Vue 3 子应用 (博客管理系统, Element Plus)
├── packages/
│   ├── shared-types/     # 共享 TypeScript 类型
│   ├── shared-utils/     # 工具函数 + 权限常量
│   ├── shared-ui/        # 跨框架共享UI组件
│   └── eslint-config/    # 共享 ESLint 配置
├── backend/              # FastAPI 后端服务
│   ├── app/api/v1/       # API 路由
│   ├── app/core/         # 核心配置/安全
│   ├── app/models/       # ORM 模型
│   ├── app/services/     # 业务逻辑
│   └── migrations/       # Alembic 迁移
├── docker/               # Nginx / PostgreSQL / Redis 配置
├── docs/                 # 文档
│   └── architecture.md   # 架构设计详细文档
└── docker-compose.yml
```

---

## 📋 实施阶段

| 阶段    | 内容                              |   状态    |
| ------- | --------------------------------- | :-------: |
| Phase 1 | 项目脚手架与环境搭建              | ✅ 已完成 |
| Phase 2 | FastAPI 后端核心 (认证/RBAC/CRUD) | 📋 待开始 |
| Phase 3 | Next.js Shell BFF层 (SSR/SSG/SEO) | 📋 待开始 |
| Phase 4 | React 子应用 (博客/管理后台)      | 📋 待开始 |
| Phase 5 | Vue 子应用 (演示/可视化/创意)     | 📋 待开始 |
| Phase 6 | 微前端集成 + 权限全链路           | 📋 待开始 |
| Phase 7 | SEO + 性能优化                    | 📋 待开始 |
| Phase 8 | CI/CD + 部署                      | 📋 待开始 |
| Phase 9 | AI 聊天 + Agent                   |  📋 未来  |

> 详细实施计划见 [docs/architecture.md](docs/architecture.md)

---

## 📖 文档

- [架构设计文档](docs/architecture.md) — 完整架构设计与技术决策
- [开发指南](docs/development.md) — 本地开发与调试指南 (待完善)
- [API 接口规范](docs/api-spec.md) — 后端 API 文档 (待完善，亦见 Swagger `/docs`)
- [部署运维](docs/deployment.md) — 生产环境部署指南 (待完善)

---

## 🛠️ 常用命令

```bash
# 开发
pnpm dev              # 启动所有应用
pnpm dev:shell        # 仅 Shell
pnpm dev:react        # 仅 React
pnpm dev:vue          # 仅 Vue
pnpm dev:backend      # 仅 FastAPI

# 构建
pnpm build            # 构建所有

# 检查
pnpm lint             # ESLint
pnpm typecheck        # TypeScript 类型检查
pnpm test             # 运行测试
pnpm format           # 格式化代码

# Docker
docker compose up -d  # 启动 PostgreSQL + Redis
docker compose down   # 停止

# React 子应用容器
docker compose --profile dev up -d --build react-app  # 容器化开发（HMR，见下方章节）
docker build -f apps/react-app/Dockerfile -t zhiyun-react-app:prod .  # 生产镜像

# Vue 子应用容器（博客管理系统）
docker compose --profile dev up -d --build vue-app    # 容器化开发（HMR，见下方章节）
docker build -f apps/vue-app/Dockerfile -t zhiyun-vue-app:prod .    # 生产镜像
```

---

## 🐳 子应用容器化（版本锁定）

`apps/react-app/Dockerfile` 与 `apps/vue-app/Dockerfile` 均为多阶段构建（base → deps → build → dev / prod），对 Node 与依赖做三层锁定：

| 锁定项 | 机制 | 效果 |
| ------ | ---- | ---- |
| Node 版本 | `node:22-alpine` 基础镜像 + `engines` + [.nvmrc](.nvmrc) | 镜像/本地/CI 三端一致 |
| pnpm 版本 | 镜像内精确安装 `pnpm@10.0.0`（不用已废弃的 corepack） | 与根 `packageManager` 字段一致 |
| 依赖版本 | `pnpm install --frozen-lockfile` 对照已提交的 `pnpm-lock.yaml` | 锁文件漂移时构建**硬失败**（`ERR_PNPM_OUTDATED_LOCKFILE`） |

> **注意**：构建 context 必须是仓库根（react-app 依赖 `@zhiyun/eslint-config` workspace 包）；新增 workspace 成员时需在 Dockerfile 的 deps 阶段补一行 `COPY`。

### 开发容器（dev target）

```bash
docker compose --profile dev up -d --build react-app
# Vite HMR → http://localhost:3001，API 走宿主机 FastAPI (:8800)
```

- 源码 bind mount 进容器，改动即时热更新；匿名卷遮蔽宿主 node_modules（Windows 符号链接与 Linux 二进制不兼容）
- 与本地 `pnpm dev:react` **二选一**（同占 3001 端口）
- 依赖变更后刷新匿名卷：`docker compose --profile dev rm -sv react-app && docker compose --profile dev up -d --build react-app`（不要 `down -v`，会连带删除 postgres/redis 数据卷）

### 生产镜像（prod target）

```bash
docker build -f apps/react-app/Dockerfile -t zhiyun-react-app:prod .
docker run -d -p 8080:80 \
  -e API_PROXY_PASS=http://host.docker.internal:8800 \
  zhiyun-react-app:prod
```

- nginx 托管 `/react-app/` 下的 UMD 产物（含 qiankun 跨域头 + no-cache），并将 `/api/v1` 反代到 `API_PROXY_PASS`（默认 `http://backend:8800`，运行时覆盖）
- 健康检查：`curl http://localhost:8080/healthz` → `ok`

### Vue 子应用（博客管理系统）

与 react-app 同一套多阶段 Dockerfile（端口 3002、nginx 路径 `/vue-app/`、包 `@zhiyun/vue-app`）：

```bash
# 开发容器（HMR）
docker compose --profile dev up -d --build vue-app
# Vite HMR → http://localhost:3002，API 走宿主机 FastAPI (:8800)

# 生产镜像
docker build -f apps/vue-app/Dockerfile -t zhiyun-vue-app:prod .
docker run -d -p 8081:80 \
  -e API_PROXY_PASS=http://host.docker.internal:8800 \
  zhiyun-vue-app:prod
```

- 与本地 `pnpm dev:vue` **二选一**（同占 3002 端口）；依赖变更后刷新匿名卷的步骤同 react-app
- 生产镜像 nginx 托管 `/vue-app/` 下的 UMD 产物（shell 的 `micro-apps.ts` 已定义 `vueApp.prodEntry: '/vue-app/'`），并将 `/api/v1` 反代到 `API_PROXY_PASS`
- 健康检查：`curl http://localhost:8081/healthz` → `ok`

---
## 📐 Git 提交规范

本项目使用 [Conventional Commits](https://www.conventionalcommits.org/) 规范，通过 `commitlint` + `husky` 自动校验。

### 提交格式

```
<type>(<scope>): <subject>

[body]

[footer]
```

- **type**: 提交类型（必填，见下表）
- **scope**: 影响范围（可选，如 `shell`、`backend`、`react-app`）
- **subject**: 简短描述（必填，不超过 72 字符，中文句尾不加标点）
- **body**: 详细描述（可选，说明改动原因和上下文）
- **footer**: 关联 Issue 或 Breaking Change（可选）

### 类型说明与示例

| 类型 | 说明 | 示例 |
| ---- | ---- | ---- |
| `feat` | 新功能 | `feat(shell): 新增用户登录页面` |
| `fix` | 修复 Bug | `fix(backend): 修复 JWT token 过期判断错误` |
| `docs` | 文档变更 | `docs: 更新 API 接口文档` |
| `style` | 代码格式（不影响逻辑） | `style(react-app): 统一缩进为 2 空格` |
| `refactor` | 重构（非功能变更） | `refactor(backend): 抽取公共权限校验中间件` |
| `perf` | 性能优化 | `perf(shell): 首页图片改为 WebP 懒加载` |
| `test` | 测试相关 | `test(vue-app): 补充数据可视化组件单元测试` |
| `chore` | 构建/工具/依赖 | `chore: 升级 Turbo 到 v2.4` |
| `ci` | CI/CD 相关 | `ci: 新增 PR 自动预览部署流水线` |
| `revert` | 回滚提交 | `revert: 回滚 feat(shell): 新增用户登录页面` |

### 完整提交示例

```bash
# 新功能
git commit -m "feat(shell): 新增暗色模式切换开关

使用 CSS 变量实现主题切换，支持跟随系统偏好和手动切换两种模式"

# Bug 修复
git commit -m "fix(backend): 修复上传文件大小限制失效

原因是 nginx 反向代理未同步 client_max_body_size 配置"

# 重构
git commit -m "refactor(react-app): 将状态管理从 Context 迁移到 Zustand

提升渲染性能，减少不必要的组件重渲染"

# 回滚
git commit -m "revert: 回滚 feat(shell): 新增用户登录页面

该提交导致 Cypress E2E 测试失败，回滚后重新实现"

# Breaking Change（破坏性变更需在 footer 标注）
git commit -m "feat(backend)!: 重构用户表结构，支持多租户

BREAKING CHANGE: users 表新增 tenant_id 字段，
所有 API 请求需携带 X-Tenant-ID 请求头"
```

### 校验规则

提交类型必须为以下之一，否则会被 husky `commit-msg` 钩子拒绝：

`feat` · `fix` · `docs` · `style` · `refactor` · `perf` · `test` · `chore` · `ci` · `revert`

---

## 📝 许可

MIT License

---

**Built with ❤️ by ZhiYun**
