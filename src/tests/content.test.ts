import { TECHNIQUES } from '@/content/metal/techniques';
import { GENRES } from '@/content/metal/genres';
import { ARTISTS } from '@/content/metal/artists';
import { GEAR } from '@/content/metal/gear';
import { SCALE_TYPES } from '@/engine/theory/scales/catalog';
import { INTERVAL_NOTES } from '@/engine/theory/intervals';
import * as RHYTHM from '@/content/rhythm-section';
import { describe, expect, it } from 'vitest';
import { LESSONS, LESSON_MAP } from '@/content/lessons';
import { TERMS, TERM_MAP } from '@/content/dictionary';
import { CURRICULUM } from '@/content/curriculum';
import type { Block } from '@/content/types';
import { parseChordSymbol } from '@/engine/theory/chords/parse';
import { SCALE_TYPE_MAP } from '@/engine/theory/scales/catalog';
import { CHORD_TYPES } from '@/engine/theory/chords/catalog';
import { analyzeInterval } from '@/engine/theory/intervals';
import { Note } from 'tonal';
// Vite 의 ?raw 가져오기는 기본 내보내기로 문자열을 준다.
// eslint-disable-next-line import/default
import appSource from '@/app/App.tsx?raw';

const MIDDLE_DOT = '\u00B7';

function walk(blocks: Block[], fn: (b: Block) => void) {
  for (const b of blocks) {
    fn(b);
    if (b.type === 'more') walk(b.blocks, fn);
  }
}

function texts(blocks: Block[]): string[] {
  const out: string[] = [];
  walk(blocks, (b) => {
    if (b.type === 'p' || b.type === 'note' || b.type === 'h') out.push(b.text);
    if (b.type === 'list') out.push(...b.items);
    if (b.type === 'table') out.push(...b.head, ...b.rows.flat(), b.caption ?? '');
    if (b.type === 'more') out.push(b.summary);
  });
  return out;
}

const LINK = /\[\[([^|\]]+)(?:\|[^\]]*)?\]\]/g;

describe('레슨 콘텐츠', () => {
  it('레슨 id는 중복이 없다', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
  });

  it('모든 레슨은 커리큘럼에 있는 레벨에 속한다', () => {
    const levels = new Set(CURRICULUM.map((l) => l.level));
    for (const l of LESSONS) expect(levels.has(l.level), l.id).toBe(true);
  });

  it('커리큘럼은 레벨 1부터 12까지 있다', () => {
    expect(CURRICULUM.map((l) => l.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it('인라인 링크의 용어와 레슨이 모두 존재한다', () => {
    for (const l of LESSONS) {
      const all = [...texts(l.blocks), ...l.keyPoints, ...(l.quiz?.map((q) => q.q) ?? [])];
      for (const t of all) {
        for (const m of t.matchAll(LINK)) {
          const target = m[1];
          if (target.startsWith('term:')) expect(TERM_MAP[target.slice(5)], `${l.id}: ${target}`).toBeTruthy();
          if (target.startsWith('lesson:')) expect(LESSON_MAP[target.slice(7)], `${l.id}: ${target}`).toBeTruthy();
        }
      }
      for (const t of l.terms ?? []) expect(TERM_MAP[t], `${l.id} terms: ${t}`).toBeTruthy();
    }
  });

  it('코드, 음계, 음정 블록은 이론 엔진으로 해석된다', () => {
    for (const l of LESSONS) {
      walk(l.blocks, (b) => {
        if (b.type === 'chord') expect(parseChordSymbol(b.symbol), `${l.id}: ${b.symbol}`).not.toBeNull();
        if (b.type === 'chords') for (const s of b.symbols) expect(parseChordSymbol(s), `${l.id}: ${s}`).not.toBeNull();
        if (b.type === 'scale') expect(SCALE_TYPE_MAP[b.scale], `${l.id}: ${b.scale}`).toBeTruthy();
        if (b.type === 'interval') expect(analyzeInterval(b.from, b.to).name).not.toBe('');
        if (b.type === 'notes') for (const n of b.notes) expect(Note.get(n).midi, `${l.id}: ${n}`).not.toBeNull();
        if (b.type === 'voicings')
          for (const v of b.items) {
            expect(v.label, l.id).not.toBe('');
            expect(v.notes.length, `${l.id}: ${v.label}`).toBeGreaterThan(0);
            for (const n of v.notes) expect(Note.get(n).midi, `${l.id}: ${v.label} ${n}`).not.toBeNull();
          }
      });
    }
  });

  it('퀴즈 정답 번호가 보기 범위 안에 있다', () => {
    for (const l of LESSONS) for (const q of l.quiz ?? []) expect(q.answer).toBeLessThan(q.choices.length);
  });

  it('코드 카탈로그가 참조하는 레슨이 존재한다', () => {
    for (const c of CHORD_TYPES) for (const id of c.lessons ?? []) expect(LESSON_MAP[id], `${c.id}: ${id}`).toBeTruthy();
  });

  it('가운데점 문자를 쓰지 않는다', () => {
    for (const l of LESSONS) {
      expect(JSON.stringify(l).includes(MIDDLE_DOT), l.id).toBe(false);
    }
    expect(JSON.stringify(TERMS).includes(MIDDLE_DOT)).toBe(false);
  });
});

describe('용어 사전', () => {
  it('용어 id는 중복이 없고, 관련 용어와 레슨이 존재한다', () => {
    expect(new Set(TERMS.map((t) => t.id)).size).toBe(TERMS.length);
    for (const t of TERMS) {
      for (const r of t.related ?? []) expect(TERM_MAP[r], `${t.id} related ${r}`).toBeTruthy();
      for (const r of t.lessons ?? []) expect(LESSON_MAP[r], `${t.id} lesson ${r}`).toBeTruthy();
    }
  });
});

describe('내부 링크', () => {
  // App.tsx 의 Route path 를 읽어, 콘텐츠의 내부 링크가 실제 화면으로 이어지는지 확인한다.
  const routes = [...appSource.matchAll(/path="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((p) => p !== '*')
    .map((p) => new RegExp(`^/${p.replace(/:[^/]+/g, '[^/]+')}$`));
  const ok = (href: string) => href === '/' || routes.some((r) => r.test(href.split(/[?#]/)[0]));

  it('레슨, 용어, 커리큘럼의 내부 링크가 모두 실제 경로이다', () => {
    const hrefs: string[] = [];
    const collect = (s: string) => {
      for (const m of s.matchAll(LINK)) if (m[1].startsWith('/')) hrefs.push(m[1]);
    };
    for (const l of LESSONS) {
      texts(l.blocks).forEach(collect);
      walk(l.blocks, (b) => {
        if (b.type === 'tools') hrefs.push(...b.links.map((x) => x.to));
      });
    }
    for (const t of TERMS) {
      if (t.tool) hrefs.push(t.tool.to);
      if (t.body) collect(t.body);
    }
    for (const lv of CURRICULUM) hrefs.push(...lv.tools.map((x) => x.to));
    const bad = hrefs.filter((h) => !ok(h));
    expect(bad).toEqual([]);
  });
});

describe('용어 사전 문장', () => {
  // 명사로 끊고 마침표를 찍은 조각 문장을 막는다. 모든 문장은 서술어로 끝나야 한다.
  it('정의, 설명, 용어 차이는 모두 완결된 문장이다', () => {
    const bad: string[] = [];
    for (const t of TERMS)
      for (const text of [t.short, t.body, t.usage])
        for (const sentence of (text ?? '').split(/(?<=\.)\s+/).filter(Boolean))
          if (!/[다요]\.$/.test(sentence.trim())) bad.push(`${t.id}: ${sentence}`);
    expect(bad).toEqual([]);
  });
});

describe('콘텐츠 문장', () => {
  // 사전 밖의 설명 글도 같은 규칙을 지킨다. 마침표로 끝나는 문장은 서술어로 끝나야 한다.
  // 마침표가 없는 짧은 낱말 목록(쓰임, 리듬, 음계 칸 등)은 문장이 아니므로 검사하지 않는다.
  const collect = (v: unknown, out: string[]) => {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) for (const x of v) collect(x, out);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'sources' && k !== 'tab' && k !== 'url') collect(x, out);
  };
  it('레슨, 메탈과 기타, 코드, 음계, 음정 설명에 조각 문장이 없다', () => {
    const texts: string[] = [];
    collect([LESSONS, TECHNIQUES, GENRES, ARTISTS, GEAR, CHORD_TYPES, SCALE_TYPES, INTERVAL_NOTES, RHYTHM.BASS_TUNINGS, RHYTHM.BASS_TECHNIQUES, RHYTHM.BASS_PATTERNS, RHYTHM.KIT_PIECES, RHYTHM.DRUM_PARTS, RHYTHM.DRUM_GROOVES, RHYTHM.RUDIMENTS], texts);
    const bad: string[] = [];
    for (const text of texts) {
      if (!/[가-힣]/.test(text)) continue;
      for (const s of text.split(/(?<=\.)\s+/)) {
        const x = s.trim();
        // Mr. 나 Floyd D. 처럼 약자 뒤의 점은 문장 끝이 아니다.
        if (x.endsWith('.') && !/[다요]\.$/.test(x) && !/(\bMr|\b[A-Z])\.$/.test(x)) bad.push(x);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('화면 문장의 말투', () => {
  // 화면에 보이는 문장은 합니다체로 쓴다. 주석 줄은 검사하지 않는다.
  const files = import.meta.glob(['/src/**/*.{ts,tsx}', '!/src/tests/**'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const PLAIN = /(?<![가-힣])[가-힣]*[가-힣]다(?=[.'"`<]|$)/u;
  const ALLOWED = new Set(['바다', '니다']);
  it('반말로 끝나는 문장이 없다', () => {
    const bad: string[] = [];
    for (const [path, src] of Object.entries(files)) {
      src.split('\n').forEach((line, i) => {
        const t = line.trim();
        if (t.startsWith('//') || t.startsWith('/*') || t.startsWith('*') || t.startsWith('words:')) return;
        const m = t.match(new RegExp(PLAIN.source, 'gu')) ?? [];
        for (const w of m) if (!w.endsWith('니다') && !ALLOWED.has(w)) bad.push(`${path}:${i + 1} ${w}`);
      });
    }
    expect(bad).toEqual([]);
  });
});
