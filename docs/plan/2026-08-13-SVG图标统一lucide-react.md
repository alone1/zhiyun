# react-app SVG 图标统一为共享 Icon 组件（引入 lucide-react）

## Context

react-app 目前有 21 处内联 `<svg>`，其中 17 处是通用小图标（24x24 viewBox、stroke/fill currentColor），散落在 10 个文件中，存在多组重复定义（GitHub×2、Search×2、Chevron-left×3、Chevron-right×2、X×2），且没有安装任何图标库。新增组件时图标只能复制粘贴。

**方案（已与用户确认）**：引入 lucide-react，并包装成统一的 `ui/Icon` 组件（名字→组件映射表），保持"所有图标从一个 ui 组件导出"的目标；后续新增图标只需在注册表加一行。

**关键事实（已核实）**：
- lucide-react 已于 2026 年 6 月发布 **1.0，移除了所有品牌图标（含 Github）**；官方建议品牌 logo 改用 Simple Icons。最新版本 1.27.x，React 19 / Vite 兼容，ESM 具名导入 tree-shaking 正常。
- 本项目 16 个图标中 **15 个 lucide 1.x 都有**，只有 Github 需要自定义（见下）。
- 现有内联图标本身就是从 lucide/feather 抄来的几何（search、user、file 等结构一致），迁移后渲染基本像素级一致。
- 1.0 中部分图标已更名，用新规范名：`CircleAlert`（原 AlertCircle）、`CircleCheck`（原 CheckCircle）、`TriangleAlert`（原 AlertTriangle）。

**非目标**：3 处渐变封面插画（[PostPage.tsx:97](apps/react-app/src/pages/PostPage.tsx#L97)、[PostCard.tsx:21](apps/react-app/src/components/blog/PostCard.tsx#L21) 及 :113）保持内联不迁移——带 defs/linearGradient id 和 `<text>` 的整幅装饰图，无复用价值。

## Step 0 — 安装依赖

```bash
pnpm --filter @zhiyun/react-app add lucide-react
```

## Step 1 — 新建 `apps/react-app/src/components/ui/Icon.tsx`

遵循 ui 目录约定（仅具名导出、`interface IconProps`、无 default export），与 [Notification.tsx](apps/react-app/src/components/ui/Notification.tsx) 并列。

```tsx
import {
  Search, LogOut, User, Menu, X, ChevronLeft, ChevronRight, ChevronUp,
  Sun, Moon, File, CircleAlert, CircleCheck, TriangleAlert, Info,
} from 'lucide-react';

export interface IconProps {
  name: IconName;
  /** 透传给 svg 的类（尺寸/颜色/定位），默认 h-4 w-4 */
  className?: string;
  /** 描边宽度，默认走 lucide 默认值 2 */
  strokeWidth?: number;
}

interface IconComponentProps {
  className?: string;
  strokeWidth?: number;
}

/** lucide 1.0 已移除品牌图标，Github 用现有 path 自定义（fill=currentColor，忽略 strokeWidth） */
function GithubIcon({ className }: IconComponentProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
    </svg>
  );
}

/** 图标注册表：后续新增图标只需在这里加一行 */
const ICONS = {
  github: GithubIcon,        // 自定义（lucide 1.0 无品牌图标）
  search: Search,
  'log-out': LogOut,
  user: User,
  menu: Menu,
  x: X,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  sun: Sun,
  moon: Moon,
  file: File,                // 空状态图标，lucide File 与现有几何一致（描边 1.5 在调用点传）
  'alert-circle': CircleAlert,     // Notification error
  'check-circle': CircleCheck,     // Notification success
  'alert-triangle': TriangleAlert, // Notification warning
  info: Info,                      // Notification info
} as const satisfies Record<string, React.ComponentType<IconComponentProps>>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, className = 'h-4 w-4', strokeWidth }: IconProps) {
  const Cmp = ICONS[name];
  return <Cmp className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
```

要点：
- 颜色/尺寸继续由父级 Tailwind 类经 currentColor 控制（lucide 图标默认 `width/height=24` 属性，CSS 的 w-*/h-* 类会覆盖，与现有用法一致）。
- lucide 默认 strokeWidth=2、round cap/join、viewBox 24、stroke currentColor——与现有图标体系一致。
- `strokeWidth` 不传时是 `undefined`，lucide 回落默认 2，与现网图标一致。

## Step 2 — 迁移 10 个消费方（按现有相对路径导入 `../ui/Icon` / `../components/ui/Icon`）

每个调用点：删掉内联 `<svg>`，换成 `<Icon name="..." className="<原有尺寸/颜色/定位类>" />`，父元素 Tailwind 类一律不动。

1. **BlogHeader.tsx** — 5 处：`SOCIAL_LINKS`（:17）改为 `{ name: string; href: string; icon: IconName }[]` 存 `icon: 'github'` 字符串，:92 渲染 `<Icon name={link.icon} className="w-5 h-5" />`；搜索 :102→`search`；登出 :132→`log-out`；用户 :155→`user`；移动端 :177-199→`<Icon name={mobileMenuOpen ? 'x' : 'menu'} className="w-5 h-5" />`
2. **BlogFooter.tsx** — `SOCIAL_LINKS` 同样改法（href 各自保留不动，只换图标）
3. **Sidebar.tsx** — :28→`<Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-(--color-muted)" />`（定位类挪进 Icon 的 className）
4. **Pagination.tsx** — 4 处 chevron 全部换成同 className 的 `<Icon name="chevron-left|right" className="w-4 h-4" />`；disabled 的变暗仍由父 `<span>` 的 `text-(--color-border)` 经 currentColor 生效，无需区别处理
5. **ThemeToggle.tsx** — :49-85 → `{isDark ? <Icon name="sun" className="w-5 h-5" /> : <Icon name="moon" className="w-5 h-5" />}`（保持现语义：暗色下显示太阳）
6. **BackToTop.tsx** — :30→`<Icon name="chevron-up" strokeWidth={2.5} className="w-4 h-4" />`（保留 2.5）
7. **AuthModal.tsx** — :340→`<Icon name="x" className="w-5 h-5" />`
8. **Notification.tsx** — `VARIANT_STYLES`（:57）改型为 `Record<NotificationVariant, { icon: IconName; iconClass: string }>`，4 个 JSX 块换成 `'alert-circle' | 'check-circle' | 'alert-triangle' | 'info'` 字符串；:129-139 的包裹 `<svg>` 换成 `<Icon name={VARIANT_STYLES[variant].icon} strokeWidth={1} className={`shrink-0 ${VARIANT_STYLES[variant].iconClass}`} />`。**注意：现有包裹 svg 未设 strokeWidth（SVG 默认 1），必须显式传 `strokeWidth={1}` 保持当前细描边渲染不变**（若想要与其他图标一致的粗描边可去掉该 prop，但与本次重构无关）。其余 zustand store / Tooltip / Portal 结构不动；顺带消除了该文件里 `React.ReactNode` 的 UMD 全局类型引用
9. **ArchivePage.tsx** — :108→`<Icon name="chevron-left" className="w-4 h-4" />`
10. **BlogListPage.tsx** — :122→`<Icon name="file" strokeWidth={1.5} className="w-16 h-16 mx-auto text-(--color-border) mb-4" />`（保留 1.5 与现有类）

## 边界情况

- 描边宽度差异全部由调用点 `strokeWidth` prop 覆盖（2.5、1.5、1 各一处）
- `name={cond ? a : b}` 三元在 strict 模式下对 `IconName` 字面量联合类型通过
- GitHub 图标 header/footer 两处 href 不同（alone1 / 根地址），只换图标不动链接
- lucide 1.x 命名：必须用 `CircleAlert`/`CircleCheck`/`TriangleAlert` 规范名（旧名 AlertCircle 等可能已移除），typecheck 会兜底
- tree-shaking：ESM 具名导入 + Vite 生产构建只打包用到的 15 个图标

## Verification

自动化（monorepo，pnpm）：
- `pnpm --filter @zhiyun/react-app typecheck`（tsc --noEmit）— 验证 lucide 1.x 导出名、IconName 拼写与映射表类型
- `pnpm lint` + `pnpm build:react`

手动（`pnpm dev:react`，Vite 3001 端口）逐项比对原渲染：
- /blog：header 的 GitHub/搜索/主题/用户图标、footer GitHub、分页第一页左 chevron 置灰（`text-(--color-border)`）、滚动 400px 后 BackToTop（2.5 描边）、侧栏搜索图标
- 空状态：无结果的分类/标签筛选 → w-16 file 图标（1.5 描边）
- 登录弹窗关闭 X、四种通知变体（红/主色/琥珀/灰）图标与颜色、细描边（1）
- 暗色模式：所有图标随 currentColor 反色，GitHub 填充图标正常
- 移动端视口：汉堡菜单 ↔ X 切换
