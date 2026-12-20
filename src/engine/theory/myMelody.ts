/**
 * 전곡 모드의 내 멜로디
 *
 * 사이트는 원곡 멜로디를 싣지 않는다. 대신 사용자가 파트마다 직접 음을 찍어 반주와 함께 들을 수 있게 한다.
 * 찍은 음은 그 사용자의 브라우저(localStorage)에만 저장하고 서버나 저장소로 보내지 않는다.
 * 음높이는 곡 으뜸음에서 떨어진 반음 수로 저장하므로 조를 바꾸면 멜로디도 같이 옮겨진다.
 */
import { owner, readRecord, writeRecord, removeRecord } from '@/store/recordScope';
import type { ScheduledEvent } from '../audio/engine';
import { tonicMidi, type MelodyNote } from './composition';

/** 파트 번호마다 찍은 음 */
export type MyMelody = Record<number, MelodyNote[]>;

export const myMelodyKey = (songId: string) => `music-lab:my-melody:${songId}`;

const isNote = (n: unknown): n is MelodyNote => {
  const x = n as MelodyNote;
  return !!x && Number.isInteger(x.step) && x.step >= 0 && Number.isInteger(x.len) && x.len > 0 && Number.isInteger(x.off) && Math.abs(x.off) <= 36;
};

export function parseMyMelody(raw: string | null): MyMelody {
  if (!raw) return {};
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    const out: MyMelody = {};
    for (const [k, v] of Object.entries(data ?? {})) {
      const i = Number(k);
      if (!Number.isInteger(i) || i < 0 || !Array.isArray(v)) continue;
      const notes = v.filter(isNote);
      if (notes.length) out[i] = notes;
    }
    return out;
  } catch {
    return {};
  }
}

export function loadMyMelody(songId: string): MyMelody {
  try {
    return parseMyMelody(readRecord('my-melody:' + songId));
  } catch {
    return {};
  }
}

export function saveMyMelody(songId: string, melody: MyMelody, scope = owner()) {
  try {
    const kept = Object.fromEntries(Object.entries(melody).filter(([, v]) => v.length));
    if (Object.keys(kept).length) writeRecord('my-melody:' + songId, JSON.stringify(kept), scope);
    else removeRecord('my-melody:' + songId, scope);
  } catch {
    // 저장 공간을 쓸 수 없으면 이번 화면에서만 유지한다
  }
}

export const countNotes = (melody: MyMelody) => Object.values(melody).reduce((n, v) => n + v.length, 0);

/**
 * 멜로디 재생 이벤트. partSteps 는 파트마다 칸 수, stepSec 은 한 칸의 길이(초)다.
 * only 를 주면 그 파트 하나만 0초부터 만든다.
 */
export function myMelodyEvents(melody: MyMelody, partSteps: number[], stepSec: number, key: string, only?: number): ScheduledEvent[] {
  const tonic = tonicMidi(key);
  const events: ScheduledEvent[] = [];
  let offset = 0;
  partSteps.forEach((steps, i) => {
    if (only === undefined || only === i) {
      for (const n of melody[i] ?? []) {
        if (n.step >= steps) continue;
        const len = Math.min(n.len, steps - n.step);
        events.push({ time: (offset + n.step) * stepSec, midis: [tonic + n.off], duration: len * stepSec * 0.95, instrument: 'piano', velocity: 0.9 });
      }
    }
    if (only === undefined) offset += steps;
  });
  return events;
}
