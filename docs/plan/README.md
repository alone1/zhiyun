# 历史实施计划归档

本目录归档了智云 (ZhiYun) 项目历次会话生成的实施计划（plan），按计划生成时间排序。原件保留在全局 plans 目录（`~/.claude/plans/`），此处为归档副本。

| 文件 | 主题 |
|---|---|
| [2026-08-10-智云整体架构设计.md](2026-08-10-智云整体架构设计.md) | 项目起点：全栈作品集网站整体架构设计（qiankun 微前端 + Next.js shell + FastAPI + pnpm/Turborepo） |
| [2026-08-10-博客代码迁移至react-app.md](2026-08-10-博客代码迁移至react-app.md) | 博客代码从 `apps/shell` 迁移到 `apps/react-app`，对齐微前端架构设计 |
| [2026-08-11-FastAPI后端核心实现.md](2026-08-11-FastAPI后端核心实现.md) | Phase 2：FastAPI 后端核心实现（认证/RBAC/CRUD） |
| [2026-08-12-后端注册登录双Token接口.md](2026-08-12-后端注册登录双Token接口.md) | 后端注册/登录接口 + 双 Token 刷新机制（Redis 轮换） |
| [2026-08-12-登录按钮与AuthModal弹窗.md](2026-08-12-登录按钮与AuthModal弹窗.md) | BlogHeader 添加登录按钮 + AuthModal 登录/注册弹窗 |
| [2026-08-13-AuthModal逐字段blur校验.md](2026-08-13-AuthModal逐字段blur校验.md) | AuthModal 逐字段 blur 校验，提交时保留全量校验兜底 |
| [2026-08-13-通知组件portal化修复.md](2026-08-13-通知组件portal化修复.md) | Notification 组件 portal 化到顶层 + z-index 层级修复 |
| [2026-08-13-统一响应信封与前端拦截器.md](2026-08-13-统一响应信封与前端拦截器.md) | 统一响应信封 `{code, message, data}` + 前端 fetch 拦截器 + zod 校验 |
| [2026-08-13-SVG图标统一lucide-react.md](2026-08-13-SVG图标统一lucide-react.md) | 内联 SVG 图标统一为 lucide-react 共享 Icon 组件 |
| [2026-08-13-react-app多阶段Dockerfile.md](2026-08-13-react-app多阶段Dockerfile.md) | react-app Node 版本与依赖锁定：多阶段 Dockerfile + 项目层锁定 |
| [2026-08-14-博客数据入库与查询接口.md](2026-08-14-博客数据入库与查询接口.md) | 博客数据入库 PG + 分页/详情接口 + 用户权限（公开/私密）+ 管理端预留设计，前端切换为接口数据 |
