<script setup lang="ts">
/**
 * 仪表盘：统计卡 + 精选文章 + 最近发布 + 分布图
 *
 * 图表规范（dataviz skill）：
 * - 分类注册表自带颜色，但 all-pairs 校验不通过（最差 CVD ΔE 0.4、
 *   正常视力 ΔE 10.1 < 15 硬失败），图内不做多色 categorical 编码
 * - 单 hue 条形图 + 每条直接标签：identity 由文本承载，颜色不承担区分职能
 * - 实体色保留在列表页 el-tag（色块 + 文本组合）与分类管理页
 */
import { nextTick, onMounted, onUnmounted, ref } from 'vue';
import * as echarts from 'echarts';
import { ElMessage } from 'element-plus';
import { fetchBlogMeta } from '@/api/blog';
import { fetchAdminPosts } from '@/api/posts';
import { ApiError } from '@/api/http';
import { useRegistryStore } from '@/stores/registry';
import { formatDate } from '@/utils/format';
import { coloredTagStyle } from '@/utils/tag';
import type { BlogMetaData } from '@/types/api';

const registry = useRegistryStore();

const loading = ref(true);
const meta = ref<BlogMetaData | null>(null);
const draftCount = ref(0);

const categoryChartEl = ref<HTMLElement>();
const tagChartEl = ref<HTMLElement>();
let charts: echarts.ECharts[] = [];

// 单 hue（palette 校验通过的 categorical slot 1）；文本色用 text tokens 而非系列色
const SERIES_HUE = '#2a78d6';
const TEXT_PRIMARY = '#0b0b0b';
const TEXT_SECONDARY = '#52514e';

function buildBarOption(names: string[], counts: number[]): echarts.EChartsOption {
  return {
    grid: { left: 8, right: 48, top: 8, bottom: 8, containLabel: true },
    xAxis: { type: 'value', show: false },
    yAxis: {
      type: 'category',
      data: names,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: TEXT_SECONDARY },
    },
    series: [
      {
        type: 'bar',
        data: counts,
        barWidth: 12, // thin marks
        itemStyle: { color: SERIES_HUE, borderRadius: [0, 4, 4, 0] },
        label: { show: true, position: 'right', color: TEXT_PRIMARY },
        emphasis: { itemStyle: { color: '#3987e5' } },
      },
    ],
    tooltip: { trigger: 'item', formatter: '{b}：{c} 篇' },
  };
}

function initCharts() {
  const m = meta.value;
  if (!m) return;

  if (categoryChartEl.value) {
    const cats = [...m.categories].sort((a, b) => b.count - a.count);
    const chart = echarts.init(categoryChartEl.value);
    chart.setOption(buildBarOption(cats.map((c) => c.name), cats.map((c) => c.count)));
    charts.push(chart);
  }
  if (tagChartEl.value) {
    const tags = m.tags.slice(0, 10);
    const chart = echarts.init(tagChartEl.value);
    chart.setOption(buildBarOption(tags.map((t) => t.name), tags.map((t) => t.count)));
    charts.push(chart);
  }
}

function handleResize() {
  charts.forEach((c) => c.resize());
}

onMounted(async () => {
  await registry.load();
  try {
    const [m, drafts] = await Promise.all([
      fetchBlogMeta(),
      fetchAdminPosts({ page: 1, page_size: 1, status: 'draft' }),
    ]);
    meta.value = m;
    draftCount.value = drafts.total;
  } catch (e) {
    ElMessage.error(e instanceof ApiError ? e.message : '加载失败，请稍后重试');
  } finally {
    loading.value = false;
  }
  await nextTick();
  initCharts();
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  charts.forEach((c) => c.dispose());
  charts = [];
});
</script>

<template>
  <div v-loading="loading">
    <!-- 统计卡 -->
    <el-row :gutter="16" class="mb-4">
      <el-col :span="6">
        <el-card shadow="never">
          <el-statistic title="已发布文章" :value="meta?.total_posts ?? 0" />
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="never">
          <el-statistic title="草稿" :value="draftCount" />
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="never">
          <el-statistic title="分类" :value="meta?.categories.length ?? 0" />
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="never">
          <el-statistic title="标签" :value="meta?.tags.length ?? 0" />
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="mb-4">
      <!-- 分类分布 -->
      <el-col :span="12">
        <el-card shadow="never">
          <template #header>
            <span class="font-medium">分类分布</span>
          </template>
          <div ref="categoryChartEl" class="h-64" />
        </el-card>
      </el-col>
      <!-- 标签 Top10 -->
      <el-col :span="12">
        <el-card shadow="never">
          <template #header>
            <span class="font-medium">标签 Top 10</span>
          </template>
          <div ref="tagChartEl" class="h-64" />
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <!-- 精选文章 -->
      <el-col :span="8">
        <el-card shadow="never">
          <template #header>
            <span class="font-medium">精选文章</span>
          </template>
          <template v-if="meta?.featured_post">
            <div class="mb-2 text-base text-gray-800">{{ meta.featured_post.title }}</div>
            <div class="flex items-center gap-2 text-xs text-gray-500">
              <el-tag
                size="small"
                effect="plain"
                :style="
                  coloredTagStyle(
                    registry.categories.find((c) => c.slug === meta?.featured_post?.category)
                      ?.color,
                  )
                "
              >
                {{ meta.featured_post.category_name ?? meta.featured_post.category }}
              </el-tag>
              <span>{{ formatDate(meta.featured_post.published_at) }}</span>
              <span>· {{ meta.featured_post.reading_time ?? '?' }} 分钟</span>
            </div>
          </template>
          <el-empty v-else description="暂无精选文章" :image-size="60" />
        </el-card>
      </el-col>

      <!-- 最近发布 -->
      <el-col :span="16">
        <el-card shadow="never">
          <template #header>
            <span class="font-medium">最近发布</span>
          </template>
          <el-table :data="meta?.recent_posts ?? []" size="small">
            <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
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
            <el-table-column label="状态" width="90" align="center">
              <template #default="{ row }">
                <el-tag :type="row.status === 'published' ? 'success' : 'info'" size="small">
                  {{ row.status === 'published' ? '已发布' : '草稿' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="发布时间" width="110">
              <template #default="{ row }">{{ formatDate(row.published_at) }}</template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>
