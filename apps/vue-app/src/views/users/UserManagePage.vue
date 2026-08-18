<script setup lang="ts">
/**
 * 用户管理（RBAC 动态分配角色）— 仅 admin 可见（user:read / user:update:role）
 *
 * 角色下拉：可给任意用户分配 viewer/editor/admin；
 * - 自己的行禁用（后端同样拒绝，防锁死）
 * - 分配成功后目标用户旧 token 的权限立即生效（后端缓存已失效）
 */
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { assignUserRole, fetchUsers } from '@/api/users';
import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/auth';
import { useRbacStore } from '@/stores/rbac';
import { formatDateTime } from '@/utils/format';
import type { AdminUserItem } from '@/types/api';

const auth = useAuthStore();
const rbac = useRbacStore();

const loading = ref(false);
const items = ref<AdminUserItem[]>([]);
const total = ref(0);

const filters = reactive({
  keyword: '',
  page: 1,
  page_size: 10,
});

let debounceTimer: ReturnType<typeof setTimeout> | undefined;

async function load() {
  loading.value = true;
  try {
    const data = await fetchUsers({ ...filters });
    items.value = data.items;
    total.value = data.total;
  } catch (e) {
    ElMessage.error(e instanceof ApiError ? e.message : '加载失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

// 关键字 debounce 300ms，与文章列表一致
function onKeywordInput() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    filters.page = 1;
    load();
  }, 300);
}

async function onRoleChange(row: AdminUserItem, role: string) {
  if (role === row.role) return;
  try {
    const updated = await assignUserRole(row.id, { role });
    Object.assign(row, updated);
    ElMessage.success(`已将「${row.user_name}」的角色更新为 ${rbac.roleName(role)}`);
  } catch (e) {
    ElMessage.error(e instanceof ApiError ? e.message : '角色更新失败');
    await load(); // 回滚下拉显示为原角色
  }
}

onMounted(() => {
  rbac.load(); // 字典幂等预取（中文名标签数据库驱动）
  load();
});
</script>

<template>
  <el-card shadow="never">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <el-input
        v-model="filters.keyword"
        placeholder="搜索用户名"
        clearable
        class="w-56!"
        :prefix-icon="'Search'"
        @input="onKeywordInput"
        @clear="onKeywordInput"
      />
      <span class="text-xs text-gray-400">分配角色后该用户旧 Token 立即获得新权限</span>
    </div>

    <el-table v-loading="loading" :data="items" stripe>
      <el-table-column prop="user_name" label="用户名" min-width="140" />
      <el-table-column label="邮箱" min-width="180">
        <template #default="{ row }">{{ row.email || '—' }}</template>
      </el-table-column>
      <el-table-column label="角色" width="140">
        <template #default="{ row }">
          <el-select
            :model-value="row.role"
            :disabled="row.id === auth.user?.id || !auth.hasPermission('user:update:role')"
            size="small"
            @change="onRoleChange(row, $event)"
          >
            <el-option
              v-for="r in Object.keys(rbac.roles)"
              :key="r"
              :label="rbac.roleName(r)"
              :value="r"
            />
          </el-select>
        </template>
      </el-table-column>
      <el-table-column label="权限" min-width="260">
        <template #default="{ row }">
          <el-tooltip placement="top" :content="row.permissions.map(rbac.permissionName).join('、')">
            <span>
              <el-tag v-for="p in row.permissions.slice(0, 3)" :key="p" size="small" class="mr-1" type="info">
                {{ rbac.permissionName(p) }}
              </el-tag>
              <el-tag v-if="row.permissions.length > 3" size="small" type="info">
                +{{ row.permissions.length - 3 }}
              </el-tag>
            </span>
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column label="注册时间" width="170">
        <template #default="{ row }">{{ formatDateTime(row.create_time) }}</template>
      </el-table-column>
    </el-table>

    <div class="mt-4 flex justify-end">
      <el-pagination
        v-model:current-page="filters.page"
        v-model:page-size="filters.page_size"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        @current-change="load"
        @size-change="load"
      />
    </div>
  </el-card>
</template>
