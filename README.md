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
│  /api/v1/*  →  FastAPI Backend (:8000)       │
│  /*         →  Next.js Shell/BFF (:3000)     │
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

- **Node.js** >= 20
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
pnpm dev:backend              # FastAPI → http://localhost:8000

# 3. 启动前端（新开终端）
pnpm dev:shell                # Next.js → http://localhost:3000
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
│   ├── react-app/        # React 19 子应用 (博客/项目/管理后台)
│   └── vue-app/          # Vue 3 子应用 (演示/可视化/创意)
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
```

---

## 📝 许可

MIT License

---

**Built with ❤️ by ZhiYun**
