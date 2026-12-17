/**
 * 조성(Key), 조표(Key Signature), 5도권(Circle of Fifths)
 */
import { Key } from 'tonal';
import { koreanKeyName, pcOf } from './notes';

export type Mode = 'major' | 'minor';

export interface KeySignature {
  tonic: string;
  mode: Mode;
  /** 양수 = 샵 개수, 음수 = 플랫 개수 */
  alteration: number;
  accidentals: string[];
  theoretical: boolean;
  label: string;
}

export const SHARP_ORDER = ['F#', 'C#', 'G#', 'D#', 'A#', 'E#', 'B#'];
export const FLAT_ORDER = ['Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'Fb'];

export function keySignatureOf(tonic: string, mode: Mode): KeySignature {
  const t = pcOf(tonic);
  const k = mode === 'major' ? Key.majorKey(t) : Key.minorKey(t);
  const alt = k.alteration ?? 0;
  const theoretical = Math.abs(alt) > 7 || /##|bb/.test(t);
  const n = Math.min(Math.abs(alt), 7);
  const accidentals = alt > 0 ? SHARP_ORDER.slice(0, n) : alt < 0 ? FLAT_ORDER.slice(0, n) : [];
  const label =
    alt === 0 ? '조표 없음' : alt > 0 ? `샵 ${Math.abs(alt)}개` : `플랫 ${Math.abs(alt)}개`;
  return { tonic: t, mode, alteration: alt, accidentals, theoretical, label };
}

export function relativeMinor(majorTonic: string): string {
  return Key.majorKey(pcOf(majorTonic)).minorRelative;
}

export function relativeMajor(minorTonic: string): string {
  return Key.minorKey(pcOf(minorTonic)).relativeMajor;
}

export interface CircleKey {
  major: string;
  minor: string;
  alteration: number;
  enharmonic?: { major: string; minor: string; alteration: number };
}

/** 시계 방향으로 완전5도씩 올라간다. 아래쪽 세 자리는 이명동음 조가 함께 쓰인다. */
export const CIRCLE_OF_FIFTHS: CircleKey[] = [
  { major: 'C', minor: 'A', alteration: 0 },
  { major: 'G', minor: 'E', alteration: 1 },
  { major: 'D', minor: 'B', alteration: 2 },
  { major: 'A', minor: 'F#', alteration: 3 },
  { major: 'E', minor: 'C#', alteration: 4 },
  { major: 'B', minor: 'G#', alteration: 5, enharmonic: { major: 'Cb', minor: 'Ab', alteration: -7 } },
  { major: 'F#', minor: 'D#', alteration: 6, enharmonic: { major: 'Gb', minor: 'Eb', alteration: -6 } },
  { major: 'Db', minor: 'Bb', alteration: -5, enharmonic: { major: 'C#', minor: 'A#', alteration: 7 } },
  { major: 'Ab', minor: 'F', alteration: -4 },
  { major: 'Eb', minor: 'C', alteration: -3 },
  { major: 'Bb', minor: 'G', alteration: -2 },
  { major: 'F', minor: 'D', alteration: -1 },
];

export function keyLabel(tonic: string, mode: Mode): string {
  return `${koreanKeyName(tonic, mode)}`;
}

/** 5도권에서 이웃한 조 (버금딸림조, 딸림조, 나란한조) */
export function neighborKeys(index: number): { subdominant: CircleKey; dominant: CircleKey } {
  const n = CIRCLE_OF_FIFTHS.length;
  return {
    subdominant: CIRCLE_OF_FIFTHS[(index + n - 1) % n],
    dominant: CIRCLE_OF_FIFTHS[(index + 1) % n],
  };
}
