/**
 * RBAC 字典 store（权限码中文名/角色名，数据库驱动）
 *
 * 权威来源：GET /rbac/meta（公开接口，backend/app/api/v1/rbac.py）。
 * 消费方：用户管理页权限标签/角色下拉、其他中文名展示。
 * 网络失败降级：permissions 空字典（中文名回退 code 原样）；roles 保留默认三角色。
 */
import { defineStore } from 'pinia';
import { fetchRbacMeta } from '@/api/rbac';

/** 网络失败兜底角色（与后端当前 roles 表一致，加载成功后覆盖） */
const DEFAULT_ROLES: Record<string, string> = {
  viewer: '浏览者',
  editor: '编辑',
  admin: '管理员',
};

export const useRbacStore = defineStore('rbac', {
  state: () => ({
    permissions: {} as Record<string, string>, // code → 中文名
    roles: { ...DEFAULT_ROLES }, // code → 中文名
    loaded: false,
  }),

  getters: {
    /** 权限码中文名（未收录回退 code 原样） */
    permissionName: (state) => (code: string) => state.permissions[code] ?? code,
    /** 角色中文名（未收录回退 code 原样） */
    roleName: (state) => (code: string) => state.roles[code] ?? code,
  },

  actions: {
    /** 拉取字典（幂等；失败静默降级，不阻塞页面渲染） */
    async load() {
      if (this.loaded) return;
      try {
        const meta = await fetchRbacMeta();
        this.permissions = Object.fromEntries(
          meta.permissions.map((p) => [p.code, p.name]),
        );
        this.roles = Object.fromEntries(meta.roles.map((r) => [r.code, r.name]));
        this.loaded = true;
      } catch {
        // 网络失败：保持默认/空字典，下次 load 可重试
      }
    },
  },
});
