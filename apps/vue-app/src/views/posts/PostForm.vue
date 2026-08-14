<script setup lang="ts">
/**
 * 文章表单（创建/编辑共用）
 *
 * props:
 * - initial：编辑模式回填数据；undefined = 创建
 * - submitting：提交中（父组件控制按钮 loading）
 *
 * emits:
 * - submit(payload)：校验通过后抛出 PostCreatePayload（status 已按按钮语义设置）
 * - cancel：取消回列表
 */
import { reactive, ref, watch } from 'vue';
import { MdEditor } from 'md-editor-v3';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { useRegistryStore } from '@/stores/registry';
import { slugify } from '@/utils/slugify';
import type { PostCreatePayload, PostDetail } from '@/types/api';

const props = defineProps<{
  initial?: PostDetail;
  submitting?: boolean;
}>();
const emit = defineEmits<{
  submit: [payload: PostCreatePayload];
  cancel: [];
}>();

const registry = useRegistryStore();

const formRef = ref<FormInstance>();
const form = reactive({
  title: '',
  slug: '',
  category: '',
  tags: [] as string[],
  cover_image: '',
  excerpt: '',
  content: '',
  visibility: 'public' as 'public' | 'private',
  featured: false,
});

const rules: FormRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  slug: [
    { required: true, message: '请输入别名', trigger: 'blur' },
    { pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, message: '仅小写字母/数字/连字符', trigger: 'blur' },
  ],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
  content: [{ required: true, message: '请输入正文', trigger: 'blur' }],
};

// 编辑模式回填
watch(
  () => props.initial,
  (initial) => {
    if (!initial) return;
    form.title = initial.title;
    form.slug = initial.slug;
    form.category = initial.category;
    form.tags = [...initial.tags];
    form.cover_image = initial.cover_image ?? '';
    form.excerpt = initial.excerpt;
    form.content = initial.content;
    form.visibility = initial.visibility;
    form.featured = initial.featured;
  },
  { immediate: true },
);

/** 标题 → slug（可手动覆盖） */
function generateSlug() {
  form.slug = slugify(form.title);
  ElMessage.success('已生成别名');
}

/** 摘要从正文派生（与后端 derive_excerpt 同规则的精简版：去 markdown 语法取前 200 字） */
function generateExcerpt() {
  const plain = form.content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  form.excerpt = plain.slice(0, 200);
  ElMessage.success('已从正文生成摘要');
}

async function handleSubmit(status: 'draft' | 'published') {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  emit('submit', {
    slug: form.slug,
    title: form.title,
    excerpt: form.excerpt || null,
    content: form.content,
    category: form.category,
    tags: form.tags,
    cover_image: form.cover_image || null,
    visibility: form.visibility,
    status,
    featured: form.featured,
  });
}
</script>

<template>
  <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
    <el-card shadow="never" class="mb-4">
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="标题" prop="title">
            <el-input v-model="form.title" placeholder="文章标题" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="别名" prop="slug">
            <el-input v-model="form.slug" placeholder="URL slug">
              <template #append>
                <el-button @click="generateSlug">自动生成</el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="分类" prop="category">
            <el-select v-model="form.category" placeholder="选择分类" class="w-full">
              <el-option
                v-for="c in registry.categories"
                :key="c.slug"
                :label="c.name"
                :value="c.slug"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="16">
          <el-form-item label="标签">
            <el-select
              v-model="form.tags"
              multiple
              filterable
              allow-create
              placeholder="选择或输入标签（未注册标签需先在标签管理中创建）"
              class="w-full"
            >
              <el-option
                v-for="t in registry.tags"
                :key="t.slug"
                :label="t.name"
                :value="t.slug"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="封面 URL">
            <el-input v-model="form.cover_image" placeholder="https://...（可选）" />
          </el-form-item>
        </el-col>
        <el-col :span="4">
          <el-form-item label="可见性">
            <el-radio-group v-model="form.visibility">
              <el-radio value="public">公开</el-radio>
              <el-radio value="private">私密</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="4">
          <el-form-item label="精选">
            <el-switch v-model="form.featured" />
          </el-form-item>
        </el-col>
        <el-col v-if="form.cover_image" :span="4">
          <el-form-item label="预览">
            <el-image
              :src="form.cover_image"
              fit="cover"
              class="h-10 w-16 rounded border border-gray-200"
              :preview-src-list="[form.cover_image]"
              preview-teleported
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item label="摘要">
        <el-input
          v-model="form.excerpt"
          type="textarea"
          :rows="2"
          placeholder="留空时后端从正文自动派生"
        >
          <template #append>
            <el-button @click="generateExcerpt">从正文生成</el-button>
          </template>
        </el-input>
      </el-form-item>
    </el-card>

    <el-card shadow="never" class="mb-4">
      <el-form-item label="正文" prop="content" class="!mb-0">
        <div class="w-full">
          <MdEditor v-model="form.content" :toolbars-exclude="['github']" style="height: 600px" />
        </div>
      </el-form-item>
    </el-card>

    <div class="flex justify-center gap-3 pb-4">
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button type="info" :loading="submitting" @click="handleSubmit('draft')">
        保存草稿
      </el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit('published')">
        发布
      </el-button>
    </div>
  </el-form>
</template>
