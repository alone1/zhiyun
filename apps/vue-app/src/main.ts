/**
 * 博客管理系统（Vue 子应用）入口
 *
 * 支持两种运行模式：
 * 1. qiankun 微前端模式（导出 bootstrap / mount / unmount 生命周期）
 * 2. 独立开发模式（直接挂载到 #app）
 *
 * 样式导入顺序：Tailwind（layered preflight）→ Element Plus → md-editor-v3。
 * 未分层的 EP/md 样式天然覆盖同特异度的 Tailwind 分层规则，最后导入者优先。
 */
import './styles/main.css';
import 'element-plus/dist/index.css';
import 'md-editor-v3/lib/style.css';

import { createApp, type App as VueApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import * as ElementPlusIconsVue from '@element-plus/icons-vue';
import App from './App.vue';
import { routes } from './router';
import { setupAuthGuard } from './router/guard';
import { permissionDirective } from './directives/permission';
import { useRbacStore } from './stores/rbac';

const isQiankun = !!(window as any).__POWERED_BY_QIANKUN__;

let app: VueApp | null = null;
let router: ReturnType<typeof createRouter> | null = null;
let history: ReturnType<typeof createWebHistory> | null = null;

function render(props: any = {}) {
  const { container } = props;

  app = createApp(App);
  const pinia = createPinia();
  app.use(pinia);

  app.use(ElementPlus, { locale: zhCn });
  // 全量注册图标（管理端体积不敏感，避免按需引入的样板代码）
  for (const [name, component] of Object.entries(ElementPlusIconsVue)) {
    app.component(name, component);
  }

  history = createWebHistory(isQiankun ? '/vue-app' : '/admin');
  router = createRouter({ history, routes });
  setupAuthGuard(router);
  app.use(router);

  // v-permission 按钮权限指令（qiankun 每次 mount 重建 app 时重新注册）
  app.directive('permission', permissionDirective);

  // RBAC 字典预取（公开接口，失败静默降级，不阻塞渲染）
  useRbacStore().load();

  if (props.globalState) {
    app.provide('globalState', props.globalState);
  }

  const dom = container
    ? container.querySelector('#app')
    : document.getElementById('app');

  app.mount(dom!);
}

// ---- qiankun 生命周期 ----

export async function bootstrap() {
  console.log('[Vue App] bootstrapped');
}

export async function mount(props: any) {
  console.log('[Vue App] mounted', props);
  render(props);
}

export async function unmount() {
  console.log('[Vue App] unmounted');
  app?.unmount();
  app = null;
  history?.destroy();
  history = null;
}

// 独立运行时
if (!isQiankun) {
  render();
}
