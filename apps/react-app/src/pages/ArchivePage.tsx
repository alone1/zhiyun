/**
 * 文章归档页
 */
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getArchiveByYear, posts, getCategoryName } from '../data/posts';

export default function ArchivePage() {
  const archive = getArchiveByYear();
  const years = Object.keys(archive).sort((a, b) => Number(b) - Number(a));

  useEffect(() => {
    document.title = '文章归档 | 智云博客';
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-12">
      {/* 头部 */}
      <section className="text-center mb-16">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-(--color-text)">
          文章归档
        </h1>
        <p className="mt-3 text-(--color-muted)">
          共 {posts.length} 篇文章，{years.length} 个年份
        </p>
      </section>

      {/* 时间线 */}
      <div className="relative">
        {/* 竖线 */}
        <div className="absolute left-4.75 top-0 bottom-0 w-px bg-(--color-border)" />

        <div className="space-y-12">
          {years.map((year) => (
            <section key={year} className="relative">
              {/* 年份标识 */}
              <div className="flex items-center gap-4 mb-6">
                <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-(--color-primary) text-white text-sm font-bold shadow-md">
                  <span className="text-xs">{year.slice(2)}</span>
                </div>
                <h2 className="text-2xl font-bold text-(--color-text)">{year}</h2>
                <span className="text-sm text-(--color-muted)">{archive[year].length} 篇</span>
              </div>

              {/* 文章列表 */}
              <div className="ml-14 space-y-4">
                {archive[year]
                  .sort(
                    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
                  )
                  .map((post) => {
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
                                {getCategoryName(post.category)}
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
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          返回博客首页
        </Link>
      </div>

      <div className="h-16" />
    </div>
  );
}
