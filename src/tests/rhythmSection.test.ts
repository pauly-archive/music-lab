import { describe, expect, it } from 'vitest';
import { BASS_PATTERNS, BASS_PROGRESSIONS, DRUM_GROOVES, RUDIMENTS } from '@/content/rhythm-section';
import { bassEvents, bassLine, bassRoot, drumEvents, rudimentEvents } from '@/engine/theory/rhythmSection';

describe('베이스 라인', () => {
  it('근음을 4현 베이스의 가장 낮은 옥타브에 둔다', () => {
    expect(bassRoot('E')).toBe(28);
    expect(bassRoot('C')).toBe(36);
    expect(bassRoot('D#')).toBe(39);
    expect(bassRoot('Bb')).toBe(34);
  });
  it('근음과 5음 패턴은 마디마다 근음과 완전5도 위 음만 쓴다', () => {
    const p = BASS_PATTERNS.find((x) => x.id === 'root-fifth')!;
    const notes = bassLine(BASS_PROGRESSIONS[0].chords, p);
    expect(notes.filter((n) => n.bar === 0).map((n) => n.midi)).toEqual([36, 43, 36, 43]);
  });
  it('워킹 베이스는 4분음표 네 개이고 마지막 음은 다음 근음과 반음 차이다', () => {
    const p = BASS_PATTERNS.find((x) => x.walking)!;
    const chords = BASS_PROGRESSIONS[0].chords;
    const notes = bassLine(chords, p);
    chords.forEach((_, bar) => {
      const line = notes.filter((n) => n.bar === bar);
      expect(line.map((n) => n.step)).toEqual([0, 2, 4, 6]);
      const next = bassRoot(chords[(bar + 1) % chords.length].root);
      expect(Math.abs(line[3].midi - next)).toBe(1);
    });
    // Am 마디의 두 번째 음은 단3도다.
    expect(notes.filter((n) => n.bar === 1)[1].midi - bassRoot('A')).toBe(3);
  });
  it('재생 이벤트 길이는 진행 마디 수에 맞다', () => {
    const { events, length } = bassEvents(BASS_PROGRESSIONS[0].chords, BASS_PATTERNS[0], 120);
    expect(length).toBeCloseTo(4 * 2);
    expect(events.every((e) => e.instrument === 'bass')).toBe(true);
  });
});

describe('드럼', () => {
  it('모든 리듬은 16칸이다', () => {
    for (const g of DRUM_GROOVES) for (const r of [g.pattern.kick, g.pattern.snare, g.pattern.hat]) expect(r).toHaveLength(16);
  });
  it('기본 8비트는 스네어가 2박과 4박에 온다', () => {
    const g = DRUM_GROOVES.find((x) => x.id === 'backbeat')!;
    expect(g.pattern.snare.flatMap((on, i) => (on ? [i] : []))).toEqual([4, 12]);
  });
  it('드럼 이벤트는 모든 칸에 재생 위치를 남긴다', () => {
    const { events, length } = drumEvents(DRUM_GROOVES[0].pattern, 120);
    expect(new Set(events.map((e) => e.index)).size).toBe(16);
    expect(length).toBeCloseTo(2);
  });
  it('루디먼트 스티킹은 R과 L로만 되어 있고 강세는 세게 친다', () => {
    for (const r of RUDIMENTS) expect(r.sticking.split(' ').every((s) => /^[RL]>?$/.test(s))).toBe(true);
    const { events } = rudimentEvents('R> L R R', 100);
    expect(events.map((e) => e.velocity)).toEqual([1, 0.55, 0.55, 0.55]);
  });
});
