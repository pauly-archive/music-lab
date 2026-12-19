import { describe, expect, it } from 'vitest';
import { accompEvents, drumEvents, drumFeelFor, type ChordSlot } from '@/engine/theory/song';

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
