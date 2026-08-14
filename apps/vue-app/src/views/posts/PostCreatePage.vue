<script setup lang="ts">
/**
 * 新建文章：PostForm 的薄包装
 */
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import PostForm from './PostForm.vue';
import { createPost } from '@/api/posts';
import { ApiError } from '@/api/http';
import { useRegistryStore } from '@/stores/registry';
import type { PostCreatePayload } from '@/types/api';

const router = useRouter();
const registry = useRegistryStore();
const submitting = ref(false);

async function handleSubmit(payload: PostCreatePayload) {
  submitting.value = true;
  try {
    await createPost(payload);
    ElMessage.success(payload.status === 'published' ? '文章已发布' : '草稿已保存');
    router.push('/posts');
  } catch (e) {
    ElMessage.error(e instanceof ApiError ? e.message : '保存失败，请稍后重试');
  } finally {
    submitting.value = false;
  }
}

onMounted(() => registry.load());
</script>

<template>
  <PostForm :submitting="submitting" @submit="handleSubmit" @cancel="router.push('/posts')" />
</template>
