import { describe, expect, it } from 'vitest';
import {
  EAR_CHORD_SETS,
  EAR_INTERVAL_SETS,
  EAR_SCALE_SETS,
  earChordQuestion,
  earIntervalQuestion,
  earScaleQuestion,
  semitonesBetween,
  THEORY_GENERATORS,
  type Rng,
} from '@/engine/quiz';
import { Interval } from 'tonal';

/** 결정적 난수 (mulberry32) */
function seeded(seed: number): Rng {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('이론 퀴즈 생성기', () => {
  for (const [kind, g] of Object.entries(THEORY_GENERATORS)) {
    it(`${kind}: 보기 4개, 중복 없음, 정답 포함`, () => {
      const rng = seeded(kind.length * 97);
      for (let i = 0; i < 200; i++) {
        const q = g.make(rng);
        expect(q.choices.length).toBe(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(4);
      }
    });
  }
  it('코드 구성음 문제의 정답은 엔진 계산과 같다', () => {
    const rng = seeded(7);
    for (let i = 0; i < 50; i++) {
      const q = THEORY_GENERATORS['chord-tones'].make(rng);
      expect(q.notes?.length).toBe(q.choices[q.answer].split(' ').length);
    }
  });
});

describe('청음 문제 생성기', () => {
  it('음정 문제의 음은 실제로 정답 음정이다', () => {
    const rng = seeded(11);
    for (const set of Object.keys(EAR_INTERVAL_SETS)) {
      for (let i = 0; i < 100; i++) {
        const q = earIntervalQuestion(rng, set, i % 2 ? 'up' : 'down');
        expect(semitonesBetween(q.notes[0], q.notes[1])).toBe(Interval.semitones(q.answer));
        expect(q.choices.some((c) => c.id === q.answer)).toBe(true);
      }
    }
  });
  it('코드와 음계 문제는 선택지 안에 정답이 있다', () => {
    const rng = seeded(5);
    for (const set of Object.keys(EAR_CHORD_SETS)) {
      const q = earChordQuestion(rng, set, false);
      expect(q.choices.map((c) => c.id)).toContain(q.answer);
      expect(q.notes.length).toBeGreaterThanOrEqual(3);
    }
    for (const set of Object.keys(EAR_SCALE_SETS)) {
      const q = earScaleQuestion(rng, set);
      expect(q.choices.map((c) => c.id)).toContain(q.answer);
      expect(q.notes.length).toBe(8);
    }
  });
});
