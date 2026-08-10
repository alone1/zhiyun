import { Link } from 'react-router-dom';

/**
 * 博客页脚
 */
const FOOTER_LINKS = [
  {
    title: '导航',
    links: [
      { label: '博客首页', href: '/blog' },
      { label: '文章归档', href: '/blog/archive' },
      { label: '项目展示', href: '/projects' },
      { label: '关于我', href: '/about' },
    ],
  },
  {
    title: '分类',
    links: [
      { label: '前端开发', href: '/blog?category=frontend' },
      { label: '后端开发', href: '/blog?category=backend' },
      { label: 'DevOps', href: '/blog?category=devops' },
      { label: 'Python', href: '/blog?category=python' },
    ],
  },
  {
    title: '友情链接',
    links: [
      { label: 'Next.js', href: 'https://nextjs.org' },
      { label: 'React', href: 'https://react.dev' },
      { label: 'Tailwind CSS', href: 'https://tailwindcss.com' },
      { label: 'FastAPI', href: 'https://fastapi.tiangolo.com' },
    ],
  },
];

const SOCIAL_LINKS = [
  {
    name: 'GitHub',
    href: 'https://github.com',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
      </svg>
    ),
  },
];

/**
 * 判断链接是否为外部链接（http/https 开头）
 */
function isExternal(href: string): boolean {
  return /^https?:\/\//.test(href);
}

export default function BlogFooter() {
  return (
    <footer className="mt-20 border-t border-(--color-border) bg-gray-50/50 dark:bg-gray-900/50">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* 链接区 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-12">
          {FOOTER_LINKS.map((section) => (
            <div key={section.title}>
              <h4 className="text-sm font-semibold text-(--color-text) mb-4">{section.title}</h4>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.label}>
                    {isExternal(link.href) ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-(--color-muted) hover:text-(--color-primary) transition-colors"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        to={link.href}
                        className="text-sm text-(--color-muted) hover:text-(--color-primary) transition-colors"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* 关注区 */}
          <div>
            <h4 className="text-sm font-semibold text-(--color-text) mb-4">关注我</h4>
            <div className="flex gap-3 mb-4">
              {SOCIAL_LINKS.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-(--color-border) text-(--color-muted) hover:text-(--color-primary) hover:border-(--color-primary) transition-colors"
                  title={link.name}
                >
                  {link.icon}
                </a>
              ))}
            </div>
            <p className="text-xs text-(--color-muted) leading-relaxed">
              分享全栈开发经验，<br />
              记录技术成长历程。
            </p>
          </div>
        </div>

        {/* 版权区 */}
        <div className="flex flex-col sm:flex-row items-center justify-between py-6 border-t border-(--color-border) text-xs text-(--color-muted) gap-2">
          <p>© {new Date().getFullYear()} 智云 ZhiYun. All rights reserved.</p>
          <div className="flex gap-4">
            <Link to="/blog" className="hover:text-(--color-primary) transition-colors">
              博客
            </Link>
            <a href="/about" className="hover:text-(--color-primary) transition-colors">
              关于
            </a>
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="hover:text-(--color-primary) transition-colors"
            >
              返回顶部 ↑
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
