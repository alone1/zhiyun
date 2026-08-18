<script setup lang="ts">
/**
 * 管理端布局：侧边菜单 + 顶栏（用户信息/登出）+ 内容区
 */
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useAuthStore } from '@/stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const activeMenu = computed(() => route.path);

/** 侧边菜单按 RBAC 权限码过滤（仪表盘/文章管理登录即可见） */
const menuItems = computed(() => {
  const items = [
    { path: '/dashboard', title: '仪表盘', icon: 'Odometer' },
    { path: '/posts', title: '文章管理', icon: 'Document' },
  ];
  if (auth.hasPermission('blog:category:manage')) {
    items.push({ path: '/categories', title: '分类管理', icon: 'Folder' });
  }
  if (auth.hasPermission('blog:tag:manage')) {
    items.push({ path: '/tags', title: '标签管理', icon: 'CollectionTag' });
  }
  if (auth.hasPermission('user:read')) {
    items.push({ path: '/users', title: '用户管理', icon: 'User' });
  }
  return items;
});

/** 顶栏角色标签：admin 红 / editor 橙 / viewer 灰（角色名来自 me.role_name，数据库驱动） */
const roleTag = computed(() => {
  const role = auth.user?.role ?? '';
  return {
    text: auth.user?.role_name ?? (role || '作者'),
    type: role === 'admin' ? ('danger' as const) : role === 'editor' ? ('warning' as const) : ('info' as const),
  };
});

async function handleLogout() {
  await auth.logout();
  ElMessage.success('已退出登录');
  router.push('/login');
}
</script>

<template>
  <el-container class="h-screen">
    <el-aside width="220px" class="border-r border-gray-200">
      <div class="flex h-15 items-center justify-center border-b border-gray-200">
        <span class="text-lg font-semibold text-gray-800">智云博客管理</span>
      </div>
      <el-menu :default-active="activeMenu" router class="border-r-0!">
        <el-menu-item v-for="item in menuItems" :key="item.path" :index="item.path">
          <el-icon><component :is="item.icon" /></el-icon>
          <span>{{ item.title }}</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="flex items-center justify-between border-b border-gray-200">
        <span class="text-sm text-gray-500">{{ route.meta.title ?? '' }}</span>
        <el-dropdown trigger="click">
          <span class="flex cursor-pointer items-center gap-2 outline-none">
            <el-avatar :size="28" class="bg-blue-500">
              {{ auth.user?.user_name?.charAt(0).toUpperCase() }}
            </el-avatar>
            <span class="text-sm text-gray-700">{{ auth.user?.user_name }}</span>
            <el-tag size="small" :type="roleTag.type">
              {{ roleTag.text }}
            </el-tag>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="handleLogout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </el-header>

      <el-main class="bg-gray-50">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>
