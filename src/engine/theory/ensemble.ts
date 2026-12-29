/**
 * 합주 편곡 엔진
 *
 * 코드 진행 하나를 밴드의 각 역할(드럼, 베이스, 리듬 기타, 건반, 리드)로 나누어 연주 이벤트를 만든다.
 * 모든 패턴은 이 프로젝트에서 직접 만든 기본형이며 특정 곡의 편곡이 아니다.
 * 한 코드 = 한 마디(16분음표 16칸). bandEvents 의 이벤트 index 는 원래 진행에서의 마디 번호다.
 *
 * 합주 실험실 기능
 * - 트랙마다 패턴을 고른다. 각 트랙의 첫 패턴이 예전부터 쓰던 기본형이며 소리가 그대로다.
 * - 드럼은 킥, 스네어, 하이햇 16칸을 직접 켜고 끈 패턴으로도 칠 수 있다.
 * - 트랙 음량(0~1)은 각 이벤트의 velocity 에 곱한다.
 * - from, to 로 진행의 일부 마디만 반복한다.
 * - tempoRampEvents 는 같은 구간을 정한 횟수만큼 반복하고 템포를 단계별로 바꾸며 이어 친다.
 */
import type { ScheduledEvent } from '../audio/engine';
import { buildChord, type Chord } from './chords/build';
import { parseChordSymbol } from './chords/parse';
import { bassMidi, voiceLead } from './progression';
import { chromaOf, midiOf } from './notes';

export type TrackId = 'drums' | 'bass' | 'rhythm' | 'keys' | 'lead';

export interface PatternInfo {
  id: string;
  label: string;
  plays: string;
}

/** 트랙별 패턴. 각 목록의 첫 항목이 기본 패턴이다 */
export const PATTERNS: Record<TrackId, PatternInfo[]> = {
  drums: [
    { id: 'rock', label: '기본 8비트', plays: '킥 1박, 3박, 3박 뒤 8분 엇박, 스네어 2, 4박, 하이햇 8분음표' },
    { id: 'half', label: '하프타임', plays: '스네어를 2, 4박 대신 3박에만 쳐서 한 마디가 두 마디처럼 늘어난 느낌을 줌' },
    { id: 'sixteen', label: '16비트', plays: '하이햇을 16분음표로 잘게 치고 킥을 1박, 2박 뒤 8분 엇박, 3박에 침' },
    { id: 'four', label: '포 온 더 플로어', plays: '킥을 1, 2, 3, 4박 모두 치고 스네어는 2, 4박, 하이햇은 박 사이 엇박에 둠' },
    { id: 'custom', label: '직접 편집', plays: '아래 드럼 편집 칸에서 켠 자리만 침' },
  ],
  bass: [
    { id: 'root', label: '근음 리듬', plays: '근음을 킥과 같은 자리에서 치고, 마디 끝에서 5음으로 다음 코드를 준비' },
    { id: 'eighths', label: '8분 근음', plays: '근음을 8분음표로 고르게 침' },
    { id: 'root-fifth', label: '근음과 5음', plays: '1박에 근음, 3박에 5음을 2분음표로 침' },
    { id: 'walk', label: '4분 워킹', plays: '4분음표로 베이스음에서 코드 구성음 두 개를 올라간 뒤, 다음 코드 베이스음의 반음 위나 아래로 다가감' },
    { id: 'custom', label: '직접 편집', plays: '아래 편집기에서 고른 음을 16분음표 단위로 연주' },
  ],
  rhythm: [
    { id: 'power', label: '파워코드 리듬', plays: '근음과 5음만 있는 파워코드로 리듬을 채움' },
    { id: 'eighths', label: '8분 팜 뮤트', plays: '파워코드를 8분음표로 고르게 치고, 1박만 울리게 두고 나머지는 팜 뮤트로 누름' },
    { id: 'offbeat', label: '엇박 끊어 치기', plays: '박과 박 사이 엇박에서만 파워코드를 짧게 끊어 침' },
  ],
  keys: [
    { id: 'pad', label: '길게 누르기', plays: '3음과 7음이 들어간 화음을 길게 눌러 장, 단 색을 결정' },
    { id: 'quarters', label: '4분 컴핑', plays: '같은 화음을 박마다 짧게 눌러 박을 함께 셈' },
    { id: 'arpeggio', label: '분산화음', plays: '화음을 8분음표로 한 음씩 올라갔다 내려오며 펼침' },
    { id: 'custom', label: '직접 편집', plays: '아래 편집기에서 고른 음을 16분음표 단위로 연주' },
  ],
  lead: [
    { id: 'basic', label: '기본 선율', plays: '보컬이나 리드 악기 자리 / 코드 구성음으로 만든 단순한 선율' },
    { id: 'long', label: '긴 음', plays: '마디마다 코드의 3음 하나를 길게 냄' },
    { id: 'answer', label: '주고받기', plays: '마디 앞 절반은 쉬고 뒤 절반에만 짧게 응답함' },
  ],
};

export type PatternSet = Record<TrackId, string>;

export const DEFAULT_PATTERNS: PatternSet = { drums: 'rock', bass: 'root', rhythm: 'power', keys: 'pad', lead: 'basic' };

export interface TrackInfo {
  id: TrackId;
  label: string;
  /** 기본 패턴이 하는 일 */
  plays: string;
}

export const TRACKS: TrackInfo[] = [
  { id: 'drums', label: '드럼', plays: PATTERNS.drums[0].plays },
  { id: 'bass', label: '베이스', plays: PATTERNS.bass[0].plays },
  { id: 'rhythm', label: '리듬 기타', plays: PATTERNS.rhythm[0].plays },
  { id: 'keys', label: '건반', plays: PATTERNS.keys[0].plays },
  { id: 'lead', label: '리드', plays: PATTERNS.lead[0].plays },
];

export type TrackSet = Record<TrackId, boolean>;

export const ALL_TRACKS: TrackSet = { drums: true, bass: true, rhythm: true, keys: true, lead: true };

export type LevelSet = Record<TrackId, number>;

export const FULL_LEVELS: LevelSet = { drums: 1, bass: 1, rhythm: 1, keys: 1, lead: 1 };

export function patternInfo(track: TrackId, id: string): PatternInfo {
  return PATTERNS[track].find((p) => p.id === id) ?? PATTERNS[track][0];
}

// ---------------------------------------------------------------------------
// 드럼 칸

export const STEPS = 16;

export type DrumVoice = 'kick' | 'snare' | 'hat';

export const DRUM_VOICES: { id: DrumVoice; label: string }[] = [
  { id: 'kick', label: '킥' },
  { id: 'snare', label: '스네어' },
  { id: 'hat', label: '하이햇' },
];

/** 16칸마다 켜짐 여부 */
export type DrumGrid = Record<DrumVoice, boolean[]>;

const EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14];
const DRUM_PRESETS: Record<string, Record<DrumVoice, number[]>> = {
  rock: { kick: [0, 8, 10], snare: [4, 12], hat: EIGHTHS },
  half: { kick: [0, 10], snare: [8], hat: EIGHTHS },
  sixteen: { kick: [0, 6, 8], snare: [4, 12], hat: Array.from({ length: 16 }, (_, i) => i) },
  four: { kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14] },
};

/** 미리 만든 드럼 패턴을 칸으로 바꾼다. 모르는 이름이면 기본 8비트 */
export function drumGridOf(id: string): DrumGrid {
  const preset = DRUM_PRESETS[id] ?? DRUM_PRESETS.rock;
  const row = (steps: number[]) => Array.from({ length: STEPS }, (_, i) => steps.includes(i));
  return { kick: row(preset.kick), snare: row(preset.snare), hat: row(preset.hat) };
}

export function emptyDrumGrid(): DrumGrid {
  const row = () => Array.from({ length: STEPS }, () => false);
  return { kick: row(), snare: row(), hat: row() };
}

/** 칸 하나를 뒤집은 새 칸 */
export function toggleDrumStep(grid: DrumGrid, voice: DrumVoice, step: number): DrumGrid {
  return { ...grid, [voice]: grid[voice].map((on, i) => (i === step ? !on : on)) };
}

const DRUM_SOUND: Record<DrumVoice, { duration: number; velocity: (step: number) => number }> = {
  kick: { duration: 0.3, velocity: () => 0.85 },
  snare: { duration: 0.2, velocity: () => 0.75 },
  // 정박은 세게, 8분 엇박은 중간, 16분 칸은 여리게
  hat: { duration: 0.05, velocity: (s) => (s % 4 === 0 ? 0.6 : s % 2 === 0 ? 0.4 : 0.3) },
};

// ---------------------------------------------------------------------------
// 마디 하나 그리기

function chordOf(symbol: string): { chord: Chord; bass?: string } | null {
  const p = parseChordSymbol(symbol);
  if (!p) return null;
  return { chord: buildChord(p.root, p.type), bass: p.bass };
}

/** pc 를 floor 이상에서 가장 낮은 MIDI 로 */
function above(pc: string, floor: number): number {
  let m = midiOf(`${pc}1`);
  while (m < floor) m += 12;
  return m;
}

export type ToneGrid = { bass:number[]; keys:number[] };
export type GuitarCell = { midis:number[]; mute:boolean; accent:boolean };
export const defaultTones = ():ToneGrid => ({
  bass:Array.from({length:16},(_,i)=>i%4===0 ? 1 : 0),
  keys:Array.from({length:16},(_,i)=>i%8===0 ? 1 : 0),
});

export interface BandOptions {
  tones?: ToneGrid;
  guitar?: GuitarCell[];
  patterns?: Partial<PatternSet>;
  /** 드럼 패턴이 custom 일 때 쓰는 칸 */
  grid?: DrumGrid;
  /** 트랙 음량 0~1 */
  levels?: Partial<LevelSet>;
  /** 반복할 첫 마디 번호(0부터) */
  from?: number;
  /** 반복할 끝 마디 번호(포함) */
  to?: number;
}

interface Ctx {
  offset?:number;
  tones:ToneGrid;
  guitar?:GuitarCell[];
  tracks: TrackSet;
  patterns: PatternSet;
  grid: DrumGrid;
  levels: LevelSet;
}

interface BarState {
  /** 건반 성부 진행을 위한 앞 마디 보이싱 */
  prev: number[] | null;
  /** 워킹 베이스가 이번 마디에 시작할 음. 없으면 bassMidi 로 정한다 */
  walkFrom: number | null;
}

interface BarInput {
  symbol: string;
  /** 이 마디 다음에 실제로 이어지는 코드 */
  nextSymbol: string;
  t0: number;
  six: number;
  index: number;
  /** 다음 마디가 구간의 처음이면 워킹 베이스가 돌아갈 음 */
  wrapTo: number | null;
}

function resolveCtx(tracks: TrackSet, opts: BandOptions): Ctx {
  const patterns = { ...DEFAULT_PATTERNS, ...opts.patterns };
  const levels = { ...FULL_LEVELS };
  for (const id of Object.keys(levels) as TrackId[]) {
    const v = opts.levels?.[id];
    if (typeof v === 'number' && Number.isFinite(v)) levels[id] = Math.min(1, Math.max(0, v));
  }
  return { tracks, patterns, tones:opts.tones ?? defaultTones(), guitar:opts.guitar, grid: opts.grid ?? drumGridOf('rock'), levels };
}

/** 구간을 진행 길이 안으로 맞춘다. 끝이 처음보다 앞이면 처음과 같게 둔다 */
export function clampRange(length: number, from?: number, to?: number): { from: number; to: number } {
  const last = Math.max(0, length - 1);
  const f = Math.min(last, Math.max(0, Math.floor(from ?? 0)));
  const t = Math.min(last, Math.max(f, Math.floor(to ?? last)));
  return { from: f, to: t };
}

/** 음 n 개를 아래에서 위로 올라갔다가 내려오는 순서. 4음이면 0 1 2 3 2 1 */
export function arpeggioOrder(n: number): number[] {
  if (n <= 1) return [0];
  const up = Array.from({ length: n }, (_, i) => i);
  return [...up, ...up.slice(1, -1).reverse()];
}

const WALK_LOW = 36;
const WALK_HIGH = 55;

/**
 * 워킹 베이스 한 마디: 시작음, 그 위의 코드 구성음 두 개, 다음 마디 시작음의 반음 위나 아래.
 * 다음 마디 시작음은 셋째 음에서 가장 가까운 높이를 베이스 음역(C2~G3) 안에서 고른다.
 * wrapTo 가 있으면 다음 마디는 구간의 처음이므로 그 높이로 돌아간다.
 */
export function walkLine(chord: Chord, start: number, nextSymbol: string, wrapTo: number | null): { notes: number[]; nextStart: number } {
  const startChroma = ((start % 12) + 12) % 12;
  const chromas = [...new Set(chord.tones.map((t) => chromaOf(t.pc)))].filter((c) => c !== startChroma);
  const upper = chromas.map((c) => start + ((c - startChroma + 12) % 12)).sort((a, b) => a - b);
  const t1 = upper[0] ?? start + 7;
  const t2 = upper[1] ?? t1;
  const next = chordOf(nextSymbol);
  let target = start;
  if (wrapTo !== null) target = wrapTo;
  else if (next) {
    const c = chromaOf(next.bass ?? next.chord.root);
    const cands: number[] = [];
    for (let m = WALK_LOW; m <= WALK_HIGH; m++) if (m % 12 === c) cands.push(m);
    target = cands.sort((a, b) => Math.abs(a - t2) - Math.abs(b - t2) || a - b)[0];
  }
  const approach = target < t2 ? target + 1 : target - 1;
  return { notes: [start, t1, t2, approach], nextStart: target };
}

/** 마디 하나의 이벤트를 out 에 넣는다 */
function renderBar(out: ScheduledEvent[], ctx: Ctx, state: BarState, bar: BarInput): void {
  const { tracks, patterns, grid, levels } = ctx;
  const { t0, six, index } = bar;
  const at = (step: number) => t0 + step * six;
  // UI 에 마디 번호를 알리는 소리 없는 이벤트
  out.push({ time: t0, midis: [], duration: 0, index });

  if (tracks.drums) {
    const g = patterns.drums === 'custom' ? grid : drumGridOf(patterns.drums);
    for (const { id } of DRUM_VOICES) {
      const sound = DRUM_SOUND[id];
      for (let s = 0; s < STEPS; s++) {
        if (!g[id]?.[s]) continue;
        out.push({ time: at(s), midis: [], duration: sound.duration, instrument: id, velocity: sound.velocity(s) * levels.drums, index });
      }
    }
  }
  const parsed = chordOf(bar.symbol);
  if (!parsed) {
    state.walkFrom = null;
    return;
  }
  const { chord, bass } = parsed;
  const low = bassMidi(chord, bass);
  const fifthTone = chord.tones.find((x) => x.token === '5' || x.token === 'b5' || x.token === '#5');
  const fifth = fifthTone ? low + fifthTone.semitones : low + 7;

  const walking = tracks.bass && patterns.bass === 'walk';
  if (tracks.bass) {
    const push = (s: number, len: number, m: number, vel: number) =>
      out.push({ time: at(s), midis: [m], duration: len * six * 0.9, instrument: 'bass', velocity: vel * levels.bass, index });
    if (patterns.bass === 'custom') {
      ctx.tones.bass.forEach((v,i)=>{ if (v) push(i,1,v===2 ? fifth : v===3 ? low+12 : low,0.9); });
    } else if (walking) {
      const line = walkLine(chord, state.walkFrom ?? low, bar.nextSymbol, bar.wrapTo);
      line.notes.forEach((m, k) => push(k * 4, 4, m, k === 0 ? 0.95 : 0.8));
      state.walkFrom = line.nextStart;
    } else if (patterns.bass === 'eighths') {
      for (const s of EIGHTHS) push(s, 2, low, s === 0 ? 0.95 : 0.8);
    } else if (patterns.bass === 'root-fifth') {
      push(0, 8, low, 0.95);
      push(8, 8, fifth, 0.85);
    } else {
      const notes: [number, number, number][] = [
        [0, 8, low],
        [8, 2, low],
        [10, 4, low],
        [14, 2, fifth],
      ];
      for (const [s, len, m] of notes) push(s, len, m, s === 0 ? 0.95 : 0.8);
    }
  }
  if (!walking) state.walkFrom = null;

  if (tracks.rhythm) {
    const root = above(chord.root, 40);
    const power = fifthTone?.token === '5' ? [root, root + 7, root + 12] : [root, root + 12];
    const push = (s: number, len: number, mute: boolean, vel = 0.7) =>
      out.push({ time: at(s), midis: power, duration: len * six * 0.9, instrument: mute ? 'guitar-mute' : 'guitar', velocity: vel * levels.rhythm, index });
    const riff=ctx.guitar;
    if (riff?.length) {
      for (let s=0;s<STEPS;s++) {
        const cell=riff[((index-(ctx.offset ?? 0))*STEPS+s)%riff.length];
        if (cell?.midis.length) out.push({time:at(s),midis:cell.midis,duration:six*0.9,
          instrument:cell.mute ? 'guitar-mute' : 'guitar',velocity:(cell.accent ? 0.95 : 0.7)*levels.rhythm,index});
      }
    } else if (patterns.rhythm === 'eighths') {
      for (const s of EIGHTHS) push(s, 2, s !== 0);
    } else if (patterns.rhythm === 'offbeat') {
      for (const s of [2, 6, 10, 14]) push(s, 1, false, 0.65);
    } else {
      const hits: [number, number, boolean][] = [
        [0, 6, false],
        [6, 2, true],
        [8, 4, false],
        [12, 2, true],
        [14, 2, true],
      ];
      for (const [s, len, pm] of hits) push(s, len, pm);
    }
  }
  if (tracks.keys) {
    const voicing = voiceLead(chord, state.prev);
    state.prev = voicing;
    const push = (s: number, midis: number[], dur: number, vel: number) =>
      out.push({ time: at(s), midis, duration: dur, instrument: 'piano', velocity: vel * levels.keys, index });
    if (patterns.keys === 'custom') {
      ctx.tones.keys.forEach((v,i)=>{ if (v) push(i,v===1 ? voicing : [voicing[v===2 ? 0 : voicing.length-1]],six*0.9,0.5); });
    } else if (patterns.keys === 'quarters') {
      for (const s of [0, 4, 8, 12]) push(s, voicing, 2 * six * 0.9, s === 0 ? 0.55 : 0.45);
    } else if (patterns.keys === 'arpeggio') {
      const order = arpeggioOrder(voicing.length);
      EIGHTHS.forEach((s, k) => push(s, [voicing[order[k % order.length]]], 2 * six * 0.95, 0.5));
    } else {
      push(0, voicing, 8 * six * 0.95, 0.55);
      push(8, voicing, 8 * six * 0.95, 0.45);
    }
  }
  if (tracks.lead) {
    const tone = (token: string) => chord.tones.find((x) => x.token === token)?.pc;
    const third = tone('3') ?? tone('b3') ?? tone('4') ?? tone('2') ?? chord.root;
    const top = tone('5') ?? tone('b5') ?? tone('#5') ?? chord.root;
    const lines: Record<string, [number, number, string][]> = {
      basic: [
        [0, 4, third],
        [4, 4, top],
        [8, 6, third],
        [14, 2, chord.root],
      ],
      long: [[0, 16, third]],
      answer: [
        [8, 2, third],
        [10, 2, top],
        [12, 4, chord.root],
      ],
    };
    for (const [s, len, pc] of lines[patterns.lead] ?? lines.basic)
      out.push({ time: at(s), midis: [above(pc, 67)], duration: len * six * 0.9, instrument: 'piano', velocity: 0.75 * levels.lead, index });
  }
}

function startBassOf(symbol: string): number | null {
  const p = chordOf(symbol);
  return p ? bassMidi(p.chord, p.bass) : null;
}

/** 구간 [from, to] 의 마디를 차례로 그린다. 구간 끝 다음은 구간 처음으로 이어진다고 본다 */
function renderRange(out: ScheduledEvent[], ctx: Ctx, state: BarState, symbols: string[], from: number, to: number, t: number, bpm: number, indexOf: (bar: number) => number): number {
  const six = 60 / bpm / 4;
  const bar = six * 16;
  const loopStart = startBassOf(symbols[from]);
  for (let b = from; b <= to; b++) {
    const last = b === to;
    // 더해 가지 않고 곱해서 시각을 구해야 긴 연습에서도 오차가 쌓이지 않는다
    renderBar(out, ctx, state, { symbol: symbols[b], nextSymbol: symbols[last ? from : b + 1], t0: t + (b - from) * bar, six, index: indexOf(b), wrapTo: last ? loopStart : null });
  }
  return t + (to - from + 1) * bar;
}

export function bandEvents(symbols: string[], bpm: number, tracks: TrackSet, opts: BandOptions = {}): { events: ScheduledEvent[]; length: number } {
  const events: ScheduledEvent[] = [];
  if (!symbols.length) return { events, length: 0 };
  const { from, to } = clampRange(symbols.length, opts.from, opts.to);
  const length = renderRange(events, {...resolveCtx(tracks, opts),offset:from}, { prev: null, walkFrom: null }, symbols, from, to, 0, bpm, (b) => b);
  return { events, length };
}

// ---------------------------------------------------------------------------
// 템포 변화 연습

export interface RampSettings {
  start: number;
  target: number;
  /** 한 단계에 바꿀 BPM */
  step: number;
  /** 한 템포에서 구간을 반복할 횟수 */
  repeats: number;
}

export const RAMP_BPM_MIN = 50;
export const RAMP_BPM_MAX = 200;
export const RAMP_MAX_REPEATS = 8;
/** 한 번에 이어 치는 마디 수의 상한 */
export const RAMP_MAX_BARS = 256;

const finite = (v: number, fallback: number) => (Number.isFinite(v) ? v : fallback);
const clampBpm = (v: number) => Math.min(RAMP_BPM_MAX, Math.max(RAMP_BPM_MIN, Math.round(finite(v, RAMP_BPM_MIN))));
const clampRepeats = (v: number) => Math.min(RAMP_MAX_REPEATS, Math.max(1, Math.round(finite(v, 1))));

/** 시작 템포에서 목표 템포까지 단계별 템포. 목표가 더 낮으면 내려간다 */
export function rampTempos(r: RampSettings): number[] {
  const start = clampBpm(r.start);
  const target = clampBpm(r.target);
  const step = Math.max(1, Math.round(Math.abs(finite(r.step, 1))));
  const out = [start];
  let v = start;
  while (v !== target) {
    v = target > v ? Math.min(target, v + step) : Math.max(target, v - step);
    out.push(v);
  }
  return out;
}

export function rampBarCount(r: RampSettings, barsInRange: number): number {
  return rampTempos(r).length * clampRepeats(r.repeats) * Math.max(1, barsInRange);
}

export interface RampBar {
  /** 원래 진행에서의 마디 번호 */
  bar: number;
  bpm: number;
  /** 몇 번째 템포 단계인지(0부터) */
  stage: number;
}

/**
 * 구간을 템포마다 repeats 번 반복하며 템포를 바꿔 이어 치는 이벤트.
 * 이벤트 index 는 전체에서 몇 번째 마디인지이고, bars[index] 로 원래 마디와 템포를 찾는다.
 * 마디 수가 RAMP_MAX_BARS 를 넘으면 null.
 */
export function tempoRampEvents(
  symbols: string[],
  tracks: TrackSet,
  ramp: RampSettings,
  opts: BandOptions = {},
): { events: ScheduledEvent[]; length: number; bars: RampBar[]; tempos: number[] } | null {
  if (!symbols.length) return null;
  const { from, to } = clampRange(symbols.length, opts.from, opts.to);
  if (rampBarCount(ramp, to - from + 1) > RAMP_MAX_BARS) return null;
  const tempos = rampTempos(ramp);
  const repeats = clampRepeats(ramp.repeats);
  const ctx = resolveCtx(tracks, opts);
  const state: BarState = { prev: null, walkFrom: null };
  const events: ScheduledEvent[] = [];
  const bars: RampBar[] = [];
  let t = 0;
  tempos.forEach((bpm, stage) => {
    for (let r = 0; r < repeats; r++) {
      t = renderRange(events, ctx, state, symbols, from, to, t, bpm, (b) => {
        bars.push({ bar: b, bpm, stage });
        return bars.length - 1;
      });
    }
  });
  return { events, length: t, bars, tempos };
}
