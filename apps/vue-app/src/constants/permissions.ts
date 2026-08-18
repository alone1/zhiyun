/**
 * RBAC 权限码类型（仅编译期提示）
 *
 * 运行时常量已删除——权限码中文名与角色名由后端数据库驱动：
 * - 权限字典/角色字典：GET /api/v1/rbac/meta（公开，rbac store 拉取）
 * - 当前用户权限码：/auth/me 的 permissions
 * 本类型以 /rbac/meta 为权威（新权限码无需修改本文件）。
 */
export type PermissionCode =
  | 'blog:read'
  | 'blog:read:draft'
  | 'blog:create'
  | 'blog:update:own'
  | 'blog:update:any'
  | 'blog:delete'
  | 'blog:publish'
  | 'blog:category:manage'
  | 'blog:tag:manage'
  | 'user:read'
  | 'user:update:role';
