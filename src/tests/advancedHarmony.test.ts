import { describe, expect, it } from 'vitest';
import { LESSON_MAP } from '@/content/lessons';
import type { Block } from '@/content/types';
import { parseChordSymbol } from '@/engine/theory/chords/parse';
import { buildChord } from '@/engine/theory/chords/build';
import { rootlessForm, voiceChord } from '@/engine/theory/chords/voicing';
import { analyzeChordInKey, romanToSymbol } from '@/engine/theory/progression';
import { chromaOf, fmt, midiOf, pcOf } from '@/engine/theory/notes';

const chord = (symbol: string) => {
  const p = parseChordSymbol(symbol);
  if (!p) throw new Error(symbol);
  return buildChord(p.root, p.type);
};
const plain = (s: string) => s.replace(/♯/g, '#').replace(/♭/g, 'b');
const blocksOf = (id: string): Block[] => LESSON_MAP[id].blocks;
const tables = (id: string) => blocksOf(id).filter((b): b is Extract<Block, { type: 'table' }> => b.type === 'table');
const voicingBlocks = (id: string) => blocksOf(id).filter((b): b is Extract<Block, { type: 'voicings' }> => b.type === 'voicings');
const chromas = (symbol: string) => new Set(chord(symbol).tones.map((t) => chromaOf(t.pc)));

describe('루트리스 보이싱 A형과 B형', () => {
  const pitches = (symbol: string, form: 'A' | 'B') => rootlessForm(chord(symbol), form)?.map((n) => n.pitch);

  it('A형은 3, 5(또는 13), 7, 9음이고 B형은 7, 9, 3, 5(또는 13)음이다', () => {
    expect(pitches('Dm9', 'A')).toEqual(['F3', 'A3', 'C4', 'E4']);
    expect(pitches('Dm9', 'B')).toEqual(['C4', 'E4', 'F4', 'A4']);
    expect(pitches('G13', 'A')).toEqual(['B3', 'E4', 'F4', 'A4']);
    expect(pitches('G13', 'B')).toEqual(['F3', 'A3', 'B3', 'E4']);
    expect(pitches('Cmaj9', 'A')).toEqual(['E3', 'G3', 'B3', 'D4']);
    expect(pitches('Cmaj9', 'B')).toEqual(['B3', 'D4', 'E4', 'G4']);
  });

  it('A형의 아래 두 음을 한 옥타브 올리면 B형의 음이 된다', () => {
    for (const s of ['Dm9', 'G13', 'Cmaj9', 'Fmaj9', 'Am9']) {
      const a = rootlessForm(chord(s), 'A')!.map((n) => n.midi);
      const b = rootlessForm(chord(s), 'B')!.map((n) => n.midi);
      const moved = [a[2], a[3], a[0] + 12, a[1] + 12].map((m) => m % 12);
      expect(b.map((m) => m % 12), s).toEqual(moved);
    }
  });

  it('근음은 넣지 않고, 9음이 없는 코드는 만들지 않는다', () => {
    for (const s of ['Dm9', 'G13', 'Cmaj9']) {
      const root = chromaOf(chord(s).root);
      expect(rootlessForm(chord(s), 'A')!.some((n) => n.midi % 12 === root), s).toBe(false);
    }
    expect(rootlessForm(chord('Cmaj7'), 'A')).toBeNull();
    expect(rootlessForm(chord('C'), 'B')).toBeNull();
  });
});

describe('10단계 레슨 내용과 이론 엔진', () => {
  it('세컨더리 리딩톤 표의 코드와 조 밖의 음이 엔진 계산과 같다', () => {
    const [table] = tables('l10-secondary-leading-tone');
    expect(table.rows.length).toBe(5);
    for (const [roman, symbol, target, outside] of table.rows) {
      const computed = romanToSymbol(roman, 'C');
      expect(fmt(computed ?? ''), roman).toBe(symbol);
      expect(chromaOf(chord(plain(symbol)).root), roman).toBe((chromaOf(chord(target).root) + 11) % 12);
      const a = analyzeChordInKey(plain(symbol), 'C', 'major')!;
      expect(a.outside.map(fmt).join(', '), roman).toBe(outside);
    }
  });

  it('세컨더리 리딩톤 레슨의 퀴즈 정답이 엔진 계산과 같다', () => {
    const quiz = LESSON_MAP['l10-secondary-leading-tone'].quiz!;
    expect(quiz[0].choices[quiz[0].answer]).toBe(fmt(romanToSymbol('vii°7/vi', 'C')!));
    expect(quiz[1].choices[quiz[1].answer]).toBe(fmt(romanToSymbol('vii°7/V', 'G')!));
  });

  it('감7화음은 장3도 아래 음을 근음으로 하는 7(♭9) 코드에서 근음을 뺀 음과 같다', () => {
    const [table] = tables('l10-passing-diminished');
    for (const [dim, dominant, target] of table.rows) {
      const dimSymbol = plain(dim);
      const domSymbol = plain(dominant).replace('(b9)', 'b9');
      const dom = chord(domSymbol);
      const withoutRoot = new Set(dom.tones.filter((t) => t.token !== '1').map((t) => chromaOf(t.pc)));
      expect(withoutRoot, dim).toEqual(chromas(dimSymbol));
      expect((chromaOf(chord(dimSymbol).root) + 8) % 12, dim).toBe(chromaOf(dom.root));
      expect(analyzeChordInKey(domSymbol, 'C', 'major')!.roman, dim).toBe(`V7(b9)/${analyzeChordInKey(target, 'C', 'major')!.roman.replace(/7$/, '')}`);
    }
  });

  it('패싱 디미니시 퀴즈의 G♯dim7은 E7(♭9)에서 근음을 뺀 음과 같다', () => {
    const e = chord('E7b9');
    expect(new Set(e.tones.filter((t) => t.token !== '1').map((t) => chromaOf(t.pc)))).toEqual(chromas('G#dim7'));
  });

  it('리하모니제이션 표의 모든 코드가 그 마디의 선율음을 구성음으로 가진다', () => {
    const [table] = tables('l10-reharmonization');
    const melody = table.head.slice(1).map((h) => /\(([A-G])\)/.exec(h)![1]);
    expect(melody).toEqual(['E', 'E', 'F', 'F', 'E']);
    const notesBlock = blocksOf('l10-reharmonization').find((b) => b.type === 'notes');
    expect(notesBlock && notesBlock.type === 'notes' ? notesBlock.notes.map(pcOf) : []).toEqual(melody);
    for (const row of table.rows) {
      row.slice(1).forEach((cell, bar) => {
        for (const symbol of cell.split(', ').map(plain)) expect(chromas(symbol).has(chromaOf(melody[bar])), `${row[0]} ${bar + 1}마디 ${symbol}`).toBe(true);
      });
    }
    const chordsBlocks = blocksOf('l10-reharmonization').filter((b) => b.type === 'chords');
    const last = chordsBlocks[chordsBlocks.length - 1];
    expect(last.type === 'chords' ? last.symbols : []).toEqual(table.rows[table.rows.length - 1].slice(1).flatMap((c) => c.split(', ').map(plain)));
  });

  it('드롭2 예시는 밀집 배치에서 위에서 두 번째 음만 한 옥타브 내린 것이고 엔진의 드롭2와 음 순서가 같다', () => {
    const [cmp] = voicingBlocks('l10-drop2-rootless');
    const [close, drop2] = cmp.items.map((v) => v.notes.map(midiOf));
    const expected = [...close];
    expected[close.length - 2] -= 12;
    expect([...drop2].sort((a, b) => a - b)).toEqual(expected.sort((a, b) => a - b));
    const engine = voiceChord(chord('Cmaj7'), 'drop2').notes.map((n) => pcOf(n.pitch));
    expect(cmp.items[1].notes.map(pcOf)).toEqual(engine);
  });

  it('ii-V-I 루트리스 예시는 엔진의 A형, B형과 같고 D3에서 A4 사이에 있으며 각 음이 온음 이내로 움직인다', () => {
    const blocks = voicingBlocks('l10-drop2-rootless').slice(1);
    expect(blocks.length).toBe(2);
    for (const b of blocks) {
      for (const v of b.items) {
        const [symbol, form] = v.label.split(' ');
        const f = form.replace('형', '') as 'A' | 'B';
        expect(v.notes, v.label).toEqual(rootlessForm(chord(symbol), f)!.map((n) => n.pitch));
        for (const n of v.notes) {
          expect(midiOf(n), `${v.label} ${n}`).toBeGreaterThanOrEqual(midiOf('D3'));
          expect(midiOf(n), `${v.label} ${n}`).toBeLessThanOrEqual(midiOf('A4'));
        }
      }
      for (let i = 1; i < b.items.length; i++) {
        const prev = b.items[i - 1].notes.map(midiOf);
        const cur = b.items[i].notes.map(midiOf);
        const moves = prev.map((m, k) => Math.abs(cur[k] - m));
        expect(Math.max(...moves), `${b.items[i - 1].label} → ${b.items[i].label}`).toBeLessThanOrEqual(2);
        // 앞 코드의 7음이 다음 코드의 3음으로 반음 내려간다
        const prevChord = chord(b.items[i - 1].label.split(' ')[0]);
        const curChord = chord(b.items[i].label.split(' ')[0]);
        const seventh = chromaOf(prevChord.tones.find((t) => t.token.endsWith('7'))!.pc);
        const third = chromaOf(curChord.tones.find((t) => t.token.endsWith('3'))!.pc);
        const k = prev.findIndex((m) => m % 12 === seventh);
        expect(prev[k] - cur[k], b.items[i].label).toBe(1);
        expect(cur[k] % 12, b.items[i].label).toBe(third);
      }
    }
  });

  it('드롭2와 루트리스 퀴즈 정답이 엔진 계산과 같다', () => {
    const quiz = LESSON_MAP['l10-drop2-rootless'].quiz!;
    expect(quiz[0].choices[quiz[0].answer].split(' ')).toEqual(voiceChord(chord('G7'), 'drop2').notes.map((n) => pcOf(n.pitch)));
    expect(quiz[1].choices[quiz[1].answer].split(' ')).toEqual(rootlessForm(chord('Fmaj9'), 'A')!.map((n) => pcOf(n.pitch)));
  });
});
