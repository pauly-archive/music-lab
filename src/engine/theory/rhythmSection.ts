/**
 * 베이스 라인과 드럼 패턴을 재생 이벤트로 바꾼다.
 */
import type { ScheduledEvent } from '@/engine/audio/engine';
import type { DrumPattern } from './riff';
import { pcOf, midiOf } from './notes';

export interface BassChord {
  root: string;
  minor: boolean;
}

export interface BassPatternLike {
  steps: (number | null)[];
  walking?: boolean;
}

/** 근음을 4현 베이스의 가장 낮은 옥타브(E1 ~ D#2)에 놓는다. */
export function bassRoot(root: string, low = 'E1'): number {
  const base = midiOf(low);
  const pc = (midiOf(pcOf(root) + '4') - base) % 12;
  return base + ((pc + 12) % 12);
}

export interface BassNote {
  bar: number;
  step: number;
  midi: number;
}

/**
 * 한 코드가 한 마디(8분음표 8칸)다. 워킹 베이스는 4분음표마다 근음, 3음, 5음을 치고
 * 마지막 박에서 다음 코드 근음의 반음 아래 음으로 다가간다.
 */
export function bassLine(chords: BassChord[], pattern: BassPatternLike): BassNote[] {
  const notes: BassNote[] = [];
  chords.forEach((c, bar) => {
    const root = bassRoot(c.root);
    if (pattern.walking) {
      const next = bassRoot(chords[(bar + 1) % chords.length].root);
      const third = c.minor ? 3 : 4;
      // 다음 근음의 반음 아래와 반음 위 가운데 5음에서 더 가까운 쪽으로 다가간다.
      const approach = Math.abs(next + 1 - (root + 7)) < Math.abs(next - 1 - (root + 7)) ? next + 1 : next - 1;
      const line = [root, root + third, root + 7, approach];
      line.forEach((m, beat) => notes.push({ bar, step: beat * 2, midi: m }));
      return;
    }
    pattern.steps.forEach((off, step) => {
      if (off !== null) notes.push({ bar, step, midi: root + off });
    });
  });
  return notes;
}

export function bassEvents(chords: BassChord[], pattern: BassPatternLike, bpm: number): { events: ScheduledEvent[]; length: number } {
  const eighth = 60 / bpm / 2;
  const notes = bassLine(chords, pattern);
  const events: ScheduledEvent[] = notes.map((n, i) => {
    const nextStart = i + 1 < notes.length ? notes[i + 1].bar * 8 + notes[i + 1].step : chords.length * 8;
    const len = (nextStart - (n.bar * 8 + n.step)) * eighth;
    return { time: (n.bar * 8 + n.step) * eighth, midis: [n.midi], duration: len * 0.9, instrument: 'bass', velocity: n.step === 0 ? 0.95 : 0.8, index: i };
  });
  return { events, length: chords.length * 8 * eighth };
}

/** 16분음표 16칸 한 마디의 드럼 패턴. index 는 칸 번호다. */
export function drumEvents(p: DrumPattern, bpm: number): { events: ScheduledEvent[]; length: number } {
  const six = 60 / bpm / 4;
  const n = p.kick.length;
  const events: ScheduledEvent[] = [];
  for (let i = 0; i < n; i++) {
    if (p.kick[i]) events.push({ time: i * six, midis: [], duration: 0.3, instrument: 'kick', velocity: 0.9, index: i });
    if (p.snare[i]) events.push({ time: i * six, midis: [], duration: 0.2, instrument: 'snare', velocity: 0.75, index: i });
    if (p.hat[i]) events.push({ time: i * six, midis: [], duration: 0.05, instrument: 'hat', velocity: i % 4 === 0 ? 0.6 : 0.4, index: i });
    // 아무것도 없는 칸도 화면의 재생 위치 표시를 위해 빈 이벤트를 둔다.
    if (!p.kick[i] && !p.snare[i] && !p.hat[i]) events.push({ time: i * six, midis: [], duration: 0, index: i });
  }
  return { events, length: n * six };
}

/** 루디먼트 스티킹(R, L, 강세 >)을 스네어 16분음표로 재생한다. */
export function rudimentEvents(sticking: string, bpm: number): { events: ScheduledEvent[]; length: number } {
  const six = 60 / bpm / 4;
  const strokes = sticking.split(/\s+/).filter(Boolean);
  const events: ScheduledEvent[] = strokes.map((s, i) => ({
    time: i * six,
    midis: [],
    duration: 0.15,
    instrument: 'snare',
    velocity: s.includes('>') ? 1 : 0.55,
    index: i,
  }));
  return { events, length: strokes.length * six };
}
