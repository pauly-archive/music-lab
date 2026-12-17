import { describe, expect, it } from 'vitest';
import {
  analyzeChordInKey,
  bassMidi,
  degreeTokenOf,
  PROGRESSION_PRESETS,
  presetSymbols,
  romanToSymbol,
  transposeSymbol,
  voiceLead,
} from '@/engine/theory/progression';
import { buildChord } from '@/engine/theory/chords/build';

describe('로마 숫자 → 코드', () => {
  it('장조 다이어토닉', () => {
    expect(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'].map((r) => romanToSymbol(r, 'C'))).toEqual(['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim']);
    expect(['ii7', 'V7', 'Imaj7', 'viiø7'].map((r) => romanToSymbol(r, 'F'))).toEqual(['Gm7', 'C7', 'Fmaj7', 'Em7b5']);
  });
  it('세컨더리 도미넌트와 차용화음', () => {
    expect(romanToSymbol('V7/ii', 'C')).toBe('A7');
    expect(romanToSymbol('V7/V', 'G')).toBe('A7');
    expect(romanToSymbol('bVII', 'C')).toBe('Bb');
    expect(romanToSymbol('bVI', 'A')).toBe('F');
    expect(romanToSymbol('iv', 'C')).toBe('Fm');
  });
  it('모든 프리셋이 코드로 해석된다', () => {
    for (const p of PROGRESSION_PRESETS) {
      const syms = presetSymbols(p, p.mode === 'major' ? 'C' : 'A');
      expect(syms.length).toBe(p.romans.length);
      for (const s of syms) expect(analyzeChordInKey(s, p.mode === 'major' ? 'C' : 'A', p.mode)).not.toBeNull();
    }
  });
});

describe('조 안에서의 코드 분석', () => {
  it('도수 토큰', () => {
    expect(degreeTokenOf('C', 'Ab')).toBe('b6');
    expect(degreeTokenOf('C', 'F#')).toBe('#4');
    expect(degreeTokenOf('A', 'G')).toBe('b7');
    expect(degreeTokenOf('E', 'D#')).toBe('7');
  });
  it('C장조 다이어토닉과 기능', () => {
    const g7 = analyzeChordInKey('G7', 'C', 'major')!;
    expect(g7.roman).toBe('V7');
    expect(g7.diatonic).toBe(true);
    expect(g7.fn).toBe('D');
    expect(analyzeChordInKey('Dm7', 'C', 'major')!.roman).toBe('ii7');
    expect(analyzeChordInKey('Dm7', 'C', 'major')!.fn).toBe('SD');
    expect(analyzeChordInKey('Bm7b5', 'C', 'major')!.roman).toBe('viiø7');
    expect(analyzeChordInKey('Am', 'C', 'major')!.fn).toBe('T');
  });
  it('세컨더리 도미넌트', () => {
    const a7 = analyzeChordInKey('A7', 'C', 'major')!;
    expect(a7.kind).toBe('세컨더리 도미넌트');
    expect(a7.roman).toBe('V7/ii');
    expect(a7.outside).toEqual(['C#']);
    expect(analyzeChordInKey('D7', 'C', 'major')!.roman).toBe('V7/V');
    expect(analyzeChordInKey('E', 'C', 'major')!.roman).toBe('V/vi');
  });
  it('차용화음과 트라이톤 대리', () => {
    expect(analyzeChordInKey('Fm', 'C', 'major')!.kind).toContain('차용화음');
    expect(analyzeChordInKey('Fm', 'C', 'major')!.roman).toBe('iv');
    expect(analyzeChordInKey('Bb', 'C', 'major')!.roman).toBe('♭VII');
    expect(analyzeChordInKey('Ab', 'C', 'major')!.kind).toContain('차용화음');
    expect(analyzeChordInKey('Db7', 'C', 'major')!.kind).toBe('트라이톤 대리');
  });
  it('단조: 장음계 기준 표기와 화성단음계의 V', () => {
    expect(analyzeChordInKey('F', 'A', 'minor')!.roman).toBe('♭VI');
    expect(analyzeChordInKey('F', 'A', 'minor')!.diatonic).toBe(true);
    const e7 = analyzeChordInKey('E7', 'A', 'minor')!;
    expect(e7.diatonic).toBe(true);
    expect(e7.kind).toContain('화성단음계');
    expect(e7.fn).toBe('D');
  });
});

describe('조옮김과 보이싱', () => {
  it('코드 기호를 음정으로 옮긴다', () => {
    expect(transposeSymbol('Dm7', 'C', 'F')).toBe('Gm7');
    expect(transposeSymbol('C/E', 'C', 'D')).toBe('D/F#');
    expect(transposeSymbol('Bb', 'C', 'Eb')).toBe('Db');
    expect(transposeSymbol('F#m7b5', 'G', 'F')).toBe('Em7b5');
  });
  it('성부 진행: 공통음을 유지하고 이동이 적다', () => {
    const c = voiceLead(buildChord('C', 'maj'), null);
    const f = voiceLead(buildChord('F', 'maj'), c);
    const moved = f.reduce((s, m, i) => s + Math.abs(m - c[i]), 0);
    expect(moved).toBeLessThanOrEqual(4);
    expect(f.some((m) => m % 12 === 0)).toBe(true);
  });
  it('베이스는 E2~D#3 사이', () => {
    for (const r of ['C', 'E', 'G', 'B', 'Db']) {
      const m = bassMidi(buildChord(r, 'maj'));
      expect(m).toBeGreaterThanOrEqual(40);
      expect(m).toBeLessThanOrEqual(51);
    }
  });
});
