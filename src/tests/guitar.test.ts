import { describe, expect, it } from 'vitest';
import { TUNING_MAP } from '@/engine/theory/guitar';
import { midiOf } from '@/engine/theory/notes';
import { phraseLength, renderTab, stepMidi, tabEvents, type TabPhrase } from '@/engine/theory/tab';
import {
  analyzeRiff,
  drumLine,
  parseSteps,
  placeMidi,
  powerPositions,
  remapSteps,
  riffBaseMidi,
  riffEvents,
  riffRows,
  riffToPhrase,
  type Riff,
} from '@/engine/theory/riff';
import { ARTISTS, ARTIST_MAP } from '@/content/metal/artists';
import { GENRES, GENRE_MAP } from '@/content/metal/genres';
import { TECHNIQUES, TECHNIQUE_MAP } from '@/content/metal/techniques';
import { ERAS } from '@/content/metal/history';
import { GEAR } from '@/content/metal/gear';
import { DRUM_MAP, DRUM_PRESETS, RIFF_PRESETS, RIFF_SCALES } from '@/content/metal/riffs';
import { SCALE_TYPE_MAP } from '@/engine/theory/scales/catalog';

const std = TUNING_MAP.standard;
const dropD = TUNING_MAP['drop-d'];

describe('타브 엔진', () => {
  const phrase: TabPhrase = {
    title: '테스트',
    tuning: 'standard',
    bpm: 120,
    steps: [
      { notes: [{ s: 0, f: 0 }], len: 4, pm: true, pick: 'D' },
      { notes: [{ s: 0, f: 0 }, { s: 1, f: 2 }], len: 4, accent: true },
      { notes: [], len: 4 },
      { notes: [{ s: 2, f: 12 }], len: 4, mark: 'NH' },
    ],
  };

  it('프렛 하나는 반음 하나다', () => {
    expect(stepMidi(std, { s: 0, f: 0 })).toBe(midiOf('E2'));
    expect(stepMidi(std, { s: 0, f: 5 })).toBe(midiOf('A2'));
    expect(stepMidi(std, { s: 5, f: 12 })).toBe(midiOf('E5'));
  });

  it('하모닉스 음높이', () => {
    // 12프렛 내추럴 하모닉스는 옥타브 위, 7프렛은 옥타브 + 완전5도
    expect(stepMidi(std, { s: 0, f: 12 }, 'NH')).toBe(midiOf('E3'));
    expect(stepMidi(std, { s: 0, f: 7 }, 'NH')).toBe(midiOf('B3'));
    expect(stepMidi(std, { s: 0, f: 5 }, 'NH')).toBe(midiOf('E4'));
    expect(stepMidi(std, { s: 0, f: 5 }, 'AH')).toBe(midiOf('A3'));
  });

  it('길이와 텍스트 타브', () => {
    expect(phraseLength(phrase)).toBe(16);
    const lines = renderTab(phrase, std);
    // 머리 줄 + 6줄, 위쪽이 1번 줄(높은 E)
    expect(lines).toHaveLength(7);
    expect(lines[1].startsWith('E|')).toBe(true);
    expect(lines[6]).toContain('0');
    expect(lines[4]).toContain('<12>');
    expect(lines.slice(1).every((l) => l.endsWith('|'))).toBe(true);
  });

  it('재생 이벤트: 팜 뮤트는 짧은 뮤트 음, 쉼표는 소리 없는 이벤트', () => {
    const { events, length } = tabEvents(phrase, std, 120);
    expect(length).toBeCloseTo(2, 5); // 120 BPM 4박 = 2초
    expect(events[0].instrument).toBe('guitar-mute');
    expect(events[1].midis).toEqual([midiOf('E2'), midiOf('B2')]);
    expect(events[2].midis).toEqual([]);
    expect(events.map((e) => e.index)).toEqual([0, 1, 2, 3]);
  });
});

describe('리프 엔진', () => {
  it('근음은 가장 낮은 줄 근처에 둔다', () => {
    expect(riffBaseMidi(std, 'E')).toBe(midiOf('E2'));
    expect(riffBaseMidi(std, 'A')).toBe(midiOf('A2'));
    expect(riffBaseMidi(dropD, 'D')).toBe(midiOf('D2'));
    expect(riffBaseMidi(dropD, 'E')).toBe(midiOf('E2'));
  });

  it('행은 음계 구성음과 옥타브', () => {
    const rows = riffRows(std, 'E', 'phrygian');
    expect(rows.map((r) => r.pc)).toEqual(['E', 'F', 'G', 'A', 'B', 'C', 'D', 'E']);
    expect(rows[1].label).toBe('♭2');
    expect(rows[7].midi - rows[0].midi).toBe(12);
  });

  it('위치 계산과 파워코드', () => {
    expect(placeMidi(std, midiOf('E2'))).toEqual({ s: 0, f: 0 });
    expect(placeMidi(std, midiOf('C3'))).toEqual({ s: 0, f: 8 });
    expect(placeMidi(std, midiOf('D2'))).toBeNull();
    // E5: 6번 줄 개방 + 5번 줄 2프렛
    expect(powerPositions(std, midiOf('E2'))).toEqual([
      { s: 0, f: 0 },
      { s: 1, f: 2 },
    ]);
    // 드롭 D 에서 D5 는 6번, 5번 줄 개방이 아니라 6번 줄 0, 5번 줄 0
    expect(powerPositions(dropD, midiOf('D2'))).toEqual([
      { s: 0, f: 0 },
      { s: 1, f: 0 },
    ]);
  });

  it('문자열 표기 읽기', () => {
    const steps = parseSteps('0Pm - 2> 3P');
    expect(steps).toEqual([{ deg: 0, power: true, pm: true }, { deg: null }, { deg: 2, accent: true }, { deg: 3, power: true }]);
    expect(() => parseSteps('x')).toThrow();
    expect(drumLine('x... x.x.')).toEqual([true, false, false, false, true, false, true, false]);
  });

  const riff: Riff = {
    root: 'E',
    scale: 'natural-minor',
    bpm: 120,
    steps: parseSteps('0m - 0m 0m 2P> - - - - - - - - - - -'),
    drums: { kick: drumLine('x... .... .... ....'), snare: drumLine('.... x... .... ....'), hat: drumLine('.... .... .... ....') },
  };
  const rows = riffRows(std, 'E', 'natural-minor');

  it('타브 변환은 칸 하나당 16분음표 하나', () => {
    const p = riffToPhrase(riff, std, rows);
    expect(p.steps).toHaveLength(16);
    expect(phraseLength(p)).toBe(16);
    expect(p.steps[0].notes).toEqual([{ s: 0, f: 0 }]);
    expect(p.steps[4].notes).toEqual([
      { s: 0, f: 3 },
      { s: 1, f: 5 },
    ]);
  });

  it('재생 이벤트: 음은 다음 음까지 울리고 드럼과 메트로놈이 붙는다', () => {
    const { events, length } = riffEvents(riff, rows, { drums: true, click: true });
    expect(length).toBeCloseTo(2, 5);
    const six = 60 / 120 / 4;
    const g = events.find((e) => e.index === 4 && e.instrument === 'guitar')!;
    expect(g.midis).toEqual([midiOf('G2'), midiOf('D3')]);
    expect(g.duration).toBeCloseTo(12 * six * 0.95, 5);
    expect(events.find((e) => e.index === 0)?.instrument).toBe('guitar-mute');
    expect(events.filter((e) => e.instrument === 'kick')).toHaveLength(1);
    expect(events.filter((e) => e.instrument === 'snare')).toHaveLength(1);
    expect(events.filter((e) => e.instrument === 'click' || e.instrument === 'click-accent')).toHaveLength(4);
    const quiet = riffEvents(riff, rows, { drums: false, click: false }).events;
    expect(quiet.some((e) => e.instrument === 'kick' || e.instrument === 'click')).toBe(false);
    expect(quiet).toHaveLength(16);
  });

  it('분석: 갤럽, 파워코드, 팜 뮤트를 찾는다', () => {
    const a = analyzeRiff(riff, rows);
    expect(a.notes.map((n) => n.pc)).toEqual(['E', 'G']);
    expect(a.lines.some((l) => l.includes('갤럽'))).toBe(true);
    expect(a.lines.some((l) => l.includes('파워코드 1번'))).toBe(true);
    expect(a.lines.some((l) => l.includes('팜 뮤트'))).toBe(true);
  });

  it('분석: ♭2와 트라이톤', () => {
    const r = riffRows(std, 'E', 'chromatic');
    const a = analyzeRiff({ ...riff, scale: 'chromatic', steps: parseSteps('0 1 0 6 - - - - - - - - - - - -') }, r);
    expect(a.lines.some((l) => l.includes('♭2'))).toBe(true);
    expect(a.lines.some((l) => l.includes('트라이톤'))).toBe(true);
  });

  it('음계를 바꾸면 가장 가까운 음으로 옮긴다', () => {
    const from = riffRows(std, 'E', 'natural-minor');
    const to = riffRows(std, 'E', 'minor-pentatonic');
    // F#(반음 2개)은 E(0)보다 G(3)에 가깝고, C(8)는 D(10)보다 B(7)에 가깝다
    const out = remapSteps(parseSteps('0 1 2 4 5 7'), from, to);
    expect(out.map((s) => (s.deg === null ? null : to[s.deg].pc))).toEqual(['E', 'G', 'G', 'B', 'B', 'E']);
  });
});

describe('메탈과 기타 콘텐츠', () => {
  const MIDDLE_DOT = '\u00B7';

  it('id 중복이 없다', () => {
    for (const list of [ARTISTS, GENRES, TECHNIQUES, RIFF_PRESETS, DRUM_PRESETS]) {
      expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
    }
  });

  it('장르가 참조하는 id가 모두 있다', () => {
    for (const g of GENRES) {
      for (const a of g.artists) expect(ARTIST_MAP[a], `${g.id} -> ${a}`).toBeDefined();
      for (const i of g.influences) expect(GENRE_MAP[i], `${g.id} -> ${i}`).toBeDefined();
      expect(g.sources.length, g.id).toBeGreaterThan(0);
    }
  });

  it('아티스트가 참조하는 id가 모두 있고 출처가 있다', () => {
    for (const a of ARTISTS) {
      for (const g of a.genres) expect(GENRE_MAP[g], `${a.id} -> ${g}`).toBeDefined();
      for (const r of a.related ?? []) expect(ARTIST_MAP[r], `${a.id} -> ${r}`).toBeDefined();
      for (const t of a.techniques ?? []) expect(TECHNIQUE_MAP[t], `${a.id} -> ${t}`).toBeDefined();
      expect(a.sources.length, a.id).toBeGreaterThan(0);
      for (const s of a.sources) expect(s.url.startsWith('https://'), s.url).toBe(true);
    }
  });

  it('연주 기법이 참조하는 id가 모두 있고 예제 타브는 마디 단위다', () => {
    for (const t of TECHNIQUES) {
      for (const p of t.players) expect(ARTIST_MAP[p], `${t.id} -> ${p}`).toBeDefined();
      for (const g of t.genres) expect(GENRE_MAP[g], `${t.id} -> ${g}`).toBeDefined();
      for (const r of t.related ?? []) expect(TECHNIQUE_MAP[r], `${t.id} -> ${r}`).toBeDefined();
      if (t.tab) {
        const tuning = TUNING_MAP[t.tab.tuning];
        expect(tuning, t.id).toBeDefined();
        expect(phraseLength(t.tab) % 16, t.id).toBe(0);
        for (const st of t.tab.steps)
          for (const n of st.notes) {
            expect(n.s, t.id).toBeLessThan(tuning.strings.length);
            expect(n.f, t.id).toBeGreaterThanOrEqual(0);
            expect(n.f, t.id).toBeLessThanOrEqual(24);
          }
      }
    }
  });

  it('역사 시기가 참조하는 id가 모두 있다', () => {
    for (const e of ERAS) {
      for (const g of e.genres) expect(GENRE_MAP[g], `${e.id} -> ${g}`).toBeDefined();
      for (const a of e.artists) expect(ARTIST_MAP[a], `${e.id} -> ${a}`).toBeDefined();
    }
  });

  it('장비 항목에 출처가 있다', () => {
    for (const g of GEAR) for (const item of g.items) expect(item.sources?.length ?? 0, item.id).toBeGreaterThan(0);
  });

  it('리프 프리셋은 한 마디 16칸이고 행 범위 안에 있다', () => {
    for (const id of RIFF_SCALES) expect(SCALE_TYPE_MAP[id], id).toBeDefined();
    for (const p of RIFF_PRESETS) {
      expect(p.steps, p.id).toHaveLength(16);
      expect(DRUM_MAP[p.drums], p.id).toBeDefined();
      expect(RIFF_SCALES, p.id).toContain(p.scale);
      const rows = riffRows(std, p.root, p.scale);
      for (const st of p.steps) if (st.deg !== null) expect(st.deg, p.id).toBeLessThan(rows.length);
    }
    for (const d of DRUM_PRESETS) for (const line of Object.values(d.pattern)) expect(line, d.id).toHaveLength(16);
  });

  it('메탈 콘텐츠에 가운데점이 없다', () => {
    const all = JSON.stringify([ARTISTS, GENRES, TECHNIQUES, ERAS, GEAR, RIFF_PRESETS, DRUM_PRESETS]);
    expect(all.includes(MIDDLE_DOT)).toBe(false);
  });
});

describe('소스 전체', () => {
  it('화면과 콘텐츠 소스에 가운데점이 없다', () => {
    const files = import.meta.glob(['../**/*.ts', '../**/*.tsx', '!../tests/**'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.keys(files).length).toBeGreaterThan(30);
    const bad = Object.entries(files)
      .filter(([, src]) => src.includes('\u00B7'))
      .map(([f]) => f);
    expect(bad).toEqual([]);
  });
});
