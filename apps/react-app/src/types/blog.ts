/**
 * 博客域类型（camelCase，供页面组件使用）
 *
 * 数据来源为后端接口（api/blog.ts 的适配器将 snake_case 响应转换为本形状），
 * 标签/分类的展示名与颜色由后端注册表下发，前端不再维护映射常量。
 */

export interface BlogPost {
  id?: string;
  slug: string;
  title: string;
  excerpt: string;
  /** 仅详情接口返回 */
  content?: string;
  coverImage: string;
  category: string;
  /** 分类展示名（来自后端分类注册表） */
  categoryName?: string;
  tags: string[];
  author: string;
  /** 'YYYY-MM-DD' */
  publishedAt: string;
  /** 'YYYY-MM-DD' */
  updatedAt?: string;
  readingTime: number;
  featured?: boolean;
  /** 仅作者/管理员能看到私密文章 */
  visibility?: 'public' | 'private';
}

export interface BlogCategory {
  slug: string;
  name: string;
  count: number;
  color?: string;
  description?: string;
}

export interface BlogTag {
  slug: string;
  name: string;
  count: number;
  color?: string;
}

export interface BlogMeta {
  totalPosts: number;
  featuredPost: BlogPost | null;
  categories: BlogCategory[];
  tags: BlogTag[];
  recentPosts: BlogPost[];
}

/** 归档分组（独立接口 /blog/archive 提供） */
export interface BlogArchiveYear {
  year: string;
  posts: BlogPost[];
}
