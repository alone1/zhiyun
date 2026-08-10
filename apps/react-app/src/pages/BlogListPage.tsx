/**
 * 博客首页 - 文章列表
 * 包含 Hero 区、精选文章、文章列表、侧边栏
 */
import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { posts, getPostsByCategory, getPostsByTag } from '../data/posts';
import PostCard, { FeaturedPostCard } from '../components/blog/PostCard';
import Sidebar from '../components/blog/Sidebar';
import Pagination from '../components/blog/Pagination';

const POSTS_PER_PAGE = 6;

export default function BlogListPage() {
  const [searchParams] = useSearchParams();
  const currentPage = Number(searchParams.get('page')) || 1;
  const category = searchParams.get('category') || '';
  const tag = searchParams.get('tag') || '';

  useEffect(() => {
    document.title = '智云博客 - 技术分享与成长记录';
  }, []);

  // 过滤文章
  let filteredPosts = [...posts];
  if (category) {
    filteredPosts = getPostsByCategory(category);
  }
  if (tag) {
    filteredPosts = getPostsByTag(tag);
  }

  // 排序（按发布日期降序）
  filteredPosts.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );

  // 分页
  const totalPages = Math.ceil(filteredPosts.length / POSTS_PER_PAGE);
  const paginatedPosts = filteredPosts.slice(
    (currentPage - 1) * POSTS_PER_PAGE,
    currentPage * POSTS_PER_PAGE,
  );

  // 精选文章（只在第一页且无过滤时展示）
  const featuredPost =
    !category && !tag && currentPage === 1 ? posts.find((p) => p.featured) : null;
  const displayPosts =
    featuredPost && currentPage === 1 && !category && !tag
      ? paginatedPosts.filter((p) => p.slug !== featuredPost.slug)
      : paginatedPosts;

  const activeFilter = category || tag;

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
                {posts.length}
              </span>
              <span>篇文章</span>
            </div>
            <div className="w-px h-10 bg-(--color-border)" />
            <div className="text-center">
              <span className="block text-2xl font-bold text-(--color-primary)">7</span>
              <span>个分类</span>
            </div>
            <div className="w-px h-10 bg-(--color-border)" />
            <div className="text-center">
              <span className="block text-2xl font-bold text-(--color-primary)">20</span>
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
              {category ? `分类：${category}` : `标签：${tag}`}
            </h1>
            <span className="text-(--color-muted)">共 {filteredPosts.length} 篇文章</span>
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
          {featuredPost && (
            <div className="mb-10">
              <FeaturedPostCard post={featuredPost} />
            </div>
          )}

          {/* 普通文章网格 */}
          {displayPosts.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2">
              {displayPosts.map((post) => (
                <PostCard key={post.slug} post={post} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-16 h-16 mx-auto text-(--color-border) mb-4"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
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
          )}

          {/* 分页 */}
          <Pagination currentPage={currentPage} totalPages={totalPages} />
        </div>

        {/* 侧边栏 */}
        <div className="w-full lg:w-80 shrink-0">
          <div className="lg:sticky lg:top-24">
            <Sidebar />
          </div>
        </div>
      </div>

      {/* 底部间距 */}
      <div className="h-16" />
    </div>
  );
}
