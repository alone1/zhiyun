/**
 * 管理端文章接口（backend/app/api/v1/admin.py /posts）
 */
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from './http';
import type {
  PostCreatePayload,
  PostDetail,
  PostListData,
  PostListItem,
  PostPatchPayload,
} from '@/types/api';

export interface PostListParams {
  page?: number;
  page_size?: number;
  status?: 'published' | 'draft' | '';
  visibility?: 'public' | 'private' | '';
  category?: string;
  keyword?: string;
}

/** GET /admin/posts 管理列表（admin 全量 / 作者仅自己） */
export function fetchAdminPosts(params: PostListParams = {}): Promise<PostListData> {
  const query: Record<string, string | number> = { page: params.page ?? 1 };
  query.page_size = params.page_size ?? 10;
  if (params.status) query.status = params.status;
  if (params.visibility) query.visibility = params.visibility;
  if (params.category) query.category = params.category;
  if (params.keyword) query.keyword = params.keyword;
  return apiGet<PostListData>('/admin/posts', { authMode: true, params: query });
}

/** GET /admin/posts/{id} 编辑页回填 */
export function fetchAdminPost(id: string): Promise<PostDetail> {
  return apiGet<PostDetail>(`/admin/posts/${id}`, { authMode: true });
}

/** POST /admin/posts 创建（默认草稿，缺省摘要/阅读时长由后端派生） */
export function createPost(payload: PostCreatePayload): Promise<PostListItem> {
  return apiPost<PostListItem>('/admin/posts', payload, { authMode: true });
}

/** PUT /admin/posts/{id} 全量更新（编辑页提交完整表单） */
export function updatePost(id: string, payload: PostCreatePayload): Promise<PostListItem> {
  return apiPut<PostListItem>(`/admin/posts/${id}`, payload, { authMode: true });
}

/** PATCH /admin/posts/{id} 部分更新（列表页状态/精选快速切换） */
export function patchPost(id: string, payload: PostPatchPayload): Promise<PostListItem> {
  return apiPatch<PostListItem>(`/admin/posts/${id}`, payload, { authMode: true });
}

/** DELETE /admin/posts/{id} */
export function deletePost(id: string): Promise<{ message: string }> {
  return apiDelete<{ message: string }>(`/admin/posts/${id}`, { authMode: true });
}
