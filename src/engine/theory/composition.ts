/**
 * 작곡 실험실 계산
 * - 멜로디는 으뜸음에서 몇 반음 떨어졌는지로 저장한다. 그래서 조를 바꾸면 멜로디가 그대로 옮겨진다.
 * - 시간 단위는 8분음표 한 칸이다. 4/4박자 한 마디는 8칸이다.
 * - 코드는 마디마다 로마 숫자 하나로 적는다.
 */
import type { ScheduledEvent } from '@/engine/audio/engine';
import { analyzeChordInKey, bassMidi, romanToSymbol, voiceLead, type KeyMode } from './progression';
import { chromaOf, midiOf, spellChroma } from './notes';

export const STEPS_PER_BAR = 8;

export type Accomp = 'none' | 'pad' | 'arp' | 'eight';

export const ACCOMP_LABEL: Record<Accomp, string> = {
  none: '없음',
  pad: '길게 누르기',
  arp: '아르페지오',
  eight: '8비트',
};

export interface MelodyNote {
  /** 시작 칸 (8분음표 단위) */
  step: number;
  /** 길이 (칸) */
  len: number;
  /** 으뜸음에서 떨어진 반음 수 */
  off: number;
}

export interface Composition {
  title: string;
  key: string;
  mode: KeyMode;
  bpm: number;
  bars: number;
  /** 마디마다 로마 숫자 */
  chords: string[];
  melody: MelodyNote[];
  accomp: Accomp;
}

/** 마디에 고를 수 있는 코드. 조 안의 화음 다음에 자주 빌려 쓰는 화음을 둔다 */
export const ROMAN_CHOICES: Record<KeyMode, string[]> = {
  major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°', 'V7', 'iv', 'bVI', 'bVII', 'II'],
  minor: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII', 'V', 'V7', 'IV', 'bII'],
};

export const SCALE_STEPS: Record<KeyMode, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

/** 피아노 롤의 위아래 범위. 으뜸음 아래 완전4도부터 위로 두 옥타브 남짓 */
export const ROLL_LOW = -5;
export const ROLL_HIGH = 19;

/** 으뜸음의 MIDI 번호. 가운데 C 근처(G3 ~ F#4)에 둔다 */
export function tonicMidi(key: string): number {
  let m = midiOf(`${key}4`);
  while (m > 66) m -= 12;
  while (m < 55) m += 12;
  return m;
}

export function noteMidi(c: Pick<Composition, 'key'>, off: number): number {
  return tonicMidi(c.key) + off;
}

/** 칸 이름. 조에 맞는 철자를 고른다 */
export function noteLabel(c: Pick<Composition, 'key'>, off: number): string {
  const midi = noteMidi(c, off);
  const flatKeys = ['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb'];
  const name = spellChroma(((midi % 12) + 12) % 12, flatKeys.includes(c.key) ? 'flat' : 'sharp');
  return `${name}${Math.floor(midi / 12) - 1}`;
}

export function inScale(mode: KeyMode, off: number): boolean {
  return SCALE_STEPS[mode].includes(((off % 12) + 12) % 12);
}

export interface BarChord {
  symbol: string;
  /** 구성음의 음이름 번호(0 ~ 11) */
  chromas: number[];
}

export function chordOfBar(c: Composition, bar: number): BarChord | null {
  const roman = c.chords[bar];
  if (!roman) return null;
  const symbol = romanToSymbol(roman, c.key);
  if (!symbol) return null;
  const a = analyzeChordInKey(symbol, c.key, c.mode);
  if (!a) return null;
  return { symbol, chromas: a.chord.tones.map((t) => chromaOf(t.pc)) };
}

/** 이 음이 그 자리의 코드 구성음인지 */
export function isChordTone(c: Composition, note: MelodyNote): boolean {
  const ch = chordOfBar(c, Math.floor(note.step / STEPS_PER_BAR));
  if (!ch) return false;
  return ch.chromas.includes(((noteMidi(c, note.off) % 12) + 12) % 12);
}

/** 멜로디를 한 음씩만 나오게 정리한다. 새 음과 겹치는 기존 음은 지운다 */
export function placeNote(melody: MelodyNote[], note: MelodyNote, totalSteps: number): MelodyNote[] {
  const len = Math.max(1, Math.min(note.len, totalSteps - note.step));
  const end = note.step + len;
  const kept = melody.filter((n) => n.step + n.len <= note.step || n.step >= end);
  return [...kept, { ...note, len }].sort((a, b) => a.step - b.step);
}

export function removeNote(melody: MelodyNote[], step: number, off: number): MelodyNote[] {
  return melody.filter((n) => !(n.step === step && n.off === off));
}

/** 마디 수를 바꾸면 코드는 늘리거나 자르고, 범위를 넘는 멜로디는 지운다 */
export function resizeBars(c: Composition, bars: number): Composition {
  const chords = Array.from({ length: bars }, (_, i) => c.chords[i] ?? c.chords[i % Math.max(1, c.chords.length)] ?? (c.mode === 'major' ? 'I' : 'i'));
  const total = bars * STEPS_PER_BAR;
  const melody = c.melody.filter((n) => n.step < total).map((n) => ({ ...n, len: Math.min(n.len, total - n.step) }));
  return { ...c, bars, chords, melody };
}

/**
 * 재생 이벤트. index 는 8분음표 칸 번호라서 재생 중 피아노 롤의 세로줄을 표시하는 데 쓴다.
 * 칸마다 소리 없는 이벤트를 하나씩 넣어, 음이 없는 칸에서도 표시가 움직이게 한다.
 */
export function compositionEvents(c: Composition): { events: ScheduledEvent[]; length: number } {
  const step = 60 / c.bpm / 2;
  const total = c.bars * STEPS_PER_BAR;
  const events: ScheduledEvent[] = [];
  for (let s = 0; s < total; s++) events.push({ time: s * step, midis: [], duration: 0.01, instrument: 'click', velocity: 0, index: s });
  for (const n of c.melody) events.push({ time: n.step * step, midis: [noteMidi(c, n.off)], duration: n.len * step * 0.95, instrument: 'piano', velocity: 0.85 });

  let prev: number[] | null = null;
  for (let bar = 0; bar < c.bars; bar++) {
    const roman = c.chords[bar];
    const symbol = roman ? romanToSymbol(roman, c.key) : null;
    const a = symbol ? analyzeChordInKey(symbol, c.key, c.mode) : null;
    if (!a || c.accomp === 'none') continue;
    // 멜로디와 부딪히지 않게 반주는 가운데 C 아래쪽에 둔다
    const voicing = voiceLead(a.chord, prev, { floor: 48, maxNotes: 3 });
    prev = voicing;
    const t0 = bar * STEPS_PER_BAR * step;
    const bass = bassMidi(a.chord);
    if (c.accomp === 'pad') {
      events.push({ time: t0, midis: voicing, duration: STEPS_PER_BAR * step * 0.98, instrument: 'piano', velocity: 0.4 });
      events.push({ time: t0, midis: [bass], duration: STEPS_PER_BAR * step * 0.95, instrument: 'bass', velocity: 0.6 });
    } else if (c.accomp === 'arp') {
      const order = [...voicing, voicing[1] ?? voicing[0]];
      for (let s = 0; s < STEPS_PER_BAR; s++) {
        const midi = s === 0 ? bass : order[(s - 1) % order.length];
        events.push({ time: t0 + s * step, midis: [midi], duration: step * 1.6, instrument: 'piano', velocity: s === 0 ? 0.55 : 0.4 });
      }
    } else {
      for (let s = 0; s < STEPS_PER_BAR; s++) {
        events.push({ time: t0 + s * step, midis: voicing, duration: step * 0.8, instrument: 'piano', velocity: s % 2 === 0 ? 0.42 : 0.28 });
        if (s % 2 === 0) events.push({ time: t0 + s * step, midis: [bass], duration: step * 1.8, instrument: 'bass', velocity: 0.6 });
      }
    }
  }
  return { events, length: total * step };
}

/* ---------- 표준 MIDI 파일 ---------- */

const PPQ = 480;
const TICKS_PER_STEP = PPQ / 2;

function vlq(n: number): number[] {
  const bytes = [n & 0x7f];
  let v = n >> 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

interface MidiEv {
  tick: number;
  data: number[];
}

function track(evs: MidiEv[]): number[] {
  // 같은 시각이면 끄는 이벤트를 먼저 둔다
  const sorted = [...evs].sort((a, b) => a.tick - b.tick || (a.data[0] & 0xf0) - (b.data[0] & 0xf0));
  const body: number[] = [];
  let last = 0;
  for (const e of sorted) {
    body.push(...vlq(e.tick - last), ...e.data);
    last = e.tick;
  }
  body.push(0, 0xff, 0x2f, 0);
  const len = body.length;
  return [0x4d, 0x54, 0x72, 0x6b, (len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff, ...body];
}

function noteEvs(ch: number, start: number, len: number, midis: number[], vel: number): MidiEv[] {
  return midis.flatMap((m) => [
    { tick: start, data: [0x90 | ch, m, vel] },
    { tick: start + len, data: [0x80 | ch, m, 0] },
  ]);
}

function nameEv(name: string): MidiEv {
  const bytes = Array.from(new TextEncoder().encode(name));
  return { tick: 0, data: [0xff, 0x03, ...vlq(bytes.length), ...bytes] };
}

/** 멜로디, 코드, 베이스를 트랙 셋으로 나눈 표준 MIDI 파일(형식 1) */
export function toMidiFile(c: Composition): Uint8Array {
  const usPerQuarter = Math.round(60_000_000 / c.bpm);
  const meta = track([
    nameEv(c.title || 'Music Lab'),
    { tick: 0, data: [0xff, 0x51, 0x03, (usPerQuarter >> 16) & 0xff, (usPerQuarter >> 8) & 0xff, usPerQuarter & 0xff] },
    { tick: 0, data: [0xff, 0x58, 0x04, 4, 2, 24, 8] },
  ]);
  const melody = track([nameEv('Melody'), { tick: 0, data: [0xc0, 0] }, ...c.melody.flatMap((n) => noteEvs(0, n.step * TICKS_PER_STEP, n.len * TICKS_PER_STEP, [noteMidi(c, n.off)], 96))]);
  const chordEvs: MidiEv[] = [nameEv('Chords'), { tick: 0, data: [0xc1, 0] }];
  const bassEvs: MidiEv[] = [nameEv('Bass'), { tick: 0, data: [0xc2, 33] }];
  let prev: number[] | null = null;
  const barTicks = STEPS_PER_BAR * TICKS_PER_STEP;
  for (let bar = 0; bar < c.bars; bar++) {
    const symbol = c.chords[bar] ? romanToSymbol(c.chords[bar], c.key) : null;
    const a = symbol ? analyzeChordInKey(symbol, c.key, c.mode) : null;
    if (!a) continue;
    const voicing = voiceLead(a.chord, prev, { floor: 48, maxNotes: 3 });
    prev = voicing;
    chordEvs.push(...noteEvs(1, bar * barTicks, barTicks, voicing, 64));
    bassEvs.push(...noteEvs(2, bar * barTicks, barTicks, [bassMidi(a.chord)], 80));
  }
  const tracks = [meta, melody, track(chordEvs), track(bassEvs)];
  const header = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, tracks.length, (PPQ >> 8) & 0xff, PPQ & 0xff];
  return new Uint8Array([...header, ...tracks.flat()]);
}

/** 처음 열었을 때 보여 주는 예시. 이 앱에서 만든 짧은 연습용 멜로디다 */
export const EXAMPLE: Composition = {
  title: '연습 곡',
  key: 'C',
  mode: 'major',
  bpm: 96,
  bars: 4,
  chords: ['I', 'V', 'vi', 'IV'],
  accomp: 'arp',
  melody: [
    { step: 0, len: 2, off: 4 },
    { step: 2, len: 2, off: 7 },
    { step: 4, len: 4, off: 12 },
    { step: 8, len: 2, off: 11 },
    { step: 10, len: 2, off: 7 },
    { step: 12, len: 4, off: 2 },
    { step: 16, len: 3, off: 9 },
    { step: 19, len: 1, off: 7 },
    { step: 20, len: 4, off: 4 },
    { step: 24, len: 2, off: 5 },
    { step: 26, len: 2, off: 4 },
    { step: 28, len: 4, off: 0 },
  ],
};

/** 저장 형식 검사. 가져온 JSON 이 맞는 모양인지 확인한다 */
export function isComposition(x: unknown): x is Composition {
  if (!x || typeof x !== 'object') return false;
  const c = x as Composition;
  return (
    typeof c.key === 'string' &&
    (c.mode === 'major' || c.mode === 'minor') &&
    typeof c.bpm === 'number' &&
    Number.isInteger(c.bars) &&
    c.bars > 0 &&
    c.bars <= 16 &&
    Array.isArray(c.chords) &&
    c.chords.every((r) => typeof r === 'string') &&
    Array.isArray(c.melody) &&
    c.melody.every((n) => Number.isInteger(n.step) && Number.isInteger(n.len) && Number.isInteger(n.off) && n.len > 0) &&
    ['none', 'pad', 'arp', 'eight'].includes(c.accomp)
  );
}
