/**
 * 곡 분석 화면용 계산
 * - 구간 재생 이벤트 (4/4와 6/8 박자, 마디 안의 코드는 똑같이 나눈다)
 * - 조 옮기기
 * - 곡 데이터에서 화성 문제 만들기 (seed 로 결정되는 순수 함수)
 */
import type { ScheduledEvent } from '../audio/engine';
import { Interval, Note } from 'tonal';
import { analyzeChordInKey, bassMidi, transposeSymbol, voiceLead, type KeyMode } from './progression';
import { chromaOf, midiOf, pcOf } from './notes';
import { buildScale } from './scales/build';
import { guitarVoicing } from './guitarVoicing';

export interface ChordSlot {
  symbol: string;
  bar: number;
  /** 재생할 때 몇 박을 차지하는지 */
  beats: number;
}

/**
 * 채보의 한 줄을 재생 길이로 바꾼다.
 * 채보에는 코드 길이가 없으므로 코드 하나를 같은 길이로 재생한다. 기본은 한 마디(4/4에서 4박)이다.
 * 대부분의 가요 채보는 코드 하나가 한 마디 안팎이라, 코드가 바뀔 때만 짧게 넘어가면 원곡보다 훨씬 빠르게 들린다.
 */
export function flattenBars(bars: string[][], beatsPerChord = 4, beats?: number[]): ChordSlot[] {
  let k = 0;
  return bars.flatMap((chords, bar) => chords.map((symbol) => ({ symbol, bar, beats: beats?.[k++] ?? beatsPerChord })));
}

export interface MeasureCell {
  symbol: string;
  /** 이 칸이 차지하는 박 수 */
  beats: number;
  /** 몇 번째 코드인지. 재생 중 강조와 가사 자리에 쓴다 */
  index: number;
  /** 앞 마디에서 이어지는 코드면 true */
  tie: boolean;
}

/** 코드 길이를 마디로 나눈다. 마디를 넘는 코드는 다음 마디에 이어진 칸으로 다시 적는다 */
export function toMeasures(slots: ChordSlot[], beatsPerBar: number): MeasureCell[][] {
  const out: MeasureCell[][] = [];
  let cur: MeasureCell[] = [];
  let used = 0;
  slots.forEach((slot, index) => {
    let left = slot.beats;
    let tie = false;
    while (left > 0) {
      const take = Math.min(left, beatsPerBar - used);
      cur.push({ symbol: slot.symbol, beats: take, index, tie });
      used += take;
      left -= take;
      tie = true;
      if (used >= beatsPerBar) {
        out.push(cur);
        cur = [];
        used = 0;
      }
    }
  });
  if (cur.length) out.push(cur);
  return out;
}

/** 박 수를 읽기 쉬운 말로 */
export function beatsLabel(beats: number, beatsPerBar: number): string {
  if (beats % beatsPerBar === 0) return `${beats / beatsPerBar}마디`;
  if (beats * 2 === beatsPerBar) return '반 마디';
  if (beats > beatsPerBar && (beats * 2) % beatsPerBar === 0) return `${Math.floor(beats / beatsPerBar)}마디 반`;
  return `${beats}박`;
}

/** 코드 하나의 박 수. 6/8은 점4분음표 두 박이 한 마디다 */
export function chordBeats(meter: Meter = '4/4', unit: 'bar' | 'half' = 'bar'): number {
  const bar = METER[meter].beatsPerBar;
  return unit === 'bar' ? bar : bar / 2;
}

export type Meter = '4/4' | '6/8';

/** 박자마다 한 마디의 박 수와 한 박을 몇 칸으로 쪼개는지. 6/8은 점4분음표 두 박이고 한 박을 8분음표 세 칸으로 나눈다 */
export const meterSub = (meter: Meter = '4/4'): number => METER[meter].sub;

const METER = {
  '4/4': { beatsPerBar: 4, sub: 2, pattern: new Map<number, 'D' | 'U'>([[0, 'D'], [2, 'D'], [3, 'U'], [5, 'U'], [6, 'D'], [7, 'U']]), cycle: 8 },
  '6/8': { beatsPerBar: 2, sub: 3, pattern: new Map<number, 'D' | 'U'>([[0, 'D'], [1, 'D'], [2, 'U'], [3, 'D'], [4, 'D'], [5, 'U']]), cycle: 6 },
} as const;

const clickEvents = (length: number, beat: number, meter: Meter = '4/4'): ScheduledEvent[] =>
  Array.from(
    { length: Math.round(length / beat) },
    (_, b) => ({ time: b * beat, midis: [], duration: 0.04, instrument: b % METER[meter].beatsPerBar === 0 ? 'click-accent' : 'click', velocity: 0.6 }) as ScheduledEvent,
  );

export function transposeBars(bars: string[][], from: string, to: string): string[][] {
  if (from === to) return bars;
  return bars.map((b) => b.map((s) => transposeSymbol(s, from, to)));
}

/** 조 이름 옮기기. 장화음 기호로 옮긴 뒤 근음만 쓴다 */
export function transposeKey(key: string, from: string, to: string): string {
  return transposeSymbol(key, from, to);
}

/**
 * 피아노 반주. 왼손은 코드의 베이스음을 옥타브로 길게 누르고, 오른손은 화음을 한 박에 한 번씩 친다.
 */
export function songEvents(slots: ChordSlot[], key: string, mode: KeyMode, bpm: number, click = false, meter: Meter = '4/4'): { events: ScheduledEvent[]; length: number } {
  const beat = 60 / bpm;
  const events: ScheduledEvent[] = [];
  let t = 0;
  let prev: number[] | null = null;
  slots.forEach((slot, i) => {
    const a = analyzeChordInKey(slot.symbol, key, mode);
    const dur = slot.beats * beat;
    if (a) {
      const upper = voiceLead(a.chord, prev);
      prev = upper;
      let low = bassMidi(a.chord, a.bass);
      while (low >= 48) low -= 12;
      events.push({ time: t, midis: [low, low + 12], duration: dur * 0.98, instrument: 'piano', velocity: 0.7, index: i });
      for (let k = 0; k < slot.beats; k++)
        events.push({ time: t + k * beat, midis: upper, duration: beat * 0.9, instrument: 'piano', velocity: k === 0 ? 0.62 : 0.45 });
    } else events.push({ time: t, midis: [], duration: 0, index: i });
    t += dur;
  });
  if (click) events.push(...clickEvents(t, beat, meter));
  return { events, length: t };
}

/** mulberry32: seed 가 같으면 같은 수열 */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SongQuestion {
  kind: 'roman' | 'kind' | 'outside' | 'blank';
  prompt: string;
  choices: string[];
  answer: number;
  explain: string;
  /** blank 문제: 구간 번호와 가린 칸 번호 */
  section?: number;
  slot?: number;
}

interface SongLike {
  key: string;
  mode: KeyMode;
  sections: { name: string; bars: string[][]; key?: string }[];
}

const FALLBACK_ROMANS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'iv', 'V/V', 'V/vi', '♭VII'];
const KINDS = ['다이어토닉', '세컨더리 도미넌트', '차용화음 (같은으뜸음 단조)'];

function shuffle<T>(arr: T[], r: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function withChoices(correct: string, pool: string[], r: () => number, n = 4): { choices: string[]; answer: number } {
  const others = shuffle([...new Set(pool.filter((x) => x !== correct))], r).slice(0, n - 1);
  const choices = shuffle([correct, ...others], r);
  return { choices, answer: choices.indexOf(correct) };
}

export function songQuestion(song: SongLike, seed: number): SongQuestion {
  const r = rng(seed);
  const items = song.sections.flatMap((sec, si) =>
    flattenBars(sec.bars).map((slot, k) => ({ si, k, symbol: slot.symbol, key: sec.key ?? song.key, a: analyzeChordInKey(slot.symbol, sec.key ?? song.key, song.mode) })),
  );
  const valid = items.filter((x) => x.a);
  // 조 밖의 화음이 들어간 문제를 더 자주 낸다
  const pick = () => {
    const special = valid.filter((x) => !x.a!.diatonic);
    const from = special.length && r() < 0.6 ? special : valid;
    return from[Math.floor(r() * from.length)];
  };
  const kinds: SongQuestion['kind'][] = ['roman', 'kind', 'outside', 'blank'];
  const it = pick();
  const a = it.a!;
  let kind = kinds[Math.floor(r() * kinds.length)];
  if (kind === 'kind' && !KINDS.includes(a.kind)) kind = 'roman';
  const keyName = `${it.key} ${song.mode === 'major' ? '장조' : '단조'}`;

  if (kind === 'roman') {
    const pool = [...valid.filter((x) => x.key === it.key).map((x) => x.a!.roman), ...FALLBACK_ROMANS];
    const { choices, answer } = withChoices(a.roman, pool, r);
    return { kind, prompt: `${keyName}에서 ${it.symbol}의 로마 숫자는?`, choices, answer, explain: `${keyName}에서 ${it.symbol}의 로마 숫자는 ${a.roman}이고, ${a.kind}에 해당합니다.` };
  }
  if (kind === 'kind') {
    const choices = KINDS;
    const idx = Math.max(0, choices.indexOf(a.kind));
    return { kind, prompt: `${keyName}에서 ${it.symbol}은 어떤 화음입니까?`, choices, answer: idx, explain: `${it.symbol}은 ${a.roman} 자리의 ${a.kind}에 해당합니다.${a.fnLabel ? ` 화성 기능으로는 ${a.fnLabel}에 속합니다.` : ''}` };
  }
  if (kind === 'outside') {
    const correct = a.outside.length ? a.outside.join(', ') : '없음';
    const pool = [...a.chord.tones.map((t) => t.pc), '없음'];
    const { choices, answer } = withChoices(correct, pool, r);
    return {
      kind,
      prompt: `${it.symbol}의 구성음 중 ${keyName} 음계 밖에 있는 음은?`,
      choices,
      answer,
      explain: `${it.symbol}을 이루는 음은 ${a.chord.tones.map((t) => t.pc).join(', ')}입니다. ${a.outside.length ? `${correct}가 조 밖의 음입니다.` : '모두 조 안의 음입니다.'}`,
    };
  }
  // blank: 같은 구간의 다른 코드와 곡에 나온 코드로 보기를 만든다
  const pool = [...new Set(items.map((x) => x.symbol))];
  const { choices, answer } = withChoices(it.symbol, pool, r);
  return {
    kind,
    prompt: `${song.sections[it.si].name}의 빈칸에 들어갈 코드는? 재생해서 소리로 찾아보세요.`,
    choices,
    answer,
    explain: `정답은 ${it.symbol} (${a.roman})입니다.`,
    section: it.si,
    slot: it.k,
  };
}

const DEGREE: Record<number, string> = { 0: '1', 1: '♭2', 2: '2', 3: '♭3', 4: '3', 5: '4', 6: '♯4', 7: '5', 8: '♭6', 9: '6', 10: '♭7', 11: '7' };

/** 근음이 조의 으뜸음에서 몇 반음 위인지 */
function semis(root: string, key: string): number {
  return (((midiOf(`${pcOf(root)}4`) - midiOf(`${pcOf(key)}4`)) % 12) + 12) % 12;
}

/**
 * 로마 숫자 대신 쓰는 쉬운 표기. 예: "1도", "4도 단화음", "2도 장화음, 조 밖".
 * 조 안의 기본 화음은 도수만 적고, 조 안에서 원래 나오는 화음과 장단이 다르면 그 사실을 적는다.
 */
export function plainLabel(symbol: string, key: string, mode: KeyMode): string {
  const a = analyzeChordInKey(symbol, key, mode);
  if (!a) return '?';
  const deg = `${DEGREE[semis(a.chord.root, key)]}도`;
  if (a.diatonic) return deg;
  const minor = a.chord.tones.some((t) => t.token === 'b3');
  const seventh = a.chord.tones.some((t) => t.token === 'b7');
  const q = minor ? '단화음' : seventh ? '7화음' : '장화음';
  return `${deg} ${q}, 조 밖`;
}

/** 카포를 capo 프렛에 끼웠을 때 같은 소리를 내는 코드 모양 */
export function capoShape(symbol: string, capo: number): string {
  if (!capo) return symbol;
  const to = Note.transpose('C4', Interval.fromSemitones(-capo));
  return transposeSymbol(symbol, 'C', pcOf(to));
}

const OPEN_SHAPES = new Set(['C', 'D', 'E', 'G', 'A', 'Am', 'Em', 'Dm', 'C7', 'D7', 'E7', 'G7', 'A7', 'B7', 'Am7', 'Em7', 'Dm7', 'Cmaj7', 'Fmaj7', 'Dsus4', 'Asus4', 'Esus4', 'Dsus2', 'Asus2']);

/** 카포 0 ~ 7 가운데 개방현 코드 모양이 많은 순서. 같으면 낮은 프렛을 앞에 둔다. */
export function capoOptions(bars: string[][], maxCapo = 7): { capo: number; open: number; total: number }[] {
  const chords = [...new Set(bars.flat())];
  const out = [];
  for (let capo = 0; capo <= maxCapo; capo++) {
    const open = chords.filter((c) => OPEN_SHAPES.has(capoShape(c, capo))).length;
    out.push({ capo, open, total: chords.length });
  }
  return out.sort((x, y) => y.open - x.open || x.capo - y.capo);
}

/** 기타 코드 모양의 음. 모양을 찾지 못하면 fallback 의 밀집 화음을 쓴다 */
export function strumNotes(symbol: string, capo: number, fallback: () => number[]): number[] {
  return guitarVoicing(capoShape(symbol, capo), capo) ?? fallback();
}

/**
 * 통기타 스트로크 반주. 음은 피아노 화음이 아니라 기타 줄 위에서 실제로 잡는 코드 모양(guitarVoicing.ts)에서 가져온다. 4/4는 4박을 8분음표 8칸으로 나누어 "다운, 다운 업, 업 다운 업" 패턴으로 친다.
 * 6/8은 점4분음표 한 박을 8분음표 세 칸으로 나누어 "다운 다운 업"을 박마다 친다.
 * 패턴은 코드가 바뀌어도 마디 단위로 이어지므로 빠르기가 흔들리지 않는다. 코드가 바뀌는 칸은 항상 다운으로 친다.
 * 다운은 낮은 줄부터, 업은 높은 줄부터 소리가 나도록 음 순서를 바꾼다.
 */
export function strumEvents(slots: ChordSlot[], key: string, mode: KeyMode, bpm: number, click = false, meter: Meter = '4/4', capo = 0): { events: ScheduledEvent[]; length: number } {
  const beat = 60 / bpm;
  const { sub, pattern: PATTERN, cycle } = METER[meter];
  const eighth = beat / sub;
  const events: ScheduledEvent[] = [];
  let cell = 0;
  let prev: number[] | null = null;
  slots.forEach((slot, i) => {
    const a = analyzeChordInKey(slot.symbol, key, mode);
    const cells = Math.round(slot.beats * sub);
    if (!a) {
      events.push({ time: cell * eighth, midis: [], duration: 0, index: i });
      cell += cells;
      return;
    }
    const notes = strumNotes(slot.symbol, capo, () => {
      const upper = voiceLead(a.chord, prev, { floor: 52, maxNotes: 4 });
      prev = upper;
      const low = bassMidi(a.chord, a.bass);
      return [low, ...upper.filter((m) => m > low)];
    });
    const hits: [number, 'D' | 'U'][] = [];
    for (let c = cell; c < cell + cells; c++) {
      const dir = c === cell ? 'D' : PATTERN.get(c % cycle);
      if (dir) hits.push([c, dir]);
    }
    hits.forEach(([c, dir], h) => {
      const next = hits[h + 1]?.[0] ?? cell + cells;
      const midis = dir === 'D' ? notes : [...notes].reverse().slice(0, 4);
      events.push({ time: c * eighth, midis, duration: (next - c) * eighth * 0.98, instrument: 'guitar-acoustic', velocity: dir === 'D' ? 0.8 : 0.55, index: h === 0 ? i : undefined });
    });
    cell += cells;
  });
  const length = cell * eighth;
  if (click) events.push(...clickEvents(length, beat, meter));
  return { events, length };
}

/** 반주 악기. band 는 통기타, 피아노, 드럼을 함께 낸다 */
export type Accomp = 'guitar' | 'piano' | 'drums' | 'band';
/** 드럼 세기. 후렴은 full, 나머지는 light */
export type DrumFeel = 'light' | 'full';

export const drumFeelFor = (sectionName: string): DrumFeel => (/후렴|솔로/.test(sectionName) ? 'full' : 'light');

export type DrumBarKind = 'first' | 'normal' | 'fill';
export type SongDrumPart = 'crash' | 'hat' | 'snare' | 'kick' | 'tom-high' | 'tom-mid' | 'tom-floor';
/** 한 마디 안에서 치는 자리. pos 는 마디 안 칸 번호이며 16분음표 필인은 0.5 단위로 나온다 */
export type DrumHit = { pos: number; part: SongDrumPart; velocity: number };

/** 마디 종류별 드럼 한 마디. first 는 구간 첫 마디, fill 은 4마디 이상 구간의 마지막 마디다 */
export function drumBar(meter: Meter, feel: DrumFeel, kind: DrumBarKind): DrumHit[] {
  const { beatsPerBar, sub } = METER[meter];
  const barCells = beatsPerBar * sub;
  const full = feel === 'full';
  const hits: DrumHit[] = [];
  const hit = (pos: number, part: SongDrumPart, velocity: number) => hits.push({ pos, part, velocity });
  for (let pos = 0; pos < barCells; pos++) {
    if (kind === 'fill' && pos >= barCells - sub) {
      // 마지막 박을 16분음표 탐 넷(6/8은 8분음표 셋)으로 채운다
      const toms: SongDrumPart[] = ['tom-high', 'tom-mid', 'tom-floor', 'tom-floor'];
      const n = meter === '6/8' ? 1 : 2;
      for (let k = 0; k < n; k++) hit(pos + k / n, toms[(pos - (barCells - sub)) * n + k], 0.75);
      continue;
    }
    if (pos === 0 && kind === 'first' && full) hit(pos, 'crash', 0.8);
    else hit(pos, 'hat', pos % sub === 0 ? (full ? 0.6 : 0.45) : full ? 0.4 : 0.3);
    if (meter === '6/8') {
      if (pos === 0) hit(pos, 'kick', 0.9);
      if (pos === 3) hit(pos, 'snare', full ? 0.85 : 0.6);
      if (full && pos === 5) hit(pos, 'kick', 0.6);
    } else {
      if (pos === 0 || pos === 4) hit(pos, 'kick', 0.9);
      if (full && pos === 5) hit(pos, 'kick', 0.65);
      if (pos === 2 || pos === 6) hit(pos, 'snare', full ? 0.9 : 0.65);
    }
  }
  return hits;
}

/** 구간 길이(마디 수)에 따라 어느 마디를 어떤 종류로 치는지 */
export function drumBarKind(bar: number, bars: number): DrumBarKind {
  if (bars >= 4 && bar === bars - 1) return 'fill';
  return bar === 0 ? 'first' : 'normal';
}

/**
 * 곡 반주용 드럼. 실제 곡의 드럼을 옮긴 것이 아니라 박자와 BPM에 맞춘 기본 패턴이다.
 * 4/4는 하이햇 8분음표, 킥 1박과 3박, 스네어 2박과 4박의 8비트이고, 6/8은 하이햇 8분음표, 킥 첫 박, 스네어 넷째 8분음표다.
 * full 이면 구간 첫 박에 크래시를 치고 킥을 하나 더 넣는다. 4마디 이상인 구간은 마지막 박을 탐 필인으로 채운다.
 */
export function drumEvents(slots: ChordSlot[], bpm: number, meter: Meter = '4/4', feel: DrumFeel = 'light'): { events: ScheduledEvent[]; length: number } {
  const beat = 60 / bpm;
  const { beatsPerBar, sub } = METER[meter];
  const cell = beat / sub;
  const barCells = beatsPerBar * sub;
  const totalBeats = slots.reduce((sum, s) => sum + s.beats, 0);
  const cells = Math.round(totalBeats * sub);
  const bars = Math.floor(cells / barCells);
  const events: ScheduledEvent[] = [];
  let t = 0;
  slots.forEach((s, i) => {
    events.push({ time: t, midis: [], duration: 0, index: i });
    t += s.beats * beat;
  });
  for (let start = 0, bar = 0; start < cells; start += barCells, bar++) {
    for (const h of drumBar(meter, feel, drumBarKind(bar, bars))) {
      const c = start + h.pos;
      // 마디가 덜 찬 구간 끝은 남은 칸까지만 친다
      if (c >= cells) continue;
      events.push({ time: c * cell, midis: [], duration: 0.3, instrument: h.part, velocity: h.velocity });
    }
  }
  return { events, length: cells * cell };
}

/**
 * 한 번만 재생할 때 마지막 화음이 박에서 뚝 끊기지 않도록, 끝에 울린 음을 tail 초만큼 더 울린다.
 * 반복 재생에는 쓰지 않는다. 다음 바퀴의 첫 화음과 겹치기 때문이다.
 */
export function ringOut(events: ScheduledEvent[], tail = 1.6): ScheduledEvent[] {
  const pitched = events.filter((e) => e.midis.length);
  if (!pitched.length) return events;
  const lastStart = Math.max(...pitched.map((e) => e.time));
  return events.map((e) => (e.midis.length && e.time >= lastStart - 0.001 ? { ...e, duration: e.duration + tail } : e));
}

/**
 * 가이드 멜로디. 원곡의 노래 멜로디가 아니라 이 사이트가 코드 진행만 보고 만드는 연습용 선율이다.
 *
 * 노래처럼 들리도록 다음 규칙으로 만든다.
 * 1. 두 마디 동기를 셋째 마디에서 변형하며 후렴은 음역을 높인다.
 * 2. 강박(4/4는 1박과 3박, 6/8은 각 박)에는 그때 울리는 코드의 구성음만 두고, 약박에는 음계를 한 칸씩 지나가는 음을 둔다.
 * 3. 앞 음에서 완전5도보다 멀리 뛰지 않는다. 네 마디 묶음의 셋째 마디에서 조금 올라갔다가 넷째 마디에서 내려와 숨을 쉰다.
 * 4. 음역은 D4부터 E5까지로 좁게 두고, 구간 마지막 음은 마지막 코드가 시작하는 칸에서 그 근음으로 길게 끝낸다. 근음이 너무 멀면 그 코드의 다른 구성음으로 끝낸다.
 * 같은 곡, 같은 구간이면 seed 가 같아 늘 같은 선율이 나온다.
 */
const MELODY_RHYTHMS: Record<Meter, { ask: number[][]; answer: number[][]; end: number[] }> = {
  // 칸 길이. 음수는 쉬는 칸이다. 4/4는 8분음표 칸 8개, 6/8은 8분음표 칸 6개가 한 마디다
  '4/4': {
    ask: [
      [2, 2, 2, 2],
      [3, 1, 2, 2],
      [2, 1, 1, 2, 2],
      [1, 1, 2, 2, 2],
    ],
    answer: [
      [2, 2, 4],
      [3, 1, 4],
      [2, 2, 2, -2],
      [4, 2, -2],
    ],
    end: [4, 4],
  },
  '6/8': {
    ask: [
      [2, 1, 2, 1],
      [3, 2, 1],
      [1, 1, 1, 3],
    ],
    answer: [
      [3, 3],
      [2, 1, 3],
      [5, -1],
    ],
    end: [6],
  },
};
const MELODY_LOW = 62;
const MELODY_HIGH = 76;
const MAX_LEAP = 7;

export function guideMelody(slots: ChordSlot[], key: string, mode: KeyMode, bpm: number, meter: Meter = '4/4', seed = 1, section = ''): ScheduledEvent[] {
  if (!Number.isFinite(bpm) || bpm <= 0) return [];
  const { beatsPerBar, sub } = METER[meter];
  const cell = 60 / bpm / sub;
  const barCells = beatsPerBar * sub;
  const rand = rng(seed);
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];
  const scale = buildScale(key, mode === 'major' ? 'major' : 'natural-minor').notes.map((n) => chromaOf(n.pc));
  // 칸마다 그때 울리는 코드의 구성음. 첫째가 근음이다
  const chordAt: number[][] = [];
  for (const slot of slots) {
    const a = analyzeChordInKey(slot.symbol, key, mode);
    const tones = a ? a.chord.tones.map((t) => chromaOf(t.pc)) : scale;
    for (let k = 0; k < Math.round(slot.beats * sub); k++) chordAt.push(tones);
  }
  const total = chordAt.length;
  if (!total) return [];
  const pcOfMidi = (m: number) => ((m % 12) + 12) % 12;
  const inRange = (pcs: number[]) => {
    const out: number[] = [];
    for (let m = MELODY_LOW; m <= MELODY_HIGH; m++) if (pcs.includes(pcOfMidi(m))) out.push(m);
    return out;
  };
  const scaleNotes = inRange(scale);
  /** target 에 가장 가까운 후보. 앞 음에서 MAX_LEAP 를 넘지 않는 것만 고른다 */
  const closest = (cands: number[], target: number, from: number, avoidSame = false) => {
    const near = cands.filter((m) => Math.abs(m - from) <= MAX_LEAP);
    // 같은 음을 되풀이하지 않도록 다른 음이 있으면 그쪽을 쓴다
    const moving = avoidSame ? near.filter((m) => m !== from) : near;
    const ok = moving.length ? moving : near;
    const pool = ok.length ? ok : cands;
    return [...pool].sort((x, y) => Math.abs(x - target) - Math.abs(y - target) || Math.abs(x - from) - Math.abs(y - from))[0] ?? from;
  };
  /** 음계에서 k 칸 옮긴 음. 음역 끝에 닿으면 반대로 돈다 */
  const stepScale = (m: number, k: number) => {
    let i = scaleNotes.reduce((b, n, j) => (Math.abs(n - m) < Math.abs(scaleNotes[b] - m) ? j : b), 0);
    i += k;
    if (i < 0) i = -i;
    if (i >= scaleNotes.length) i = 2 * (scaleNotes.length - 1) - i;
    return scaleNotes[Math.max(0, Math.min(scaleNotes.length - 1, i))];
  };
  const strong = (pos: number) => pos % sub === 0 && (meter === '6/8' || (pos / sub) % 2 === 0);

  const set = MELODY_RHYTHMS[meter];
  const chorus = /후렴|코러스/.test(section) && !/직전/.test(section);
  const ask = pick(set.ask);
  const variation = meter === '4/4' ? [1, 1, 2, 3, -1] : [2, 1, 2, -1];
  const answer = pick(set.answer);
  // 묻는 마디의 음 움직임(음계 칸 수). 구간 안에서 되풀이한다
  const motif = pick([[0, 0, 1, 1, -1], [0, 1, 0, -1, 1], [0, -1, 1, 0, 1]]);
  const center = chorus ? 71 : 67;
  const bars = Math.ceil(total / barCells);
  const events: ScheduledEvent[] = [];

  let prev = closest(inRange(chordAt[0]), center, center);
  for (let bar = 0; bar < bars; bar++) {
    const start = bar * barCells;
    const lastBar = bar === bars - 1;
    // 마지막 마디는 마지막 코드가 시작하는 칸에 맞춰 근음을 길게 둔다
    const lastChordStart = total - Math.round(slots[slots.length - 1].beats * sub);
    const endRhythm = lastChordStart > start ? [lastChordStart - start, total - lastChordStart] : set.end;
    const rhythm = lastBar ? endRhythm : bar % 4 === 2 ? variation : bar % 2 === 0 ? ask : answer;
    // 네 마디 묶음에서 셋째 마디는 조금 위, 넷째 마디는 조금 아래를 노린다
    const lift = [0, 1, 2, -1][bar % 4];
    let pos = start;
    rhythm.forEach((raw, ni) => {
      const len = Math.abs(raw);
      if (pos >= total) return;
      const dur = Math.min(len, total - pos);
      if (raw < 0) {
        pos += len;
        return;
      }
      const isLast = pos + dur === total;
      let m: number;
      if (isLast) {
        // 근음으로 끝내되 너무 멀면 마지막 코드의 다른 구성음으로 끝낸다
        const roots = inRange([chordAt[total - 1][0]]).filter((r) => Math.abs(r - prev) <= MAX_LEAP);
        m = roots.length ? closest(roots, prev, prev) : closest(inRange(chordAt[total - 1]), prev, prev);
      }
      else {
        // 같은 음을 유지할 수 있게 하고 긴 음과 코드 전환은 현재 화음에 맞춘다.
        const anchor = strong(pos) || dur >= sub || chordAt[pos] !== chordAt[pos - 1];
        const move = bar % 2 === 0 ? motif[ni] ?? 0 : ni === 1 ? 0 : -1;
        const goal = ni === 0 ? center + lift : move === 0 ? prev : stepScale(prev, move);
        const pool = anchor ? inRange(chordAt[pos]) : scaleNotes;
        const bounded = Math.max(prev - 3, Math.min(prev + 3, goal));
        m = closest(pool, bounded, prev);
        if (events.length >= 2 && m === prev && events[events.length - 2].midis[0] === prev) {
          m = closest(pool, bounded, prev, true);
        }
      }
      // 화음이 바뀌는 곳에서 불협화음이 길게 남지 않게 한다.
      let held = 1;
      while (held < dur && (chordAt[pos + held] === chordAt[pos] || chordAt[pos + held].includes(pcOfMidi(m)))) held++;
      const sustain = held;
      const breath = (bar + 1) % 4 === 0 && pos + dur === start + barCells && !isLast;
      const velocity = (chorus ? 0.57 : 0.49) + (strong(pos) ? 0.06 : 0) - (breath ? 0.06 : 0);
      events.push({ time: pos * cell, midis: [m], duration: sustain * cell * (breath ? 0.72 : 0.9), instrument: 'lead', velocity });
      prev = m;
      pos += len;
    });
  }
  return events;
}

/** 고른 반주 악기로 이벤트를 만든다. band 는 통기타가 코드 번호를 맡고 피아노는 작게, 드럼은 그대로 더한다 */
export function accompEvents(
  kind: Accomp,
  slots: ChordSlot[],
  key: string,
  mode: KeyMode,
  bpm: number,
  click = false,
  meter: Meter = '4/4',
  feel: DrumFeel = 'light',
  capo = 0,
): { events: ScheduledEvent[]; length: number } {
  if (kind === 'guitar') return strumEvents(slots, key, mode, bpm, click, meter, capo);
  if (kind === 'piano') return songEvents(slots, key, mode, bpm, click, meter);
  const drums = drumEvents(slots, bpm, meter, feel);
  const clicks = click ? clickEvents(drums.length, 60 / bpm, meter) : [];
  if (kind === 'drums') return { events: [...drums.events, ...clicks], length: drums.length };
  const guitar = strumEvents(slots, key, mode, bpm, false, meter, capo);
  const piano = songEvents(slots, key, mode, bpm, false, meter).events.filter((e) => e.midis.length).map((e) => ({ ...e, index: undefined, velocity: (e.velocity ?? 0.6) * 0.6 }));
  const kit = drums.events.filter((e) => e.index === undefined).map((e) => ({ ...e, velocity: (e.velocity ?? 0.8) * 0.85 }));
  return { events: [...guitar.events, ...piano, ...kit, ...clicks], length: guitar.length };
}
