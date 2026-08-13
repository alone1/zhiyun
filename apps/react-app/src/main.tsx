/**
 * React 子应用入口
 *
 * 支持两种运行模式：
 * 1. qiankun 微前端模式（导出 bootstrap / mount / unmount 生命周期）
 * 2. 独立开发模式（直接渲染到 #root）
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { useAuthStore } from './stores/authStore';
import './styles/globals.css';

// 判断是否在 qiankun 环境中运行
const isQiankun = !!(window as any).__POWERED_BY_QIANKUN__;

let root: ReactDOM.Root | null = null;

function render(props: any = {}) {
  const { container } = props;
  const dom = container ? container.querySelector('#root') : document.getElementById('root');

  // 启动时用 refresh token 恢复会话（幂等，fire-and-forget，不阻塞首屏）
  void useAuthStore.getState().restore();

  root = ReactDOM.createRoot(dom!);
  root.render(
    <React.StrictMode>
      <BrowserRouter basename={isQiankun ? '/react-app' : '/'}>
        <App globalState={props.globalState} />
      </BrowserRouter>
    </React.StrictMode>,
  );
}

// ---- qiankun 生命周期 ----

export async function bootstrap() {
  console.log('[React App] bootstrapped');
}

export async function mount(props: any) {
  console.log('[React App] mounted', props);
  render(props);
}

export async function unmount() {
  console.log('[React App] unmounted');
  root?.unmount();
  root = null;
}

// 独立运行时（非 qiankun 环境，如本地开发）
if (!isQiankun) {
  render();
}
