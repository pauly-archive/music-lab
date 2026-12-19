import type { StemId } from '@/content/songs/bandRecordings';
import type { Instrument, ScheduledEvent } from '@/engine/audio/engine';
import { fmt, midiToName } from './notes';

/** 16분음표 칸, 길이, MIDI 번호, 강약. 드럼은 GM 타악기 번호를 사용한다. */
export type BandNote = [start: number, length: number, midi: number, velocity: number];
export type BandNoteScore = { steps: number; tracks: Partial<Record<StemId, BandNote[]>> };
export const BAND_BAR_STEPS = 16;

const PART_INSTRUMENT: Record<Exclude<StemId, 'drums'>, Instrument> = {
  guitar: 'guitar', bass: 'bass', piano: 'piano', vocals: 'lead', marimba: 'marimba', sax: 'sax',
};
const DRUMS: Record<number, { instrument: Instrument; label: string }> = {
  36: { instrument: 'kick', label: '킥' },
  38: { instrument: 'snare', label: '스네어' },
  42: { instrument: 'hat', label: '하이햇' },
};
const PART_GAIN: Record<StemId, number> = {
  guitar: 0.68, bass: 0.83, piano: 0.69, vocals: 0.78, marimba: 0.65, sax: 0.68, drums: 0.8,
};

/** 선택한 파트의 음표만 같은 박자에 맞추어 재생 예약으로 바꾼다. */
export function bandNoteEvents(score: BandNoteScore, parts: readonly StemId[], bpm: number, start = 0, end = score.steps): ScheduledEvent[] {
  if (!Number.isFinite(bpm) || bpm <= 0) return [];
  const first = Math.max(0, Math.min(score.steps, Math.floor(start)));
  const last = Math.max(first, Math.min(score.steps, Math.floor(end)));
  const seconds = 60 / bpm / 4;
  const events: ScheduledEvent[] = [];
  for (const part of new Set(parts)) {
    for (const [at, length, midi, velocity] of score.tracks[part] ?? []) {
      const from = Math.max(first, at);
      const to = Math.min(last, at + length);
      if (from >= to) continue;
      const instrument = part === 'drums' ? DRUMS[midi]?.instrument : PART_INSTRUMENT[part];
      if (!instrument) continue;
      if (part === 'drums' && at < first) continue;
      events.push({
        time: (from - first) * seconds,
        duration: (to - from) * seconds * (part === 'drums' ? 1 : 0.96),
        midis: part === 'drums' ? [] : [midi],
        instrument,
        velocity: velocity / 100 * PART_GAIN[part],
      });
    }
  }
  for (let step = first; step < last; step++) {
    events.push({ time: (step - first) * seconds, duration: seconds, midis: [], index: step });
  }
  return events.sort((a, b) => a.time - b.time);
}

/** 선택한 칸에서 실제 재생하는 음이름이나 드럼 이름을 구한다. */
export function bandNotesAt(score: BandNoteScore, part: StemId, step: number): string[] {
  const notes = (score.tracks[part] ?? []).filter(([at, length]) => at <= step && step < at + length);
  return [...new Set(notes.map(([, , midi]) => part === 'drums' ? DRUMS[midi]?.label ?? '' : fmt(midiToName(midi))))].filter(Boolean);
}

export function bandBarNotes(score: BandNoteScore, part: StemId, bar: number): string[][] {
  const first = bar * BAND_BAR_STEPS;
  return Array.from({ length: BAND_BAR_STEPS }, (_, i) =>
    first + i < score.steps ? bandNotesAt(score, part, first + i) : []);
}
