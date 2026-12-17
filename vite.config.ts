/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
import { copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * GitHub Pages 는 SPA 라우팅을 모르므로 /music-lab/explore/chords 같은 주소로 직접 접근하면 404.html 을 준다.
 * index.html 을 404.html 로 복사해 두면 어떤 경로든 앱이 열리고 라우터가 화면을 결정한다.
 */
function spaFallback(): Plugin {
  return {
    name: 'spa-fallback-404',
    apply: 'build',
    closeBundle() {
      const index = resolve('dist/index.html');
      if (existsSync(index)) copyFileSync(index, resolve('dist/404.html'));
    },
  };
}

// GitHub Pages 프로젝트 사이트는 https://<org>.github.io/<repo>/ 경로에서 서비스되므로
// 모든 정적 리소스 경로의 기준(base)을 /music-lab/ 으로 맞춘다.
export default defineConfig({
  base: '/music-lab/',
  plugins: [react(), tailwindcss(), spaFallback()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
