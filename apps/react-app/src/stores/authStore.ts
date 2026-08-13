import { create } from 'zustand';
import { loginApi, logoutApi, refreshApi, registerApi, type RegisterRequest } from '../api/auth';
import { ApiError, setUnauthorizedHandler } from '../api/http';
import {
  clearAuth,
  getRefreshToken,
  getUserName,
  setTokens,
  setUserName,
} from '../api/tokenStorage';

export type AuthStatus = 'restoring' | 'anonymous' | 'authenticated';

interface AuthState {
  /**
   * 登录成功后持久化的用户名。
   * 后端 login 响应无用户信息、JWT payload 无 username、也无 /users/me 接口，
   * 因此只能取表单输入（客户端提供、未经服务端校验），未来 /users/me 落地后替换。
   */
  userName: string | null;
  status: AuthStatus;
  login: (userName: string, password: string) => Promise<void>;
  register: (payload: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  restore: () => Promise<void>;
}

let restoreStarted = false;

export const useAuthStore = create<AuthState>((set) => ({
  userName: getUserName(),
  status: getRefreshToken() ? 'restoring' : 'anonymous',

  login: async (userName, password) => {
    const tokens = await loginApi(userName, password);
    setTokens(tokens.access_token, tokens.refresh_token);
    setUserName(userName);
    set({ userName, status: 'authenticated' });
  },

  register: async (payload) => {
    // 注册成功不返回 token，自动登录串联（密码还在表单内存中，零额外输入）
    await registerApi(payload);
    const tokens = await loginApi(payload.user_name, payload.password);
    setTokens(tokens.access_token, tokens.refresh_token);
    setUserName(payload.user_name);
    set({ userName: payload.user_name, status: 'authenticated' });
  },

  logout: async () => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      // 尽力而为：接口幂等，失败静默，本地始终登出
      await logoutApi(refreshToken).catch(() => {});
    }
    clearAuth();
    set({ userName: null, status: 'anonymous' });
  },

  restore: async () => {
    if (restoreStarted) return;
    restoreStarted = true;

    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      set({ status: 'anonymous' });
      return;
    }
    try {
      // 启动时用 refresh token 校验会话并轮换新 token 对
      const tokens = await refreshApi(refreshToken);
      setTokens(tokens.access_token, tokens.refresh_token);
      set({ userName: getUserName(), status: 'authenticated' });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearAuth();
        set({ userName: null, status: 'anonymous' });
      } else {
        // 网络错误：保留 token，下次启动或 401 兜底再试
        set({ status: 'anonymous' });
      }
    }
  },
}));

// http 层 refresh 失败（401）时的登出回调：token 已由 http 层清除，这里只更新 UI 状态
setUnauthorizedHandler(() => {
  useAuthStore.setState({ userName: null, status: 'anonymous' });
});
