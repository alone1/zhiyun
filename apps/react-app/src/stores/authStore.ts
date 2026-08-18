import { create } from 'zustand';
import {
  loginApi,
  logoutApi,
  meApi,
  refreshApi,
  registerApi,
  type MeUser,
  type RegisterRequest,
} from '../api/auth';
import { ApiError, setUnauthorizedHandler } from '../api/http';
import {
  clearAuth,
  getRefreshToken,
  setTokens,
  setUserName,
} from '../api/tokenStorage';

export type AuthStatus = 'restoring' | 'anonymous' | 'authenticated';

interface AuthState {
  /**
   * 当前用户（GET /auth/me 权威信息：id/user_name/role/permissions）。
   * null = 未登录或 me 拉取失败；me 失败不阻断登录（token 已有效）。
   */
  user: MeUser | null;
  status: AuthStatus;
  login: (userName: string, password: string) => Promise<void>;
  register: (payload: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  restore: () => Promise<void>;
}

let restoreStarted = false;

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: getRefreshToken() ? 'restoring' : 'anonymous',

  login: async (userName, password) => {
    const tokens = await loginApi(userName, password);
    setTokens(tokens.access_token, tokens.refresh_token);
    const user = await meApi(); // RBAC 角色/权限权威来源；失败不阻断登录
    if (user) setUserName(user.user_name); // localStorage 同步服务端用户名
    set({ user, status: 'authenticated' });
  },

  register: async (payload) => {
    // 注册成功不返回 token，自动登录串联（密码还在表单内存中，零额外输入）
    await registerApi(payload);
    const tokens = await loginApi(payload.user_name, payload.password);
    setTokens(tokens.access_token, tokens.refresh_token);
    const user = await meApi();
    if (user) setUserName(user.user_name);
    set({ user, status: 'authenticated' });
  },

  logout: async () => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      // 尽力而为：接口幂等，失败静默，本地始终登出
      await logoutApi(refreshToken).catch(() => {});
    }
    clearAuth();
    set({ user: null, status: 'anonymous' });
  },

  restore: async () => {
    if (restoreStarted) return;
    restoreStarted = true;

    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      set({ user: null, status: 'anonymous' });
      return;
    }
    try {
      // 启动时用 refresh token 校验会话并轮换新 token 对，随后拉取用户信息
      const tokens = await refreshApi(refreshToken);
      setTokens(tokens.access_token, tokens.refresh_token);
      const user = await meApi(); // 失败返回 null，不清 token（网络问题留待 401 兜底）
      if (user) setUserName(user.user_name);
      set({ user, status: 'authenticated' });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearAuth();
        set({ user: null, status: 'anonymous' });
      } else {
        // 网络错误：保留 token，下次启动或 401 兜底再试
        set({ user: null, status: 'anonymous' });
      }
    }
  },
}));

/** RBAC 权限判断 hook（响应式：/auth/me 的 permissions 变化时重渲染） */
export function useHasPermission(perm: string): boolean {
  return useAuthStore((s) => s.user?.permissions?.includes(perm) ?? false);
}

// http 层 refresh 失败（401）时的登出回调：token 已由 http 层清除，这里只更新 UI 状态
setUnauthorizedHandler(() => {
  useAuthStore.setState({ user: null, status: 'anonymous' });
});
