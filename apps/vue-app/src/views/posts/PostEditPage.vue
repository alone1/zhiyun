<script setup lang="ts">
/**
 * 编辑文章：按路由 id 拉取回填，提交 PUT 全量更新
 */
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import PostForm from './PostForm.vue';
import { fetchAdminPost, updatePost } from '@/api/posts';
import { ApiError } from '@/api/http';
import { useRegistryStore } from '@/stores/registry';
import type { PostCreatePayload, PostDetail } from '@/types/api';

const route = useRoute();
const router = useRouter();
const registry = useRegistryStore();

const loading = ref(true);
const submitting = ref(false);
const initial = ref<PostDetail>();

async function handleSubmit(payload: PostCreatePayload) {
  if (!initial.value) return;
  submitting.value = true;
  try {
    await updatePost(initial.value.id, payload);
    ElMessage.success('文章已更新');
    router.push('/posts');
  } catch (e) {
    ElMessage.error(e instanceof ApiError ? e.message : '保存失败，请稍后重试');
  } finally {
    submitting.value = false;
  }
}

onMounted(async () => {
  await registry.load();
  try {
    initial.value = await fetchAdminPost(route.params.id as string);
  } catch (e) {
    // 404（不存在）/ 403（无权限）时回列表
    ElMessage.error(e instanceof ApiError ? e.message : '加载失败，请稍后重试');
    router.replace('/posts');
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div v-loading="loading">
    <PostForm
      v-if="initial"
      :initial="initial"
      :submitting="submitting"
      @submit="handleSubmit"
      @cancel="router.push('/posts')"
    />
  </div>
</template>
