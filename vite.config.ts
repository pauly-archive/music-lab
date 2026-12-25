/// <reference types="vitest/config" />
import { defineConfig, runnerImport, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const alias = { '@': fileURLToPath(new URL('./src', import.meta.url)) };

/**
 * GitHub Pages 는 SPA 라우팅을 모르므로 /music-lab/explore/chords 같은 주소로 직접 접근하면 404.html 을 준다.
 * index.html 을 404.html 로 복사해 두면 어떤 경로든 앱이 열리고 라우터가 화면을 결정한다.
 * 404.html 로 열린 화면은 응답 코드가 404 라서 src/app/staticPages.ts 가 고른 주소마다 같은 내용의 html 을 만들어 200 으로 받게 한다.
 * GitHub Pages 는 /learn 요청에 learn.html 을 준다. 아래에 다른 주소가 있는 주소는 폴더와 겹쳐도 열리게 learn/index.html 도 만든다.
 * 마지막으로 200 을 받는 주소 목록을 dist/routes.json 에 쓰고, 목록의 주소마다 파일이 있는지 확인한다.
 */
function spaPages(): Plugin {
  return {
    name: 'spa-pages',
    apply: 'build',
    async closeBundle() {
      const index = resolve('dist/index.html');
      if (!existsSync(index)) return;
      copyFileSync(index, resolve('dist/404.html'));
      const { module } = await runnerImport<{ staticPages: () => string[]; routesFile: () => { app: string; routes: string[] } }>(resolve(root, 'src/app/staticPages.ts'), { configFile: false, root, resolve: { alias }, logLevel: 'error' });
      const pages = module.staticPages();
      const files = new Set(pages.map((p) => `${p}.html`));
      for (const p of pages) if (pages.some((q) => q.startsWith(`${p}/`))) files.add(`${p}/index.html`);
      for (const f of files) {
        const out = resolve('dist', f);
        if (existsSync(out)) throw new Error(`dist/${f} 가 이미 있어 덮어쓰지 않습니다`);
        mkdirSync(dirname(out), { recursive: true });
        copyFileSync(index, out);
      }
      console.log(`주소별 html ${files.size}개를 만들었습니다`);
      const routes = module.routesFile();
      const missing = routes.routes.filter((r) => !existsSync(resolve('dist', r === '' ? 'index.html' : r.endsWith('.html') ? r : `${r}.html`)));
      if (missing.length) throw new Error(`routes.json 의 주소에 맞는 파일이 없습니다: ${missing.join(', ')}`);
      writeFileSync(resolve('dist/routes.json'), `${JSON.stringify(routes, null, 2)}\n`);
      console.log(`routes.json 에 주소 ${routes.routes.length}개를 적었습니다`);
    },
  };
}

// GitHub Pages 프로젝트 사이트는 https://<org>.github.io/<repo>/ 경로에서 서비스되므로
// 모든 정적 리소스 경로의 기준(base)을 /music-lab/ 으로 맞춘다.
export default defineConfig({
  base: '/music-lab/',
  plugins: [react(), tailwindcss(), spaPages()],
  resolve: { alias },
  build: {
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
