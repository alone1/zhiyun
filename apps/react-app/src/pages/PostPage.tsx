/**
 * 博客文章详情页
 *
 * 数据来自后端详情接口（含相关推荐），带登录态时使用 optional 认证：
 * - 公开文章所有人可看；私密文章仅作者/管理员可看（403 展示无权提示）
 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import PostCard from '../components/blog/PostCard';
import CommentSection from '../components/blog/CommentSection';
import { Icon } from '../components/ui/Icon';
import { notifyError } from '../components/ui/Notification';
import { fetchBlogPost, toBlogPost } from '../api/blog';
import { ApiError } from '../api/http';
import type { BlogPost } from '../types/blog';

type LoadState =
  | { status: 'loading' }
  | { status: 'ok'; post: BlogPost; relatedPosts: BlogPost[] }
  | { status: 'notfound' }
  | { status: 'forbidden' }
  | { status: 'error'; message: string };

export default function PostPage() {
  const { slug } = useParams<{ slug: string }>();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setState({ status: 'loading' });

    fetchBlogPost(slug)
      .then((detail) => {
        if (cancelled) return;
        setState({
          status: 'ok',
          post: { ...toBlogPost(detail), content: detail.content },
          relatedPosts: detail.related_posts.map(toBlogPost),
        });
        document.title = `${detail.title} | 智云博客`;
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 404) {
          setState({ status: 'notfound' });
          document.title = '文章未找到 | 智云博客';
          return;
        }
        if (e instanceof ApiError && e.status === 403) {
          setState({ status: 'forbidden' });
          document.title = '无权查看 | 智云博客';
          return;
        }
        const message = e instanceof Error ? e.message : '加载失败';
        setState({ status: 'error', message });
        notifyError(message);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, reloadKey]);

  // 加载中：骨架屏
  if (state.status === 'loading') {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 animate-pulse">
        <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded mb-8" />
        <div className="h-9 w-3/4 bg-gray-200 dark:bg-gray-700 rounded mb-4" />
        <div className="h-4 w-1/2 bg-gray-200 dark:bg-gray-700 rounded mb-10" />
        <div className="aspect-video bg-gray-100 dark:bg-gray-800 rounded-xl mb-10" />
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-4 bg-gray-100 dark:bg-gray-800 rounded" />
          ))}
        </div>
      </div>
    );
  }

  // 文章不存在
  if (state.status === 'notfound') {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h1 className="text-3xl font-bold text-(--color-text) mb-4">文章未找到</h1>
        <p className="text-(--color-muted) mb-8">抱歉，您查找的文章不存在或已被移除。</p>
        <Link
          to="/blog"
          className="inline-block px-6 py-3 rounded-lg bg-(--color-primary) text-white hover:bg-(--color-primary-dark) transition-colors"
        >
          返回博客首页
        </Link>
      </div>
    );
  }

  // 私密文章无权查看
  if (state.status === 'forbidden') {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-20 text-center">
        <Icon
          name="alert-triangle"
          strokeWidth={1.5}
          className="w-16 h-16 mx-auto text-(--color-muted) mb-4"
        />
        <h1 className="text-3xl font-bold text-(--color-text) mb-4">无权查看该文章</h1>
        <p className="text-(--color-muted) mb-8">
          该文章为私密内容，仅作者本人可见。如需查看，请使用作者账号登录。
        </p>
        <Link
          to="/blog"
          className="inline-block px-6 py-3 rounded-lg bg-(--color-primary) text-white hover:bg-(--color-primary-dark) transition-colors"
        >
          返回博客首页
        </Link>
      </div>
    );
  }

  // 加载失败
  if (state.status === 'error') {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-20 text-center">
        <Icon
          name="alert-circle"
          strokeWidth={1.5}
          className="w-16 h-16 mx-auto text-(--color-border) mb-4"
        />
        <h1 className="text-3xl font-bold text-(--color-text) mb-4">加载失败</h1>
        <p className="text-(--color-muted) mb-8">{state.message}</p>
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

  const { post, relatedPosts } = state;
  const formattedDate = new Date(post.publishedAt).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <article className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* 面包屑导航 */}
      <nav className="flex items-center gap-2 text-sm text-(--color-muted) mb-8">
        <Link to="/blog" className="hover:text-(--color-primary) transition-colors">
          博客
        </Link>
        <span>/</span>
        <span className="text-(--color-text) truncate">{post.title}</span>
      </nav>

      {/* 文章头部 */}
      <header className="mb-10">
        {/* 分类标签 */}
        <Link
          to={`/blog?category=${post.category}`}
          className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-(--color-primary)/10 text-(--color-primary) hover:bg-(--color-primary)/20 transition-colors mb-4"
        >
          {post.categoryName ?? post.category}
        </Link>

        {/* 标题 */}
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-(--color-text) leading-tight mb-4">
          {post.title}
        </h1>

        {/* 元信息 */}
        <div className="flex flex-wrap items-center gap-3 text-sm text-(--color-muted)">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-(--color-primary)/10 flex items-center justify-center text-xs font-bold text-(--color-primary)">
              {post.author.charAt(0)}
            </div>
            <span className="font-medium text-(--color-text)">{post.author}</span>
          </div>
          <span className="inline-block w-1 h-1 rounded-full bg-(--color-muted)" />
          <time dateTime={post.publishedAt}>{formattedDate}</time>
          <span className="inline-block w-1 h-1 rounded-full bg-(--color-muted)" />
          <span>{post.readingTime} 分钟阅读</span>
          {post.updatedAt && (
            <>
              <span className="inline-block w-1 h-1 rounded-full bg-(--color-muted)" />
              <span>更新于 {new Date(post.updatedAt).toLocaleDateString('zh-CN')}</span>
            </>
          )}
        </div>
      </header>

      {/* 封面图 */}
      <div className="mb-10 rounded-xl overflow-hidden bg-linear-to-br from-(--color-primary)/20 to-purple-500/10 aspect-video flex items-center justify-center">
        <svg viewBox="0 0 800 400" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="post-cover" x1="0" y1="0" x2="800" y2="400">
              <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <rect width="800" height="400" fill="url(#post-cover)" />
          <text
            x="400"
            y="215"
            textAnchor="middle"
            fill="var(--color-primary)"
            fillOpacity="0.25"
            fontSize="64"
            fontWeight="bold"
          >
            {post.title.slice(0, 2)}
          </text>
        </svg>
      </div>

      {/* 文章内容 - 使用 react-markdown 渲染 */}
      <div className="prose-custom text-(--color-text) leading-relaxed text-base">
        <ReactMarkdown
          components={{
            code({ className, children, ...props }) {
              const match = /language-(\w+)/.exec(className || '');
              if (match) {
                return (
                  <SyntaxHighlighter
                    // @ts-expect-error -- @types/react-syntax-highlighter 的 Prism style 类型声明与实际值不匹配
                    style={oneDark}
                    language={match[1]}
                    PreTag="div"
                    {...props}
                  >
                    {String(children).replace(/\n$/, '')}
                  </SyntaxHighlighter>
                );
              }
              return (
                <code
                  className="px-1.5 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-sm font-mono text-(--color-primary)"
                  {...props}
                >
                  {children}
                </code>
              );
            },
          }}
        >
          {post.content}
        </ReactMarkdown>
      </div>

      {/* 文章尾部 - 标签 */}
      <div className="mt-12 pt-6 border-t border-(--color-border)">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-(--color-muted) mr-2">标签：</span>
          {post.tags.map((tag) => (
            <Link
              key={tag}
              to={`/blog?tag=${tag}`}
              className="px-3 py-1 rounded-lg text-sm bg-gray-100 dark:bg-gray-800 text-(--color-muted) hover:text-(--color-primary) hover:bg-(--color-primary)/10 transition-colors"
            >
              #{tag}
            </Link>
          ))}
        </div>
      </div>

      {/* 版权声明 */}
      <div className="mt-8 rounded-xl border border-(--color-border) bg-gray-50 dark:bg-gray-900/50 p-5 text-sm text-(--color-muted)">
        <p className="font-medium text-(--color-text) mb-1">📝 版权声明</p>
        <p>
          本文由 <strong className="text-(--color-text)">{post.author}</strong> 创作， 发布于{' '}
          {formattedDate}。 采用{' '}
          <a
            href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-(--color-primary) hover:underline"
          >
            CC BY-NC-SA 4.0
          </a>{' '}
          许可协议。转载请注明出处。
        </p>
      </div>

      {/* 评论区 */}
      <CommentSection />

      {/* 相关推荐 */}
      {relatedPosts.length > 0 && (
        <section className="mt-16">
          <h3 className="text-xl font-bold text-(--color-text) mb-6">相关推荐</h3>
          <div className="grid gap-6 sm:grid-cols-3">
            {relatedPosts.map((p) => (
              <PostCard key={p.slug} post={p} />
            ))}
          </div>
        </section>
      )}

      {/* 底部间距 */}
      <div className="h-16" />
    </article>
  );
}
