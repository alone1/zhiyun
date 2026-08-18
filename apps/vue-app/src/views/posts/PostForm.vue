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
import { defineComponent, h, reactive, ref, watch, type VNode } from 'vue';
import { MdEditor, NormalToolbar, allToolbar, type ToolbarNames } from 'md-editor-v3';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { uploadImage } from '@/api/upload';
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
    .replace(/<[^>]*>/g, ' ') // 先剥离 HTML 标签（如居中块 <div class="...">），避免残留标签文本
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

// ── 编辑器自定义工具栏：居中按钮 ────────────────────────────────
// md-editor-v3 v6 机制：toolbars 中的 number 索引对应 defToolbars VNode 数组元素，
// clone 渲染时自动注入 insert(generate)（generate 接收选中文本，返回 InsertParam）。
// 居中标记用 class 而非 inline style：react-app 发布页 rehype-sanitize 默认 schema
// 放行 class、不放行 style，两边渲染行为一致。
// 注意：块级 HTML 内的 markdown 语法不会被解析，居中块内写纯文本或 HTML（如 <h2>）。

const CenterToolbar = defineComponent({
  name: 'CenterToolbar',
  // 声明 clone 时注入的 props，避免落入 attrs 产生多余警告
  props: {
    insert: { type: Function, default: undefined },
    theme: String,
    previewTheme: String,
    language: String,
    codeTheme: String,
    disabled: Boolean,
    showToolbarName: Boolean,
  },
  setup(props) {
    return () =>
      h(
        NormalToolbar,
        {
          title: '居中（块内支持 HTML）',
          onClick: () => {
            props.insert?.((selected: string) => ({
              targetValue: `<div class="md-text-center">\n\n${selected || '居中内容'}\n\n</div>`,
              select: false,
            }));
          },
        },
        {
          // 居中图标：三条横线，中线居中
          default: () =>
            h('svg', { viewBox: '0 0 16 16', width: '14', height: '14' }, [
              h('line', { x1: '3', y1: '4', x2: '13', y2: '4', stroke: 'currentColor', 'stroke-width': '2' }),
              h('line', { x1: '5', y1: '8', x2: '11', y2: '8', stroke: 'currentColor', 'stroke-width': '2' }),
              h('line', { x1: '2', y1: '12', x2: '14', y2: '12', stroke: 'currentColor', 'stroke-width': '2' }),
            ]),
        },
      );
  },
});

// 类型声明为 string | VNode，但运行时按数组索引取元素（源码 barRender 支持 instanceof Array）
const defToolbars = [h(CenterToolbar)] as unknown as VNode;
const toolbars = allToolbar.filter((t) => t !== 'github') as ToolbarNames[];
toolbars.splice(toolbars.indexOf('title') + 1, 0, 0); // 0 = defToolbars[0]，插在标题按钮旁

// ── 图片上传（编辑器 onUploadImg + 封面共用 uploadImage）──────

const UPLOAD_MAX_SIZE = 10 * 1024 * 1024; // 与后端 MAX_SIZE 一致，前端先行拦截
/** md-editor-v3 onUploadImg：顺序上传；部分失败也回调成功项（空数组 = 全部失败，不插入） */
async function handleUploadImg(files: File[], callback: (urls: string[]) => void) {
  const urls: string[] = [];

  for (const file of files) {
    if (file.size > UPLOAD_MAX_SIZE) {
      ElMessage.error(`「${file.name}」超过 10MB，已跳过`);
      continue;
    }
    try {
      const { url } = await uploadImage(file);
      urls.push(url);
    } catch (err) {
      // ApiError.message 即后端信封 message（中文）；401 过期时 http.ts 已触发登出
      const msg = err instanceof Error ? err.message : '未知错误';
      ElMessage.error(`「${file.name}」上传失败：${msg}`);
    }
  }

  callback(urls);
}

const coverInputRef = ref<HTMLInputElement>();
const uploadingCover = ref(false);

function pickCover() {
  coverInputRef.value?.click();
}

/** 封面图上传：本地校验后复用 uploadImage，成功回填 cover_image */
async function onCoverPicked(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = ''; // 复位，允许再次选择同一文件
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    ElMessage.error('只允许上传图片文件');
    return;
  }
  if (file.size > UPLOAD_MAX_SIZE) {
    ElMessage.error('图片不能超过 10MB');
    return;
  }

  uploadingCover.value = true;
  try {
    const { url } = await uploadImage(file);
    form.cover_image = url;
    ElMessage.success('封面上传成功');
  } catch (err) {
    const msg = err instanceof Error ? err.message : '未知错误';
    ElMessage.error(`封面上传失败：${msg}`);
  } finally {
    uploadingCover.value = false;
  }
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
            <el-input v-model="form.cover_image" placeholder="https://...（可选）">
              <template #append>
                <el-button :loading="uploadingCover" @click="pickCover">上传</el-button>
              </template>
            </el-input>
            <input
              ref="coverInputRef"
              type="file"
              accept="image/*"
              class="hidden"
              @change="onCoverPicked"
            />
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
            <!-- 精选属 publish 级策展，仅 admin 可见可操作（后端同样拒绝非 admin） -->
            <el-switch v-permission="'blog:publish'" v-model="form.featured" />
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
      <el-form-item label="正文" prop="content" class="mb-0!">
        <div class="w-full">
          <MdEditor
            v-model="form.content"
            :toolbars="toolbars"
            :def-toolbars="defToolbars"
            :on-upload-img="handleUploadImg"
            style="height: 600px"
          />
        </div>
      </el-form-item>
    </el-card>

    <div class="flex justify-center gap-3 pb-4">
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button type="info" :loading="submitting" @click="handleSubmit('draft')">
        保存草稿
      </el-button>
      <!-- 发布需 blog:publish（仅 admin）；editor 创建的内容由后端静默落为草稿 -->
      <el-button
        v-permission="'blog:publish'"
        type="primary"
        :loading="submitting"
        @click="handleSubmit('published')"
      >
        发布
      </el-button>
    </div>
  </el-form>
</template>
