<script setup lang="ts">
/**
 * 分类管理：注册表 CRUD（写操作仅管理员）
 *
 * slug 创建后不可改（文章 category 列松散引用）；删除时有文章引用返回 409。
 */
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus';
import { createCategory, deleteCategory, updateCategory } from '@/api/registry';
import { ApiError } from '@/api/http';
import { useRegistryStore } from '@/stores/registry';
import { PREDEFINED_COLORS } from '@/utils/tag';
import type { CategoryInfo } from '@/types/api';

const registry = useRegistryStore();

const loading = ref(false);
const dialogVisible = ref(false);
const saving = ref(false);
const editingSlug = ref<string | null>(null); // null = 新建

const formRef = ref<FormInstance>();
const form = reactive({
  slug: '',
  name: '',
  color: '',
  description: '',
});

const rules: FormRules = {
  slug: [
    { required: true, message: '请输入别名', trigger: 'blur' },
    { pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, message: '仅小写字母/数字/连字符', trigger: 'blur' },
  ],
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
};

async function load() {
  loading.value = true;
  try {
    await registry.load(true);
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editingSlug.value = null;
  form.slug = '';
  form.name = '';
  form.color = '';
  form.description = '';
  dialogVisible.value = true;
}

function openEdit(row: CategoryInfo) {
  editingSlug.value = row.slug;
  form.slug = row.slug;
  form.name = row.name;
  form.color = row.color ?? '';
  form.description = row.description ?? '';
  dialogVisible.value = true;
}

async function handleSave() {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  saving.value = true;
  try {
    const payload = {
      name: form.name,
      color: form.color || null,
      description: form.description || null,
    };
    if (editingSlug.value) {
      await updateCategory(editingSlug.value, payload);
      ElMessage.success('分类已更新');
    } else {
      await createCategory({ slug: form.slug, ...payload });
      ElMessage.success('分类已创建');
    }
    dialogVisible.value = false;
    registry.invalidate();
    await load();
  } catch (e) {
    ElMessage.error(e instanceof ApiError ? e.message : '操作失败，请稍后重试');
  } finally {
    saving.value = false;
  }
}

async function handleDelete(row: CategoryInfo) {
  try {
    await ElMessageBox.confirm(
      `确定删除分类「${row.name}」吗？`,
      '删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    );
  } catch {
    return; // 用户取消
  }
  try {
    await deleteCategory(row.slug);
    ElMessage.success('分类已删除');
    registry.invalidate();
    await load();
  } catch (e) {
    // 409：分类下还有文章，展示后端 message
    ElMessage.error(e instanceof ApiError ? e.message : '删除失败，请稍后重试');
  }
}

onMounted(load);
</script>

<template>
  <el-card shadow="never">
    <div class="mb-4 flex items-center justify-between">
      <span class="text-base font-medium">分类管理</span>
      <el-button type="primary" :icon="'Plus'" @click="openCreate">新建分类</el-button>
    </div>

    <el-table v-loading="loading" :data="registry.categories" stripe>
      <el-table-column label="分类" min-width="180">
        <template #default="{ row }">
          <span class="mr-2 inline-block h-3 w-3 rounded-sm align-middle" :style="{ backgroundColor: row.color || '#ccc' }" />
          <span class="align-middle">{{ row.name }}</span>
        </template>
      </el-table-column>
      <el-table-column label="别名" width="160">
        <template #default="{ row }">
          <el-tag size="small" type="info">{{ row.slug }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="description" label="描述" min-width="220" show-overflow-tooltip />
      <el-table-column prop="count" label="文章数" width="100" align="center" />
      <el-table-column label="操作" width="160" align="center">
        <template #default="{ row }">
          <el-button size="small" text type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" text type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-model="dialogVisible"
      :title="editingSlug ? '编辑分类' : '新建分类'"
      width="480px"
      @closed="formRef?.resetFields()"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="别名" prop="slug">
          <el-input
            v-model="form.slug"
            :disabled="!!editingSlug"
            placeholder="如 frontend（创建后不可改）"
          />
        </el-form-item>
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="如 前端" />
        </el-form-item>
        <el-form-item label="颜色">
          <el-color-picker
            v-model="form.color"
            :predefine="PREDEFINED_COLORS"
          />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>
