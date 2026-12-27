import { describe, expect, it } from 'vitest';
import { LESSONS } from '@/content/lessons';
import { routePages, routesFile, STATIC_DOCS, staticPages } from '@/app/staticPages';

// 라우터 경로는 App.tsx 원문에서 읽는다
const appSource = Object.values(import.meta.glob<string>('/src/app/App.tsx', { query: '?raw', import: 'default', eager: true }))[0] ?? '';

describe('미리 만드는 주소', () => {
  it('App.tsx 의 경로를 빠짐없이 다룬다', () => {
    const paths = [...appSource.matchAll(/<Route path="([^"]+)"/g)].map((m) => m[1]).filter((p) => p !== '*');
    expect(Object.keys(routePages()).sort()).toEqual([...new Set(paths)].sort());
  });
  it('매개변수가 없는 경로는 그 주소를 만들고 콘텐츠마다 주소를 만든다', () => {
    for (const [path, pages] of Object.entries(routePages())) if (!path.includes(':')) expect(pages).toEqual([path]);
    const pages = staticPages();
    for (const id of ['landing-in-love', 'ipchun']) expect(pages).toContain('library/songs/' + id);
    for (const id of ['zero-plus-zero', 'mirror', 'even-if-you-leave', 'goldfish', 'home', 'the-compass']) expect(pages).not.toContain('library/songs/' + id);
    for (const p of ['explore/chords', 'learn/level/1', 'library/songs/bach-bwv846-prelude', 'metal/genres/heavy-metal', 'my/settings']) expect(pages).toContain(p);
    expect(pages.filter((p) => /^learn\/(?!level\/)/.test(p))).toHaveLength(LESSONS.length);
    expect(new Set(pages).size).toBe(pages.length);
  });
});

describe('routes.json', () => {
  it('첫 화면과 미리 만드는 주소와 정적 문서를 끝 빗금 없이 적는다', () => {
    const file = routesFile();
    expect(file.app).toBe('music-lab');
    expect(file.routes[0]).toBe('');
    expect(file.routes).toEqual(['', ...staticPages(), ...STATIC_DOCS]);
    for (const r of ['explore/chords', 'lab/metronome', 'my/storage', 'privacy.html', 'terms.html']) expect(file.routes).toContain(r);
    expect(file.routes.filter((r) => r.endsWith('/') || r.startsWith('/'))).toEqual([]);
    expect(new Set(file.routes).size).toBe(file.routes.length);
    expect(JSON.stringify(routesFile())).toBe(JSON.stringify(file));
  });
  it('정적 문서는 public 폴더에 있다', () => {
    const docs = Object.keys(import.meta.glob('/public/*.html', { query: '?raw', import: 'default', eager: true }));
    for (const f of STATIC_DOCS) expect(docs).toContain(`/public/${f}`);
  });
});
