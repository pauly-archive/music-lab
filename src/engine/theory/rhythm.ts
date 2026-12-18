/**
 * 리듬 훈련용 계산
 *
 * 시간은 tick 으로 센다. 4분음표 하나가 12 tick 이라 8분음표(6), 16분음표(3), 셋잇단 8분음표(4), 점8분음표(9)가 모두 정수로 떨어진다.
 * 6/8박자는 점4분음표(18 tick)를 한 박으로 센다.
 * 리듬 문제는 seed 로 정해지는 순수 함수로 만든다.
 */
import type { ScheduledEvent } from '../audio/engine';
import { rng } from './song';

export const TPQ = 12;

export type TimeSig = '2/4' | '3/4' | '4/4' | '6/8';

export interface MeterInfo {
  sig: TimeSig;
  /** 한 마디의 박 수 */
  beats: number;
  /** 한 박의 tick 수 */
  beatTicks: number;
  /** 박마다 강세. 1 강박, 0.5 중간 강박, 0 약박 */
  accents: number[];
  /** 박을 셀 때 부르는 말 */
  count: string[];
}

export const METERS: Record<TimeSig, MeterInfo> = {
  '2/4': { sig: '2/4', beats: 2, beatTicks: 12, accents: [1, 0], count: ['하나', '둘'] },
  '3/4': { sig: '3/4', beats: 3, beatTicks: 12, accents: [1, 0, 0], count: ['하나', '둘', '셋'] },
  '4/4': { sig: '4/4', beats: 4, beatTicks: 12, accents: [1, 0, 0.5, 0], count: ['하나', '둘', '셋', '넷'] },
  '6/8': { sig: '6/8', beats: 2, beatTicks: 18, accents: [1, 0.5], count: ['하나', '둘'] },
};

export const barTicks = (sig: TimeSig) => METERS[sig].beats * METERS[sig].beatTicks;

/** 한 음 또는 쉼표. start 와 dur 은 마디 시작 기준 tick */
export interface RNote {
  start: number;
  dur: number;
  rest?: boolean;
  /** 셋잇단음표 묶음에 속하는 음 */
  triplet?: boolean;
}

/** 박 하나 또는 여러 박을 채우는 리듬 조각. 숫자는 길이(tick), 음수는 쉼표 */
interface Block {
  id: string;
  name: string;
  cells: number[];
  level: number;
  triplet?: boolean;
}

/** 4분음표 박(2/4, 3/4, 4/4)에 쓰는 조각 */
const QUARTER_BLOCKS: Block[] = [
  { id: 'q', name: '4분음표', cells: [12], level: 1 },
  { id: 'qr', name: '4분쉼표', cells: [-12], level: 1 },
  { id: 'h', name: '2분음표', cells: [24], level: 1 },
  { id: 'ee', name: '8분음표 둘', cells: [6, 6], level: 2 },
  { id: 're', name: '8분쉼표와 8분음표', cells: [-6, 6], level: 2 },
  { id: 'dqe', name: '점4분음표와 8분음표', cells: [18, 6], level: 3 },
  { id: 'eqe', name: '8분, 4분, 8분 (당김음)', cells: [6, 12, 6], level: 3 },
  { id: 'ssss', name: '16분음표 넷', cells: [3, 3, 3, 3], level: 4 },
  { id: 'ess', name: '8분음표와 16분음표 둘', cells: [6, 3, 3], level: 4 },
  { id: 'sse', name: '16분음표 둘과 8분음표', cells: [3, 3, 6], level: 4 },
  { id: 'des', name: '점8분음표와 16분음표', cells: [9, 3], level: 4 },
  { id: 'trip', name: '셋잇단 8분음표', cells: [4, 4, 4], level: 5, triplet: true },
];

/** 점4분음표 박(6/8)에 쓰는 조각 */
const DOTTED_BLOCKS: Block[] = [
  { id: 'dq', name: '점4분음표', cells: [18], level: 1 },
  { id: 'eee', name: '8분음표 셋', cells: [6, 6, 6], level: 1 },
  { id: 'qe', name: '4분음표와 8분음표', cells: [12, 6], level: 2 },
  { id: 'eq', name: '8분음표와 4분음표', cells: [6, 12], level: 2 },
  { id: 'dqr', name: '점4분쉼표', cells: [-18], level: 2 },
  { id: 'ree', name: '8분쉼표와 8분음표 둘', cells: [-6, 6, 6], level: 3 },
  { id: 'dhalf', name: '점2분음표', cells: [36], level: 3 },
  { id: 'sseee', name: '16분음표 둘과 8분음표 둘', cells: [3, 3, 6, 6], level: 4 },
];

export interface RhythmLevel {
  level: number;
  name: string;
  sigs: TimeSig[];
}

export const RHYTHM_LEVELS: RhythmLevel[] = [
  { level: 1, name: '4분음표와 2분음표', sigs: ['4/4'] },
  { level: 2, name: '8분음표와 쉼표', sigs: ['4/4', '2/4'] },
  { level: 3, name: '점음표와 당김음', sigs: ['4/4', '3/4'] },
  { level: 4, name: '16분음표', sigs: ['4/4', '2/4'] },
  { level: 5, name: '셋잇단음표', sigs: ['4/4', '3/4'] },
  { level: 6, name: '6/8박자', sigs: ['6/8'] },
];

/** 한 마디 리듬을 만든다. 같은 seed 면 같은 리듬이 나온다 */
export function makeBar(level: number, sig: TimeSig, seed: number): RNote[] {
  const rand = rng(seed);
  const m = METERS[sig];
  const pool = (m.beatTicks === 18 ? DOTTED_BLOCKS : QUARTER_BLOCKS).filter((b) => b.level <= (sig === '6/8' ? Math.max(1, level - 3) + 1 : level));
  const notes: RNote[] = [];
  let t = 0;
  const total = barTicks(sig);
  while (t < total) {
    const fit = pool.filter((b) => b.cells.reduce((s, c) => s + Math.abs(c), 0) <= total - t);
    // 새 단계의 조각이 더 자주 나오게 한다
    const weighted = fit.flatMap((b) => (b.level === level ? [b, b] : [b]));
    const b = weighted[Math.floor(rand() * weighted.length)];
    for (const c of b.cells) {
      notes.push({ start: t, dur: Math.abs(c), ...(c < 0 ? { rest: true } : {}), ...(b.triplet ? { triplet: true } : {}) });
      t += Math.abs(c);
    }
  }
  // 첫 박이 쉼표로만 이루어지면 듣기 어려우므로 첫 음은 소리 나게 한다
  if (notes[0]?.rest) notes[0] = { ...notes[0], rest: undefined };
  return notes;
}

export const onsets = (bar: RNote[]) => bar.filter((n) => !n.rest).map((n) => n.start);

export const sameRhythm = (a: RNote[], b: RNote[]) => {
  const key = (x: RNote[]) => x.map((n) => `${n.start}:${n.dur}:${n.rest ? 'r' : 'n'}`).join(',');
  return key(a) === key(b);
};

/** 정답과 다른 보기 셋을 만든다. 겉모양이 겹치지 않게 seed 를 바꿔 가며 찾는다 */
export function rhythmChoices(level: number, sig: TimeSig, seed: number, count = 4): { choices: RNote[][]; answer: number } {
  const answerBar = makeBar(level, sig, seed);
  const list: RNote[][] = [answerBar];
  for (let k = 1; list.length < count && k < 200; k++) {
    const cand = makeBar(level, sig, seed * 31 + k * 977);
    if (!list.some((x) => sameRhythm(x, cand))) list.push(cand);
  }
  const rand = rng(seed + 5);
  const order = list.map((_, i) => i).sort(() => rand() - 0.5);
  return { choices: order.map((i) => list[i]), answer: order.indexOf(0) };
}

/** 스윙: 박 안의 뒤 8분음표를 셋잇단의 세 번째 자리로 민다 (4/4 계열에서 8분음표 단위 리듬만) */
export function swingTick(t: number): number {
  return t % TPQ === 6 ? t - 6 + 8 : t;
}

export interface PlayOptions {
  bpm: number;
  /** 들어가기 전에 세는 마디 수 */
  countIn?: number;
  swing?: boolean;
  /** 리듬 음 대신 박자만 (강세 연습) */
  click?: boolean;
  /** 마디 반복 횟수 */
  repeat?: number;
}

/**
 * 리듬 재생 이벤트. 카운트인 클릭 뒤에 리듬을 친다. index 는 리듬 음 번호다.
 * 돌려주는 start 는 리듬 첫 마디가 시작하는 시각(초, 이벤트 기준)이다.
 */
export function rhythmEvents(bar: RNote[], sig: TimeSig, opts: PlayOptions): { events: ScheduledEvent[]; start: number; length: number; secPerTick: number } {
  const m = METERS[sig];
  const secPerBeat = 60 / opts.bpm;
  const secPerTick = secPerBeat / m.beatTicks;
  const countIn = opts.countIn ?? 1;
  const repeat = opts.repeat ?? 1;
  const events: ScheduledEvent[] = [];
  const barSec = m.beats * secPerBeat;
  const clickBar = (offset: number, soft: boolean) => {
    for (let b = 0; b < m.beats; b++)
      events.push({
        time: offset + b * secPerBeat,
        midis: [],
        duration: 0.04,
        instrument: m.accents[b] === 1 ? 'click-accent' : 'click',
        velocity: soft ? 0.35 : 0.8,
      });
  };
  for (let c = 0; c < countIn; c++) clickBar(c * barSec, false);
  const start = countIn * barSec;
  let idx = 0;
  for (let r = 0; r < repeat; r++) {
    const offset = start + r * barSec;
    if (opts.click !== false) clickBar(offset, true);
    for (const n of bar) {
      if (n.rest) continue;
      const t = opts.swing ? swingTick(n.start) : n.start;
      events.push({ time: offset + t * secPerTick, midis: [76], duration: Math.max(0.06, n.dur * secPerTick * 0.6), instrument: 'snare', velocity: 0.9, index: idx++ });
    }
  }
  return { events, start, length: start + repeat * barSec, secPerTick };
}

/** 강세 연습: 박자표를 알려 주지 않고 강박과 약박만 들려준다 */
export function accentEvents(sig: TimeSig, bpm: number, bars = 3): { events: ScheduledEvent[]; length: number } {
  const m = METERS[sig];
  const sub = m.beatTicks === 18 ? 3 : 1;
  const step = 60 / bpm / sub;
  const events: ScheduledEvent[] = [];
  const perBar = m.beats * sub;
  for (let i = 0; i < bars * perBar; i++) {
    const inBar = i % perBar;
    const beat = Math.floor(inBar / sub);
    const onBeat = inBar % sub === 0;
    const accent = onBeat ? m.accents[beat] : -1;
    events.push({
      time: i * step,
      midis: [],
      duration: 0.05,
      instrument: accent === 1 ? 'kick' : 'hat',
      velocity: accent === 1 ? 1 : accent === 0.5 ? 0.7 : onBeat ? 0.5 : 0.3,
      index: inBar,
    });
  }
  return { events, length: bars * perBar * step };
}

export interface TapResult {
  /** 리듬 음마다 가장 가까운 두드림과의 차이(ms). 놓쳤으면 null */
  offsets: (number | null)[];
  /** 어느 음에도 맞지 않은 두드림 수 */
  extra: number;
  /** 0 ~ 100 */
  score: number;
}

/**
 * 따라 치기 채점. expected 와 taps 는 같은 기준의 초 단위 시각이다.
 * 차이가 window 초 안이면 맞힌 것으로 보고, 가까울수록 점수를 많이 준다.
 */
export function scoreTaps(expected: number[], taps: number[], window = 0.15): TapResult {
  const used = new Set<number>();
  const offsets = expected.map((e) => {
    let best = -1;
    let bestD = Infinity;
    taps.forEach((t, i) => {
      const d = Math.abs(t - e);
      if (!used.has(i) && d < bestD) {
        best = i;
        bestD = d;
      }
    });
    if (best < 0 || bestD > window) return null;
    used.add(best);
    return Math.round((taps[best] - e) * 1000);
  });
  const extra = taps.length - used.size;
  const hit = offsets.reduce<number>((s, o) => s + (o === null ? 0 : 1 - Math.min(1, Math.abs(o) / 1000 / window) * 0.5), 0);
  const score = expected.length ? Math.max(0, Math.round((hit / expected.length) * 100 - extra * 10)) : 0;
  return { offsets, extra, score };
}

/** 길이(tick)를 음표 이름으로 */
export function durationName(ticks: number, triplet = false): string {
  if (triplet) return '셋잇단 8분음표';
  const map: Record<number, string> = { 3: '16분음표', 6: '8분음표', 9: '점8분음표', 12: '4분음표', 18: '점4분음표', 24: '2분음표', 36: '점2분음표', 48: '온음표' };
  return map[ticks] ?? `${ticks / 3}개의 16분음표 길이`;
}
