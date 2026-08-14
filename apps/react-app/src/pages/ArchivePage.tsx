/**
 * 文章归档页
 *
 * 数据来自独立的 /blog/archive 接口（后端已按年降序、年内时间倒序排列），
 * 不再依赖 meta 接口，归档数据按需请求。
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { notifyError } from '../components/ui/Notification';
import { fetchBlogArchive } from '../api/blog';
import type { BlogArchiveYear } from '../types/blog';

export default function ArchivePage() {
  const [archive, setArchive] = useState<BlogArchiveYear[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    document.title = '文章归档 | 智云博客';
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    fetchBlogArchive()
      .then((data) => {
        if (!cancelled) setArchive(data);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const message = e instanceof Error ? e.message : '加载失败';
        setError(message);
        notifyError(message);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-20 text-center">
        <Icon
          name="alert-circle"
          strokeWidth={1.5}
          className="w-16 h-16 mx-auto text-(--color-border) mb-4"
        />
        <h1 className="text-3xl font-bold text-(--color-text) mb-4">加载失败</h1>
        <p className="text-(--color-muted) mb-8">{error}</p>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className="inline-block px-6 py-3 rounded-lg bg-(--color-primary) text-white hover:bg-(--color-primary-dark) transition-colors"
        >
          重试
        </button>
      </div>
    );
  }

  const years = archive ?? [];
  // 文章总数由归档数据求和得出（遵守可见性规则，与后端 meta 统计一致）
  const totalPosts = years.reduce((sum, year) => sum + year.posts.length, 0);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-12">
      {/* 头部 */}
      <section className="text-center mb-16">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-(--color-text)">
          文章归档
        </h1>
        <p className="mt-3 text-(--color-muted)">
          共 {totalPosts} 篇文章，{years.length} 个年份
        </p>
      </section>

      {/* 加载骨架屏 */}
      {!archive && (
        <div className="space-y-8 animate-pulse">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 bg-gray-100 dark:bg-gray-800 rounded-xl" />
          ))}
        </div>
      )}

      {/* 时间线 */}
      <div className="relative">
        {/* 竖线 */}
        <div className="absolute left-4.75 top-0 bottom-0 w-px bg-(--color-border)" />

        <div className="space-y-12">
          {years.map((yearData) => (
            <section key={yearData.year} className="relative">
              {/* 年份标识 */}
              <div className="flex items-center gap-4 mb-6">
                <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-(--color-primary) text-white text-sm font-bold shadow-md">
                  <span className="text-xs">{yearData.year.slice(2)}</span>
                </div>
                <h2 className="text-2xl font-bold text-(--color-text)">{yearData.year}</h2>
                <span className="text-sm text-(--color-muted)">{yearData.posts.length} 篇</span>
              </div>

              {/* 文章列表（后端已按发布时间倒序） */}
              <div className="ml-14 space-y-4">
                {yearData.posts.map((post) => {
                  const date = new Date(post.publishedAt);
                  return (
                    <Link
                      key={post.slug}
                      to={`/blog/${post.slug}`}
                      className="group block rounded-xl border border-(--color-border) bg-(--color-bg) p-4 hover:border-(--color-primary)/30 hover:shadow-sm transition-all"
                    >
                      <div className="flex items-start gap-4">
                        {/* 日期 */}
                        <time
                          dateTime={post.publishedAt}
                          className="shrink-0 w-16 text-center pt-0.5"
                        >
                          <span className="block text-lg font-bold text-(--color-primary) leading-none">
                            {date.getDate()}
                          </span>
                          <span className="block text-xs text-(--color-muted) mt-1">
                            {date.toLocaleDateString('zh-CN', { month: 'short' })}
                          </span>
                        </time>

                        {/* 内容 */}
                        <div className="flex-1 min-w-0">
                          <h3 className="text-base font-medium text-(--color-text) group-hover:text-(--color-primary) transition-colors line-clamp-1">
                            {post.title}
                          </h3>
                          <p className="text-sm text-(--color-muted) mt-1 line-clamp-1">
                            {post.excerpt}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="px-2 py-0.5 rounded-md text-xs bg-(--color-primary)/10 text-(--color-primary)">
                              {post.categoryName ?? post.category}
                            </span>
                            {post.tags.slice(0, 2).map((tag) => (
                              <span key={tag} className="text-xs text-(--color-muted)">
                                #{tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* 底部 */}
      <div className="mt-16 text-center">
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-sm text-(--color-primary) hover:underline"
        >
          <Icon name="chevron-left" className="w-4 h-4" />
          返回博客首页
        </Link>
      </div>

      <div className="h-16" />
    </div>
  );
}
