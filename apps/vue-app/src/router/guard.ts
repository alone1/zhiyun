/**
 * 路由守卫：登录态校验 + 管理员路由权限
 */
import type { Router } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useAuthStore } from '@/stores/auth';

export function setupAuthGuard(router: Router): void {
  router.beforeEach(async (to) => {
    const auth = useAuthStore();

    // 公开页：已登录访问 /login 时直接进 dashboard
    if (to.meta.public) {
      if (auth.status === 'authenticated') return { path: '/dashboard' };
      return true;
    }

    // 首次导航：尝试会话恢复（restore 幂等，仅 restoring 状态执行一次）
    if (auth.status === 'restoring') {
      await auth.restore();
    }

    if (auth.status !== 'authenticated') {
      return { path: '/login', query: { redirect: to.fullPath } };
    }

    if (to.meta.admin && !auth.isAdmin) {
      ElMessage.warning('需要管理员权限');
      return { path: '/dashboard' };
    }

    return true;
  });
}
