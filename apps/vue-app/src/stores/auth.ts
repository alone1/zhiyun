/**
 * 登录态 Pinia store
 *
 * token 持久化在 api/tokenStorage，store 只存 UI 状态（user/status）。
 * restore() 由路由守卫调用一次：用 refresh token 换新对（会话恢复），
 * 刷新失败则进入 anonymous，守卫重定向到 /login。
 */
import { defineStore } from 'pinia';
import { fetchMe, loginApi, logoutApi } from '@/api/auth';
import { refreshTokens, setUnauthorizedHandler } from '@/api/http';
import { clearAuth, setTokens } from '@/api/tokenStorage';
import type { MeUser } from '@/types/api';

export type AuthStatus = 'restoring' | 'authenticated' | 'anonymous';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as MeUser | null,
    status: 'restoring' as AuthStatus,
  }),

  getters: {
    isAdmin: (state) => state.user?.role === 'admin',

    /** 用户权限码列表（/auth/me permissions 权威；缺失视为无权限） */
    userPermissions: (state): string[] => state.user?.permissions ?? [],

    /** RBAC 权限判断（路由守卫/菜单/按钮指令共用） */
    hasPermission: (state) => (perm: string) =>
      state.user?.permissions?.includes(perm) ?? false,
  },

  actions: {
    /** 登录：拿 token 对 → 拉 /auth/me（role 驱动菜单/行权限） */
    async login(userName: string, password: string) {
      const tokens = await loginApi(userName, password);
      setTokens(tokens.access_token, tokens.refresh_token);
      this.user = await fetchMe();
      this.status = 'authenticated';
    },

    /** 会话恢复：refresh token 有效则续期并拉用户信息 */
    async restore(): Promise<boolean> {
      if (this.status !== 'restoring') return this.status === 'authenticated';
      try {
        const ok = await refreshTokens();
        if (!ok) {
          this.status = 'anonymous';
          return false;
        }
        this.user = await fetchMe();
        this.status = 'authenticated';
        return true;
      } catch {
        this.status = 'anonymous';
        return false;
      }
    },

    async logout() {
      await logoutApi();
      clearAuth();
      this.user = null;
      this.status = 'anonymous';
    },

    /** refresh 401（token 被撤销）时由 http 层回调 */
    markUnauthorized() {
      clearAuth();
      this.user = null;
      this.status = 'anonymous';
    },
  },
});

// http 层 401 刷新失败回调 → 登出（模块加载时注册一次）
setUnauthorizedHandler(() => {
  useAuthStore().markUnauthorized();
});
