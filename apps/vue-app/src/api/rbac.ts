/**
 * RBAC 字典接口（backend/app/api/v1/rbac.py，公开无鉴权）
 */
import { apiGet } from './http';
import type { RBACMetaData } from '@/types/api';

/** GET /rbac/meta 权限码 + 角色字典（公开） */
export function fetchRbacMeta(): Promise<RBACMetaData> {
  return apiGet<RBACMetaData>('/rbac/meta', { authMode: false });
}
