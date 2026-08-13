import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import ThemeToggle from './ThemeToggle';
import AuthModal from './AuthModal';
import { useAuthStore } from '../../stores/authStore';

/**
 * 博客顶部导航栏
 */
const NAV_ITEMS = [
  { href: '/blog', label: '首页' },
  { href: '/blog/archive', label: '归档' },
  { href: '/projects', label: '项目', external: true },
  { href: '/about', label: '关于', external: true },
];

const SOCIAL_LINKS = [
  {
    name: 'GitHub',
    href: 'https://github.com/alone1',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
      </svg>
    ),
  },
];

export default function BlogHeader() {
  const { pathname } = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const userName = useAuthStore((s) => s.userName);
  const authStatus = useAuthStore((s) => s.status);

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
                {link.icon}
              </a>
            ))}

            {/* 搜索按钮 */}
            <button
              className="p-2 rounded-lg text-(--color-muted) hover:text-(--color-text) transition-colors"
              aria-label="搜索"
              title="搜索"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>

            {/* 主题切换 */}
            <ThemeToggle />

            {/* 登录态：用户名 + 登出；未登录：登录按钮 */}
            {authStatus === 'authenticated' && userName ? (
              <div className="flex items-center gap-1">
                <span className="hidden sm:inline text-sm font-medium text-(--color-text)">
                  {userName}
                </span>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-(--color-muted) hover:text-(--color-text) transition-colors"
                  aria-label="登出"
                  title="登出"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-5 h-5"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="p-2 rounded-lg text-(--color-muted) hover:text-(--color-text) transition-colors"
                aria-label="登录"
                title="登录"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-5 h-5"
                >
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </button>
            )}

            {/* 移动端菜单按钮 */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-(--color-muted) hover:text-(--color-text) transition-colors"
              aria-label="菜单"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5"
              >
                {mobileMenuOpen ? (
                  <>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </>
                ) : (
                  <>
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="18" x2="21" y2="18" />
                  </>
                )}
              </svg>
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
