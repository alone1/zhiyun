/**
 * qiankun 微前端注册配置
 *
 * TODO: Phase 6 - 安装 qiankun 后取消注释并实现完整注册
 *
 * import { registerMicroApps, start, initGlobalState } from 'qiankun';
 *
 * const initialState = {
 *   user: null,
 *   token: null,
 *   theme: 'light' as const,
 * };
 *
 * export const globalState = initGlobalState(initialState);
 *
 * registerMicroApps([
 *   {
 *     name: 'react-app',
 *     entry: '//localhost:3001',
 *     container: '#micro-app-container',
 *     activeRule: (location) =>
 *       ['/portfolio', '/blog', '/admin', '/projects'].some(
 *         (route) => location.pathname.startsWith(route)
 *       ),
 *   },
 *   {
 *     name: 'vue-app',
 *     entry: '//localhost:3002',
 *     container: '#micro-app-container',
 *     activeRule: (location) =>
 *       ['/demos', '/dataviz', '/creative', '/playground'].some(
 *         (route) => location.pathname.startsWith(route)
 *       ),
 *   },
 * ]);
 *
 * start({ sandbox: { experimentalStyleIsolation: true }, prefetch: 'all' });
 */

export const MICRO_APPS_CONFIG = {
  reactApp: {
    name: 'react-app',
    devEntry: '//localhost:3001',
    prodEntry: '/react-app/',
    routes: ['/portfolio', '/blog', '/admin', '/projects'],
  },
  vueApp: {
    name: 'vue-app',
    devEntry: '//localhost:3002',
    prodEntry: '/vue-app/',
    routes: ['/demos', '/dataviz', '/creative', '/playground'],
  },
} as const;
