# 智云 (ZhiYun) — 全栈个人作品集网站架构设计文档

> 文档版本：v1.0 | 日期：2026-08-10

---

## 目录

1. [项目概述](#1-项目概述)
2. [整体架构图](#2-整体架构图)
3. [技术栈](#3-技术栈)
4. [目录结构](#4-目录结构)
5. [BFF 数据流设计](#5-bff-数据流设计)
6. [RBAC 权限模型](#6-rbac-权限模型)
7. [双Token认证流程](#7-双token认证流程)
8. [微前端通信策略](#8-微前端通信策略)
9. [SEO 渲染策略](#9-seo-渲染策略)
10. [安全设计](#10-安全设计)
11. [实施计划](#11-实施计划)
12. [环境变量清单](#12-环境变量清单)

---

## 1. 项目概述

智云是一个面向资深全栈工程师的个人作品集网站，兼具以下目标：

- **个人品牌展示**：项目作品、技术博客、技能展示
- **技术面试加分项**：展示全栈架构能力、工程化思维
- **技术积累平台**：沉淀技术文章、代码片段、学习笔记
- **未来AI能力扩展**：为AI聊天助手、智能Agent预留架构扩展点

### 核心设计原则

| 原则 | 说明 |
|------|------|
| **关注点分离** | BFF层、后端服务层、前端展示层严格分离 |
| **渐进增强** | 从简单到复杂分阶段交付，每阶段可独立部署 |
| **安全优先** | 双Token认证、RBAC权限控制、HttpOnly Cookie |
| **性能优先** | SSR/SSG/ISR混合渲染、静态资源CDN、Redis多级缓存 |
| **可扩展性** | 微前端架构支持独立技术栈子应用、AI模块插拔式接入 |

---

## 2. 整体架构图

```
┌──────────────────────────────────────────────────────────────────────┐
│                         Client (Browser)                              │
│                  https://zhiyun.dev              CDN                  │
└─────────────────────────────┬────────────────────────┬────────────────┘
                              │                        │
                              ▼                        ▼
┌──────────────────────────────────────────────────────────────────────┐
│                       Nginx (Reverse Proxy)                          │
│                                                                      │
│   /api/v1/*       → FastAPI Backend (Port 8000)                      │
│   /_next/static/*  → Static Assets (CDN / Local)                     │
│   /*               → Next.js Shell (Port 3000)                       │
└─────────────────────┬──────────────────────────┬─────────────────────┘
                      │                          │
                      ▼                          ▼
┌─────────────────────────────┐  ┌────────────────────────────────────┐
│   FastAPI Backend (8000)    │  │   Next.js 15 Shell / BFF (3000)     │
│                             │  │                                     │
│  ┌───────────────────────┐  │  │  ┌─────────────────────────────┐  │
│  │  API Layer (v1)       │  │  │  │  App Router Pages            │  │
│  │  /auth /users /blog   │  │  │  │  ├─ / (SSG+ISR) 首页        │  │
│  │  /projects /admin     │  │  │  │  ├─ /blog/[slug] (ISR)      │  │
│  │  /ai (future)         │  │  │  │  ├─ /about (SSG)            │  │
│  └───────────┬───────────┘  │  │  │  ├─ /projects (SSR)         │  │
│              │              │  │  │  └─ /admin/* (CSR)          │  │
│  ┌───────────▼───────────┐  │  │  └─────────────────────────────┘  │
│  │  Service Layer        │  │  │                                     │
│  │  Auth / RBAC / Blog   │  │  │  ┌─────────────────────────────┐  │
│  │  User / Project       │  │  │  │  BFF API Routes             │  │
│  │  AI (future)          │  │  │  │  /api/bff/auth/*            │  │
│  └───────────┬───────────┘  │  │  │  /api/bff/blog/*            │  │
│              │              │  │  │  /api/bff/admin/*           │  │
│  ┌───────────▼───────────┐  │  │  └─────────────────────────────┘  │
│  │  Infrastructure       │  │  │                                     │
│  │  PostgreSQL + Redis   │  │  │  ┌─────────────────────────────┐  │
│  │  Celery + MinIO       │  │  │  │  qiankun 微前端宿主         │  │
│  └───────────────────────┘  │  │  │  ├─ React 子应用 (:3001)    │  │
│                             │  │  │  └─ Vue 子应用 (:3002)      │  │
└─────────────────────────────┘  │  └─────────────────────────────┘  │
                                 └────────────────────────────────────┘
```

---

## 3. 技术栈

### 前端宿主 (Next.js BFF Shell)
| 技术 | 版本 | 用途 |
|------|------|------|
| Next.js | ^15.2 | SSR/SSG/ISR + BFF API Routes |
| React | ^19.2 | UI框架 |
| TypeScript | ^5.8 | 类型安全 |
| Tailwind CSS | ^4.0 | 原子化CSS |
| qiankun | ^2.10 | 微前端框架 |
| Zustand | ^5.0 | 全局状态管理 |
| TanStack Query | ^5.60 | 服务端状态管理 |

### React 子应用
| 技术 | 版本 | 用途 |
|------|------|------|
| React | ^19.2 | UI框架 |
| Vite | ^8.0 | 构建工具 |
| React Router | ^7.1 | 客户端路由 |
| Zustand + TanStack Query | — | 状态管理 |

### Vue 子应用
| 技术 | 版本 | 用途 |
|------|------|------|
| Vue | ^3.5 | 渐进式UI框架 |
| Vite | ^8.0 | 构建工具 |
| Vue Router | ^4.5 | 客户端路由 |
| Pinia | ^2.3 | 状态管理 |
| ECharts / Three.js | — | 数据可视化 / 3D |

### 后端 (FastAPI)
| 技术 | 版本 | 用途 |
|------|------|------|
| Python | ^3.12 | 运行时 |
| FastAPI | ^0.115 | 异步Web框架 |
| SQLAlchemy | ^2.0 (async) | 异步ORM |
| PostgreSQL | 16 | 主数据库 |
| Redis | 7.4 | 缓存/会话/黑名单 |
| Celery | ^5.4 | 异步任务队列 |

### 基础设施
| 技术 | 用途 |
|------|------|
| pnpm + Turborepo | Monorepo管理 |
| Docker + Docker Compose | 容器化 |
| GitHub Actions | CI/CD |
| Nginx | 反向代理 |

---

## 4. 目录结构

```
zhiyun/
├── apps/
│   ├── shell/              # Next.js 15 宿主 (BFF + 微前端壳 + SSR/SSG)
│   │   ├── src/
│   │   │   ├── app/        # App Router 页面 + layouts
│   │   │   ├── middleware.ts  # 路由守卫
│   │   │   ├── components/ # UI组件
│   │   │   ├── lib/        # 工具库 (api-client, auth, micro-apps)
│   │   │   ├── hooks/      # 自定义 Hooks
│   │   │   └── stores/     # Zustand Store
│   │   └── next.config.ts
│   │
│   ├── react-app/          # React 19 子应用 (Vite)
│   │   └── src/
│   │       ├── pages/      # 页面组件 (portfolio, blog, admin, projects)
│   │       ├── components/ # UI组件 + 权限组件
│   │       ├── hooks/      # usePermission, useApi
│   │       ├── stores/     # Zustand Store
│   │       └── services/   # API 服务层
│   │
│   └── vue-app/            # Vue 3 子应用 (Vite)
│       └── src/
│           ├── pages/      # 页面 (demos, dataviz, creative, playground)
│           ├── components/ # Vue 组件
│           ├── composables/# Vue Composables
│           ├── directives/ # v-permission 等自定义指令
│           ├── stores/     # Pinia Store
│           └── router/     # Vue Router
│
├── packages/
│   ├── shared-types/       # 共享 TypeScript 类型 (Auth, Blog, API响应)
│   ├── shared-utils/       # 工具函数 + 权限常量
│   ├── shared-ui/          # 跨框架共享UI组件 (可选)
│   └── eslint-config/      # 共享 ESLint 配置 (base/react/vue/next)
│
├── backend/
│   ├── app/
│   │   ├── api/v1/         # API路由 (auth, users, blog, projects, admin)
│   │   ├── core/           # config, security, database, redis
│   │   ├── models/         # SQLAlchemy ORM 模型
│   │   ├── schemas/        # Pydantic v2 Schema
│   │   ├── services/       # 业务逻辑层
│   │   └── tasks/          # Celery 后台任务
│   ├── migrations/         # Alembic
│   └── tests/
│
├── docker/                 # Nginx, PostgreSQL, Redis 配置
├── scripts/                # 开发/部署脚本
├── docs/                   # 架构/API/部署文档
├── docker-compose.yml
├── pnpm-workspace.yaml
├── turbo.json
└── tsconfig.base.json
```

---

## 5. BFF 数据流设计

### BFF 层职责

1. **认证代理** — 验证请求Token，附加到上游请求
2. **权限校验** — 基于JWT Claims做初步权限判断
3. **数据聚合** — 合并多个后端API响应为前端所需格式
4. **数据裁剪** — 移除敏感字段，只返回前端需要的字段
5. **格式转换** — 将后端数据模型转换为前端展示模型
6. **缓存策略** — 利用Next.js缓存机制减少后端压力

### 请求流程

```
Browser → Next.js BFF Route (验证Token + 权限预检)
  → 调用 FastAPI Backend (细粒度RBAC + 业务逻辑)
  → BFF 数据聚合/裁剪/格式转换
  → 返回前端展示模型
```

---

## 6. RBAC 权限模型

> 状态：**已落地**（2026-08，Alembic 迁移 003）。博客与用户管理权限码生效，project/system/ai 模块未实现故未种子。

### 角色定义（严格分级）

| 角色 | Slug | 描述 |
|------|------|------|
| 管理员 | `admin` | 全部权限：发布/删除/精选、分类标签管理、用户角色分配 |
| 编辑者 | `editor` | 创建与编辑**自己的草稿**（草稿锁定：不能发布、不能触碰已发布文章） |
| 浏览者 | `viewer` | 只读（存量 `user` 已迁移为 `viewer`） |

### 权限矩阵（已落地）

| 权限 | admin | editor | viewer |
|------|:-----:|:------:|:------:|
| `blog:read` | ✅ | ✅ | ✅ |
| `blog:read:draft` | ✅ | ❌ | ❌ |
| `blog:create` | ✅ | ✅ | ❌ |
| `blog:update:own` | ✅ | ✅ | ❌ |
| `blog:update:any` | ✅ | ❌ | ❌ |
| `blog:delete` | ✅ | ❌ | ❌ |
| `blog:publish`（发布/精选） | ✅ | ❌ | ❌ |
| `blog:category:manage` | ✅ | ❌ | ❌ |
| `blog:tag:manage` | ✅ | ❌ | ❌ |
| `user:read` / `user:update:role` | ✅ | ❌ | ❌ |

### 实现要点

- **数据模型**：`roles` / `permissions` / `role_permissions` 三表（迁移 003 种子）；`users.role` 字符串列保留（值 = roles.code，不加 FK 兼容存量），**权限不进 JWT**（动态分配即时生效），JWT 仅带 `role` claim 供 shell/BFF 预留
- **后端强制**：`require_permission(perm)` 依赖工厂（deps.py）+ `rbac_service` 两级 Redis 缓存（`rbac:user:{id}` TTL 300s / `rbac:role:{code}` TTL 3600s），admin 兜底超管返回全集；分配角色时 DEL 用户缓存立即生效
- **editor 草稿锁定**：`can_edit_content` 纯函数（permissions.py）——非 admin 编辑已发布文章 403、提交 published/featured 403；创建时 status/featured 静默降级
- **用户管理**：`GET/PATCH /admin/users`（用户列表、分配角色，禁止改自己）
- **前端控制**：vue-app 路由守卫 `meta.permissions`（any-of）+ 菜单过滤 + `v-permission` 按钮指令（无权限移除 DOM）；react-app 登录后拉 `/auth/me` 显示角色标签与"管理后台"入口；`/auth/me` 返回 `permissions` 数组为前端权限判断的权威来源
- **字典下放**：权限码中文名与角色名由数据库驱动——`GET /api/v1/rbac/meta`（公开）返回 permissions + roles 字典（redis 缓存 `rbac:meta`，种子/配置变更后失效）；`/auth/me` 带 `role_name`。前端不维护权限/角色常量镜像，新权限码只需更新 DB 种子

### 前端控制

- **路由守卫**: vue-app `meta.permissions`；Next.js shell Middleware（`ADMIN_ROUTES`）待 BFF 流量落地后启用，届时解码 JWT `role` claim
- **指令权限**: `v-permission="'blog:delete'"` (Vue)；`v-permission.all` 修饰符 = 全部命中
- **组件权限**: react-app `useHasPermission('blog:create')`

---

## 7. 双Token认证流程

| 属性 | Access Token | Refresh Token |
|------|-------------|---------------|
| **类型** | JWT (自包含) | 不透明字符串 |
| **有效期** | 15 分钟 | 7 天 |
| **存储位置** | JavaScript 内存 | HttpOnly Secure Cookie |
| **传输方式** | Authorization Header | Cookie 自动附带 |

### 安全性

- **XSS 防护**: Access Token 存在内存，JS 变量不可被外部访问
- **CSRF 防护**: Refresh Token 使用 SameSite=Strict Cookie
- **Token 轮换**: 每次刷新产生新 Token 对，旧 Token 立即失效
- **复用检测**: 同一 Refresh Token 被多次使用 → 撤销整个 Token 家族

---

## 8. 微前端通信策略

### qiankun GlobalState (主推)

```
主应用 setGlobalState() → onGlobalStateChange → 子应用更新本地状态
子应用 setGlobalState() → onGlobalStateChange → 主应用更新全局状态

适用场景: 用户登录/登出、Token 更新、主题切换
```

### Custom Events (备选)

```
window.dispatchEvent(new CustomEvent('blog:updated', { detail: {...} }))

适用场景: 跨子应用业务事件通知
```

---

## 9. SEO 渲染策略

| 页面 | 渲染策略 | 缓存 | 说明 |
|------|----------|------|------|
| 首页 `/` | SSG + ISR | revalidate 1h | 较少变动 |
| 关于 `/about` | SSG | immutable | 几乎不变 |
| 博客列表 `/blog` | SSR | s-maxage 60s | 实时性要求 |
| 博客详情 `/blog/[slug]` | ISR | revalidate 5min | 偶尔更新 |
| 项目 `/projects` | ISR | revalidate 10min | 偶尔更新 |
| 管理后台 `/admin/*` | CSR | no-store | 实时数据 |

---

## 10. 安全设计

| 层级 | 安全措施 |
|------|----------|
| **传输层** | HTTPS强制、HSTS、TLS 1.3 |
| **应用层** | CORS白名单、CSP、X-Frame-Options |
| **认证层** | 双Token + 轮换 + 复用检测 + Redis黑名单 |
| **授权层** | RBAC三层校验 (Middleware → BFF → Backend) |
| **数据层** | bcrypt密码哈希、SHA-256 Token存储、SQL参数化 |
| **前端** | XSS防护 (自动转义)、CSRF防护 (SameSite Cookie) |

---

## 11. 实施计划

| 阶段 | 周期 | 目标 | 里程碑 |
|------|------|------|--------|
| **Phase 1** | Week 1-2 | 项目脚手架与环境搭建 | Docker一键启动全栈 |
| **Phase 2** | Week 3-5 | FastAPI 后端核心 (认证/RBAC/CRUD) | Swagger文档完整，测试通过 |
| **Phase 3** | Week 6-8 | Next.js Shell BFF层 (SSR/SSG/SEO) | 公开页面可用，BFF代理正常 |
| **Phase 4** | Week 9-11 | React 子应用 (博客/管理后台) | 功能完整，可独立运行 |
| **Phase 5** | Week 12-13 | Vue 子应用 (演示/可视化/创意) | 可视化效果精美 |
| **Phase 6** | Week 14-15 | 微前端集成 + 权限全链路 | 三应用集成运行 |
| **Phase 7** | Week 16-17 | SEO + 性能优化 | Lighthouse > 90 |
| **Phase 8** | Week 18-19 | CI/CD + 部署 | 自动部署流水线 |
| **Phase 9** | Week 20+ | AI 聊天 + Agent | AI功能可用 |

---

## 12. 环境变量清单

```bash
# 应用
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000

# 后端
BACKEND_URL=http://localhost:8000
DATABASE_URL=postgresql+asyncpg://zhiyun:password@localhost:5432/zhiyun
REDIS_URL=redis://localhost:6379/0

# JWT
JWT_SECRET_KEY=<random-32-chars>
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7

# 数据库
POSTGRES_USER=zhiyun
POSTGRES_PASSWORD=password
POSTGRES_DB=zhiyun

# CORS
CORS_ORIGINS=http://localhost:3000,http://localhost:3001,http://localhost:3002

# AI（未来）
# OPENAI_API_KEY=
# ANTHROPIC_API_KEY=
```
