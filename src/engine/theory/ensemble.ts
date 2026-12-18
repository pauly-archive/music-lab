/**
 * 합주 편곡 엔진
 *
 * 코드 진행 하나를 밴드의 각 역할(드럼, 베이스, 리듬 기타, 건반, 리드)로 나누어 연주 이벤트를 만든다.
 * 모든 패턴은 이 프로젝트에서 직접 만든 기본형이며 특정 곡의 편곡이 아니다.
 * 한 코드 = 한 마디(16분음표 16칸). 이벤트 index 는 마디 번호다.
 */
import type { ScheduledEvent } from '../audio/engine';
import { buildChord, type Chord } from './chords/build';
import { parseChordSymbol } from './chords/parse';
import { bassMidi, voiceLead } from './progression';
import { midiOf } from './notes';

export type TrackId = 'drums' | 'bass' | 'rhythm' | 'keys' | 'lead';

export interface TrackInfo {
  id: TrackId;
  label: string;
  plays: string;
}

export const TRACKS: TrackInfo[] = [
  { id: 'drums', label: '드럼', plays: '킥 1, 3박과 3박 뒤 16분, 스네어 2, 4박, 하이햇 8분음표' },
  { id: 'bass', label: '베이스', plays: '근음을 킥과 같은 자리에서 치고, 마디 끝에서 5음으로 다음 코드를 준비' },
  { id: 'rhythm', label: '리듬 기타', plays: '근음과 5음만 있는 파워코드로 리듬을 채움' },
  { id: 'keys', label: '건반', plays: '3음과 7음이 들어간 화음을 길게 눌러 장, 단 색을 결정' },
  { id: 'lead', label: '리드', plays: '보컬이나 리드 악기 자리 / 코드 구성음으로 만든 단순한 선율' },
];

export type TrackSet = Record<TrackId, boolean>;

export const ALL_TRACKS: TrackSet = { drums: true, bass: true, rhythm: true, keys: true, lead: true };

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

export function bandEvents(symbols: string[], bpm: number, tracks: TrackSet): { events: ScheduledEvent[]; length: number } {
  const six = 60 / bpm / 4;
  const bar = six * 16;
  const events: ScheduledEvent[] = [];
  let prev: number[] | null = null;

  symbols.forEach((symbol, b) => {
    const t0 = b * bar;
    const at = (step: number) => t0 + step * six;
    // UI 에 마디 번호를 알리는 소리 없는 이벤트
    events.push({ time: t0, midis: [], duration: 0, index: b });
    const parsed = chordOf(symbol);

    if (tracks.drums) {
      for (const s of [0, 8, 10]) events.push({ time: at(s), midis: [], duration: 0.3, instrument: 'kick', velocity: 0.85, index: b });
      for (const s of [4, 12]) events.push({ time: at(s), midis: [], duration: 0.2, instrument: 'snare', velocity: 0.75, index: b });
      for (let s = 0; s < 16; s += 2) events.push({ time: at(s), midis: [], duration: 0.05, instrument: 'hat', velocity: s % 4 === 0 ? 0.6 : 0.4, index: b });
    }
    if (!parsed) return;
    const { chord, bass } = parsed;
    const low = bassMidi(chord, bass);
    const fifthTone = chord.tones.find((x) => x.token === '5' || x.token === 'b5' || x.token === '#5');
    const fifth = fifthTone ? low + fifthTone.semitones : low + 7;

    if (tracks.bass) {
      const notes: [number, number, number][] = [
        [0, 8, low],
        [8, 2, low],
        [10, 4, low],
        [14, 2, fifth],
      ];
      for (const [s, len, m] of notes) events.push({ time: at(s), midis: [m], duration: len * six * 0.9, instrument: 'bass', velocity: s === 0 ? 0.95 : 0.8, index: b });
    }
    if (tracks.rhythm) {
      const root = above(chord.root, 40);
      const power = fifthTone?.token === '5' ? [root, root + 7, root + 12] : [root, root + 12];
      const hits: [number, number, boolean][] = [
        [0, 6, false],
        [6, 2, true],
        [8, 4, false],
        [12, 2, true],
        [14, 2, true],
      ];
      for (const [s, len, pm] of hits)
        events.push({ time: at(s), midis: power, duration: len * six * 0.9, instrument: pm ? 'guitar-mute' : 'guitar', velocity: 0.7, index: b });
    }
    if (tracks.keys) {
      const voicing = voiceLead(chord, prev);
      prev = voicing;
      events.push({ time: at(0), midis: voicing, duration: 8 * six * 0.95, instrument: 'piano', velocity: 0.55, index: b });
      events.push({ time: at(8), midis: voicing, duration: 8 * six * 0.95, instrument: 'piano', velocity: 0.45, index: b });
    }
    if (tracks.lead) {
      const tone = (token: string) => chord.tones.find((x) => x.token === token)?.pc;
      const third = tone('3') ?? tone('b3') ?? tone('4') ?? tone('2') ?? chord.root;
      const top = tone('5') ?? tone('b5') ?? tone('#5') ?? chord.root;
      const line: [number, number, string][] = [
        [0, 4, third],
        [4, 4, top],
        [8, 6, third],
        [14, 2, chord.root],
      ];
      for (const [s, len, pc] of line)
        events.push({ time: at(s), midis: [above(pc, 67)], duration: len * six * 0.9, instrument: 'piano', velocity: 0.75, index: b });
    }
  });
  return { events, length: symbols.length * bar };
}
