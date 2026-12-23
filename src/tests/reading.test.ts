import { describe, expect, it } from 'vitest';
import { Note } from 'tonal';
import {
  LETTERS,
  READING_ACCIDENTALS,
  READING_KEYS,
  READING_RANGES,
  keySignatureNotes,
  keySpelling,
  naturalNotesIn,
  readingCategory,
  readingCategoryLabel,
  readingChoices,
  readingQuestion,
  type ReadingAcc,
  type ReadingClef,
  type ReadingRange,
} from '@/engine/reading';
import type { Rng } from '@/engine/quiz';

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

const ALLOWED = new Set<string>([...LETTERS, ...READING_ACCIDENTALS]);
const midi = (n: string) => Note.midi(n) ?? NaN;

describe('악보 읽기 범위', () => {
  it('오선 안 범위는 오선 바로 아래 칸부터 바로 위 칸까지다', () => {
    expect(naturalNotesIn(...READING_RANGES.treble.staff)).toEqual(['D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5']);
    expect(naturalNotesIn(...READING_RANGES.bass.staff)).toEqual(['F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3']);
  });
  it('덧줄 범위는 위아래 덧줄 2개까지 17음이다', () => {
    const t = naturalNotesIn(...READING_RANGES.treble.ledger);
    const b = naturalNotesIn(...READING_RANGES.bass.ledger);
    expect([t.length, t[0], t[t.length - 1]]).toEqual([17, 'A3', 'C6']);
    expect([b.length, b[0], b[b.length - 1]]).toEqual([17, 'C2', 'E4']);
  });
});

describe('조표', () => {
  it('장조 조표의 임시표를 순서대로 돌려준다', () => {
    expect(keySignatureNotes('G')).toEqual(['F#']);
    expect(keySignatureNotes('E')).toEqual(['F#', 'C#', 'G#', 'D#']);
    expect(keySignatureNotes('F')).toEqual(['Bb']);
    expect(keySignatureNotes('Ab')).toEqual(['Bb', 'Eb', 'Ab', 'Db']);
  });
  it('조표 문제에 쓰는 조는 모두 임시표가 1개에서 4개다', () => {
    for (const k of READING_KEYS) {
      const n = keySignatureNotes(k).length;
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(4);
    }
  });
});

describe('악보 읽기 문제 생성기', () => {
  const clefs: ReadingClef[] = ['treble', 'bass'];
  const ranges: ReadingRange[] = ['staff', 'ledger'];
  const accs: ReadingAcc[] = ['none', 'accidentals', 'key'];
  for (const clef of clefs)
    for (const range of ranges)
      for (const acc of accs) {
        it(`${clef} ${range} ${acc}: 위치는 범위 안, 정답은 보기에 하나, 보기는 중복 없음`, () => {
          const rng = seeded(clef.length * 31 + range.length * 7 + acc.length);
          const [from, to] = READING_RANGES[clef][range];
          let prev: string | undefined;
          for (let i = 0; i < 300; i++) {
            const q = readingQuestion(rng, clef, range, acc, prev);
            const n = Note.get(q.pitch);
            const written = `${n.letter}${n.oct}`;
            expect(midi(written)).toBeGreaterThanOrEqual(midi(from));
            expect(midi(written)).toBeLessThanOrEqual(midi(to));
            expect(q.answer).toBe(n.pc);
            expect(q.choices.filter((c) => c === q.answer).length).toBe(1);
            expect(new Set(q.choices).size).toBe(q.choices.length);
            expect(q.choices.length).toBe(acc === 'none' ? 7 : 4);
            for (const c of q.choices) expect(ALLOWED.has(c)).toBe(true);
            if (acc === 'none') expect(n.acc).toBe('');
            if (acc === 'key') {
              expect(q.keySig && READING_KEYS.includes(q.keySig)).toBe(true);
              expect(q.answer).toBe(keySpelling(q.keySig!)[n.letter]);
              // 조표를 잊고 읽은 자연음이 보기에 있어야 한다
              if (n.acc) expect(q.choices).toContain(n.letter);
            } else expect(q.keySig).toBeUndefined();
            if (prev) expect(written).not.toBe(prev.replace(/[#b]/, ''));
            prev = q.pitch;
          }
        });
      }

  it('임시표 문제에는 E♯, B♯, C♭, F♭ 이 나오지 않고 ♯과 ♭이 모두 나온다', () => {
    const rng = seeded(7);
    const seen = new Set<string>();
    for (let i = 0; i < 500; i++) seen.add(readingQuestion(rng, 'treble', 'staff', 'accidentals').answer);
    for (const x of ['E#', 'B#', 'Cb', 'Fb']) expect(seen.has(x)).toBe(false);
    expect([...seen].some((x) => x.endsWith('#'))).toBe(true);
    expect([...seen].some((x) => x.endsWith('b'))).toBe(true);
    expect([...seen].some((x) => x.length === 1)).toBe(true);
  });

  it('보기가 부족한 음도 4개를 채운다', () => {
    const rng = seeded(3);
    for (const a of ['C#', 'Bb', 'Eb', 'F#', 'B', 'E', 'C', 'F'])
      for (let i = 0; i < 20; i++) expect(readingChoices(rng, a, 'accidentals').length).toBe(4);
  });
});

describe('통계 분류', () => {
  it('분류 이름과 화면 이름', () => {
    expect(readingCategory({ clef: 'treble', range: 'staff', acc: 'none' })).toBe('reading:treble:staff');
    expect(readingCategory({ clef: 'bass', range: 'ledger', acc: 'key' })).toBe('reading:bass:ledger:key');
    expect(readingCategoryLabel('reading:treble:staff')).toBe('악보 읽기: 높은음자리표, 오선 안');
    expect(readingCategoryLabel('reading:bass:ledger:key')).toBe('악보 읽기: 낮은음자리표, 덧줄 2개까지, 조표');
    expect(readingCategoryLabel('quiz:interval')).toBeNull();
  });
});
