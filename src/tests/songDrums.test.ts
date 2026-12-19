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
