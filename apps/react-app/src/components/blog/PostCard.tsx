import { Link } from 'react-router-dom';
import type { BlogPost } from '../../types/blog';

/**
 * 博客文章卡片组件
 */
export default function PostCard({ post }: { post: BlogPost }) {
  const formattedDate = new Date(post.publishedAt).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <article className="post-card group bg-(--color-bg) rounded-xl border border-(--color-border) overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
      {/* 封面图 */}
      <Link to={`/blog/${post.slug}`} className="block overflow-hidden">
        <div className="post-card-image relative aspect-video bg-linear-to-br from-(--color-primary)/10 to-(--color-primary)/5 flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0 flex items-center justify-center">
            <svg
              viewBox="0 0 400 225"
              className="w-full h-full"
              preserveAspectRatio="xMidYMid slice"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect width="400" height="225" rx="0" fill="url(#grad)" />
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="400" y2="225">
                  <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.15" />
                  <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0.05" />
                </linearGradient>
              </defs>
              <text
                x="200"
                y="120"
                textAnchor="middle"
                fill="var(--color-primary)"
                fillOpacity="0.3"
                fontSize="48"
                fontWeight="bold"
              >
                BLOG
              </text>
            </svg>
          </div>

          {/* 分类标签 */}
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-medium bg-(--color-primary) text-white shadow-sm">
            {post.categoryName ?? post.category}
          </span>

          {(post.featured || post.visibility === 'private') && (
            <span className="absolute top-3 right-3 flex gap-1">
              {post.featured && (
                <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-400 text-yellow-900">
                  精选
                </span>
              )}
              {post.visibility === 'private' && (
                <span className="px-2 py-1 rounded text-xs font-medium bg-gray-600 text-white">
                  私密
                </span>
              )}
            </span>
          )}
        </div>
      </Link>

      {/* 内容区 */}
      <div className="p-5">
        <div className="flex items-center gap-3 text-xs text-(--color-muted) mb-3">
          <time dateTime={post.publishedAt}>{formattedDate}</time>
          <span className="inline-block w-1 h-1 rounded-full bg-(--color-muted)" />
          <span>{post.readingTime} 分钟阅读</span>
        </div>

        <h2 className="text-lg font-semibold leading-snug mb-2 group-hover:text-(--color-primary) transition-colors line-clamp-2">
          <Link to={`/blog/${post.slug}`}>{post.title}</Link>
        </h2>

        <p className="text-sm text-(--color-muted) leading-relaxed mb-4 line-clamp-2">
          {post.excerpt}
        </p>

        {/* 标签 */}
        <div className="flex flex-wrap gap-1.5">
          {post.tags.slice(0, 3).map((tag) => (
            <Link
              key={tag}
              to={`/blog?tag=${tag}`}
              className="px-2 py-0.5 rounded-md text-xs bg-gray-100 dark:bg-gray-800 text-(--color-muted) hover:text-(--color-primary) hover:bg-(--color-primary)/10 transition-colors"
            >
              #{tag}
            </Link>
          ))}
          {post.tags.length > 3 && (
            <span className="text-xs text-(--color-muted)">+{post.tags.length - 3}</span>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * 精选文章大卡片
 */
export function FeaturedPostCard({ post }: { post: BlogPost }) {
  const formattedDate = new Date(post.publishedAt).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <article className="featured-post-card group relative bg-(--color-bg) rounded-xl border border-(--color-border) overflow-hidden transition-all duration-300 hover:shadow-lg md:grid md:grid-cols-2">
      {/* 封面图 */}
      <Link to={`/blog/${post.slug}`} className="block overflow-hidden">
        <div className="relative h-full min-h-50 bg-linear-to-br from-(--color-primary)/20 to-purple-500/10 flex items-center justify-center overflow-hidden">
          <svg viewBox="0 0 400 300" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
            <rect width="400" height="300" fill="url(#grad-featured)" />
            <defs>
              <linearGradient id="grad-featured" x1="0" y1="0" x2="400" y2="300">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.1" />
              </linearGradient>
            </defs>
            <text
              x="200"
              y="160"
              textAnchor="middle"
              fill="var(--color-primary)"
              fillOpacity="0.3"
              fontSize="56"
              fontWeight="bold"
            >
              FEATURED
            </text>
          </svg>
          <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-medium bg-(--color-primary) text-white">
            精选推荐
          </span>
        </div>
      </Link>

      {/* 内容 */}
      <div className="p-6 flex flex-col justify-center">
        <div className="flex items-center gap-3 text-xs text-(--color-muted) mb-3">
          <time dateTime={post.publishedAt}>{formattedDate}</time>
          <span className="inline-block w-1 h-1 rounded-full bg-(--color-muted)" />
          <span>{post.readingTime} 分钟阅读</span>
        </div>

        <h2 className="text-xl font-bold leading-snug mb-3 group-hover:text-(--color-primary) transition-colors">
          <Link to={`/blog/${post.slug}`}>{post.title}</Link>
        </h2>

        <p className="text-sm text-(--color-muted) leading-relaxed mb-4 line-clamp-3">
          {post.excerpt}
        </p>

        <div className="flex flex-wrap gap-1.5">
          {post.tags.map((tag) => (
            <Link
              key={tag}
              to={`/blog?tag=${tag}`}
              className="px-2.5 py-1 rounded-md text-xs bg-gray-100 dark:bg-gray-800 text-(--color-muted) hover:text-(--color-primary) hover:bg-(--color-primary)/10 transition-colors"
            >
              #{tag}
            </Link>
          ))}
        </div>
      </div>
    </article>
  );
}
