/**
 * 分类/标签注册表缓存（Pinia）
 *
 * 文章表单的下拉数据 + 管理页表格共用；分类/标签写操作后调用 invalidate()
 * 使缓存失效，页面重新拉取。
 */
import { defineStore } from 'pinia';
import { fetchCategories, fetchTags } from '@/api/registry';
import type { CategoryInfo, TagInfo } from '@/types/api';

export const useRegistryStore = defineStore('registry', {
  state: () => ({
    categories: [] as CategoryInfo[],
    tags: [] as TagInfo[],
    loaded: false,
  }),

  actions: {
    async load(force = false) {
      if (this.loaded && !force) return;
      const [categories, tags] = await Promise.all([fetchCategories(), fetchTags()]);
      this.categories = categories;
      this.tags = tags;
      this.loaded = true;
    },

    invalidate() {
      this.loaded = false;
    },

    categoryName(slug: string): string {
      return this.categories.find((c) => c.slug === slug)?.name ?? slug;
    },
  },
});
