/**
 * Vue 子应用入口
 *
 * 支持两种运行模式：
 * 1. qiankun 微前端模式（导出 bootstrap / mount / unmount 生命周期）
 * 2. 独立开发模式（直接挂载到 #app）
 */
import { createApp, type App as VueApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import { createPinia } from 'pinia';
import App from './App.vue';
import { routes } from './router';
import './styles/main.css';

const isQiankun = !!(window as any).__POWERED_BY_QIANKUN__;

let app: VueApp | null = null;
let router: ReturnType<typeof createRouter> | null = null;
let history: ReturnType<typeof createWebHistory> | null = null;

function render(props: any = {}) {
  const { container } = props;

  app = createApp(App);
  const pinia = createPinia();
  app.use(pinia);

  history = createWebHistory(isQiankun ? '/vue-app' : '/');
  router = createRouter({ history, routes });
  app.use(router);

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
