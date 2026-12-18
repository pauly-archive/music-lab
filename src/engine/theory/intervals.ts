/**
 * 음정(Interval)
 *
 * 음정은 "도수(Interval Number)"와 "성질(Interval Quality)"로 이루어진다.
 * 반음 수가 같아도 음이름(도수)이 다르면 다른 음정이다. 예: C-F# = 증4도, C-Gb = 감5도 (둘 다 6반음)
 *
 * 내부 표기는 Tonal.js 형식 ('3M', '5P', '4A', '9m')을 사용한다.
 * 코드/음계 공식에서는 도수 토큰('1', 'b3', '#11')을 사용하며 이 파일에서 상호 변환한다.
 */
import { Interval, Note } from 'tonal';

export type Quality = 'P' | 'M' | 'm' | 'A' | 'd' | 'AA' | 'dd';

const PERFECT_CLASS = new Set([1, 4, 5]);

export function isPerfectClass(num: number): boolean {
  const simple = ((Math.abs(num) - 1) % 7) + 1;
  return PERFECT_CLASS.has(simple);
}

/** 도수 토큰('b3', '#11', '13') -> Tonal 음정 ('3m', '11A', '13M') */
export function tokenToInterval(token: string): string {
  const m = /^(bb|b|##|#)?(\d+)$/.exec(token);
  if (!m) throw new Error(`잘못된 도수 표기: ${token}`);
  const acc = m[1] ?? '';
  const num = Number(m[2]);
  if (isPerfectClass(num)) {
    const q = { '': 'P', '#': 'A', '##': 'AA', b: 'd', bb: 'dd' }[acc];
    return `${num}${q}`;
  }
  const q = { '': 'M', '#': 'A', '##': 'AA', b: 'm', bb: 'd' }[acc];
  return `${num}${q}`;
}

/** Tonal 음정 -> 도수 토큰. '3m' -> 'b3', '11A' -> '#11', '7d' -> 'bb7' */
export function intervalToToken(ivl: string): string {
  const i = Interval.get(ivl);
  if (i.empty) throw new Error(`잘못된 음정: ${ivl}`);
  const num = Math.abs(i.num);
  const q = i.q;
  if (isPerfectClass(num)) {
    const acc = { P: '', A: '#', AA: '##', d: 'b', dd: 'bb' }[q as string] ?? '';
    return `${acc}${num}`;
  }
  const acc = { M: '', m: 'b', A: '#', AA: '##', d: 'bb', dd: 'bbb' }[q as string] ?? '';
  return `${acc}${num}`;
}

export function tokenSemitones(token: string): number {
  return Interval.get(tokenToInterval(token)).semitones ?? 0;
}

export function tokenNumber(token: string): number {
  return Number(token.replace(/[#b]/g, ''));
}

/** 화면 표시용 도수: b3 -> ♭3, #11 -> ♯11 */
export function fmtToken(token: string): string {
  return token.replace(/bb/g, '𝄫').replace(/b/g, '♭').replace(/##/g, '𝄪').replace(/#/g, '♯');
}

const QUALITY_KO: Record<string, string> = {
  P: '완전',
  M: '장',
  m: '단',
  A: '증',
  d: '감',
  AA: '겹증',
  dd: '겹감',
};

const QUALITY_EN: Record<string, string> = {
  P: 'Perfect',
  M: 'Major',
  m: 'Minor',
  A: 'Augmented',
  d: 'Diminished',
  AA: 'Doubly Augmented',
  dd: 'Doubly Diminished',
};

const NUMBER_EN: Record<number, string> = {
  1: 'Unison',
  2: 'Second',
  3: 'Third',
  4: 'Fourth',
  5: 'Fifth',
  6: 'Sixth',
  7: 'Seventh',
  8: 'Octave',
  9: 'Ninth',
  10: 'Tenth',
  11: 'Eleventh',
  12: 'Twelfth',
  13: 'Thirteenth',
  14: 'Fourteenth',
  15: 'Fifteenth',
};

/** 짧은 표기: M3, P5, A4, d5, m9 */
export function shortName(ivl: string): string {
  const i = Interval.get(ivl);
  if (i.empty) return ivl;
  return `${i.q}${Math.abs(i.num)}`;
}

export function koreanName(ivl: string): string {
  const i = Interval.get(ivl);
  if (i.empty) return ivl;
  return `${QUALITY_KO[i.q] ?? i.q}${Math.abs(i.num)}도`;
}

export function englishName(ivl: string): string {
  const i = Interval.get(ivl);
  if (i.empty) return ivl;
  const n = Math.abs(i.num);
  const num = NUMBER_EN[n] ?? `${n}th`;
  if (n === 1 && i.q === 'P') return 'Perfect Unison';
  if (n === 8 && i.q === 'P') return 'Perfect Octave';
  return `${QUALITY_EN[i.q] ?? i.q} ${num}`;
}

export type Consonance = 'perfect' | 'imperfect' | 'fourth' | 'dissonant';

/**
 * 전통 화성학의 협화/불협화 분류 (음이름 기준)
 * - 완전협화: 완전1도, 완전5도, 완전8도 (와 복음정)
 * - 불완전협화: 장/단3도, 장/단6도
 * - 완전4도: 문맥에 따라 다르게 다룸 (베이스 위 4도는 전통적으로 불협화 취급)
 * - 불협화: 2도, 7도, 모든 증/감 음정
 */
export function consonanceOf(ivl: string): Consonance {
  const i = Interval.get(ivl);
  const simple = ((Math.abs(i.num) - 1) % 7) + 1;
  if (i.q === 'A' || i.q === 'd' || i.q === 'AA' || i.q === 'dd') return 'dissonant';
  if (simple === 1 || simple === 5) return 'perfect';
  if (simple === 4) return 'fourth';
  if (simple === 3 || simple === 6) return 'imperfect';
  return 'dissonant';
}

export const CONSONANCE_LABEL: Record<Consonance, string> = {
  perfect: '완전협화음정',
  imperfect: '불완전협화음정',
  fourth: '완전4도 (문맥에 따라 협화 또는 불협화)',
  dissonant: '불협화음정',
};

/** 순정률에서 흔히 쓰는 근사 주파수 비 (학습용 참고값, 다른 비율이 쓰이기도 함) */
const JUST_RATIO: Record<string, string> = {
  '1P': '1:1',
  '2m': '16:15',
  '2M': '9:8',
  '3m': '6:5',
  '3M': '5:4',
  '4P': '4:3',
  '4A': '45:32',
  '5d': '64:45',
  '5P': '3:2',
  '6m': '8:5',
  '6M': '5:3',
  '7m': '9:5',
  '7M': '15:8',
  '8P': '2:1',
};

export interface IntervalAnalysis {
  from: string;
  to: string;
  name: string;
  short: string;
  nameKo: string;
  nameEn: string;
  num: number;
  quality: string;
  semitones: number;
  direction: 'up' | 'down' | 'same';
  isCompound: boolean;
  simple: { name: string; nameKo: string; short: string };
  inversion: { name: string; nameKo: string; short: string };
  consonance: Consonance;
  ratioEqual: number;
  ratioJust?: string;
  enharmonicEquivalents: { name: string; nameKo: string }[];
}

function simpleOf(ivl: string): string {
  const i = Interval.get(ivl);
  const n = Math.abs(i.num);
  if (n <= 8) return `${n}${i.q}`;
  return Interval.simplify(`${n}${i.q}`) || `${n}${i.q}`;
}

/** 같은 반음 수를 갖는 다른 음정 이름 (예: 6반음 -> 증4도, 감5도) */
export function intervalsWithSemitones(semitones: number): string[] {
  const out: string[] = [];
  for (let num = 1; num <= 15; num++) {
    for (const q of ['dd', 'd', 'm', 'M', 'P', 'A', 'AA']) {
      const name = `${num}${q}`;
      const i = Interval.get(name);
      if (i.empty) continue;
      if (isPerfectClass(num) && (q === 'M' || q === 'm')) continue;
      if (!isPerfectClass(num) && q === 'P') continue;
      if (i.semitones === semitones) out.push(name);
    }
  }
  return out;
}

export function analyzeInterval(from: string, to: string): IntervalAnalysis {
  const fromMidi = Note.midi(from) ?? 60;
  const toMidi = Note.midi(to) ?? 60;
  const low = fromMidi <= toMidi ? from : to;
  const high = fromMidi <= toMidi ? to : from;
  const name = Interval.distance(low, high);
  const i = Interval.get(name);
  const n = Math.abs(i.num);
  const semitones = Math.abs(toMidi - fromMidi);
  const simple = simpleOf(name);
  const inv = Interval.invert(simple) || simple;
  const enh = intervalsWithSemitones(semitones)
    .filter((x) => x !== name && !x.includes('AA') && !x.includes('dd'))
    .map((x) => ({ name: x, nameKo: koreanName(x) }));
  return {
    from,
    to,
    name,
    short: shortName(name),
    nameKo: koreanName(name),
    nameEn: englishName(name),
    num: n,
    quality: i.q,
    semitones,
    direction: toMidi > fromMidi ? 'up' : toMidi < fromMidi ? 'down' : 'same',
    isCompound: n > 8,
    simple: { name: simple, nameKo: koreanName(simple), short: shortName(simple) },
    inversion: { name: inv, nameKo: koreanName(inv), short: shortName(inv) },
    consonance: consonanceOf(name),
    ratioEqual: Math.pow(2, semitones / 12),
    ratioJust: JUST_RATIO[n <= 8 ? name : ''],
    enharmonicEquivalents: enh,
  };
}

/** 음정 만들기 도구에서 선택할 수 있는 음정 목록 */
export const INTERVAL_CHOICES: string[] = [
  '1P',
  '2m',
  '2M',
  '2A',
  '3m',
  '3M',
  '4P',
  '4A',
  '5d',
  '5P',
  '5A',
  '6m',
  '6M',
  '7d',
  '7m',
  '7M',
  '8P',
  '9m',
  '9M',
  '9A',
  '10m',
  '10M',
  '11P',
  '11A',
  '12P',
  '13m',
  '13M',
  '14m',
  '14M',
  '15P',
];

export function transpose(note: string, ivl: string): string {
  return Note.transpose(note, ivl);
}

/** 음정마다 짧은 설명 (단음정 기준) */
export const INTERVAL_NOTES: Record<string, string> = {
  '1P': '같은 음입니다. 두 성부가 같은 높이를 낼 때를 말합니다.',
  '2m': '반음 하나 거리입니다. 가장 좁은 음정이며 강한 긴장감을 만듭니다.',
  '2M': '온음 하나 거리입니다. 음계에서 가장 흔한 한 걸음입니다.',
  '2A': '반음 3개 거리지만 도수는 2도입니다. 화성단음계의 6음과 7음 사이에서 나타납니다.',
  '3m': '반음 3개 거리입니다. 단화음의 성격을 결정합니다.',
  '3M': '반음 4개 거리입니다. 장화음의 성격을 결정합니다.',
  '4P': '반음 5개 거리입니다. 안정적이지만 베이스 위에서는 해결을 원하는 소리로 다루기도 합니다.',
  '4A': '반음 6개 거리입니다. 온음 3개와 같아 트라이톤이라고도 합니다. 도미넌트 7화음의 긴장을 만드는 핵심 음정입니다.',
  '5d': '반음 6개 거리입니다. 증4도와 같은 소리지만 도수가 5도입니다. 감화음과 반감7화음에 들어 있습니다.',
  '5P': '반음 7개 거리입니다. 근음을 가장 단단하게 받쳐 주는 음정입니다. 파워코드의 바탕입니다.',
  '5A': '반음 8개 거리입니다. 증3화음의 바깥 음정입니다.',
  '6m': '반음 8개 거리입니다. 증5도와 소리는 같지만 도수가 6도입니다.',
  '6M': '반음 9개 거리입니다. 6화음과 13도 텐션의 바탕입니다.',
  '7d': '반음 9개 거리입니다. 감7화음의 바깥 음정입니다. 장6도와 같은 소리입니다.',
  '7m': '반음 10개 거리입니다. 도미넌트 7화음과 단7화음에 들어 있습니다.',
  '7M': '반음 11개 거리입니다. 근음보다 반음 낮은 음입니다. 장7화음의 색채를 만듭니다.',
  '8P': '반음 12개 거리입니다. 주파수가 정확히 2배인 같은 이름의 음입니다.',
};
