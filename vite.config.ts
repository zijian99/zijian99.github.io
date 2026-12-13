import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // 避免 chunk 名暴露第三方库名，同时拆分渲染引擎代码
        manualChunks(id) {
          if (id.includes('node_modules')) {
            return 'engine-core';
          }
          return undefined;
        },
      },
    },
  },
});
