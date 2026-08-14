// 一次性脚本：从 react-app 的 posts.ts 生成后端种子 JSON
// 运行: node --experimental-strip-types scripts/extract_blog_posts.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { posts, categories, tags } from '../apps/react-app/src/data/posts.ts';

const out = {
  categories: categories.map(({ slug, name, color }) => ({ slug, name, color, description: null })),
  tags: tags.map(({ slug, name }) => ({ slug, name, color: null })),
  posts: posts.map((p) => ({
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    content: p.content.trim(), // 去掉模板字符串首尾换行
    cover_image: p.coverImage,
    category: p.category,
    tags: p.tags,
    published_at: p.publishedAt, // 'YYYY-MM-DD'
    updated_at: p.updatedAt ?? null,
    reading_time: p.readingTime,
    featured: p.featured ?? false,
  })),
};

mkdirSync(new URL('../backend/seed_data/', import.meta.url), { recursive: true });
writeFileSync(
  new URL('../backend/seed_data/blog_posts.json', import.meta.url),
  JSON.stringify(out, null, 2),
  'utf8',
);
console.log(`生成 ${out.posts.length} 篇文章, ${out.categories.length} 个分类, ${out.tags.length} 个标签`);
