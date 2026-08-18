/**
 * v-permission 按钮权限指令（RBAC）
 *
 * 用法：
 *   <el-button v-permission="'blog:create'">新建</el-button>              // 单个权限码
 *   <el-button v-permission="['blog:create', 'blog:update:own']">…</el-button> // 任一命中
 *   <el-button v-permission.all="['blog:create', 'blog:publish']">…</el-button> // 全部命中
 *
 * 无权限时从 DOM 移除元素（非隐藏），权限判断取 auth store 的 hasPermission
 * （/auth/me permissions 权威，旧后端按 role 兜底映射）。
 */
import type { Directive } from 'vue';
import { useAuthStore } from '@/stores/auth';

function resolveHasPermission(value: unknown, all: boolean): boolean {
  const auth = useAuthStore();
  const codes = (Array.isArray(value) ? value : [value]) as string[];
  return all
    ? codes.every((c) => auth.hasPermission(c))
    : codes.some((c) => auth.hasPermission(c));
}

export const permissionDirective: Directive<HTMLElement, unknown> = {
  mounted(el, binding) {
    if (!resolveHasPermission(binding.value, !!binding.modifiers.all)) {
      el.remove();
    }
  },
  // 权限变化（如重新拉 /auth/me）后重判；元素已被移除则跳过
  updated(el, binding) {
    if (!el.isConnected) return;
    if (!resolveHasPermission(binding.value, !!binding.modifiers.all)) {
      el.remove();
    }
  },
};
