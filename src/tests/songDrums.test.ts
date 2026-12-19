import { describe, expect, it } from 'vitest';
import { accompEvents, ringOut, drumBar, drumBarKind, drumEvents, drumFeelFor, guideMelody, type ChordSlot } from '@/engine/theory/song';

const slots = (bars: number, beats = 4): ChordSlot[] => Array.from({ length: bars }, (_, i) => ({ symbol: i % 2 ? 'G' : 'C', bar: i, beats }));
const count = (evs: { instrument?: string }[], inst: string) => evs.filter((e) => e.instrument === inst).length;

describe('곡 반주 드럼', () => {
  it('4/4 두 마디는 킥 4번, 스네어 4번, 하이햇 16번입니다', () => {
    const { events, length } = drumEvents(slots(2), 120);
    expect(length).toBeCloseTo(4);
    expect(count(events, 'kick')).toBe(4);
    expect(count(events, 'snare')).toBe(4);
    expect(count(events, 'hat')).toBe(16);
  });
  it('후렴은 첫 박에 크래시를 치고 4마디 이상이면 마지막 박을 탐으로 채웁니다', () => {
    const { events } = drumEvents(slots(4), 120, '4/4', 'full');
    expect(events.find((e) => e.instrument === 'crash')?.time).toBe(0);
    expect(events.filter((e) => e.instrument?.startsWith('tom')).length).toBe(4);
  });
  it('6/8은 마디마다 킥 한 번과 스네어 한 번입니다', () => {
    const { events } = drumEvents(slots(2, 2), 60, '6/8');
    expect(count(events, 'kick')).toBe(2);
    expect(count(events, 'snare')).toBe(2);
  });
  it('구간 이름으로 세기를 고릅니다', () => {
    expect(drumFeelFor('후렴')).toBe('full');
    expect(drumFeelFor('1절')).toBe('light');
  });
  it('함께 반주는 기타, 피아노, 드럼이 모두 들어가고 코드 번호는 한 번씩만 붙습니다', () => {
    const { events, length } = accompEvents('band', slots(2), 'C', 'major', 120);
    expect(length).toBeCloseTo(4);
    expect(count(events, 'guitar-acoustic')).toBeGreaterThan(0);
    expect(count(events, 'piano')).toBeGreaterThan(0);
    expect(count(events, 'kick')).toBeGreaterThan(0);
    expect(events.filter((e) => e.index !== undefined).map((e) => e.index)).toEqual([0, 1]);
  });
});

describe('drumBar', () => {
  it('보통 마디는 하이햇 8번, 킥 2번, 스네어 2번이다', () => {
    const h = drumBar('4/4', 'light', 'normal');
    expect(h.filter((x) => x.part === 'hat')).toHaveLength(8);
    expect(h.filter((x) => x.part === 'kick').map((x) => x.pos)).toEqual([0, 4]);
    expect(h.filter((x) => x.part === 'snare').map((x) => x.pos)).toEqual([2, 6]);
  });
  it('후렴 첫 마디는 크래시로 시작하고 마지막 마디는 탐 넷으로 끝난다', () => {
    expect(drumBar('4/4', 'full', 'first')[0].part).toBe('crash');
    const fill = drumBar('4/4', 'full', 'fill').filter((x) => x.part.startsWith('tom'));
    expect(fill.map((x) => x.pos)).toEqual([6, 6.5, 7, 7.5]);
  });
  it('구간 길이에 따라 마디 종류를 정한다', () => {
    expect([0, 1, 2, 3].map((b) => drumBarKind(b, 4))).toEqual(['first', 'normal', 'normal', 'fill']);
    expect([0, 1].map((b) => drumBarKind(b, 2))).toEqual(['first', 'normal']);
  });
});

describe('ringOut', () => {
  it('마지막에 시작한 음만 길게 울리고 드럼은 그대로 둔다', () => {
    const ev = ringOut([
      { time: 0, midis: [60], duration: 1 },
      { time: 2, midis: [64, 67], duration: 0.5 },
      { time: 2, midis: [], duration: 0.3, instrument: 'kick' },
    ]);
    expect(ev.map((e) => e.duration)).toEqual([1, 2.1, 0.3]);
  });
});

describe('전곡 가이드 멜로디', () => {
  it('같은 조와 seed 에서 같은 선율을 생성하고 반주 이벤트에는 섞이지 않는다', () => {
    const backing = accompEvents('band', slots(2), 'C', 'major', 120);
    expect(count(backing.events, 'lead')).toBe(0);
    const melody = guideMelody(slots(2), 'C', 'major', 120, '4/4', 17);
    expect(melody).toEqual(guideMelody(slots(2), 'C', 'major', 120, '4/4', 17));
    expect(melody.length).toBeGreaterThan(0);
    expect(melody[melody.length - 1].midis[0] % 12).toBe(7);
    for (const e of melody) {
      expect(e.instrument).toBe('lead');
      expect(e.index).toBeUndefined();
      expect(e.midis[0]).toBeGreaterThanOrEqual(60);
      expect(e.midis[0]).toBeLessThanOrEqual(79);
      expect(e.time + e.duration).toBeLessThanOrEqual(backing.length + 1e-8);
    }
  });
  it('6/8의 덜 찬 마지막 마디와 빈 구간을 처리한다', () => {
    const part: ChordSlot[] = [{ symbol: 'Am', bar: 0, beats: 2 }, { symbol: 'E7', bar: 1, beats: 1 }];
    const melody = guideMelody(part, 'A', 'minor', 60, '6/8', 3);
    expect(melody.length).toBeGreaterThan(0);
    expect(melody.every((e) => e.time >= 0 && e.time + e.duration <= 3 + 1e-8)).toBe(true);
    expect(melody[melody.length - 1].midis[0] % 12).toBe(4);
    expect(guideMelody([], 'A', 'minor', 60, '6/8')).toEqual([]);
  });
});

describe('가이드 멜로디 다듬기', () => {
  it('수록 곡 전곡 모드 모든 파트에서 강박은 코드 구성음이고 큰 도약이 없으며 반주 길이를 넘지 않는다', async () => {
    const { ALL_SONGS } = await import('@/content/songs');
    const { FULL_SONGS } = await import('@/content/songs/full');
    const { FULL_BEATS } = await import('@/content/songs/beats');
    const { flattenBars, chordBeats } = await import('@/engine/theory/song');
    const { analyzeChordInKey } = await import('@/engine/theory/progression');
    const { chromaOf } = await import('@/engine/theory/notes');
    let roots = 0;
    let parts = 0;
    for (const song of ALL_SONGS) {
      const full = FULL_SONGS[song.id];
      if (!full) continue;
      const bpm = song.bpm ?? 80;
      const sub = song.meter === '6/8' ? 3 : 2;
      const cell = 60 / bpm / sub;
      full.parts.forEach((part, i) => {
        const key = part.key ?? song.key;
        const slots = flattenBars(part.bars, chordBeats(song.meter), FULL_BEATS[song.id]?.[i]);
        const at: number[][] = [];
        for (const s of slots) {
          const tones = analyzeChordInKey(s.symbol, key, song.mode)!.chord.tones.map((t) => chromaOf(t.pc));
          for (let k = 0; k < Math.round(s.beats * sub); k++) at.push(tones);
        }
        const mel = guideMelody(slots, key, song.mode, bpm, song.meter, 11);
        const name = `${song.id} ${part.name}`;
        expect(mel.length, name).toBeGreaterThan(0);
        mel.forEach((e, j) => {
          const pos = Math.round(e.time / cell);
          const m = e.midis[0];
          expect(m, name).toBeGreaterThanOrEqual(62);
          expect(m, name).toBeLessThanOrEqual(76);
          expect(pos + e.duration / cell / 0.9, name).toBeLessThanOrEqual(at.length + 1e-6);
          const strongBeat = pos % sub === 0 && (song.meter === '6/8' || (pos / sub) % 2 === 0);
          if (strongBeat) expect(at[pos], `${name} ${pos}칸`).toContain(m % 12);
          if (j > 0) expect(Math.abs(m - mel[j - 1].midis[0]), name).toBeLessThanOrEqual(7);
        });
        expect(at[at.length - 1], name).toContain(mel[mel.length - 1].midis[0] % 12);
        roots += mel[mel.length - 1].midis[0] % 12 === at[at.length - 1][0] ? 1 : 0;
        parts += 1;
      });
    }
    // 대부분의 파트는 근음으로 끝난다
    expect(roots / parts).toBeGreaterThan(0.8);
  });
});

it('후렴과 절의 음역과 강약을 구분하고 같은 음의 반복을 허용한다', () => {
  const part = slots(5).map((s) => ({ ...s, symbol: 'C' }));
  const verse = guideMelody(part, 'C', 'major', 100, '4/4', 17, '1절');
  const chorus = guideMelody(part, 'C', 'major', 100, '4/4', 17, '후렴');
  expect(chorus[0].midis[0]).toBeGreaterThan(verse[0].midis[0]);
  expect(chorus[0].velocity).toBeGreaterThan(verse[0].velocity!);
  expect(verse.some((e, i) => i > 0 && verse[i - 1].midis[0] === e.midis[0])).toBe(true);
});
