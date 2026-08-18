/**
 * 管理端用户接口（backend/app/api/v1/admin_users.py）
 */
import { apiGet, apiPatch } from './http';
import type { AdminUserItem, AdminUserListData, AdminUserRoleUpdate } from '@/types/api';

export interface AdminUserListParams {
  page?: number;
  page_size?: number;
  keyword?: string;
}

/** GET /admin/users 用户分页列表（user:read） */
export function fetchUsers(params: AdminUserListParams = {}): Promise<AdminUserListData> {
  const query: Record<string, string | number> = { page: params.page ?? 1 };
  query.page_size = params.page_size ?? 10;
  if (params.keyword) query.keyword = params.keyword;
  return apiGet<AdminUserListData>('/admin/users', { authMode: true, params: query });
}

/** PATCH /admin/users/{id} 分配角色（user:update:role；后端禁止改自己） */
export function assignUserRole(id: string, payload: AdminUserRoleUpdate): Promise<AdminUserItem> {
  return apiPatch<AdminUserItem>(`/admin/users/${id}`, payload, { authMode: true });
}
