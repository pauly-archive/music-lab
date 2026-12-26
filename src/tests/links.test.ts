import { describe, expect, it } from 'vitest';
import { staticPages } from '@/app/staticPages';

// 코드와 콘텐츠에 적힌 앱 안 주소가 실제로 있는 화면을 가리키는지 확인합니다. 주간 링크 점검에서 나온 끊긴 링크가 다시 생기지 않게 합니다.
const sources = import.meta.glob<string>(['/src/**/*.ts', '/src/**/*.tsx', '!/src/tests/**'], { query: '?raw', import: 'default', eager: true });
const ROOTS = ['learn', 'explore', 'practice', 'lab', 'library', 'metal', 'my', 'login'];
const PATH = new RegExp(`["'\`](/(?:${ROOTS.join('|')})(?:/[A-Za-z0-9._-]+)*)(?:[?#][^"'\`]*)?["'\`]`, 'g');

function links(): { file: string; path: string }[] {
  const out: { file: string; path: string }[] = [];
  for (const [file, text] of Object.entries(sources)) {
    if (file.endsWith('/app/App.tsx') || file.endsWith('/app/staticPages.ts')) continue;
    for (const m of text.matchAll(PATH)) out.push({ file, path: m[1] });
  }
  return out;
}

describe('앱 안 링크', () => {
  it('코드와 콘텐츠의 주소가 모두 실제 화면입니다', () => {
    const pages = new Set(staticPages());
    const found = links();
    expect(found.length).toBeGreaterThan(100);
    const broken = found.filter((l) => !pages.has(l.path.slice(1))).map((l) => `${l.file} ${l.path}`);
    expect([...new Set(broken)]).toEqual([]);
  });

  it('주간 점검에서 나온 두 주소를 바로잡았습니다', () => {
    const paths = new Set(links().map((l) => l.path));
    expect(paths.has('/practice/metronome')).toBe(false);
    expect(paths.has('/metal/techniques/palm-muting')).toBe(false);
    expect(paths.has('/lab/metronome')).toBe(true);
    expect(paths.has('/metal/techniques/palm-mute')).toBe(true);
  });
});
