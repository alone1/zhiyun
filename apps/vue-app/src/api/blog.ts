/**
 * 公开博客接口（backend/app/api/v1/blog.py）
 *
 * dashboard 统计用 meta 聚合接口；authMode: 'optional'（带 token 可计入私密文章）。
 */
import { apiGet } from './http';
import type { BlogMetaData } from '@/types/api';

/** GET /blog/meta 元信息聚合（统计卡片 + 图表数据源） */
export function fetchBlogMeta(): Promise<BlogMetaData> {
  return apiGet<BlogMetaData>('/blog/meta', { authMode: 'optional' });
}
