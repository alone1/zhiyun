/**
 * 路由守卫：登录态校验 + RBAC 权限码校验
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

    // RBAC：meta.permissions 为 any-of 语义，未命中任一权限码则拦截
    const need = to.meta.permissions as string[] | undefined;
    if (need?.length && !need.some((p) => auth.hasPermission(p))) {
      ElMessage.warning('需要相应权限');
      return { path: '/dashboard' };
    }

    return true;
  });
}
