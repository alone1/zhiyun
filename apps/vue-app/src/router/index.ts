import type { RouteRecordRaw } from 'vue-router';

/**
 * 博客管理系统路由表
 *
 * - /login 公开；其余挂在 AdminLayout 下，需登录
 * - meta.permissions 的路由需命中任一权限码（守卫校验，any-of 语义）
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
        meta: { title: '分类管理', permissions: ['blog:category:manage'] },
      },
      {
        path: 'tags',
        name: 'tags',
        component: () => import('@/views/tags/TagManagePage.vue'),
        meta: { title: '标签管理', permissions: ['blog:tag:manage'] },
      },
      {
        path: 'users',
        name: 'users',
        component: () => import('@/views/users/UserManagePage.vue'),
        meta: { title: '用户管理', permissions: ['user:read'] },
      },
    ],
  },
];
