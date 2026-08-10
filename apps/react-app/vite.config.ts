import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 3001,
    // qiankun 开发环境跨域
    headers: {
      'Access-Control-Allow-Origin': '*',
    },
  },
  build: {
    // qiankun 要求 UMD 格式
    lib: {
      entry: 'src/main.tsx',
      name: 'reactApp',
      formats: ['umd'],
      fileName: () => 'react-app.js',
    },
  },
});
