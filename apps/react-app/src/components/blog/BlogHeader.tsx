import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import ThemeToggle from './ThemeToggle';
import AuthModal from './AuthModal';
import { useAuthStore, useHasPermission } from '../../stores/authStore';
import { Icon, type IconName } from '../ui/Icon';

/**
 * 博客顶部导航栏
 * 登录态显示 RBAC 角色标签（角色名来自 me.role_name，数据库驱动）；
 * editor/admin（有 blog:create）显示"管理后台"入口。
 */
const ADMIN_URL = import.meta.env.VITE_ADMIN_URL ?? 'http://localhost:3002';
const NAV_ITEMS = [
  { href: '/blog', label: '首页' },
  { href: '/blog/archive', label: '归档' },
  { href: '/projects', label: '项目', external: true },
  { href: '/about', label: '关于', external: true },
];

const SOCIAL_LINKS: { name: string; href: string; icon: IconName }[] = [
  {
    name: 'GitHub',
    href: 'https://github.com/alone1',
    icon: 'github',
  },
];

export default function BlogHeader() {
  const { pathname } = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const userName = useAuthStore((s) => s.user?.user_name ?? null);
  const user = useAuthStore((s) => s.user);
  const authStatus = useAuthStore((s) => s.status);
  const canManage = useHasPermission('blog:create');

  const handleLogout = () => {
    void useAuthStore.getState().logout();
  };

  return (
    <>
      <header className="blog-header sticky top-0 z-50 border-b border-(--color-border) bg-(--color-bg)/95 backdrop-blur supports-backdrop-blur:bg-(--color-bg)/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link
            to="/blog"
            className="flex items-center gap-2 text-xl font-bold tracking-tight hover:opacity-80 transition-opacity"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-(--color-primary) text-white text-sm font-bold">
              Z
            </span>
            <span className="hidden sm:inline">智云博客</span>
          </Link>

          {/* 桌面导航 */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = item.external
                ? false
                : pathname === item.href ||
                  (item.href !== '/blog' && pathname.startsWith(item.href));
              const linkClass = `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-(--color-primary)/10 text-(--color-primary)'
                  : 'text-(--color-muted) hover:text-(--color-text) hover:bg-gray-100 dark:hover:bg-gray-800'
              }`;

              return item.external ? (
                <a key={item.href} href={item.href} className={linkClass}>
                  {item.label}
                </a>
              ) : (
                <Link key={item.href} to={item.href} className={linkClass}>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* 右侧操作 */}
          <div className="flex items-center gap-2">
            {/* 社交链接 */}
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.name}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg text-(--color-muted) hover:text-(--color-text) transition-colors"
                title={link.name}
              >
                <Icon name={link.icon} className="w-5 h-5" />
              </a>
            ))}

            {/* 搜索按钮 */}
            <button
              className="p-2 rounded-lg text-(--color-muted) hover:text-(--color-text) transition-colors"
              aria-label="搜索"
              title="搜索"
            >
              <Icon name="search" className="w-5 h-5" />
            </button>

            {/* 主题切换 */}
            <ThemeToggle />

            {/* 登录态：管理后台入口 + 用户名 + 角色标签 + 登出；未登录：登录按钮 */}
            {authStatus === 'authenticated' && userName ? (
              <div className="flex items-center gap-2">
                {canManage && (
                  <a
                    href={ADMIN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 rounded-lg text-sm text-(--color-primary) hover:bg-(--color-primary)/10 transition-colors"
                    title="进入管理后台"
                  >
                    管理后台
                  </a>
                )}
                <span className="hidden sm:inline text-sm font-medium text-(--color-text)">
                  {userName}
                </span>
                {user?.role && (
                  <span className="rounded bg-(--color-primary)/10 px-1.5 py-0.5 text-xs text-(--color-primary)">
                    {user.role_name || user.role}
                  </span>
                )}
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-(--color-muted) hover:text-(--color-text) transition-colors"
                  aria-label="登出"
                  title="登出"
                >
                  <Icon name="log-out" className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="p-2 rounded-lg text-(--color-muted) hover:text-(--color-text) transition-colors"
                aria-label="登录"
                title="登录"
              >
                <Icon name="user" className="w-5 h-5" />
              </button>
            )}

            {/* 移动端菜单按钮 */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-(--color-muted) hover:text-(--color-text) transition-colors"
              aria-label="菜单"
            >
              <Icon name={mobileMenuOpen ? 'x' : 'menu'} className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 移动端菜单 */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-(--color-border) bg-(--color-bg)">
            <nav className="flex flex-col p-4 gap-1">
              {NAV_ITEMS.map((item) => {
                const isActive = item.external
                  ? false
                  : pathname === item.href ||
                    (item.href !== '/blog' && pathname.startsWith(item.href));
                const linkClass = `px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-(--color-primary)/10 text-(--color-primary)'
                    : 'text-(--color-muted) hover:text-(--color-text)'
                }`;

                return item.external ? (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={linkClass}
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={linkClass}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* 登录/注册弹窗 — Portal 渲染到 body，不受 header sticky 影响 */}
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </>
  );
}
