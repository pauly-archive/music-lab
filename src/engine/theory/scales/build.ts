/**
 * 음계 계산: 구성음, 간격(온음/반음), 다이어토닉 화음, 로마 숫자, 조표
 */
import { Interval, Note } from 'tonal';
import { midiOf, pcOf } from '../notes';
import { tokenToInterval, intervalToToken } from '../intervals';
import { buildChord, findTypeByFormula, type Chord } from '../chords/build';
import { SCALE_TYPE_MAP, type ScaleType } from './catalog';
import { keySignatureOf, type KeySignature } from '../keys';

export interface ScaleNote {
  token: string;
  pc: string;
  pitch: string;
  midi: number;
}

export interface Scale {
  root: string;
  type: ScaleType;
  notes: ScaleNote[];
}

export function buildScale(root: string, typeId: string, octave = 4): Scale {
  const type = SCALE_TYPE_MAP[typeId];
  if (!type) throw new Error(`알 수 없는 음계: ${typeId}`);
  const rootPc = pcOf(root);
  const start = `${rootPc}${octave}`;
  const notes = type.formula.map((token) => {
    const pitch = Note.transpose(start, tokenToInterval(token));
    return { token, pc: pcOf(pitch), pitch, midi: midiOf(pitch) };
  });
  return { root: rootPc, type, notes };
}

/** 상행 연주용 음 (마지막에 옥타브 위 으뜸음 포함) */
export function ascending(scale: Scale): string[] {
  const top = Note.transpose(scale.notes[0].pitch, '8P');
  return [...scale.notes.map((n) => n.pitch), top];
}

export interface Step {
  from: string;
  to: string;
  semitones: number;
  label: string;
  interval: string;
}

export function stepLabel(semitones: number): string {
  if (semitones === 1) return '반음';
  if (semitones === 2) return '온음';
  if (semitones === 3) return '1과 1/2음';
  return `${semitones}반음`;
}

export function scaleSteps(scale: Scale): Step[] {
  const pitches = ascending(scale);
  const out: Step[] = [];
  for (let i = 1; i < pitches.length; i++) {
    const s = midiOf(pitches[i]) - midiOf(pitches[i - 1]);
    out.push({
      from: pitches[i - 1],
      to: pitches[i],
      semitones: s,
      label: stepLabel(s),
      interval: Interval.distance(pitches[i - 1], pitches[i]),
    });
  }
  return out;
}

export function stepPattern(scale: Scale): string {
  return scaleSteps(scale)
    .map((s) => (s.semitones === 1 ? 'H' : s.semitones === 2 ? 'W' : `${s.semitones}H`))
    .join(' ');
}

export interface DiatonicChord {
  degree: number;
  roman: string;
  chord: Chord;
  /** 으뜸음에서 근음까지 음정 (도수 토큰) */
  degreeToken: string;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

/** 로마 숫자: 대문자 = 장3도 계열, 소문자 = 단3도 계열, 기호로 화음 성질 표시 */
export function romanNumeral(degreeToken: string, chordTypeId: string): string {
  const num = Number(degreeToken.replace(/[#b]/g, ''));
  const acc = degreeToken.replace(/\d+/g, '');
  const base = ROMAN[(num - 1) % 7];
  const minorLike = ['m', 'dim', 'm7', 'm7b5', 'dim7', 'mmaj7', 'm6', 'm9', 'm11', 'm13', 'madd9', 'mmaj9', 'm69'].includes(
    chordTypeId,
  );
  const numeral = minorLike ? base.toLowerCase() : base;
  const suffixMap: Record<string, string> = {
    maj: '',
    m: '',
    dim: '°',
    aug: '+',
    maj7: 'maj7',
    '7': '7',
    m7: '7',
    m7b5: 'ø7',
    dim7: '°7',
    mmaj7: '(maj7)',
    augmaj7: '+maj7',
    '5': '5',
    sus4: 'sus4',
    sus2: 'sus2',
    '6': '6',
    m6: '6',
    '9': '9',
    m9: '9',
    maj9: 'maj9',
  };
  const suffix = suffixMap[chordTypeId] ?? '';
  const accSym = acc.replace(/b/g, '♭').replace(/#/g, '♯');
  return `${accSym}${numeral}${suffix}`;
}

/** 7음 음계에서 3도씩 쌓아 3화음(size 3) 또는 7화음(size 4)을 만든다. */
export function diatonicChords(scale: Scale, size: 3 | 4 = 3): DiatonicChord[] {
  if (scale.notes.length !== 7) return [];
  const pitches = scale.notes.map((n) => n.pitch);
  const ext = [...pitches, ...pitches.map((p) => Note.transpose(p, '8P')), ...pitches.map((p) => Note.transpose(p, '15P'))];
  return scale.notes.map((n, i) => {
    const members = Array.from({ length: size }, (_, k) => ext[i + k * 2]);
    const tokens = members.map((m) => intervalToToken(Interval.distance(members[0], m) || '1P'));
    tokens[0] = '1';
    const type = findTypeByFormula(tokens);
    const chord = buildChord(n.pc, type ?? tokens.join('-'));
    return {
      degree: i + 1,
      roman: romanNumeral(n.token, type?.id ?? ''),
      chord,
      degreeToken: n.token,
    };
  });
}

/** 장조/단조 기준 화성 기능 (선법에는 적용하지 않음) */
export function harmonicFunction(scaleId: string, degree: number): { fn: 'T' | 'SD' | 'D'; label: string } | null {
  if (scaleId === 'major') {
    const map: Record<number, ['T' | 'SD' | 'D', string]> = {
      1: ['T', '으뜸 (Tonic)'],
      2: ['SD', '버금딸림 (Subdominant)'],
      3: ['T', '으뜸 대리 (Tonic)'],
      4: ['SD', '버금딸림 (Subdominant)'],
      5: ['D', '딸림 (Dominant)'],
      6: ['T', '으뜸 대리 (Tonic)'],
      7: ['D', '딸림 대리 (Dominant)'],
    };
    const [fn, label] = map[degree];
    return { fn, label };
  }
  if (scaleId === 'natural-minor' || scaleId === 'harmonic-minor') {
    const map: Record<number, ['T' | 'SD' | 'D', string]> = {
      1: ['T', '으뜸 (Tonic)'],
      2: ['SD', '버금딸림 (Subdominant)'],
      3: ['T', '으뜸 대리 (Tonic)'],
      4: ['SD', '버금딸림 (Subdominant)'],
      5: ['D', '딸림 (Dominant)'],
      6: ['SD', '버금딸림 대리 (Subdominant)'],
      7: ['D', '딸림 계열 (Dominant)'],
    };
    const [fn, label] = map[degree];
    return { fn, label };
  }
  return null;
}

/** 음계의 조표. 교회선법은 모체 장음계의 조표를 따른다. */
export function scaleKeySignature(scale: Scale): KeySignature | null {
  const t = scale.type;
  if (!t.keySig) return null;
  if (t.keySig === 'major') return keySignatureOf(scale.root, 'major');
  if (t.keySig === 'minor') return keySignatureOf(scale.root, 'minor');
  if (t.modeOfMajor) {
    const parentIvl = { 1: '1P', 2: '2M', 3: '3M', 4: '4P', 5: '5P', 6: '6M', 7: '7M' }[t.modeOfMajor]!;
    const parent = pcOf(Note.transpose(scale.root, `-${parentIvl}`));
    return keySignatureOf(parent, 'major');
  }
  return null;
}
