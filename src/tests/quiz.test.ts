import { describe, expect, it } from 'vitest';
import {
  EAR_CHORD_SETS,
  EAR_INTERVAL_SETS,
  EAR_PROGRESSION_SETS,
  EAR_SCALE_SETS,
  earChordQuestion,
  earIntervalQuestion,
  earProgressionQuestion,
  earScaleQuestion,
  semitonesBetween,
  THEORY_GENERATORS,
  type Rng,
} from '@/engine/quiz';
import { Interval, Note } from 'tonal';
import { buildChord } from '@/engine/theory/chords/build';
import { parseChordSymbol } from '@/engine/theory/chords/parse';
import { romanToSymbol } from '@/engine/theory/progression';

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

describe('코드 진행 청음', () => {
  for (const [setId, set] of Object.entries(EAR_PROGRESSION_SETS)) {
    it(`${setId}: 4개 코드가 으뜸화음으로 시작하고, 보기 4개는 중복 없이 정답을 하나 포함한다`, () => {
      const rng = seeded(setId.length * 13 + 5);
      for (let i = 0; i < 200; i++) {
        const q = earProgressionQuestion(rng, setId);
        const romans = q.answer.split(' - ');
        expect(romans.length).toBe(4);
        expect(q.choices.length).toBe(4);
        expect(new Set(q.choices.map((c) => c.id)).size).toBe(4);
        expect(q.choices.filter((c) => c.id === q.answer).length).toBe(1);
        for (const c of q.choices) {
          const rs = c.id.split(' - ');
          expect(rs[0]).toBe(set.items[0]);
          for (const r of rs) expect(set.items).toContain(r);
          expect(rs.some((x, k) => k > 0 && x === rs[k - 1])).toBe(false);
        }
        expect(q.category).toBe(`ear:progression:${setId}`);
      }
    });
  }

  it('울리는 소리가 로마 숫자 진행과 같다: 베이스는 근음, 위 성부는 코드 구성음', () => {
    const rng = seeded(2026);
    for (let i = 0; i < 300; i++) {
      const q = earProgressionQuestion(rng, 'diatonic');
      const romans = q.answer.split(' - ');
      const tonic = parseChordSymbol(q.chords![0].symbol)!.root;
      q.chords!.forEach((c, k) => {
        expect(romanToSymbol(romans[k], tonic)).toBe(c.symbol);
        const p = parseChordSymbol(c.symbol)!;
        const tones = new Set(buildChord(p.root, p.type).tones.map((t) => Note.chroma(t.pc)));
        const [bass, ...upper] = c.midis;
        expect(bass % 12).toBe(Note.chroma(p.root));
        expect(upper.length).toBe(3);
        expect(new Set(upper.map((m) => m % 12))).toEqual(tones);
        expect(Math.max(...upper)).toBeLessThanOrEqual(84);
        expect(bass).toBeLessThan(Math.min(...upper));
      });
    }
  });
});

it('단조는 단3도, 7화음은 네 음을 모두 재생합니다', () => {
  for (const key of ['minor', 'minor7', 'seventh']) {
    const rng = seeded(19);
    for (let i = 0; i < 40; i++) {
      const chords = earProgressionQuestion(rng, key).chords!;
      expect(chords[0].symbol.endsWith(key === 'minor' ? 'm' : key === 'minor7' ? 'm7' : 'maj7')).toBe(true);
      for (const c of chords) expect(new Set(c.midis.map(m=>m%12)).size).toBe(key === 'minor' ? 3 : 4);
    }
  }
});
