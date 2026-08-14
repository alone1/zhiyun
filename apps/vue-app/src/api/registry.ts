/**
 * 分类/标签注册表管理接口（backend/app/api/v1/admin.py）
 *
 * 读=登录用户（文章表单选数据），写=管理员（后端 require_admin）。
 */
import { apiDelete, apiGet, apiPost, apiPut } from './http';
import type {
  CategoryCreatePayload,
  CategoryInfo,
  CategoryUpdatePayload,
  TagCreatePayload,
  TagInfo,
  TagUpdatePayload,
} from '@/types/api';

// ── 分类 ──────────────────────────────────────────────

export function fetchCategories(): Promise<CategoryInfo[]> {
  return apiGet<CategoryInfo[]>('/admin/categories', { authMode: true });
}

export function createCategory(payload: CategoryCreatePayload): Promise<CategoryInfo> {
  return apiPost<CategoryInfo>('/admin/categories', payload, { authMode: true });
}

export function updateCategory(
  slug: string,
  payload: CategoryUpdatePayload,
): Promise<CategoryInfo> {
  return apiPut<CategoryInfo>(`/admin/categories/${slug}`, payload, { authMode: true });
}

export function deleteCategory(slug: string): Promise<{ message: string }> {
  return apiDelete<{ message: string }>(`/admin/categories/${slug}`, { authMode: true });
}

// ── 标签 ──────────────────────────────────────────────

export function fetchTags(): Promise<TagInfo[]> {
  return apiGet<TagInfo[]>('/admin/tags', { authMode: true });
}

export function createTag(payload: TagCreatePayload): Promise<TagInfo> {
  return apiPost<TagInfo>('/admin/tags', payload, { authMode: true });
}

export function updateTag(slug: string, payload: TagUpdatePayload): Promise<TagInfo> {
  return apiPut<TagInfo>(`/admin/tags/${slug}`, payload, { authMode: true });
}

export function deleteTag(slug: string): Promise<{ message: string }> {
  return apiDelete<{ message: string }>(`/admin/tags/${slug}`, { authMode: true });
}
