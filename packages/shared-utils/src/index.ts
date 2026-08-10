// ---- 日期工具 ----
export function formatDate(date: string | Date, locale = 'zh-CN'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function timeAgo(date: string | Date, locale = 'zh-CN'): string {
  const now = Date.now();
  const d = typeof date === 'string' ? new Date(date) : date;
  const diff = now - d.getTime();

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  if (hours < 24) return `${hours} 小时前`;
  if (days < 30) return `${days} 天前`;
  return formatDate(date, locale);
}

// ---- 字符串工具 ----
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '…';
}

// ---- 权限工具 ----
import type { Role } from '@zhiyun/shared-types';

/**
 * 角色权限映射表（前端快速检查，后端为权威来源）
 */
export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  admin: [
    'blog:read', 'blog:read:draft', 'blog:create', 'blog:update:any', 'blog:delete', 'blog:publish',
    'project:read', 'project:create', 'project:update', 'project:delete',
    'user:read', 'user:create', 'user:update:role', 'user:delete',
    'system:config', 'system:log',
    'ai:chat', 'ai:agent:manage',
  ],
  editor: [
    'blog:read', 'blog:read:draft', 'blog:create', 'blog:update:own', 'blog:publish',
    'project:read', 'project:create', 'project:update',
    'ai:chat',
  ],
  viewer: [
    'blog:read',
    'project:read',
    'ai:chat',
  ],
};

/**
 * 检查角色是否拥有指定权限
 */
export function hasPermission(role: Role, permission: string): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

// ---- 常量 ----
export const APP_NAME = '智云 ZhiYun';
export const APP_DESCRIPTION = '全栈工程师个人作品集与技术博客';

export const ROUTES = {
  HOME: '/',
  ABOUT: '/about',
  BLOG: '/blog',
  PROJECTS: '/projects',
  PORTFOLIO: '/portfolio',
  DEMOS: '/demos',
  DATAVIZ: '/dataviz',
  CREATIVE: '/creative',
  PLAYGROUND: '/playground',
  ADMIN: '/admin',
  LOGIN: '/login',
  REGISTER: '/register',
} as const;
