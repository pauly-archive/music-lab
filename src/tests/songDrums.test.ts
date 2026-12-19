import { describe, expect, it } from 'vitest';
import { accompEvents, drumBar, drumBarKind, drumEvents, drumFeelFor, guideMelody, type ChordSlot } from '@/engine/theory/song';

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

describe('guideMelody', () => {
  const sl: ChordSlot[] = [
    { symbol: 'C', bar: 0, beats: 4 },
    { symbol: 'Am', bar: 1, beats: 4 },
    { symbol: 'F', bar: 2, beats: 4 },
    { symbol: 'G', bar: 3, beats: 4 },
  ];
  const chordPcs = [[0, 4, 7], [9, 0, 4], [5, 9, 0], [7, 11, 2]];
  it('음역 안에서 박 머리마다 그 코드의 구성음을 짚고 마지막 코드의 근음으로 끝난다', () => {
    for (let seed = 1; seed < 40; seed++) {
      const ev = guideMelody(sl, 'C', 'major', 120, '4/4', seed);
      const beat = 0.5;
      for (const e of ev) {
        const m = e.midis[0];
        expect(m).toBeGreaterThanOrEqual(60);
        expect(m).toBeLessThanOrEqual(79);
        const b = e.time / beat;
        if (Math.abs(b - Math.round(b)) < 1e-6) expect(chordPcs[Math.floor(b / 4)]).toContain(m % 12);
        else expect([0, 2, 4, 5, 7, 9, 11]).toContain(m % 12);
      }
      expect(ev.at(-1)!.midis[0] % 12).toBe(7);
    }
  });
  it('seed 가 같으면 같은 선율이 나온다', () => {
    expect(guideMelody(sl, 'C', 'major', 100, '4/4', 7)).toEqual(guideMelody(sl, 'C', 'major', 100, '4/4', 7));
  });
  it('함께 반주에서 seed 를 주면 멜로디가 더해진다', () => {
    const off = accompEvents('band', sl, 'C', 'major', 100);
    const on = accompEvents('band', sl, 'C', 'major', 100, false, '4/4', 'light', 3);
    expect(count(off.events, 'lead')).toBe(0);
    expect(count(on.events, 'lead')).toBeGreaterThan(8);
  });
});
