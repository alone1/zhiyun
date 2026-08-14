/**
 * 博客首页 - 文章列表
 * 包含 Hero 区、精选文章、文章列表、侧边栏
 *
 * 数据来自后端接口（分页列表 + 元信息聚合），
 * 分页/分类/标签筛选均为服务端执行。
 *
 * 请求策略：
 * - meta（统计/侧边栏）首页只请求一次，登录/登出（可见性变化）或重试时才再请求
 * - 翻页/筛选只请求列表接口，避免重复拉取 meta 造成网络浪费
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PostCard, { FeaturedPostCard } from '../components/blog/PostCard';
import Sidebar from '../components/blog/Sidebar';
import Pagination from '../components/blog/Pagination';
import { Icon } from '../components/ui/Icon';
import { notifyError } from '../components/ui/Notification';
import { useAuthStore } from '../stores/authStore';
import { fetchBlogList, fetchBlogMeta, toBlogMeta, toBlogPost } from '../api/blog';
import type { BlogMeta, BlogPost } from '../types/blog';

const POSTS_PER_PAGE = 6;

export default function BlogListPage() {
  const [searchParams] = useSearchParams();
  const currentPage = Number(searchParams.get('page')) || 1;
  const category = searchParams.get('category') || '';
  const tag = searchParams.get('tag') || '';

  // 登录态：restore 未完成前不请求（避免匿名/登录后各拉一次造成浪费）
  const authStatus = useAuthStore((s) => s.status);

  const [meta, setMeta] = useState<BlogMeta | null>(null);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [total, setTotal] = useState(0);
  const [listLoading, setListLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    document.title = '智云博客 - 技术分享与成长记录';
  }, []);

  // meta：仅首次加载 + 登录/登出 + 重试时请求。
  // 注意 StrictMode 双执行语义：setup#1 的请求会被 cleanup 取消，setup#2 因 key 相同
  // 会被守卫挡住 → meta 永远为空。因此守卫还需放行「数据尚未到达」的情况。
  const lastMetaKey = useRef('');
  const hasMeta = useRef(false);
  useEffect(() => {
    if (authStatus === 'restoring') return;
    const key = `${authStatus}:${reloadKey}`;
    if (lastMetaKey.current === key && hasMeta.current) return;
    lastMetaKey.current = key;
    let cancelled = false;
    fetchBlogMeta()
      .then((metaData) => {
        hasMeta.current = true;
        if (!cancelled) setMeta(toBlogMeta(metaData));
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
  }, [authStatus, reloadKey]);

  // 列表：翻页/筛选/登录态变化时查询（restoring 期间等待，避免重复请求）
  useEffect(() => {
    if (authStatus === 'restoring') return;
    let cancelled = false;
    setListLoading(true);
    setError(null);
    fetchBlogList({
      page: currentPage,
      pageSize: POSTS_PER_PAGE,
      category: category || undefined,
      tag: tag || undefined,
    })
      .then((listData) => {
        if (cancelled) return;
        setPosts(listData.items.map(toBlogPost));
        setTotal(listData.total);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const message = e instanceof Error ? e.message : '加载失败';
        setError(message);
        notifyError(message);
      })
      .finally(() => {
        if (!cancelled) setListLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentPage, category, tag, authStatus, reloadKey]);

  // 精选文章（只在第一页且无过滤时展示）
  const heroPost: BlogPost | null =
    !category && !tag && currentPage === 1 && meta?.featuredPost ? meta.featuredPost : null;

  const displayPosts = heroPost ? posts.filter((p) => p.slug !== heroPost.slug) : posts;
  const totalPages = Math.ceil(total / POSTS_PER_PAGE);
  const activeFilter = category || tag;
  const categoryName = meta?.categories.find((c) => c.slug === category)?.name;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      {/* Hero 区 */}
      {!activeFilter && (
        <section className="py-12 md:py-20 text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-(--color-text) animate-fade-in-up">
            智云博客
          </h1>
          <p className="mt-4 text-lg text-(--color-muted) max-w-2xl mx-auto leading-relaxed">
            记录全栈开发路上的思考与实践，分享技术见解与工具推荐。
          </p>
          {/* 统计 */}
          <div className="flex items-center justify-center gap-8 mt-8 text-sm text-(--color-muted)">
            <div className="text-center">
              <span className="block text-2xl font-bold text-(--color-primary)">
                {meta?.totalPosts ?? '-'}
              </span>
              <span>篇文章</span>
            </div>
            <div className="w-px h-10 bg-(--color-border)" />
            <div className="text-center">
              <span className="block text-2xl font-bold text-(--color-primary)">
                {meta?.categories.length ?? '-'}
              </span>
              <span>个分类</span>
            </div>
            <div className="w-px h-10 bg-(--color-border)" />
            <div className="text-center">
              <span className="block text-2xl font-bold text-(--color-primary)">
                {meta?.tags.length ?? '-'}
              </span>
              <span>个标签</span>
            </div>
          </div>
        </section>
      )}

      {/* 过滤提示 */}
      {activeFilter && (
        <div className="py-8">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-(--color-text)">
              {category ? `分类：${categoryName ?? category}` : `标签：${tag}`}
            </h1>
            <span className="text-(--color-muted)">共 {total} 篇文章</span>
            <Link to="/blog" className="ml-auto text-sm text-(--color-primary) hover:underline">
              清除筛选
            </Link>
          </div>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-10">
        {/* 文章列表 */}
        <div className="flex-1 min-w-0">
          {/* 精选文章 */}
          {heroPost && (
            <div className="mb-10">
              <FeaturedPostCard post={heroPost} />
            </div>
          )}

          {/* 加载骨架屏 */}
          {listLoading && (
            <div className="grid gap-6 sm:grid-cols-2">
              {Array.from({ length: POSTS_PER_PAGE }).map((_, i) => (
                <div
                  key={i}
                  className="h-80 rounded-xl border border-(--color-border) animate-pulse bg-gray-100 dark:bg-gray-800"
                />
              ))}
            </div>
          )}

          {/* 加载失败 */}
          {!listLoading && error && (
            <div className="text-center py-20">
              <Icon
                name="alert-circle"
                strokeWidth={1.5}
                className="w-16 h-16 mx-auto text-(--color-border) mb-4"
              />
              <h3 className="text-lg font-medium text-(--color-text) mb-2">加载失败</h3>
              <p className="text-sm text-(--color-muted) mb-6">{error}</p>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="inline-block px-6 py-3 rounded-lg bg-(--color-primary) text-white hover:bg-(--color-primary-dark) transition-colors"
              >
                重试
              </button>
            </div>
          )}

          {/* 普通文章网格 */}
          {!listLoading && !error && (
            displayPosts.length > 0 ? (
              <div className="grid gap-6 sm:grid-cols-2">
                {displayPosts.map((post) => (
                  <PostCard key={post.slug} post={post} />
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <Icon
                  name="file"
                  strokeWidth={1.5}
                  className="w-16 h-16 mx-auto text-(--color-border) mb-4"
                />
                <h3 className="text-lg font-medium text-(--color-text) mb-2">暂无文章</h3>
                <p className="text-sm text-(--color-muted)">
                  该分类/标签下还没有文章，去看看其他内容吧。
                </p>
                <Link
                  to="/blog"
                  className="inline-block mt-4 text-sm text-(--color-primary) hover:underline"
                >
                  返回博客首页
                </Link>
              </div>
            )
          )}

          {/* 分页 */}
          {!listLoading && !error && (
            <Pagination currentPage={currentPage} totalPages={totalPages} />
          )}
        </div>

        {/* 侧边栏 */}
        <div className="w-full lg:w-80 shrink-0">
          <div className="lg:sticky lg:top-24">
            <Sidebar meta={meta} />
          </div>
        </div>
      </div>

      {/* 底部间距 */}
      <div className="h-16" />
    </div>
  );
}
