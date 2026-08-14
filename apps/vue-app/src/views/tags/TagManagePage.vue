<script setup lang="ts">
/**
 * 标签管理：注册表 CRUD（写操作仅管理员）
 *
 * slug 创建后不可改（文章 tags 数组存 slug）；删除时后端自动
 * array_remove 级联清理所有文章中的该标签。
 */
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus';
import { createTag, deleteTag, updateTag } from '@/api/registry';
import { ApiError } from '@/api/http';
import { useRegistryStore } from '@/stores/registry';
import { coloredTagStyle, PREDEFINED_COLORS } from '@/utils/tag';
import type { TagInfo } from '@/types/api';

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
  dialogVisible.value = true;
}

function openEdit(row: TagInfo) {
  editingSlug.value = row.slug;
  form.slug = row.slug;
  form.name = row.name;
  form.color = row.color ?? '';
  dialogVisible.value = true;
}

async function handleSave() {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  saving.value = true;
  try {
    const payload = { name: form.name, color: form.color || null };
    if (editingSlug.value) {
      await updateTag(editingSlug.value, payload);
      ElMessage.success('标签已更新');
    } else {
      await createTag({ slug: form.slug, ...payload });
      ElMessage.success('标签已创建');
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

async function handleDelete(row: TagInfo) {
  try {
    await ElMessageBox.confirm(
      `确定删除标签「${row.name}」吗？所有文章中的该标签将一并移除。`,
      '删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    );
  } catch {
    return; // 用户取消
  }
  try {
    await deleteTag(row.slug);
    ElMessage.success('标签已删除');
    registry.invalidate();
    await load();
  } catch (e) {
    ElMessage.error(e instanceof ApiError ? e.message : '删除失败，请稍后重试');
  }
}

onMounted(load);
</script>

<template>
  <el-card shadow="never">
    <div class="mb-4 flex items-center justify-between">
      <span class="text-base font-medium">标签管理</span>
      <el-button type="primary" :icon="'Plus'" @click="openCreate">新建标签</el-button>
    </div>

    <el-table v-loading="loading" :data="registry.tags" stripe>
      <el-table-column label="标签" min-width="180">
        <template #default="{ row }">
          <el-tag effect="plain" :style="coloredTagStyle(row.color)">
            {{ row.name }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="别名" width="160">
        <template #default="{ row }">
          <el-tag size="small" type="info">{{ row.slug }}</el-tag>
        </template>
      </el-table-column>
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
      :title="editingSlug ? '编辑标签' : '新建标签'"
      width="420px"
      @closed="formRef?.resetFields()"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="别名" prop="slug">
          <el-input
            v-model="form.slug"
            :disabled="!!editingSlug"
            placeholder="如 vue（创建后不可改）"
          />
        </el-form-item>
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="如 Vue" />
        </el-form-item>
        <el-form-item label="颜色">
          <el-color-picker
            v-model="form.color"
            :predefine="PREDEFINED_COLORS"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>
