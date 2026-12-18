/**
 * 리프 실험실 엔진
 *
 * 한 칸 = 16분음표. 각 칸에 음계의 몇 번째 음(행)을 칠지, 파워코드인지, 팜 뮤트인지 정한다.
 * 음높이는 음계 엔진(buildScale)으로 구하고, 지판 위치는 튜닝(guitar.ts)으로 계산한다.
 * 음은 다음 음이 나올 때까지 울린다(팜 뮤트 음은 짧게 끊긴다).
 */
import type { ScheduledEvent } from '../audio/engine';
import { fmtToken, tokenSemitones } from './intervals';
import { chromaOf, midiOf } from './notes';
import { buildScale } from './scales/build';
import type { Tuning } from './guitar';
import type { TabNote, TabPhrase, TabStep } from './tab';

export interface RiffStep {
  /** 행 번호 (0 = 근음). null 이면 쉼 */
  deg: number | null;
  power?: boolean;
  pm?: boolean;
  accent?: boolean;
}

export interface DrumPattern {
  kick: boolean[];
  snare: boolean[];
  hat: boolean[];
}

export interface Riff {
  root: string;
  scale: string;
  bpm: number;
  steps: RiffStep[];
  drums: DrumPattern;
}

export interface RiffRow {
  token: string;
  label: string;
  pc: string;
  midi: number;
}

/** 근음이 가장 낮은 줄 근처에 오도록 기준 음높이를 정한다 */
export function riffBaseMidi(tuning: Tuning, root: string): number {
  const low = midiOf(tuning.strings[0]);
  const c = chromaOf(root);
  return low + ((((c - low) % 12) + 12) % 12);
}

/** 음계 구성음 + 옥타브 위 근음 */
export function riffRows(tuning: Tuning, root: string, scaleId: string): RiffRow[] {
  const sc = buildScale(root, scaleId);
  const base = riffBaseMidi(tuning, root);
  const rows = sc.notes.map((n) => ({ token: n.token, label: fmtToken(n.token), pc: n.pc, midi: base + tokenSemitones(n.token) }));
  rows.push({ token: '8', label: '8', pc: sc.notes[0].pc, midi: base + 12 });
  return rows;
}

/** 가장 낮은 줄부터 찾아 12프렛 안에서 칠 수 있는 첫 위치 */
export function placeMidi(tuning: Tuning, midi: number, maxFret = 12): TabNote | null {
  for (let s = 0; s < tuning.strings.length; s++) {
    const f = midi - midiOf(tuning.strings[s]);
    if (f >= 0 && f <= maxFret) return { s, f };
  }
  return null;
}

/** 근음 위치와 그 위 줄의 완전5도 */
export function powerPositions(tuning: Tuning, midi: number): TabNote[] {
  const r = placeMidi(tuning, midi);
  if (!r) return [];
  const next = tuning.strings[r.s + 1];
  if (!next) return [r];
  const f = midi + 7 - midiOf(next);
  return f >= 0 ? [r, { s: r.s + 1, f }] : [r];
}

export function stepMidis(rows: RiffRow[], st: RiffStep): number[] {
  if (st.deg === null || !rows[st.deg]) return [];
  const m = rows[st.deg].midi;
  return st.power ? [m, m + 7] : [m];
}

export function riffToPhrase(riff: Riff, tuning: Tuning, rows: RiffRow[], title = '리프'): TabPhrase {
  const steps: TabStep[] = riff.steps.map((st) => {
    if (st.deg === null || !rows[st.deg]) return { notes: [], len: 1 };
    const m = rows[st.deg].midi;
    const notes = st.power ? powerPositions(tuning, m) : [placeMidi(tuning, m)].filter((x): x is TabNote => !!x);
    return { notes, len: 1, pm: st.pm, accent: st.accent, pick: 'D' as const };
  });
  return { title, tuning: tuning.id, bpm: riff.bpm, steps };
}

export interface RiffEventOptions {
  drums: boolean;
  click: boolean;
}

/** 재생 이벤트. index 는 칸 번호 */
export function riffEvents(riff: Riff, rows: RiffRow[], opt: RiffEventOptions): { events: ScheduledEvent[]; length: number } {
  const six = 60 / riff.bpm / 4;
  const n = riff.steps.length;
  const events: ScheduledEvent[] = [];
  riff.steps.forEach((st, i) => {
    const midis = stepMidis(rows, st);
    if (!midis.length) {
      events.push({ time: i * six, midis: [], duration: 0, index: i });
      return;
    }
    let next = i + 1;
    while (next < n && riff.steps[next].deg === null) next++;
    const ring = (next - i) * six * 0.95;
    events.push({
      time: i * six,
      midis,
      duration: st.pm ? Math.min(0.16, ring) : ring,
      instrument: st.pm ? 'guitar-mute' : 'guitar',
      velocity: st.accent ? 1 : 0.8,
      index: i,
    });
  });
  if (opt.drums) {
    for (let i = 0; i < n; i++) {
      if (riff.drums.kick[i]) events.push({ time: i * six, midis: [], duration: 0.3, instrument: 'kick', velocity: 0.9, index: i });
      if (riff.drums.snare[i]) events.push({ time: i * six, midis: [], duration: 0.2, instrument: 'snare', velocity: 0.8, index: i });
      if (riff.drums.hat[i]) events.push({ time: i * six, midis: [], duration: 0.05, instrument: 'hat', velocity: 0.6, index: i });
    }
  }
  if (opt.click) {
    for (let i = 0; i < n; i += 4) {
      events.push({ time: i * six, midis: [], duration: 0.04, instrument: i % 16 === 0 ? 'click-accent' : 'click', velocity: 0.7, index: i });
    }
  }
  return { events, length: n * six };
}

export interface RiffAnalysis {
  notes: { label: string; pc: string; count: number }[];
  lines: string[];
}

/** 리프 분석: 쓰인 음, 음정의 특징, 리듬 패턴 */
export function analyzeRiff(riff: Riff, rows: RiffRow[]): RiffAnalysis {
  const played = riff.steps.map((st, i) => ({ st, i })).filter(({ st }) => st.deg !== null && rows[st.deg]);
  const counts = new Map<number, number>();
  for (const { st } of played) counts.set(st.deg!, (counts.get(st.deg!) ?? 0) + 1);
  const notes = [...counts.entries()].sort((a, b) => a[0] - b[0]).map(([d, count]) => ({ label: rows[d].label, pc: rows[d].pc, count }));
  const lines: string[] = [];
  if (!played.length) return { notes, lines: ['아직 입력한 음이 없습니다.'] };

  const tokens = new Set(played.map(({ st }) => rows[st.deg!].token));
  const rootHits = played.filter(({ st }) => st.deg === 0 || rows[st.deg!].token === '8').length;
  lines.push(`근음 비중 ${Math.round((rootHits / played.length) * 100)}%입니다. 근음이 많을수록 조성의 중심이 뚜렷합니다.`);
  if (tokens.has('b2')) lines.push('♭2를 씁니다. 근음과 반음 차이라 프리지안 계열의 어둡고 긴장된 색이 납니다.');
  if (tokens.has('b5') || tokens.has('#4')) lines.push('♭5(트라이톤)를 씁니다. 근음과 반음 6개 차이로 긴장감이 큽니다.');
  if (tokens.has('7') && tokens.has('b3')) lines.push('단3도와 장7도가 함께 있습니다. 하모닉 마이너의 이끎음(7) 색이 납니다.');
  if (tokens.has('3') && tokens.has('b2')) lines.push('♭2와 장3도가 함께 있습니다. 프리지안 도미넌트의 증2도 색이 납니다.');

  const powers = played.filter(({ st }) => st.power).length;
  if (powers) lines.push(`파워코드 ${powers}번입니다. 3음이 없어 장, 단을 정하지 않습니다.`);
  const pms = played.filter(({ st }) => st.pm).length;
  if (pms) lines.push(`팜 뮤트 ${Math.round((pms / played.length) * 100)}%입니다. 뮤트한 음과 울리는 음의 대비가 강약을 만듭니다.`);

  const onBeat = played.filter(({ i }) => i % 4 === 0).length;
  const off = played.length - onBeat;
  lines.push(`박 위의 음 ${onBeat}개, 박 사이의 음 ${off}개.${off > onBeat ? ' 엇박이 많아 싱코페이션 느낌이 납니다.' : ''}`);

  const filled = (i: number) => riff.steps[i] && riff.steps[i].deg !== null;
  let gallops = 0;
  for (let b = 0; b < riff.steps.length; b += 4) if (filled(b) && !filled(b + 1) && filled(b + 2) && filled(b + 3)) gallops++;
  if (gallops) lines.push(`갤럽 리듬(8분음표 + 16분음표 둘) ${gallops}번입니다.`);
  let run = 1;
  let maxRun = 1;
  for (let i = 1; i < riff.steps.length; i++) {
    const a = riff.steps[i - 1];
    const c = riff.steps[i];
    if (c.deg !== null && a.deg === c.deg && !!a.power === !!c.power) run++;
    else run = 1;
    maxRun = Math.max(maxRun, run);
  }
  if (maxRun >= 6) lines.push(`같은 음을 16분음표로 ${maxRun}번 연속 칩니다. 트레몰로 피킹에 가까운 리듬입니다.`);
  let chrom = 0;
  for (let k = 1; k < played.length; k++) {
    const d = Math.abs(rows[played[k].st.deg!].midi - rows[played[k - 1].st.deg!].midi);
    if (d === 1) chrom++;
  }
  if (chrom >= 2) lines.push(`반음 이동 ${chrom}번입니다. 크로매틱한 움직임이 긴장감을 만듭니다.`);
  return { notes, lines };
}

export function emptyRiff(length = 16): Pick<Riff, 'steps' | 'drums'> {
  return {
    steps: Array.from({ length }, () => ({ deg: null })),
    drums: { kick: Array(length).fill(false), snare: Array(length).fill(false), hat: Array(length).fill(false) },
  };
}

/** 문자열 패턴으로 드럼 만들기: 'x' = 침, '.' = 쉼 */
export function drumLine(pattern: string): boolean[] {
  return [...pattern.replace(/\s/g, '')].map((c) => c === 'x');
}

/** 음계를 바꿀 때 각 음을 새 음계에서 가장 가까운 음으로 옮긴다 */
export function remapSteps(steps: RiffStep[], from: RiffRow[], to: RiffRow[]): RiffStep[] {
  if (!from.length || !to.length) return steps;
  const base = from[0].midi;
  const toBase = to[0].midi;
  return steps.map((st) => {
    if (st.deg === null || !from[st.deg]) return { ...st, deg: null };
    const semi = from[st.deg].midi - base;
    let best = 0;
    for (let i = 1; i < to.length; i++) if (Math.abs(to[i].midi - toBase - semi) < Math.abs(to[best].midi - toBase - semi)) best = i;
    return { ...st, deg: best };
  });
}

/**
 * 짧은 문자열로 리프 적기 (프리셋용)
 * 칸은 공백으로 나눈다. '-' 쉼, 숫자 = 행 번호, P = 파워코드, m = 팜 뮤트, > = 강세
 * 예: '0Pm 0Pm 2P> -'
 */
export function parseSteps(spec: string): RiffStep[] {
  return spec
    .trim()
    .split(/\s+/)
    .map((tok) => {
      if (tok === '-') return { deg: null };
      const deg = parseInt(tok, 10);
      if (Number.isNaN(deg)) throw new Error(`잘못된 리프 칸: ${tok}`);
      const st: RiffStep = { deg };
      if (tok.includes('P')) st.power = true;
      if (tok.includes('m')) st.pm = true;
      if (tok.includes('>')) st.accent = true;
      return st;
    });
}
