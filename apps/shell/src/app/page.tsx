/**
 * 首页 - SSG + ISR
 * 个人介绍 + 精选项目 + 最新博客
 */
export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-8">
      <h1 className="text-4xl font-bold tracking-tight">智云 ZhiYun</h1>
      <p className="mt-4 text-lg text-[var(--color-muted)]">
        全栈工程师 · 个人作品集 · 技术博客
      </p>
      <div className="mt-8 flex gap-4">
        <a
          href="/projects"
          className="rounded-lg bg-[var(--color-primary)] px-6 py-3 text-white transition-colors hover:bg-[var(--color-primary-dark)]"
        >
          查看项目
        </a>
        <a
          href="/blog"
          className="rounded-lg border border-[var(--color-border)] px-6 py-3 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          阅读博客
        </a>
      </div>
    </div>
  );
}
