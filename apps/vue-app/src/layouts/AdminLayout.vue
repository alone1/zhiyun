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

const menuItems = computed(() => [
  { path: '/dashboard', title: '仪表盘', icon: 'Odometer' },
  { path: '/posts', title: '文章管理', icon: 'Document' },
  ...(auth.isAdmin
    ? [
        { path: '/categories', title: '分类管理', icon: 'Folder' },
        { path: '/tags', title: '标签管理', icon: 'CollectionTag' },
      ]
    : []),
]);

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
            <el-tag size="small" :type="auth.isAdmin ? 'danger' : 'info'">
              {{ auth.isAdmin ? '管理员' : '作者' }}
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
