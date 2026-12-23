import { describe, expect, it } from 'vitest';
import { LESSONS } from '@/content/lessons';
import { routePages, staticPages } from '@/app/staticPages';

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
    for (const p of ['explore/chords', 'learn/level/1', 'library/songs/bach-bwv846-prelude', 'metal/genres/heavy-metal', 'my/settings']) expect(pages).toContain(p);
    expect(pages.filter((p) => /^learn\/(?!level\/)/.test(p))).toHaveLength(LESSONS.length);
    expect(new Set(pages).size).toBe(pages.length);
  });
});
