/**
 * 드럼 타격 정보: 어느 손발로 어느 부품을 치는지와, 그것을 재생 이벤트로 바꾸는 함수.
 * 드럼 그림(DrumKit)과 재생이 같은 정보를 쓴다.
 */
import type { Instrument, ScheduledEvent } from '@/engine/audio/engine';
import type { DrumPart } from '@/content/rhythm-section';

export type PartId = DrumPart['id'];
/** 치는 손발. 오른손잡이 기본 자세를 따른다 */
export type Limb = 'rh' | 'lh' | 'rf' | 'lf';
export interface Strike {
  id: PartId;
  limb: Limb;
  accent?: boolean;
  /** 하이햇을 열고 친 소리 */
  open?: boolean;
}

/** 루디먼트 손 순서의 step 번째 타. R은 오른손, L은 왼손, > 는 강세. rh, lh 로 손마다 칠 부품을 바꿀 수 있다 */
export function stickingStrike(sticking: string, step: number | null, at: { rh: PartId; lh: PartId } = { rh: 'snare', lh: 'snare' }): Strike[] {
  if (step === null || step < 0) return [];
  const s = sticking.split(/\s+/).filter(Boolean)[step];
  if (!s) return [];
  const right = s.startsWith('R');
  return [{ id: right ? at.rh : at.lh, limb: right ? 'rh' : 'lh', accent: s.includes('>') }];
}

const PART_CODE: Record<string, PartId> = {
  cr: 'crash',
  rd: 'ride',
  hh: 'hihat',
  ho: 'hihat',
  hp: 'hihat-pedal',
  sn: 'snare',
  th: 'tom-high',
  tm: 'tom-mid',
  tf: 'tom-floor',
  kp: 'kick-pedal',
};

/** 세트 연습 한 칸('th.rh+kp.rf', 'cr.rh>', '-')을 타격 목록으로 읽는다 */
export function parseStep(step: string): Strike[] {
  if (!step || step === '-') return [];
  return step.split('+').map((tok) => {
    const m = /^([a-z]{2})\.(rh|lh|rf|lf)(>?)$/.exec(tok.trim());
    if (!m || !PART_CODE[m[1]]) throw new Error(`드럼 칸을 읽을 수 없습니다: ${tok}`);
    return { id: PART_CODE[m[1]], limb: m[2] as Limb, accent: m[3] === '>', ...(m[1] === 'ho' ? { open: true } : {}) };
  });
}

/** 부품을 칠 때 낼 소리 */
function soundOf(st: Strike): { instrument: Instrument; velocity: number } {
  const v = (base: number) => Math.min(1, st.accent ? base + 0.3 : base);
  switch (st.id) {
    case 'hihat':
      return { instrument: st.open ? 'hat-open' : 'hat', velocity: v(0.5) };
    case 'hihat-pedal':
      return { instrument: 'hat', velocity: 0.3 };
    case 'kick':
    case 'kick-pedal':
      return { instrument: 'kick', velocity: v(0.85) };
    case 'snare':
      return { instrument: 'snare', velocity: v(0.6) };
    default:
      return { instrument: st.id, velocity: v(0.65) };
  }
}

/** 칸마다의 타격을 재생 이벤트로 바꾼다. 칸 번호를 index 로 붙여 그림과 표가 따라오게 한다 */
export function strikeEvents(steps: Strike[][], bpm: number, perBeat: number): { events: ScheduledEvent[]; length: number } {
  const cell = 60 / bpm / perBeat;
  const events: ScheduledEvent[] = [];
  steps.forEach((hits, i) => {
    events.push({ time: i * cell, midis: [], duration: 0, index: i });
    for (const h of hits) events.push({ time: i * cell, midis: [], duration: 0.3, ...soundOf(h) });
  });
  return { events, length: steps.length * cell };
}

/** 루디먼트 전체를 칸별 타격으로 바꾼다 */
export const stickingSteps = (sticking: string, at?: { rh: PartId; lh: PartId }): Strike[][] =>
  sticking
    .split(/\s+/)
    .filter(Boolean)
    .map((_, i) => stickingStrike(sticking, i, at));
