/**
 * 博客 API 模块
 *
 * - fetch 函数返回后端原始 snake_case 数据（经 zod 校验）
 * - toBlogPost 适配器将列表条目转为页面使用的 camelCase 域类型
 * - 全部使用 auth: 'optional'：登录态用于私密文章可见性，匿名也能浏览公开内容
 */
import { apiFetch } from './http';
import {
  blogArchiveSchema,
  blogDetailSchema,
  blogListDataSchema,
  blogMetaSchema,
  type BlogArchiveYear as ApiBlogArchiveYear,
  type BlogDetail,
  type BlogListData,
  type BlogListItem,
  type BlogMeta as ApiBlogMeta,
} from './schemas';
import type { BlogArchiveYear, BlogMeta, BlogPost } from '../types/blog';

/** 适配器：API 元信息 → 前端 BlogMeta（全部转为 camelCase 域类型） */
export function toBlogMeta(meta: ApiBlogMeta): BlogMeta {
  return {
    totalPosts: meta.total_posts,
    featuredPost: meta.featured_post ? toBlogPost(meta.featured_post) : null,
    categories: meta.categories.map((c) => ({
      slug: c.slug,
      name: c.name,
      count: c.count,
      color: c.color ?? undefined,
      description: c.description ?? undefined,
    })),
    tags: meta.tags.map((t) => ({
      slug: t.slug,
      name: t.name,
      count: t.count,
      color: t.color ?? undefined,
    })),
    recentPosts: meta.recent_posts.map(toBlogPost),
  };
}

/** 适配器：API 列表条目 → 前端 BlogPost（snake→camel，日期截取 YYYY-MM-DD） */
export function toBlogPost(item: BlogListItem): BlogPost {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    excerpt: item.excerpt,
    coverImage: item.cover_image ?? '',
    category: item.category,
    categoryName: item.category_name ?? undefined,
    tags: item.tags,
    author: item.author.user_name,
    publishedAt: item.published_at.slice(0, 10),
    updatedAt: item.updated_at?.slice(0, 10),
    readingTime: item.reading_time ?? 0,
    featured: item.featured,
    visibility: item.visibility,
  };
}

/** 分页列表 */
export function fetchBlogList(params: {
  page?: number;
  pageSize?: number;
  category?: string;
  tag?: string;
}): Promise<BlogListData> {
  const q = new URLSearchParams();
  if (params.page) q.set('page', String(params.page));
  if (params.pageSize) q.set('page_size', String(params.pageSize));
  if (params.category) q.set('category', params.category);
  if (params.tag) q.set('tag', params.tag);
  const qs = q.toString();
  return apiFetch<BlogListData>(
    `/blog${qs ? `?${qs}` : ''}`,
    { auth: 'optional' },
    blogListDataSchema,
  );
}

/** 文章详情（含相关推荐） */
export function fetchBlogPost(slug: string): Promise<BlogDetail> {
  return apiFetch<BlogDetail>(
    `/blog/${encodeURIComponent(slug)}`,
    { auth: 'optional' },
    blogDetailSchema,
  );
}

/** 元信息聚合（分类/标签/最新/统计）——首页只调用一次 */
export function fetchBlogMeta(): Promise<ApiBlogMeta> {
  return apiFetch<ApiBlogMeta>('/blog/meta', { auth: 'optional' }, blogMetaSchema);
}

/** 归档数据（按年分组）——归档页按需调用 */
export async function fetchBlogArchive(): Promise<BlogArchiveYear[]> {
  const years: ApiBlogArchiveYear[] = await apiFetch<ApiBlogArchiveYear[]>(
    '/blog/archive',
    { auth: 'optional' },
    blogArchiveSchema,
  );
  return years.map((year) => ({
    year: year.year,
    posts: year.posts.map(toBlogPost),
  }));
}
