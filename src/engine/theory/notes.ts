/**
 * 음(Note) 관련 기본 개념
 *
 * - Pitch Class: 옥타브와 무관한 12개 음높이 집합의 원소 (chroma 0~11, C=0)
 * - Note Name: 음악 이론적 표기 (C#, Db 처럼 같은 높이라도 이름이 다를 수 있음)
 * - Accidental: 임시표 (#, b, ##, bb)
 * - Octave: 과학적 음높이 표기법 기준 (C4 = 가온 다, MIDI 60)
 * - MIDI Note Number / Frequency: 12평균율, A4 = 440Hz 기준
 *
 * 표기 계산은 Tonal.js 를 사용하고, 이 파일은 학습용 표시 형식과 한국어 명칭을 담당한다.
 */
import { Note } from 'tonal';

export type Letter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export const LETTERS: Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/** 고정도법 계이름 */
export const SOLFEGE: Record<Letter, string> = { C: '도', D: '레', E: '미', F: '파', G: '솔', A: '라', B: '시' };

/** 한국 음이름 (다장조, 가단조 등 조성 이름에 사용) */
export const KOREAN_LETTER: Record<Letter, string> = { C: '다', D: '라', E: '마', F: '바', G: '사', A: '가', B: '나' };

export type AccidentalPref = 'sharp' | 'flat';
export type LabelMode = 'letter' | 'solfege' | 'both' | 'none';

export interface PitchClassInfo {
  chroma: number;
  sharp: string;
  flat: string;
  isBlack: boolean;
}

export const PITCH_CLASSES: PitchClassInfo[] = [
  { chroma: 0, sharp: 'C', flat: 'C', isBlack: false },
  { chroma: 1, sharp: 'C#', flat: 'Db', isBlack: true },
  { chroma: 2, sharp: 'D', flat: 'D', isBlack: false },
  { chroma: 3, sharp: 'D#', flat: 'Eb', isBlack: true },
  { chroma: 4, sharp: 'E', flat: 'E', isBlack: false },
  { chroma: 5, sharp: 'F', flat: 'F', isBlack: false },
  { chroma: 6, sharp: 'F#', flat: 'Gb', isBlack: true },
  { chroma: 7, sharp: 'G', flat: 'G', isBlack: false },
  { chroma: 8, sharp: 'G#', flat: 'Ab', isBlack: true },
  { chroma: 9, sharp: 'A', flat: 'A', isBlack: false },
  { chroma: 10, sharp: 'A#', flat: 'Bb', isBlack: true },
  { chroma: 11, sharp: 'B', flat: 'B', isBlack: false },
];

/** 조성 이름으로 흔히 쓰는 기본 표기 (C Db D Eb E F F# G Ab A Bb B) */
const COMMON_SPELLING = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export function spellChroma(chroma: number, pref?: AccidentalPref): string {
  const c = ((chroma % 12) + 12) % 12;
  if (!pref) return COMMON_SPELLING[c];
  const pc = PITCH_CLASSES[c];
  return pref === 'sharp' ? pc.sharp : pc.flat;
}

export function isValidNote(name: string): boolean {
  return !Note.get(normalizeInput(name)).empty;
}

/** 사용자가 입력한 ♯ ♭ 𝄪 𝄫 기호를 Tonal 표기(#, b)로 바꾼다. */
export function normalizeInput(name: string): string {
  return name
    .trim()
    .replace(/𝄪/g, '##')
    .replace(/𝄫/g, 'bb')
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/♮/g, '')
    .replace(/^([a-g])/, (m) => m.toUpperCase());
}

/** 화면 표시용: F#4 -> F♯4, Bbb -> B𝄫 */
export function fmt(name: string): string {
  if (!name) return '';
  return name
    .replace(/##/g, '𝄪')
    .replace(/bb/g, '𝄫')
    .replace(/#/g, '♯')
    .replace(/([A-G])b/g, '$1♭');
}

export function accidentalSymbol(acc: string): string {
  switch (acc) {
    case '#':
      return '♯';
    case '##':
      return '𝄪';
    case 'b':
      return '♭';
    case 'bb':
      return '𝄫';
    default:
      return '';
  }
}

export function letterOf(name: string): Letter {
  return Note.get(name).letter as Letter;
}

export function accOf(name: string): string {
  return Note.get(name).acc;
}

/** 옥타브를 제외한 음이름 */
export function pcOf(name: string): string {
  return Note.get(name).pc;
}

export function chromaOf(name: string): number {
  return Note.get(name).chroma ?? 0;
}

export function midiOf(name: string): number {
  const m = Note.get(name).midi;
  if (m === null || m === undefined) throw new Error(`옥타브가 없는 음입니다: ${name}`);
  return m;
}

export function octOf(name: string): number {
  return Note.get(name).oct ?? 4;
}

/** 12평균율 주파수 (A4 = 440Hz) */
export function freqOfMidi(midi: number, a4 = 440): number {
  return a4 * Math.pow(2, (midi - 69) / 12);
}

export function freqOf(name: string): number {
  return freqOfMidi(midiOf(name));
}

export function midiToName(midi: number, pref?: AccidentalPref): string {
  const chroma = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${spellChroma(chroma, pref ?? 'sharp')}${oct}`;
}

export function isBlackMidi(midi: number): boolean {
  return PITCH_CLASSES[((midi % 12) + 12) % 12].isBlack;
}

export function withOctave(pc: string, octave: number): string {
  return `${pcOf(pc)}${octave}`;
}

/** 고정도법 계이름: F# -> 파♯, Bb -> 시♭ */
export function solfegeOf(name: string): string {
  const n = Note.get(name);
  if (n.empty) return '';
  return SOLFEGE[n.letter as Letter] + accidentalSymbol(n.acc);
}

/** 이동도법 계이름: 으뜸음을 '도'로 보고 음계 도수에 따라 읽는다. */
export function movableSolfege(degreeIndex: number): string {
  return ['도', '레', '미', '파', '솔', '라', '시'][((degreeIndex % 7) + 7) % 7];
}

/** 한국 음이름: C -> 다, F# -> 올림바, Bb -> 내림나 */
export function koreanNoteName(name: string): string {
  const n = Note.get(name);
  if (n.empty) return '';
  const base = KOREAN_LETTER[n.letter as Letter];
  switch (n.acc) {
    case '#':
      return `올림${base}`;
    case '##':
      return `겹올림${base}`;
    case 'b':
      return `내림${base}`;
    case 'bb':
      return `겹내림${base}`;
    default:
      return base;
  }
}

export function koreanKeyName(tonic: string, mode: 'major' | 'minor'): string {
  return `${koreanNoteName(tonic)}${mode === 'major' ? '장조' : '단조'}`;
}

export function noteLabel(name: string, mode: LabelMode): string {
  const pc = pcOf(name);
  switch (mode) {
    case 'letter':
      return fmt(pc);
    case 'solfege':
      return solfegeOf(pc);
    case 'both':
      return `${fmt(pc)} ${solfegeOf(pc)}`;
    default:
      return '';
  }
}

/** 이명동음: 같은 높이의 다른 이름들 (겹임시표 제외한 흔한 표기 + 입력 표기) */
export function enharmonicsOf(name: string): string[] {
  const n = Note.get(name);
  if (n.empty) return [];
  const chroma = n.chroma;
  const out = new Set<string>();
  for (const letter of LETTERS) {
    for (const acc of ['bb', 'b', '', '#', '##']) {
      const cand = Note.get(letter + acc);
      if (cand.chroma === chroma) out.add(letter + acc);
    }
  }
  return [...out].sort((a, b) => a.length - b.length || a.localeCompare(b));
}

export function sortByPitch(names: string[]): string[] {
  return [...names].sort((a, b) => midiOf(a) - midiOf(b));
}

/** 음 하나를 옥타브 단위로 올리거나 내린다 (표기 유지). */
export function shiftOctave(name: string, octaves: number): string {
  const n = Note.get(name);
  return `${n.pc}${(n.oct ?? 4) + octaves}`;
}

/** 기준음보다 높은(또는 같은) 위치에 오는 가장 가까운 같은 음이름 */
export function placeAbove(pc: string, floorMidi: number, inclusive = false): string {
  const p = pcOf(pc);
  let oct = Math.floor(floorMidi / 12) - 2;
  let cand = `${p}${oct}`;
  while (inclusive ? midiOf(cand) < floorMidi : midiOf(cand) <= floorMidi) {
    oct += 1;
    cand = `${p}${oct}`;
  }
  return cand;
}

export function placeBelow(pc: string, ceilMidi: number): string {
  const p = pcOf(pc);
  let oct = Math.floor(ceilMidi / 12) + 1;
  let cand = `${p}${oct}`;
  while (midiOf(cand) >= ceilMidi) {
    oct -= 1;
    cand = `${p}${oct}`;
  }
  return cand;
}
