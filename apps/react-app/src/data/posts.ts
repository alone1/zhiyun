/**
 * 博客文章数据
 * 静态 Mock 数据，后续可替换为 CMS 或 Markdown 文件读取
 */

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImage: string;
  category: string;
  tags: string[];
  author: string;
  publishedAt: string;
  updatedAt?: string;
  readingTime: number; // 分钟
  featured?: boolean;
}

export interface BlogCategory {
  slug: string;
  name: string;
  count: number;
  description?: string;
  color?: string;
}

export const categories: BlogCategory[] = [
  { slug: 'frontend', name: '前端开发', count: 12, color: '#2563eb' },
  { slug: 'backend', name: '后端开发', count: 8, color: '#059669' },
  { slug: 'devops', name: 'DevOps', count: 5, color: '#d97706' },
  { slug: 'python', name: 'Python', count: 6, color: '#7c3aed' },
  { slug: 'javascript', name: 'JavaScript', count: 9, color: '#dc2626' },
  { slug: 'design', name: '设计随笔', count: 4, color: '#db2777' },
  { slug: 'life', name: '生活杂谈', count: 3, color: '#0891b2' },
];

export const tags = [
  { slug: 'react', name: 'React', count: 8 },
  { slug: 'vue', name: 'Vue', count: 6 },
  { slug: 'nextjs', name: 'Next.js', count: 5 },
  { slug: 'typescript', name: 'TypeScript', count: 7 },
  { slug: 'fastapi', name: 'FastAPI', count: 4 },
  { slug: 'docker', name: 'Docker', count: 5 },
  { slug: 'css', name: 'CSS', count: 6 },
  { slug: 'tailwind', name: 'Tailwind', count: 4 },
  { slug: 'nodejs', name: 'Node.js', count: 5 },
  { slug: 'python', name: 'Python', count: 6 },
  { slug: 'git', name: 'Git', count: 3 },
  { slug: 'ci-cd', name: 'CI/CD', count: 3 },
  { slug: 'nginx', name: 'Nginx', count: 2 },
  { slug: 'mongodb', name: 'MongoDB', count: 2 },
  { slug: 'postgresql', name: 'PostgreSQL', count: 3 },
  { slug: 'redis', name: 'Redis', count: 2 },
  { slug: '微前端', name: '微前端', count: 2 },
  { slug: '性能优化', name: '性能优化', count: 4 },
  { slug: '源码解析', name: '源码解析', count: 3 },
  { slug: '工具推荐', name: '工具推荐', count: 5 },
];

export const posts: BlogPost[] = [
  {
    slug: 'qiankun-micro-frontend-practice',
    title: 'qiankun 微前端从入门到实践：搭建多团队协作的前端架构',
    excerpt:
      '本文详细介绍如何使用 qiankun 搭建微前端架构，涵盖主应用配置、子应用注册、样式隔离、JS 沙箱、通信机制等核心内容，并结合实际项目经验分享常见的坑与解决方案。',
    content: `
## 一、为什么需要微前端？

随着业务的发展，前端项目逐渐变得庞大且难以维护。多个团队同时开发一个项目时，代码冲突、构建缓慢、技术栈绑定等问题日益突出。微前端架构应运而生，它将前端应用拆分为多个独立的子应用，每个子应用可以独立开发、测试、部署。

## 二、qiankun 简介

qiankun 是基于 single-spa 的微前端实现库，由蚂蚁金服团队开源。它提供了：

- **开箱即用的 API**：简单配置即可接入
- **样式隔离**：Shadow DOM 或 experimentalStyleIsolation
- **JS 沙箱**：快照沙箱 和 Proxy 沙箱
- **资源预加载**：优化子应用加载体验
- **错误处理**：统一的异常捕获机制

## 三、主应用搭建

\`\`\`typescript
import { registerMicroApps, start } from 'qiankun';

registerMicroApps([
  {
    name: 'react-app',
    entry: '//localhost:3001',
    container: '#micro-app-container',
    activeRule: '/blog',
    props: { brand: 'zhiyun' },
  },
  {
    name: 'vue-app',
    entry: '//localhost:3002',
    container: '#micro-app-container',
    activeRule: '/demos',
  },
]);

start({ sandbox: { experimentalStyleIsolation: true } });
\`\`\`

## 四、子应用适配

子应用需要导出生命周期钩子，并配置打包工具以支持 UMD 格式输出。

\`\`\`javascript
// webpack 配置
module.exports = {
  output: {
    library: \`\${packageName}-[name]\`,
    libraryTarget: 'umd',
    globalObject: 'window',
  },
};
\`\`\`

## 五、常见问题与解决

1. **样式冲突**：使用 CSS Modules 或 BEM 命名规范
2. **公共依赖抽取**：通过 externals 排除 react/react-dom
3. **路由同步**：子应用路由与主应用路由的协调
4. **登录态共享**：通过 props 传递 token 或使用统一登录页

## 六、总结

微前端不是银弹，适合多团队协作的大型项目。对于小团队或个人项目，单体应用可能更加高效。
    `,
    coverImage: '/blog-assets/qiankun-cover.svg',
    category: 'frontend',
    tags: ['react', '微前端', 'qiankun'],
    author: 'ZhiYun',
    publishedAt: '2025-06-15',
    updatedAt: '2025-06-20',
    readingTime: 12,
    featured: true,
  },
  {
    slug: 'nextjs-15-server-components',
    title: 'Next.js 15 深度解析：Server Components 与 App Router 最佳实践',
    excerpt:
      'Next.js 15 带来了全新的 Server Components 架构、Partial Prerendering、以及更强大的缓存策略。本文深入探讨这些新特性，分享在实际项目中的应用经验。',
    content: `
## 一、Next.js 15 新特性概览

Next.js 15 是一次重大更新，带来了许多令人兴奋的特性：

- **Server Components 默认为服务器组件**
- **Partial Prerendering (PPR)**
- **新的缓存策略**：fetch 请求不再默认缓存
- **React 19 支持**：Actions、use() hook 等
- **Turbopack 稳定版**

## 二、Server Components vs Client Components

\`\`\`tsx
// 默认为 Server Component - 可以直接访问数据库
async function PostList() {
  const posts = await db.post.findMany({ take: 10 });
  return (
    <ul>
      {posts.map(post => (
        <li key={post.id}>{post.title}</li>
      ))}
    </ul>
  );
}
\`\`\`

\`\`\`tsx
// Client Component - 需要 'use client' 指令
'use client';
import { useState } from 'react';

function LikeButton() {
  const [liked, setLiked] = useState(false);
  return (
    <button onClick={() => setLiked(!liked)}>
      {liked ? '❤️' : '🤍'}
    </button>
  );
}
\`\`\`

## 三、数据获取策略

Next.js 15 提供了四种数据获取方式：

| 方式 | 适用场景 |
|------|----------|
| fetch (SSG) | 静态内容 |
| fetch (SSR) | 动态内容 |
| fetch (ISR) | 定期更新的内容 |
| Server Actions | 表单提交、数据变更 |

## 四、路由系统

App Router 使用基于文件系统的路由：

- \`page.tsx\` - 页面组件
- \`layout.tsx\` - 布局组件
- \`loading.tsx\` - 加载状态
- \`error.tsx\` - 错误边界
- \`route.ts\` - API 路由

## 五、总结

Next.js 15 的 Server Components 架构代表了 React 框架的未来方向。合理利用服务器组件可以显著减少客户端 JavaScript 体积，提升页面性能。
    `,
    coverImage: '/blog-assets/nextjs-cover.svg',
    category: 'frontend',
    tags: ['react', 'nextjs', 'typescript', '性能优化'],
    author: 'ZhiYun',
    publishedAt: '2025-05-20',
    readingTime: 15,
    featured: true,
  },
  {
    slug: 'fastapi-project-structure',
    title: 'FastAPI 项目架构实战：构建可维护的后端服务',
    excerpt:
      '从项目结构设计、依赖注入、中间件、异常处理到数据库集成，全面分享 FastAPI 项目的最佳实践与架构设计思路，帮助开发者构建健壮的后端服务。',
    content: `
## 一、项目结构设计

一个好的项目结构是项目可维护性的基础：

\`\`\`
backend/
├── app/
│   ├── api/           # API 路由
│   │   └── v1/
│   ├── core/          # 核心配置
│   ├── crud/          # CRUD 操作
│   ├── db/            # 数据库相关
│   ├── models/        # SQLAlchemy 模型
│   ├── schemas/       # Pydantic 模式
│   └── services/      # 业务逻辑
├── tests/
└── alembic/           # 数据库迁移
\`\`\`

## 二、依赖注入

FastAPI 的依赖注入系统非常强大：

\`\`\`python
from fastapi import Depends, FastAPI
from sqlalchemy.ext.asyncio import AsyncSession

app = FastAPI()

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with async_session() as session:
        yield session

@app.get("/users/me")
async def read_current_user(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return current_user
\`\`\`

## 三、统一响应格式

\`\`\`python
from pydantic import BaseModel
from typing import Generic, TypeVar

T = TypeVar('T')

class APIResponse(BaseModel, Generic[T]):
    code: int = 200
    message: str = "success"
    data: T | None = None

class PaginatedResponse(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
\`\`\`

## 四、异常处理

使用全局异常处理器统一处理各类异常，确保 API 返回一致的错误格式。

## 五、总结

FastAPI 凭借其优秀的类型系统和自动文档生成能力，已经成为 Python 后端开发的主流选择。
    `,
    coverImage: '/blog-assets/fastapi-cover.svg',
    category: 'backend',
    tags: ['python', 'fastapi', 'postgresql'],
    author: 'ZhiYun',
    publishedAt: '2025-04-10',
    readingTime: 10,
    featured: true,
  },
  {
    slug: 'docker-compose-fullstack-deploy',
    title: 'Docker Compose 全栈部署：Nginx + Next.js + FastAPI + PostgreSQL',
    excerpt:
      '使用 Docker Compose 编排全栈应用，涵盖 Nginx 反向代理配置、HTTPS 证书管理、日志收集、健康检查等生产环境部署要点。',
    content: `
## 一、全栈部署架构

\`\`\`
┌─────────────┐
│   Nginx     │  ← 反向代理 + 静态资源
├─────────────┤
│  Next.js    │  ← SSR 服务
├─────────────┤
│  FastAPI    │  ← API 服务
├─────────────┤
│ PostgreSQL  │  ← 数据库
├─────────────┤
│   Redis     │  ← 缓存
└─────────────┘
\`\`\`

## 二、Docker Compose 配置

完整的 docker-compose.yml 编排所有服务。

## 三、Nginx 配置

包括反向代理规则、Gzip 压缩、缓存策略、SSL 证书配置等。

## 四、健康检查

为每个服务配置健康检查，确保服务可用性。

## 五、日志管理

使用 Docker 日志驱动配合日志收集系统。

## 六、总结

Docker Compose 是中小型项目容器编排的最佳选择，配合良好的配置文件可以实现高效的生产环境部署。
    `,
    coverImage: '/blog-assets/docker-cover.svg',
    category: 'devops',
    tags: ['docker', 'nginx', 'ci-cd'],
    author: 'ZhiYun',
    publishedAt: '2025-03-25',
    readingTime: 8,
  },
  {
    slug: 'tailwind-css-v4-new-features',
    title: 'Tailwind CSS v4 全面解析：CSS-first 配置与性能优化',
    excerpt:
      'Tailwind CSS v4 带来了革命性的变化：CSS-first 配置、零配置启动、更快的构建速度。本文带你全面了解 v4 的新特性与迁移指南。',
    content: `
## 一、CSS-first 配置

Tailwind CSS v4 最大的变化是配置方式从 JS 迁移到 CSS：

\`\`\`css
@import "tailwindcss";

@theme {
  --color-primary: #2563eb;
  --font-sans: 'Inter', sans-serif;
}
\`\`\`

不再需要 tailwind.config.js，所有配置都在 CSS 中完成。

## 二、性能提升

v4 的构建速度显著提升，得益于：

- 全新的 Oxide 引擎（Rust 编写）
- 更智能的 JIT 编译
- 更好的缓存策略

## 三、迁移指南

从 v3 迁移到 v4 的详细步骤和注意事项。

## 四、新特性一览

- 内置 CSS 变量支持
- 更好的暗色模式支持
- 新的工具类

## 五、总结

Tailwind CSS v4 代表了 CSS 框架的未来方向，CSS-first 配置让开发者体验更加流畅。
    `,
    coverImage: '/blog-assets/tailwind-cover.svg',
    category: 'frontend',
    tags: ['css', 'tailwind', '工具推荐'],
    author: 'ZhiYun',
    publishedAt: '2025-03-01',
    readingTime: 6,
  },
  {
    slug: 'python-async-programming',
    title: 'Python 异步编程完全指南：从协程到 FastAPI 异步实践',
    excerpt:
      '深入理解 Python 的异步编程模型：asyncio 事件循环、async/await 语法、协程与任务、异步上下文管理器，以及在 FastAPI 中的实战应用。',
    content: `
## 一、为什么需要异步编程？

在 I/O 密集型应用中，传统同步代码会导致 CPU 大量时间浪费在等待上。异步编程通过事件循环机制，在等待 I/O 时切换到其他任务，大幅提升吞吐量。

## 二、asyncio 基础

\`\`\`python
import asyncio

async def fetch_data(url: str) -> dict:
    async with aiohttp.ClientSession() as session:
        async with session.get(url) as response:
            return await response.json()

async def main():
    urls = ["http://api.example.com/1", "http://api.example.com/2"]
    tasks = [fetch_data(url) for url in urls]
    results = await asyncio.gather(*tasks)
    return results

asyncio.run(main())
\`\`\`

## 三、协程与任务

理解协程、Future、Task 的区别与联系。

## 四、异步数据库操作

使用 SQLAlchemy 2.0 的异步支持进行数据库操作。

## 五、FastAPI 中的异步

FastAPI 原生支持异步，但需要注意异步函数中不要调用同步阻塞代码。

## 六、总结

异步编程虽然增加了代码复杂度，但在 I/O 密集型场景下带来的性能提升是非常显著的。
    `,
    coverImage: '/blog-assets/python-cover.svg',
    category: 'python',
    tags: ['python', 'fastapi', '性能优化'],
    author: 'ZhiYun',
    publishedAt: '2025-02-18',
    readingTime: 11,
  },
  {
    slug: 'react-state-management-2025',
    title: '2025 年 React 状态管理方案全景对比：Zustand vs Jotai vs Redux Toolkit',
    excerpt:
      '全面对比当前主流 React 状态管理库：Zustand、Jotai、Redux Toolkit、Valtio、XState，分析各自的适用场景、性能表现与开发体验。',
    content: `
## 一、状态管理方案分类

- **全局状态**：Redux Toolkit, Zustand
- **原子状态**：Jotai, Recoil
- **代理状态**：Valtio, MobX
- **状态机**：XState
- **服务端状态**：React Query, SWR

## 二、Zustand

小巧、简单、高性能，适合中小型项目：

\`\`\`typescript
import { create } from 'zustand';

interface BearStore {
  bears: number;
  increase: () => void;
}

const useBearStore = create<BearStore>((set) => ({
  bears: 0,
  increase: () => set((state) => ({ bears: state.bears + 1 })),
}));
\`\`\`

## 三、Jotai

原子化的状态管理，天然支持代码分割和按需渲染。

## 四、Redux Toolkit

Redux 的官方推荐工具集，适合大型团队协作项目。

## 五、选择建议

| 项目规模 | 推荐方案 |
|----------|----------|
| 小型 | Zustand / Jotai |
| 中型 | Zustand + React Query |
| 大型 | Redux Toolkit + RTK Query |

## 六、总结

没有银弹，选择与你项目规模和技术栈最匹配的状态管理方案。
    `,
    coverImage: '/blog-assets/react-state-cover.svg',
    category: 'frontend',
    tags: ['react', 'typescript', '工具推荐'],
    author: 'ZhiYun',
    publishedAt: '2025-01-20',
    readingTime: 9,
  },
  {
    slug: 'git-workflow-best-practices',
    title: 'Git 工作流最佳实践：从分支策略到 Commit 规范',
    excerpt:
      '团队协作中 Git 工作流的选择至关重要。本文详细介绍 Git Flow、GitHub Flow、Trunk-Based Development 的对比，以及 Conventional Commits 规范的实施。',
    content: `
## 一、常见 Git 工作流

### Git Flow
适合有明确发布周期的项目，分支结构清晰但较复杂。

### GitHub Flow
适合持续部署的项目，流程简单，以 main 分支为核心。

### Trunk-Based Development
适合成熟团队，强调小步提交、频繁集成。

## 二、Conventional Commits

规范化提交信息格式：

\`\`\`
feat: 新功能
fix: 修复 Bug
docs: 文档更新
style: 代码格式
refactor: 重构
test: 测试相关
chore: 构建/工具相关
\`\`\`

## 三、工具链集成

- **commitlint**: 校验提交信息
- **husky**: Git hooks 管理
- **lint-staged**: 提交前代码检查
- **commitizen**: 交互式提交

## 四、总结

选择适合团队的 Git 工作流，配合自动化工具确保规范落地。
    `,
    coverImage: '/blog-assets/git-cover.svg',
    category: 'devops',
    tags: ['git', 'ci-cd', '工具推荐'],
    author: 'ZhiYun',
    publishedAt: '2024-12-15',
    readingTime: 7,
  },
  {
    slug: 'css-animation-guide',
    title: 'CSS 动画与过渡效果完全指南：从入门到炫酷',
    excerpt:
      '系统学习 CSS 动画：transition、animation、keyframes、transform、will-change 等核心概念，并结合实际案例展示如何制作流畅的页面交互动效。',
    content: `
## 一、CSS Transition

最简单的动画方式，适合悬停、点击等简单交互：

\`\`\`css
.card {
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}
.card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.15);
}
\`\`\`

## 二、CSS Animation

使用 @keyframes 定义复杂动画序列：

\`\`\`css
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.hero-title {
  animation: fadeInUp 0.6s ease-out;
}
\`\`\`

## 三、性能优化

使用 transform 和 opacity 进行动画，避免触发 layout 和 paint。

## 四、常见动效案例

骨架屏动画、页面切换动画、加载动画等。

## 五、总结

恰到好处的动效能显著提升用户体验，但过度使用会适得其反。
    `,
    coverImage: '/blog-assets/css-animation-cover.svg',
    category: 'frontend',
    tags: ['css', '性能优化'],
    author: 'ZhiYun',
    publishedAt: '2024-11-10',
    readingTime: 8,
  },
  {
    slug: 'dev-tools-recommend-2025',
    title: '2025 年前端开发工具推荐：提升效率的利器',
    excerpt:
      '盘点 2025 年最值得使用的前端开发工具和 VS Code 插件，涵盖代码编辑、调试、性能分析、AI 辅助编程等各个方面。',
    content: `
## 一、VS Code 必备插件

- **GitHub Copilot / Claude Code** - AI 编程助手
- **ESLint / Prettier** - 代码规范
- **Error Lens** - 行内错误提示
- **Pretty TypeScript Errors** - 更好的 TS 错误信息
- **Tailwind CSS IntelliSense** - Tailwind 自动补全

## 二、浏览器工具

- **React DevTools** - React 组件调试
- **Vue DevTools** - Vue 组件调试
- **Lighthouse** - 性能审计

## 三、终端工具

- **Warp / iTerm2** - 现代终端
- **starship** - 跨平台终端提示符

## 四、设计协作

- **Figma** - UI 设计
- **Dev Mode** - 开发模式

## 五、总结

好工具让开发事半功倍，但工具再多也不如扎实的基础。
    `,
    coverImage: '/blog-assets/tools-cover.svg',
    category: 'frontend',
    tags: ['工具推荐', 'vscode'],
    author: 'ZhiYun',
    publishedAt: '2024-10-05',
    readingTime: 6,
  },
];

/**
 * 按 slug 获取文章
 */
export function getPostBySlug(slug: string): BlogPost | undefined {
  return posts.find((p) => p.slug === slug);
}

/**
 * 按分类获取文章列表
 */
export function getPostsByCategory(category: string): BlogPost[] {
  return posts.filter((p) => p.category === category);
}

/**
 * 按标签获取文章列表
 */
export function getPostsByTag(tag: string): BlogPost[] {
  return posts.filter((p) => p.tags.includes(tag));
}

/**
 * 获取推荐文章（排除当前文章）
 */
export function getRelatedPosts(currentSlug: string, limit = 3): BlogPost[] {
  const current = getPostBySlug(currentSlug);
  if (!current) return posts.slice(0, limit);
  return posts
    .filter((p) => p.slug !== currentSlug && (p.category === current.category || p.tags.some((t) => current.tags.includes(t))))
    .slice(0, limit);
}

/**
 * 按年份归档文章
 */
export function getArchiveByYear(): Record<string, BlogPost[]> {
  const archive: Record<string, BlogPost[]> = {};
  posts.forEach((post) => {
    const year = new Date(post.publishedAt).getFullYear().toString();
    if (!archive[year]) archive[year] = [];
    archive[year].push(post);
  });
  return archive;
}

/**
 * 获取分类中文名
 * 统一管理分类名称映射，避免模板中分散的硬编码
 */
export function getCategoryName(slug: string): string {
  const cat = categories.find(c => c.slug === slug);
  return cat?.name ?? slug;
}
