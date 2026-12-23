/**
 * 악보 읽기 문제 생성기
 * 오선 위 위치는 VexFlow가 그리고, 여기서는 어떤 음을 보여 줄지와 보기를 정한다.
 * 범위는 오선 안(위아래 바로 붙은 칸 포함)과 덧줄 2개까지 두 가지다.
 * 임시표는 없음, 임시표(♯, ♭), 조표 세 가지다. 조표 문제는 조표만 보고 읽어야 하므로 음표에 임시표를 붙이지 않는다.
 */
import { Note, Scale } from 'tonal';
import { pick, shuffle, type Rng } from './quiz';

export type ReadingClef = 'treble' | 'bass';
export type ReadingRange = 'staff' | 'ledger';
export type ReadingAcc = 'none' | 'accidentals' | 'key';

/** 음자리표별 범위 [가장 낮은 음, 가장 높은 음] */
export const READING_RANGES: Record<ReadingClef, Record<ReadingRange, [string, string]>> = {
  // 높은음자리표 줄: E4 G4 B4 D5 F5. 아래 덧줄 C4, A3, 위 덧줄 A5, C6
  treble: { staff: ['D4', 'G5'], ledger: ['A3', 'C6'] },
  // 낮은음자리표 줄: G2 B2 D3 F3 A3. 아래 덧줄 E2, C2, 위 덧줄 C4, E4
  bass: { staff: ['F2', 'B3'], ledger: ['C2', 'E4'] },
};

export const CLEF_LABEL: Record<ReadingClef, string> = { treble: '높은음자리표', bass: '낮은음자리표' };
export const RANGE_LABEL: Record<ReadingRange, string> = { staff: '오선 안', ledger: '덧줄 2개까지' };
export const ACC_LABEL: Record<ReadingAcc, string> = { none: '임시표 없음', accidentals: '임시표', key: '조표' };

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;

/** 처음 배우는 단계에서 흔히 쓰는 임시표만 쓴다. E♯, B♯, C♭, F♭ 과 겹임시표는 내지 않는다 */
export const READING_ACCIDENTALS = ['C#', 'D#', 'F#', 'G#', 'A#', 'Db', 'Eb', 'Gb', 'Ab', 'Bb'];
const ALLOWED = new Set<string>([...LETTERS, ...READING_ACCIDENTALS]);

/** 조표 문제에 쓰는 장조: 올림표와 내림표 4개까지 */
export const READING_KEYS = ['G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab'];

export interface ReadingQuestion {
  clef: ReadingClef;
  range: ReadingRange;
  acc: ReadingAcc;
  /** 오선에 그릴 음 (옥타브 포함, 예: 'F#5') */
  pitch: string;
  /** 정답 음이름 (옥타브 제외, 예: 'F#') */
  answer: string;
  /** 보기. 임시표 없음은 7개 음이름, 나머지는 4개 */
  choices: string[];
  /** 조표 문제의 장조 으뜸음 */
  keySig?: string;
}

/** 범위 안의 자연음을 낮은 음부터 */
export function naturalNotesIn(from: string, to: string): string[] {
  const lo = Note.midi(from);
  const hi = Note.midi(to);
  if (lo === null || hi === null) return [];
  const out: string[] = [];
  for (let oct = 0; oct <= 8; oct++) {
    for (const l of LETTERS) {
      const m = Note.midi(`${l}${oct}`);
      if (m !== null && m >= lo && m <= hi) out.push(`${l}${oct}`);
    }
  }
  return out;
}

/** 장조의 음계에서 글자별 실제 음이름. 예: G → { F: 'F#', ... } */
export function keySpelling(tonic: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const pc of Scale.get(`${tonic} major`).notes) out[pc[0]] = pc;
  return out;
}

/** 장조 조표에 붙는 임시표 음이름. 예: D → ['F#', 'C#'] */
export function keySignatureNotes(tonic: string): string[] {
  const s = keySpelling(tonic);
  const sharps = ['F', 'C', 'G', 'D', 'A', 'E', 'B'].map((l) => s[l]).filter((pc) => pc.endsWith('#'));
  const flats = ['B', 'E', 'A', 'D', 'G', 'C', 'F'].map((l) => s[l]).filter((pc) => pc.endsWith('b'));
  return sharps.length ? sharps : flats;
}

const shiftLetter = (l: string, d: number) => LETTERS[(LETTERS.indexOf(l as (typeof LETTERS)[number]) + d + 7) % 7];

/** 4지선다 오답 후보: 같은 글자의 다른 임시표, 이명동음, 이웃 글자 */
function distractorPool(answer: string): string[] {
  const n = Note.get(answer);
  const l = n.letter;
  const acc = n.acc;
  const pool = [l, `${l}#`, `${l}b`, Note.enharmonic(answer), shiftLetter(l, 1), shiftLetter(l, -1), `${shiftLetter(l, 1)}${acc}`, `${shiftLetter(l, -1)}${acc}`];
  return [...new Set(pool)].filter((x) => x !== answer && ALLOWED.has(x));
}

export function readingChoices(rng: Rng, answer: string, acc: ReadingAcc): string[] {
  if (acc === 'none') return [...LETTERS];
  const pool = distractorPool(answer);
  const letter = Note.get(answer).letter;
  // 조표 문제에서는 조표를 잊고 읽은 자연음을 꼭 보기에 넣는다
  const must = acc === 'key' && letter !== answer ? [letter] : [];
  const rest = shuffle(
    rng,
    pool.filter((x) => !must.includes(x)),
  ).slice(0, 3 - must.length);
  return shuffle(rng, [answer, ...must, ...rest]);
}

export function readingQuestion(rng: Rng, clef: ReadingClef, range: ReadingRange, acc: ReadingAcc, avoid?: string): ReadingQuestion {
  const [from, to] = READING_RANGES[clef][range];
  const naturals = naturalNotesIn(from, to);
  // 같은 음이 연달아 나오지 않게 한 번 더 뽑는다
  let base = pick(rng, naturals);
  if (avoid && base === avoid.replace(/[#b]/, '') && naturals.length > 1) base = pick(rng, naturals.filter((x) => x !== base));
  const letter = base[0];
  const oct = base.slice(1);
  let pitchClass = letter;
  let keySig: string | undefined;
  if (acc === 'accidentals') {
    const r = rng();
    const options = [`${letter}#`, `${letter}b`].filter((x) => ALLOWED.has(x));
    if (r >= 0.4 && options.length) pitchClass = pick(rng, options);
  } else if (acc === 'key') {
    keySig = pick(rng, READING_KEYS);
    pitchClass = keySpelling(keySig)[letter];
  }
  return { clef, range, acc, pitch: `${pitchClass}${oct}`, answer: pitchClass, choices: readingChoices(rng, pitchClass, acc), keySig };
}

/** 통계 분류 이름. 예: reading:treble:staff, reading:bass:ledger:key */
export function readingCategory(q: Pick<ReadingQuestion, 'clef' | 'range' | 'acc'>): string {
  return ['reading', q.clef, q.range, ...(q.acc === 'none' ? [] : [q.acc])].join(':');
}

export function readingCategoryLabel(category: string): string | null {
  const [head, clef, range, acc] = category.split(':');
  if (head !== 'reading' || !(clef in CLEF_LABEL) || !(range in RANGE_LABEL)) return null;
  const parts = [CLEF_LABEL[clef as ReadingClef], RANGE_LABEL[range as ReadingRange]];
  if (acc && acc in ACC_LABEL) parts.push(ACC_LABEL[acc as ReadingAcc]);
  return `악보 읽기: ${parts.join(', ')}`;
}
