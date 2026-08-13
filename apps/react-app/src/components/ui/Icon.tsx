import type { ComponentType } from 'react';
import {
  Search,
  LogOut,
  User,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Sun,
  Moon,
  File,
  CircleAlert,
  CircleCheck,
  TriangleAlert,
  Info,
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

/**
 * 统一图标组件：所有图标的唯一出口
 *
 * 颜色/尺寸由父级 Tailwind 类通过 currentColor 控制。
 * 后续新增图标只需在 ICONS 注册表里加一行（lucide 图标或自定义组件）。
 */
const ICONS = {
  github: GithubIcon, // 自定义（lucide 1.0 无品牌图标）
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
  file: File, // 空状态图标
  'alert-circle': CircleAlert, // Notification error
  'check-circle': CircleCheck, // Notification success
  'alert-triangle': TriangleAlert, // Notification warning
  info: Info, // Notification info
} as const satisfies Record<string, ComponentType<IconComponentProps>>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, className = 'h-4 w-4', strokeWidth }: IconProps) {
  const Cmp = ICONS[name];
  return <Cmp className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
