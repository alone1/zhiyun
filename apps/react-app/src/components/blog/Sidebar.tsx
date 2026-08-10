import { Link } from 'react-router-dom';
import { categories, tags, posts } from '../../data/posts';

/**
 * 博客侧边栏组件
 */
export default function Sidebar() {
  const recentPosts = [...posts]
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, 5);

  const sortedTags = [...tags].sort((a, b) => b.count - a.count);
  const maxCount = sortedTags[0]?.count ?? 1;

  return (
    <aside className="space-y-8">
      {/* 搜索 */}
      <div className="sidebar-widget rounded-xl border border-(--color-border) p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-(--color-muted) mb-4">
          搜索文章
        </h3>
        <div className="relative">
          <input
            type="text"
            placeholder="输入关键词搜索..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-(--color-border) bg-(--color-bg) text-sm text-(--color-text) placeholder:text-(--color-muted) focus:outline-none focus:ring-2 focus:ring-(--color-primary)/30 focus:border-(--color-primary) transition-all"
          />
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-(--color-muted)"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>
      </div>

      {/* 分类 */}
      <div className="sidebar-widget rounded-xl border border-(--color-border) p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-(--color-muted) mb-4">
          文章分类
        </h3>
        <ul className="space-y-1">
          {categories.map((cat) => (
            <li key={cat.slug}>
              <Link
                to={`/blog?category=${cat.slug}`}
                className="flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors hover:bg-gray-50 dark:hover:bg-gray-800 group"
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-(--color-text) group-hover:text-(--color-primary) transition-colors">
                    {cat.name}
                  </span>
                </span>
                <span className="text-xs text-(--color-muted) bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full">
                  {cat.count}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* 标签云 */}
      <div className="sidebar-widget rounded-xl border border-(--color-border) p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-(--color-muted) mb-4">
          标签云
        </h3>
        <div className="flex flex-wrap gap-2">
          {sortedTags.map((tag) => {
            const size = 0.75 + (tag.count / maxCount) * 0.5;
            return (
              <Link
                key={tag.slug}
                to={`/blog?tag=${tag.slug}`}
                className="px-3 py-1 rounded-lg text-(--color-muted) bg-gray-100 dark:bg-gray-800 hover:text-(--color-primary) hover:bg-(--color-primary)/10 transition-all"
                style={{ fontSize: `${size}rem` }}
              >
                {tag.name}
              </Link>
            );
          })}
        </div>
      </div>

      {/* 最新文章 */}
      <div className="sidebar-widget rounded-xl border border-(--color-border) p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-(--color-muted) mb-4">
          最新文章
        </h3>
        <ul className="space-y-3">
          {recentPosts.map((post) => (
            <li key={post.slug}>
              <Link to={`/blog/${post.slug}`} className="group flex gap-3">
                <div className="shrink-0 w-16 h-12 rounded-lg bg-(--color-primary)/50 from-(--color-primary)/10 to-(--color-primary)/5 flex items-center justify-center overflow-hidden">
                  <span className="text-sm font-light text-white overflow-hidden text-ellipsis whitespace-nowrap px-1">
                    {post.tags[0]?.toUpperCase() || 'T'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium leading-snug line-clamp-2 group-hover:text-(--color-primary) transition-colors">
                    {post.title}
                  </h4>
                  <span className="text-xs text-(--color-muted) mt-1 block">
                    {new Date(post.publishedAt).toLocaleDateString('zh-CN', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
