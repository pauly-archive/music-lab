/**
 * 기타 지판 계산
 *
 * 프렛 하나 = 반음 하나. 개방현의 음높이(튜닝)만 알면 모든 위치의 음을 계산할 수 있다.
 * 음이름 표기는 피아노와 같은 이론 엔진(notes.ts)을 사용한다.
 */
import { chromaOf, midiOf, midiToName, pcOf, type AccidentalPref } from './notes';

export interface Tuning {
  id: string;
  name: string;
  /** 가장 낮은 줄(6번 줄)부터 높은 줄 순서 */
  strings: string[];
  desc: string;
}

export const TUNINGS: Tuning[] = [
  {
    id: 'standard',
    name: 'Standard E',
    strings: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
    desc: '가장 기본적인 표준 튜닝입니다. 낮은 줄부터 E, A, D, G, B, E입니다.',
  },
  {
    id: 'eb-standard',
    name: 'Eb Standard',
    strings: ['Eb2', 'Ab2', 'Db3', 'Gb3', 'Bb3', 'Eb4'],
    desc: '모든 줄을 반음 내린 튜닝입니다. 운지는 표준과 같고 소리만 반음 낮습니다.',
  },
  {
    id: 'd-standard',
    name: 'D Standard',
    strings: ['D2', 'G2', 'C3', 'F3', 'A3', 'D4'],
    desc: '모든 줄을 온음 내린 튜닝입니다. 더 무겁고 어두운 소리입니다.',
  },
  {
    id: 'c-standard',
    name: 'C Standard',
    strings: ['C2', 'F2', 'Bb2', 'Eb3', 'G3', 'C4'],
    desc: '모든 줄을 장2도 두 번(4반음) 내린 튜닝입니다. 굵은 게이지의 줄을 쓰는 경우가 많습니다.',
  },
  {
    id: 'drop-d',
    name: 'Drop D',
    strings: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'],
    desc: '6번 줄만 온음 내린 튜닝입니다. 6, 5, 4번 줄을 같은 프렛에서 누르면 파워코드가 됩니다.',
  },
  {
    id: 'drop-c',
    name: 'Drop C',
    strings: ['C2', 'G2', 'C3', 'F3', 'A3', 'D4'],
    desc: 'D Standard 에서 6번 줄을 온음 더 내린 튜닝입니다.',
  },
  {
    id: 'drop-b',
    name: 'Drop B',
    strings: ['B1', 'F#2', 'B2', 'E3', 'G#3', 'C#4'],
    desc: 'C# Standard 에서 6번 줄을 온음 더 내린 튜닝입니다. 6현 기타에서는 굵은 줄이나 긴 스케일이 필요할 수 있습니다.',
  },
  {
    id: 'seven-standard',
    name: '7현 Standard',
    strings: ['B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
    desc: '표준 튜닝 아래에 낮은 B 줄을 더한 7현 기타 튜닝입니다.',
  },
  {
    id: 'seven-drop-a',
    name: '7현 Drop A',
    strings: ['A1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
    desc: '7번 줄을 온음 내린 튜닝입니다.',
  },
  {
    id: 'eight-standard',
    name: '8현 Standard',
    strings: ['F#1', 'B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
    desc: '7현 아래에 낮은 F# 줄을 더한 8현 기타 튜닝입니다.',
  },
];

export const TUNING_MAP: Record<string, Tuning> = Object.fromEntries(TUNINGS.map((t) => [t.id, t]));

export interface FretPosition {
  /** 0 = 가장 낮은 줄 */
  string: number;
  fret: number;
  midi: number;
  name: string;
}

/**
 * 주어진 위치의 음. spellings 에 같은 음높이의 표기가 있으면 그 표기를 쓴다
 * (예: C 장3화음이면 E, D 장3화음이면 F#)
 */
export function noteAt(tuning: Tuning, string: number, fret: number, spellings: string[] = [], pref: AccidentalPref = 'sharp'): FretPosition {
  const midi = midiOf(tuning.strings[string]) + fret;
  const chroma = ((midi % 12) + 12) % 12;
  const match = spellings.find((s) => chromaOf(s) === chroma);
  const name = match ? `${pcOf(match)}${Math.floor(midi / 12) - 1}` : midiToName(midi, pref);
  return { string, fret, midi, name };
}

/** 지판에서 특정 음이름(피치 클래스)들이 나오는 모든 위치 */
export function positionsOf(tuning: Tuning, pcs: string[], maxFret = 15): FretPosition[] {
  const chromas = new Set(pcs.map(chromaOf));
  const out: FretPosition[] = [];
  tuning.strings.forEach((_, s) => {
    for (let f = 0; f <= maxFret; f++) {
      const p = noteAt(tuning, s, f, pcs);
      if (chromas.has(((p.midi % 12) + 12) % 12)) out.push(p);
    }
  });
  return out;
}

/** 특정 MIDI 음높이를 낼 수 있는 모든 위치 (같은 음이 여러 자리에 있다) */
export function positionsOfMidi(tuning: Tuning, midi: number, maxFret = 22): FretPosition[] {
  const out: FretPosition[] = [];
  tuning.strings.forEach((open, s) => {
    const f = midi - midiOf(open);
    if (f >= 0 && f <= maxFret) out.push(noteAt(tuning, s, f));
  });
  return out;
}

export interface PowerChordShape {
  root: FretPosition;
  fifth: FretPosition;
  octave?: FretPosition;
}

/**
 * 파워코드 모양: 근음 줄과 그 위 두 줄에서 완전5도, 옥타브를 찾는다.
 * 튜닝에 따라 모양이 달라진다 (Drop 튜닝의 6번 줄은 한 손가락으로 같은 프렛을 누른다).
 */
export function powerChordShape(tuning: Tuning, rootPc: string, rootString = 0, maxFret = 15): PowerChordShape | null {
  const open = midiOf(tuning.strings[rootString]);
  const target = chromaOf(rootPc);
  const fret = ((target - (open % 12)) % 12 + 12) % 12;
  if (fret > maxFret) return null;
  const rootMidi = open + fret;
  const root = noteAt(tuning, rootString, fret, [rootPc]);
  const fifthMidi = rootMidi + 7;
  const nextOpen = tuning.strings[rootString + 1];
  if (!nextOpen) return null;
  const ff = fifthMidi - midiOf(nextOpen);
  if (ff < 0) return null;
  const fifth = noteAt(tuning, rootString + 1, ff);
  const thirdOpen = tuning.strings[rootString + 2];
  let octave: FretPosition | undefined;
  if (thirdOpen) {
    const of = rootMidi + 12 - midiOf(thirdOpen);
    if (of >= 0) octave = noteAt(tuning, rootString + 2, of, [rootPc]);
  }
  return { root, fifth, octave };
}

/** 표준 기타 지판 점 표시 위치 */
export const FRET_MARKERS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];

/** 줄 번호(1번 = 가장 높은 줄) */
export function stringNumber(tuning: Tuning, stringIndex: number): number {
  return tuning.strings.length - stringIndex;
}
