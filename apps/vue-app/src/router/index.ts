import type { RouteRecordRaw } from 'vue-router';

/**
 * Vue 子应用路由表
 * TODO: Phase 5 - 完善各页面组件
 */
export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('../pages/home.vue'),
  },
  {
    path: '/demos',
    component: () => import('../pages/demos/index.vue'),
  },
  {
    path: '/dataviz',
    component: () => import('../pages/dataviz/index.vue'),
  },
  {
    path: '/creative',
    component: () => import('../pages/creative/index.vue'),
  },
  {
    path: '/playground',
    component: () => import('../pages/playground/index.vue'),
  },
];
