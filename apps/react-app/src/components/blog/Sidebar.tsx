import { Link } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import type { BlogMeta } from '../../types/blog';

/**
 * 博客侧边栏组件（展示组件，数据由父级传入的 meta 驱动）
 *
 * 分类/标签的名称、颜色与实时计数均来自后端元信息接口；
 * meta 为空时渲染骨架屏。
 */
export default function Sidebar({ meta }: { meta: BlogMeta | null }) {
  // meta 未加载：骨架屏
  if (!meta) {
    return (
      <aside className="space-y-8">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-(--color-border) p-5 animate-pulse"
          >
            <div className="h-4 w-20 bg-gray-200 dark:bg-gray-700 rounded mb-4" />
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, j) => (
                <div key={j} className="h-8 bg-gray-100 dark:bg-gray-800 rounded" />
              ))}
            </div>
          </div>
        ))}
      </aside>
    );
  }

  const sortedTags = meta.tags; // 后端已按计数倒序返回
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
          <Icon
            name="search"
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-(--color-muted)"
          />
        </div>
      </div>

      {/* 分类 */}
      <div className="sidebar-widget rounded-xl border border-(--color-border) p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-(--color-muted) mb-4">
          文章分类
        </h3>
        <ul className="space-y-1">
          {meta.categories.map((cat) => (
            <li key={cat.slug}>
              <Link
                to={`/blog?category=${cat.slug}`}
                className="flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors hover:bg-gray-50 dark:hover:bg-gray-800 group"
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color ?? 'var(--color-border)' }}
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
                className={`px-3 py-1 rounded-lg text-(--color-muted) bg-gray-100 dark:bg-gray-800 hover:text-(--color-primary) hover:bg-(--color-primary)/10 transition-all ${
                  tag.count === 0 ? 'opacity-40' : ''
                }`}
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
          {meta.recentPosts.map((post) => (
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
