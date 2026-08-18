<script setup lang="ts">
/**
 * 文章管理列表：筛选 + 表格 + 行内快速操作（发布切换/精选）+ 分页
 *
 * RBAC 行权限（与后端 admin.py 策略一致）：
 * - 编辑：blog:update:own 且作者本人且草稿（admin 有 update:any 全量）
 * - 发布/转草稿/精选：blog:publish（仅 admin，按钮由 v-permission 移除）
 * - 删除：blog:delete（仅 admin）
 * 列表本身按角色过滤（后端 admin_list_posts：admin 全量 / 作者仅自己）。
 */
import { onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { deletePost, fetchAdminPosts, patchPost } from '@/api/posts';
import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/auth';
import { useRegistryStore } from '@/stores/registry';
import { formatDateTime } from '@/utils/format';
import { coloredTagStyle } from '@/utils/tag';
import type { PostListItem } from '@/types/api';

const router = useRouter();
const auth = useAuthStore();
const registry = useRegistryStore();

const loading = ref(false);
const items = ref<PostListItem[]>([]);
const total = ref(0);

const filters = reactive({
  keyword: '',
  status: '' as '' | 'published' | 'draft',
  visibility: '' as '' | 'public' | 'private',
  category: '',
  page: 1,
  page_size: 10,
});

const statusMeta = {
  published: { label: '已发布', type: 'success' as const },
  draft: { label: '草稿', type: 'info' as const },
};
const visibilityMeta = {
  public: { label: '公开', type: 'primary' as const },
  private: { label: '私密', type: 'warning' as const },
};

let debounceTimer: ReturnType<typeof setTimeout> | undefined;

async function load() {
  loading.value = true;
  try {
    const data = await fetchAdminPosts({ ...filters });
    items.value = data.items;
    total.value = data.total;
  } catch (e) {
    ElMessage.error(e instanceof ApiError ? e.message : '加载失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

// 关键字 debounce 300ms，其余筛选即时刷新
watch(
  () => [filters.keyword] as const,
  () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      filters.page = 1;
      load();
    }, 300);
  },
);
watch(
  () => [filters.status, filters.visibility, filters.category] as const,
  () => {
    filters.page = 1;
    load();
  },
);

/** 资源级行权限：编辑自己名下的草稿（editor）；admin 全量（update:any） */
function canEditRow(row: PostListItem): boolean {
  if (auth.hasPermission('blog:update:any')) return true;
  return (
    auth.hasPermission('blog:update:own') &&
    row.author.id === auth.user?.id &&
    row.status === 'draft'
  );
}

/** 内联切换精选（无权限时 disabled，由 canEditRow 保证不触发） */
async function toggleFeatured(row: PostListItem, value: boolean | string | number) {
  try {
    const updated = await patchPost(row.id, { featured: Boolean(value) });
    Object.assign(row, updated);
    ElMessage.success(value ? '已设为精选' : '已取消精选');
  } catch (e) {
    ElMessage.error(e instanceof ApiError ? e.message : '操作失败，请稍后重试');
    row.featured = !row.featured; // 回滚开关
  }
}

/** 发布 ⇄ 转草稿 */
async function toggleStatus(row: PostListItem) {
  const next = row.status === 'published' ? 'draft' : 'published';
  try {
    const updated = await patchPost(row.id, { status: next });
    Object.assign(row, updated);
    ElMessage.success(next === 'published' ? '文章已发布' : '文章已转为草稿');
  } catch (e) {
    ElMessage.error(e instanceof ApiError ? e.message : '操作失败，请稍后重试');
  }
}

async function handleDelete(row: PostListItem) {
  try {
    await ElMessageBox.confirm(
      `确定删除文章「${row.title}」吗？此操作不可恢复。`,
      '删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    );
  } catch {
    return; // 用户取消
  }
  try {
    await deletePost(row.id);
    ElMessage.success('文章已删除');
    // 当前页删空时回退一页
    if (items.value.length === 1 && filters.page > 1) filters.page -= 1;
    await load();
  } catch (e) {
    ElMessage.error(e instanceof ApiError ? e.message : '删除失败，请稍后重试');
  }
}

function goEdit(row: PostListItem) {
  if (canEditRow(row)) router.push(`/posts/${row.id}/edit`);
}

onMounted(async () => {
  await registry.load();
  await load();
});
</script>

<template>
  <el-card shadow="never">
    <!-- 筛选栏 -->
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <el-input
        v-model="filters.keyword"
        placeholder="搜索标题"
        clearable
        class="w-56!"
        :prefix-icon="'Search'"
      />
      <el-select v-model="filters.status" placeholder="状态" clearable class="w-32!">
        <el-option label="已发布" value="published" />
        <el-option label="草稿" value="draft" />
      </el-select>
      <el-select v-model="filters.visibility" placeholder="可见性" clearable class="w-32!">
        <el-option label="公开" value="public" />
        <el-option label="私密" value="private" />
      </el-select>
      <el-select v-model="filters.category" placeholder="分类" clearable class="w-40!">
        <el-option
          v-for="c in registry.categories"
          :key="c.slug"
          :label="c.name"
          :value="c.slug"
        />
      </el-select>
      <div class="flex-1" />
      <el-button
        v-permission="'blog:create'"
        type="primary"
        :icon="'Plus'"
        @click="router.push('/posts/create')"
      >
        新建文章
      </el-button>
    </div>

    <el-table v-loading="loading" :data="items" stripe>
      <el-table-column label="标题" min-width="240">
        <template #default="{ row }">
          <el-link type="primary" :underline="false" @click="goEdit(row)">
            {{ row.title }}
          </el-link>
        </template>
      </el-table-column>
      <el-table-column label="分类" width="110">
        <template #default="{ row }">
          <el-tag
            size="small"
            effect="plain"
            :style="
              coloredTagStyle(
                registry.categories.find((c) => c.slug === row.category)?.color,
              )
            "
          >
            {{ row.category_name ?? registry.categoryName(row.category) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="标签" min-width="140">
        <template #default="{ row }">
          <el-tag v-for="t in row.tags.slice(0, 3)" :key="t" size="small" class="mr-1" type="info">
            {{ registry.tags.find((x) => x.slug === t)?.name ?? t }}
          </el-tag>
          <el-tag v-if="row.tags.length > 3" size="small" type="info">
            +{{ row.tags.length - 3 }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="statusMeta[row.status as 'published' | 'draft'].type" size="small">
            {{ statusMeta[row.status as 'published' | 'draft'].label }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="可见性" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="visibilityMeta[row.visibility as 'public' | 'private'].type" size="small">
            {{ visibilityMeta[row.visibility as 'public' | 'private'].label }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="精选" width="80" align="center">
        <template #default="{ row }">
          <el-switch
            v-permission="'blog:publish'"
            :model-value="row.featured"
            @change="toggleFeatured(row, $event)"
          />
        </template>
      </el-table-column>
      <el-table-column v-if="auth.hasPermission('blog:update:any')" label="作者" width="110">
        <template #default="{ row }">{{ row.author.user_name }}</template>
      </el-table-column>
      <el-table-column label="发布时间" width="150">
        <template #default="{ row }">{{ formatDateTime(row.published_at) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="200" align="center" fixed="right">
        <template #default="{ row }">
          <el-button v-if="canEditRow(row)" size="small" text type="primary" @click="goEdit(row)">
            编辑
          </el-button>
          <el-button
            v-permission="'blog:publish'"
            size="small"
            text
            type="warning"
            @click="toggleStatus(row)"
          >
            {{ row.status === 'published' ? '转草稿' : '发布' }}
          </el-button>
          <el-button
            v-permission="'blog:delete'"
            size="small"
            text
            type="danger"
            @click="handleDelete(row)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="mt-4 flex justify-end">
      <el-pagination
        v-model:current-page="filters.page"
        v-model:page-size="filters.page_size"
        :total="total"
        :page-sizes="[6, 10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        @current-change="load"
        @size-change="load"
      />
    </div>
  </el-card>
</template>
