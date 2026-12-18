/**
 * 코드 생성과 분석
 *
 * - 근음 + 코드 종류(도수 공식) -> 구성음 (표기 정확성 유지)
 * - 각 구성음의 음악적 역할
 * - 3도 쌓기 구조 (화음이 만들어지는 원리)
 * - 두 코드의 차이 비교
 * - 임의의 도수 조합에 이름 붙이기 (텐션 추가/제거 기능에서 사용)
 */
import { Interval, Note } from 'tonal';
import { fmt, midiOf, pcOf } from '../notes';
import { fmtToken, koreanName, tokenNumber, tokenSemitones, tokenToInterval } from '../intervals';
import { CATEGORY_LABEL, CHORD_TYPES, type ChordCategory, type ChordType } from './catalog';

export type Role = 'root' | 'third' | 'fifth' | 'seventh' | 'tension' | 'other';

export interface ResolvedChordType extends ChordType {
  synthetic?: boolean;
}

export interface ChordTone {
  token: string;
  interval: string;
  pc: string;
  pitch: string;
  midi: number;
  semitones: number;
  role: Role;
  roleName: string;
  roleText: string;
}

export interface Chord {
  root: string;
  type: ResolvedChordType;
  symbol: string;
  tones: ChordTone[];
}

const ROLE_TEXT: Record<string, { name: string; text: string }> = {
  '1': { name: '근음 (Root)', text: '화음의 기준이자 이름이 되는 음입니다.' },
  b3: { name: '단3도 (Minor 3rd)', text: '단화음의 성격을 결정하는 음입니다.' },
  '3': { name: '장3도 (Major 3rd)', text: '장화음의 성격을 결정하는 음입니다.' },
  '2': { name: '장2도 (sus2)', text: '3도 자리를 대신해 장단을 정하지 않는 음입니다.' },
  '4': { name: '완전4도 (sus4)', text: '3도 자리를 대신하며 3도로 내려가 해결되기를 기다리는 음입니다.' },
  '5': { name: '완전5도 (Perfect 5th)', text: '근음을 단단히 받쳐 주는 음입니다. 실제 연주에서 가장 자주 생략합니다.' },
  b5: { name: '감5도 (Diminished 5th)', text: '근음과 트라이톤을 이루어 불안정한 음입니다.' },
  '#5': { name: '증5도 (Augmented 5th)', text: '위로 이끌리는 긴장을 가진 음입니다.' },
  '6': { name: '장6도 (6th)', text: '6화음을 만드는 음입니다. 7음 대신 색채를 더합니다.' },
  bb7: { name: '감7도 (Diminished 7th)', text: '감7화음의 7음입니다. 장6도와 같은 높이지만 도수는 7도입니다.' },
  b7: { name: '단7도 (Minor 7th)', text: '딸림7화음과 단7화음의 7음입니다. 3음과 함께 해결하려는 힘을 만듭니다.' },
  '7': { name: '장7도 (Major 7th)', text: '근음보다 반음 낮은 음입니다. 장7화음의 세련된 색채를 만듭니다.' },
  b9: { name: '단9도 (b9 텐션)', text: '근음 바로 위 반음입니다. 강한 긴장을 주며 주로 도미넌트에서 씁니다.' },
  '9': { name: '장9도 (9 텐션)', text: '2도의 옥타브 위 음입니다. 화음을 풍성하게 만드는 가장 흔한 텐션입니다.' },
  '#9': { name: '증9도 (#9 텐션)', text: '단3도와 같은 높이입니다. 장3도와 함께 울려 블루지한 소리를 냅니다.' },
  '11': { name: '완전11도 (11 텐션)', text: '4도의 옥타브 위 음입니다. 장3도와 단9도로 부딪혀 장화음에서는 보통 생략합니다.' },
  '#11': { name: '증11도 (#11 텐션)', text: '11도를 반음 올린 음입니다. 3음과 부딪히지 않아 장화음에서 쓰기 쉽고, 리디안의 특징음입니다.' },
  b13: { name: '단13도 (b13 텐션)', text: '6도를 반음 내린 음의 옥타브 위입니다. 도미넌트에서 해결을 향한 긴장을 줍니다.' },
  '13': { name: '장13도 (13 텐션)', text: '6도의 옥타브 위 음입니다. 따뜻하고 열린 색채를 더합니다.' },
};

export function roleOf(token: string): Role {
  const n = tokenNumber(token);
  if (n === 1) return 'root';
  if (n === 2 || n === 3 || n === 4) return 'third';
  if (n === 5) return 'fifth';
  if (n === 6 || n === 7) return 'seventh';
  if (n >= 9) return 'tension';
  return 'other';
}

export const ROLE_LABEL: Record<Role, string> = {
  root: '근음',
  third: '3도',
  fifth: '5도',
  seventh: '6도, 7도',
  tension: '텐션',
  other: '기타',
};

export function sortTokens(tokens: string[]): string[] {
  return [...tokens].sort((a, b) => tokenNumber(a) - tokenNumber(b) || tokenSemitones(a) - tokenSemitones(b));
}

/** 접미사 표시 형식: m7b5 -> m7♭5, 7(#9) -> 7(♯9) */
export function fmtSuffix(suffix: string): string {
  return suffix.replace(/b(?=\d)/g, '♭').replace(/#/g, '♯');
}

export function fmtSymbol(root: string, suffix: string, bass?: string): string {
  return `${fmt(pcOf(root))}${fmtSuffix(suffix)}${bass ? `/${fmt(pcOf(bass))}` : ''}`;
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((t) => b.includes(t));

/** 도수 집합과 정확히 일치하는 카탈로그 코드를 찾는다. */
export function findTypeByFormula(tokens: string[]): ChordType | undefined {
  return CHORD_TYPES.find((t) => sameSet(t.formula, tokens));
}

const CORE_NUMBERS = new Set([1, 2, 3, 4, 5, 6, 7]);

/**
 * 도수 조합에 이름을 붙인다.
 * 카탈로그에 있으면 그대로, 없으면 기본 화음 + 텐션 표기(C7(b9,#11), C(add9,#11))로 만든다.
 */
export function resolveFormula(tokens: string[]): ResolvedChordType {
  const sorted = sortTokens(tokens);
  const found = findTypeByFormula(sorted);
  if (found) return found;
  const core = sorted.filter((t) => CORE_NUMBERS.has(tokenNumber(t)));
  const tensions = sorted.filter((t) => !CORE_NUMBERS.has(tokenNumber(t)));
  const coreType = findTypeByFormula(core);
  const hasSeventh = core.some((t) => tokenNumber(t) === 7);
  let suffix: string;
  let category: ChordCategory = 'altered';
  if (coreType) {
    if (tensions.length === 0) suffix = coreType.suffix;
    else if (hasSeventh || coreType.id === '6' || coreType.id === 'm6')
      suffix = `${coreType.suffix}(${tensions.join(',')})`;
    else suffix = `${coreType.suffix}(add${tensions.join(',add')})`;
    if (tensions.length === 0) category = coreType.category;
  } else {
    suffix = `(${sorted.filter((t) => t !== '1').join(',')})`;
    category = 'altered';
  }
  return {
    id: `custom:${sorted.join('-')}`,
    suffix,
    aliases: [],
    nameEn: 'Custom chord',
    nameKo: '사용자 조합 화음',
    category,
    formula: sorted,
    summary: coreType
      ? `${coreType.nameKo}에 ${tensions.map(fmtToken).join(', ')} 을(를) 더한 조합입니다. 카탈로그에 따로 정리된 이름은 없지만 표기 규칙에 따라 이름을 붙였습니다.`
      : '카탈로그에 없는 도수 조합입니다. 표기 규칙에 따라 구성음을 나열했습니다.',
    usage: '',
    related: coreType ? [coreType.id] : [],
    level: 3,
    synthetic: true,
  };
}

export function buildChord(root: string, type: ChordType | string, octave = 4): Chord {
  const t: ResolvedChordType =
    typeof type === 'string' ? (CHORD_TYPES.find((c) => c.id === type) ?? resolveFormula(type.split('-'))) : type;
  const rootPc = pcOf(root);
  const rootPitch = `${rootPc}${octave}`;
  const tones: ChordTone[] = sortTokens(t.formula).map((token) => {
    const interval = tokenToInterval(token);
    const pitch = Note.transpose(rootPitch, interval);
    const info = ROLE_TEXT[token] ?? { name: fmtToken(token), text: '' };
    return {
      token,
      interval,
      pc: pcOf(pitch),
      pitch,
      midi: midiOf(pitch),
      semitones: tokenSemitones(token),
      role: roleOf(token),
      roleName: info.name,
      roleText: info.text,
    };
  });
  return { root: rootPc, type: t, symbol: `${rootPc}${t.suffix}`, tones };
}

export function chordSymbol(chord: Chord, bass?: string): string {
  return fmtSymbol(chord.root, chord.type.suffix, bass && pcOf(bass) !== chord.root ? bass : undefined);
}

export interface StackStep {
  from: string;
  to: string;
  interval: string;
  nameKo: string;
  semitones: number;
}

/** 3도 쌓기 구조: 이론적 구성음을 아래에서부터 차례로 잰 음정 */
export function stackStructure(chord: Chord): StackStep[] {
  const steps: StackStep[] = [];
  for (let i = 1; i < chord.tones.length; i++) {
    const a = chord.tones[i - 1].pitch;
    const b = chord.tones[i].pitch;
    const ivl = Interval.distance(a, b);
    steps.push({ from: a, to: b, interval: ivl, nameKo: koreanName(ivl), semitones: midiOf(b) - midiOf(a) });
  }
  return steps;
}

export function isTertian(chord: Chord): boolean {
  return stackStructure(chord).every((s) => Math.abs(Interval.get(s.interval).num) === 3);
}

export interface ChordDiff {
  common: ChordTone[];
  added: ChordTone[];
  removed: ChordTone[];
  changed: { from: ChordTone; to: ChordTone }[];
}

/** a -> b 로 바뀔 때 구성음 변화. 같은 도수 번호에서 표기가 다르면 '변경'으로 본다. */
export function diffChords(a: Chord, b: Chord): ChordDiff {
  const common: ChordTone[] = [];
  const added: ChordTone[] = [];
  const removed: ChordTone[] = [];
  const changed: { from: ChordTone; to: ChordTone }[] = [];
  const usedA = new Set<string>();
  for (const tb of b.tones) {
    const same = a.tones.find((ta) => ta.pc === tb.pc && !usedA.has(ta.token));
    if (same) {
      common.push(tb);
      usedA.add(same.token);
      continue;
    }
    const sameDegree = a.tones.find(
      (ta) => tokenNumber(ta.token) === tokenNumber(tb.token) && !usedA.has(ta.token) && !b.tones.some((x) => x.pc === ta.pc),
    );
    if (sameDegree) {
      changed.push({ from: sameDegree, to: tb });
      usedA.add(sameDegree.token);
    } else added.push(tb);
  }
  for (const ta of a.tones) if (!usedA.has(ta.token) && !b.tones.some((x) => x.pc === ta.pc)) removed.push(ta);
  return { common, added, removed, changed };
}

/** 코드 변화의 설명문 */
export function describeDiff(a: Chord, b: Chord): string[] {
  const d = diffChords(a, b);
  const out: string[] = [];
  const sa = chordSymbol(a);
  const sb = chordSymbol(b);
  if (d.added.length === 0 && d.removed.length === 0 && d.changed.length === 0) {
    out.push(`${sa}, ${sb}: 구성음이 같습니다.`);
    return out;
  }
  for (const c of d.changed) {
    const up = c.to.semitones > c.from.semitones;
    out.push(
      `변경: ${fmtToken(c.from.token)}음 ${fmt(c.from.pc)} → ${fmtToken(c.to.token)}음 ${fmt(c.to.pc)} (반음 ${up ? '올림' : '내림'})`,
    );
  }
  for (const t of d.added) out.push(`추가: ${t.roleName.split(' (')[0]} ${fmt(t.pc)}`);
  for (const t of d.removed) out.push(`제거: ${t.roleName.split(' (')[0]} ${fmt(t.pc)}`);
  return out;
}

export const TENSION_TOKENS = ['b9', '9', '#9', '11', '#11', 'b13', '13'];

/** 텐션 켜기/끄기. 11과 #11, 13과 b13 은 함께 쓰지 않는다. */
export function toggleTension(formula: string[], token: string): string[] {
  const has = formula.includes(token);
  if (has) return formula.filter((t) => t !== token);
  let next = [...formula];
  const exclusive: Record<string, string[]> = {
    '11': ['#11'],
    '#11': ['11'],
    '13': ['b13'],
    b13: ['13'],
  };
  for (const x of exclusive[token] ?? []) next = next.filter((t) => t !== x);
  next.push(token);
  return sortTokens(next);
}

export function categoryLabel(c: ChordCategory): string {
  return CATEGORY_LABEL[c];
}
