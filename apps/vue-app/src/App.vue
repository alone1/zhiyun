<script setup lang="ts">
/**
 * Vue 子应用根组件
 * TODO: Phase 5 - 完善路由页面
 */
</script>

<template>
  <div class="min-h-screen p-8">
    <header class="mb-8">
      <nav class="flex gap-4">
        <router-link to="/" class="text-blue-600 hover:underline">首页</router-link>
        <router-link to="/demos" class="text-blue-600 hover:underline">交互演示</router-link>
        <router-link to="/dataviz" class="text-blue-600 hover:underline">数据可视化</router-link>
        <router-link to="/creative" class="text-blue-600 hover:underline">创意展示</router-link>
      </nav>
    </header>

    <router-view />
  </div>
</template>
