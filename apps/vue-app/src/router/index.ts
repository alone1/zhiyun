import type { RouteRecordRaw } from 'vue-router';

/**
 * 博客管理系统路由表
 *
 * - /login 公开；其余挂在 AdminLayout 下，需登录
 * - meta.admin 的路由仅管理员可见（守卫校验）
 */
export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/login/LoginPage.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    path: '/',
    component: () => import('@/layouts/AdminLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/views/dashboard/DashboardPage.vue'),
        meta: { title: '仪表盘' },
      },
      {
        path: 'posts',
        name: 'posts',
        component: () => import('@/views/posts/PostListPage.vue'),
        meta: { title: '文章管理' },
      },
      {
        path: 'posts/create',
        name: 'post-create',
        component: () => import('@/views/posts/PostCreatePage.vue'),
        meta: { title: '新建文章' },
      },
      {
        path: 'posts/:id/edit',
        name: 'post-edit',
        component: () => import('@/views/posts/PostEditPage.vue'),
        meta: { title: '编辑文章' },
      },
      {
        path: 'categories',
        name: 'categories',
        component: () => import('@/views/categories/CategoryManagePage.vue'),
        meta: { title: '分类管理', admin: true },
      },
      {
        path: 'tags',
        name: 'tags',
        component: () => import('@/views/tags/TagManagePage.vue'),
        meta: { title: '标签管理', admin: true },
      },
    ],
  },
];
