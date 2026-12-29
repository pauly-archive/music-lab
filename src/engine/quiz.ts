/**
 * 이론 퀴즈와 청음 문제 생성기
 * 모든 문제는 이론 엔진으로 계산하므로 정답이 항상 엔진의 계산과 일치한다.
 * rng 를 주입할 수 있어 테스트에서 결과를 고정할 수 있다.
 */
import { Note } from 'tonal';
import { buildChord, chordSymbol } from './theory/chords/build';
import { CHORD_TYPE_MAP } from './theory/chords/catalog';
import { fmtToken, koreanName } from './theory/intervals';
import { CIRCLE_OF_FIFTHS, keySignatureOf } from './theory/keys';
import { fmt, koreanKeyName, midiOf, pcOf } from './theory/notes';
import { ascending, buildScale, diatonicChords } from './theory/scales/build';
import { SCALE_TYPE_MAP } from './theory/scales/catalog';
import { analyzeChordInKey, bassMidi, romanToSymbol, voiceLead } from './theory/progression';

export type Rng = () => number;

export interface Question {
  category: string;
  prompt: string;
  choices: string[];
  answer: number;
  explain: string;
  /** 문제와 함께 들려줄 음 (선택) */
  notes?: string[];
  link?: string;
}

export const pick = <T>(rng: Rng, xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)];

export function shuffle<T>(rng: Rng, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 정답과 오답 후보에서 중복 없이 보기를 만든다 */
function choicesOf(rng: Rng, correct: string, wrong: string[], n = 4): { choices: string[]; answer: number } {
  const uniq = [...new Set(wrong.filter((w) => w !== correct))];
  const picked = shuffle(rng, uniq).slice(0, n - 1);
  const choices = shuffle(rng, [correct, ...picked]);
  return { choices, answer: choices.indexOf(correct) };
}

const ROOTS = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'Bb', 'Eb', 'Ab', 'Db', 'F#'];
const QUIZ_CHORDS = ['maj', 'm', 'dim', 'aug', 'maj7', '7', 'm7', 'm7b5', 'dim7', 'sus4'];
const QUIZ_INTERVALS = ['2m', '2M', '3m', '3M', '4P', '4A', '5d', '5P', '6m', '6M', '7m', '7M', '8P'];

function tonesText(root: string, typeId: string): string {
  return buildChord(root, CHORD_TYPE_MAP[typeId])
    .tones.map((t) => fmt(t.pc))
    .join(' ');
}

export function chordTonesQuestion(rng: Rng): Question {
  const root = pick(rng, ROOTS);
  const id = pick(rng, QUIZ_CHORDS);
  const chord = buildChord(root, CHORD_TYPE_MAP[id]);
  const sym = fmt(chordSymbol(chord));
  const correct = tonesText(root, id);
  const size = chord.tones.length;
  const others = QUIZ_CHORDS.filter((x) => x !== id && buildChord(root, CHORD_TYPE_MAP[x]).tones.length === size).map((x) => tonesText(root, x));
  // 이명동음 철자 실수를 오답으로 넣는다 (예: D F♯ A 대신 D G♭ A)
  const enh = chord.tones.map((t, i) => (i === 1 ? fmt(Note.enharmonic(t.pc)) : fmt(t.pc))).join(' ');
  const { choices, answer } = choicesOf(rng, correct, [...others, enh]);
  return {
    category: 'quiz:chord-tones',
    prompt: `${sym}의 구성음은?`,
    choices,
    answer,
    explain: `${sym}의 공식은 ${CHORD_TYPE_MAP[id].formula.map(fmtToken).join(' ')}이고, 철자는 도수에 맞춰 씁니다.`,
    notes: chord.tones.map((t) => t.pitch),
    link: `/explore/chords?c=${encodeURIComponent(`${root}${CHORD_TYPE_MAP[id].suffix}`)}`,
  };
}

export function chordNameQuestion(rng: Rng): Question {
  const root = pick(rng, ROOTS);
  const id = pick(rng, QUIZ_CHORDS);
  const chord = buildChord(root, CHORD_TYPE_MAP[id]);
  const correct = fmt(chordSymbol(chord));
  const wrong = QUIZ_CHORDS.filter((x) => x !== id).map((x) => fmt(chordSymbol(buildChord(root, CHORD_TYPE_MAP[x]))));
  const { choices, answer } = choicesOf(rng, correct, wrong);
  return {
    category: 'quiz:chord-name',
    prompt: `${chord.tones.map((t) => fmt(t.pc)).join(' ')} 로 된 코드는?`,
    choices,
    answer,
    explain: `${correct}: ${CHORD_TYPE_MAP[id].nameKo} (${CHORD_TYPE_MAP[id].formula.map(fmtToken).join(' ')})`,
    notes: chord.tones.map((t) => t.pitch),
  };
}

export function intervalNameQuestion(rng: Rng): Question {
  const from = `${pick(rng, ROOTS)}4`;
  const ivl = pick(rng, QUIZ_INTERVALS);
  const to = Note.transpose(from, ivl);
  const correct = koreanName(ivl);
  const wrong = QUIZ_INTERVALS.filter((x) => x !== ivl).map(koreanName);
  const { choices, answer } = choicesOf(rng, correct, wrong);
  return {
    category: 'quiz:interval',
    prompt: `${fmt(pcOf(from))}에서 위로 ${fmt(pcOf(to))}까지의 음정은?`,
    choices,
    answer,
    explain: `글자 수로 도수를, 반음 수로 성질을 정합니다. ${fmt(pcOf(from))}에서 ${fmt(pcOf(to))}까지는 ${correct}입니다.`,
    notes: [from, to],
    link: `/explore/intervals?a=${encodeURIComponent(from)}&b=${encodeURIComponent(to)}`,
  };
}

export function keySignatureQuestion(rng: Rng): Question {
  const k = pick(rng, CIRCLE_OF_FIFTHS);
  const sig = keySignatureOf(k.major, 'major');
  const correct = koreanKeyName(k.major, 'major');
  const wrong = CIRCLE_OF_FIFTHS.filter((x) => x.major !== k.major).map((x) => koreanKeyName(x.major, 'major'));
  const { choices, answer } = choicesOf(rng, correct, wrong);
  return {
    category: 'quiz:key-signature',
    prompt: sig.alteration === 0 ? '조표가 없는 장조는?' : `조표가 ${sig.label}(${sig.accidentals.map(fmt).join(', ')})인 장조는?`,
    choices,
    answer,
    explain: `${correct}의 나란한 단조는 ${koreanKeyName(k.minor, 'minor')}입니다.`,
    link: '/explore/circle-of-fifths',
  };
}

export function diatonicQuestion(rng: Rng): Question {
  const tonic = pick(rng, ['C', 'G', 'D', 'A', 'F', 'Bb', 'Eb', 'E']);
  const chords = diatonicChords(buildScale(tonic, 'major'), 3);
  const c = pick(rng, chords);
  const correct = fmt(chordSymbol(c.chord));
  const { choices, answer } = choicesOf(
    rng,
    correct,
    chords.filter((x) => x !== c).map((x) => fmt(chordSymbol(x.chord))),
  );
  return {
    category: 'quiz:diatonic',
    prompt: `${koreanKeyName(tonic, 'major')}의 ${c.roman} 코드는?`,
    choices,
    answer,
    explain: `${koreanKeyName(tonic, 'major')}의 ${c.degree}번째 음 ${fmt(c.chord.root)} 위에 조 안의 음으로 3도를 쌓습니다.`,
    notes: c.chord.tones.map((t) => t.pitch),
  };
}

export const THEORY_GENERATORS = {
  'chord-tones': { label: '코드 구성음', make: chordTonesQuestion },
  'chord-name': { label: '코드 이름', make: chordNameQuestion },
  interval: { label: '음정 이름', make: intervalNameQuestion },
  'key-signature': { label: '조표', make: keySignatureQuestion },
  diatonic: { label: '다이어토닉 코드', make: diatonicQuestion },
} as const;

export type TheoryKind = keyof typeof THEORY_GENERATORS;

// 청음

export interface EarQuestion {
  category: string;
  /** 재생할 음. together 이면 동시에, 아니면 차례로 */
  notes: string[];
  together: boolean;
  choices: { id: string; label: string }[];
  answer: string;
  reveal: string;
  /** 코드 진행 문제: 코드마다 기호와 함께 울릴 음 (베이스 포함 MIDI) */
  chords?: { symbol: string; midis: number[] }[];
}

export const EAR_INTERVAL_SETS: Record<string, { label: string; items: string[] }> = {
  basic: { label: '기본 (3도, 5도, 옥타브)', items: ['3m', '3M', '4P', '5P', '8P'] },
  steps: { label: '2도와 3도', items: ['2m', '2M', '3m', '3M'] },
  all: { label: '옥타브 안 전체', items: ['2m', '2M', '3m', '3M', '4P', '4A', '5P', '6m', '6M', '7m', '7M', '8P'] },
};

export function earIntervalQuestion(rng: Rng, setId: string, direction: 'up' | 'down' | 'together'): EarQuestion {
  const items = EAR_INTERVAL_SETS[setId]?.items ?? EAR_INTERVAL_SETS.basic.items;
  const ivl = pick(rng, items);
  const low = Note.fromMidi(48 + Math.floor(rng() * 18));
  const high = Note.transpose(low, ivl);
  const notes = direction === 'down' ? [high, low] : [low, high];
  return {
    category: `ear:interval:${setId}`,
    notes,
    together: direction === 'together',
    choices: items.map((i) => ({ id: i, label: koreanName(i) })),
    answer: ivl,
    reveal: `${fmt(low)} - ${fmt(high)}`,
  };
}

export const EAR_CHORD_SETS: Record<string, { label: string; items: string[] }> = {
  triads: { label: '3화음 (장, 단)', items: ['maj', 'm'] },
  triads4: { label: '3화음 4종', items: ['maj', 'm', 'aug', 'dim'] },
  sevenths: { label: '7화음', items: ['maj7', '7', 'm7', 'm7b5', 'dim7'] },
};

export function earChordQuestion(rng: Rng, setId: string, arpeggio: boolean): EarQuestion {
  const items = EAR_CHORD_SETS[setId]?.items ?? EAR_CHORD_SETS.triads.items;
  const id = pick(rng, items);
  const root = Note.fromMidi(52 + Math.floor(rng() * 10));
  const chord = buildChord(pcOf(root), CHORD_TYPE_MAP[id], Number(root.slice(-1)));
  return {
    category: `ear:chord:${setId}`,
    notes: chord.tones.map((t) => t.pitch),
    together: !arpeggio,
    choices: items.map((i) => ({ id: i, label: `${CHORD_TYPE_MAP[i].nameKo} (${CHORD_TYPE_MAP[i].suffix || 'maj'})` })),
    answer: id,
    reveal: `${fmt(chordSymbol(chord))}: ${chord.tones.map((t) => fmt(t.pc)).join(' ')}`,
  };
}

export const EAR_SCALE_SETS: Record<string, { label: string; items: string[] }> = {
  majmin: { label: '장음계와 자연단음계', items: ['major', 'natural-minor'] },
  minors: { label: '단음계 3종', items: ['natural-minor', 'harmonic-minor', 'melodic-minor'] },
  modes: { label: '선법', items: ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian'] },
};

export function earScaleQuestion(rng: Rng, setId: string): EarQuestion {
  const items = EAR_SCALE_SETS[setId]?.items ?? EAR_SCALE_SETS.majmin.items;
  const id = pick(rng, items);
  const root = pick(rng, ['C', 'D', 'E', 'F', 'G', 'A']);
  const s = buildScale(root, id);
  return {
    category: `ear:scale:${setId}`,
    notes: ascending(s),
    together: false,
    choices: items.map((i) => ({ id: i, label: SCALE_TYPE_MAP[i].nameKo })),
    answer: id,
    reveal: `${fmt(root)} ${SCALE_TYPE_MAP[id].nameKo}: ${s.notes.map((n) => fmt(n.pc)).join(' ')}`,
  };
}

export const EAR_PROGRESSION_SETS: Record<string, { label: string; items: string[] }> = {
  primary: { label: '주요 3화음 (I, IV, V)', items: ['I', 'IV', 'V'] },
  six: { label: 'vi 포함', items: ['I', 'IV', 'V', 'vi'] },
  diatonic: { label: '다이어토닉 (I부터 vi까지)', items: ['I', 'ii', 'iii', 'IV', 'V', 'vi'] },
  minor: { label: '단조와 장딸림화음', items: ['i', 'iv', 'V', 'bVI', 'bVII'] },
  seventh: { label: '장조 7화음', items: ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7'] },
  minor7: { label: '단조 7화음', items: ['i7', 'iv7', 'V7', 'bVImaj7', 'bVII7'] },
};

/** 문제에 쓰는 으뜸음. 피아노 소리가 너무 낮거나 높지 않은 조로 고른다 */
const PROGRESSION_TONICS = ['C', 'D', 'Eb', 'E', 'F', 'G', 'A', 'Bb'];
const PROGRESSION_LENGTH = 4;

/** 첫 코드는 으뜸화음으로 시작해 조를 알려 주고, 같은 코드는 연달아 나오지 않는다 */
function randomProgression(rng: Rng, items: string[]): string[] {
  const out = [items[0]];
  while (out.length < PROGRESSION_LENGTH) {
    const r = pick(rng, items);
    if (r !== out[out.length - 1]) out.push(r);
  }
  return out;
}

const hasRepeat = (xs: string[]) => xs.some((x, i) => i > 0 && x === xs[i - 1]);

/** 정답과 한두 자리만 다른 진행으로 오답 보기를 만든다 */
function progressionChoices(rng: Rng, answer: string[], items: string[]): string[][] {
  const seen = new Set([answer.join(' - ')]);
  const out = [answer];
  for (let guard = 0; out.length < 4 && guard < 500; guard++) {
    const c = [...answer];
    const changes = 1 + Math.floor(rng() * 2);
    for (let k = 0; k < changes; k++) c[1 + Math.floor(rng() * (PROGRESSION_LENGTH - 1))] = pick(rng, items);
    const id = c.join(' - ');
    if (hasRepeat(c) || seen.has(id)) continue;
    seen.add(id);
    out.push(c);
  }
  return shuffle(rng, out);
}

/** 코드 진행을 듣고 로마 숫자 진행을 고른다. */
export function earProgressionQuestion(rng: Rng, setId: string): EarQuestion {
  const items = EAR_PROGRESSION_SETS[setId]?.items ?? EAR_PROGRESSION_SETS.primary.items;
  const tonic = pick(rng, PROGRESSION_TONICS);
  const mode = items[0].startsWith('i') ? 'minor' : 'major';
  const romans = randomProgression(rng, items);
  const choices = progressionChoices(rng, romans, items).map((c) => c.join(' - '));
  let prev: number[] | null = null;
  const chords = romans.map((r) => {
    const symbol = romanToSymbol(r, tonic) ?? tonic;
    const chord = analyzeChordInKey(symbol, tonic, mode)!.chord;
    const upper = voiceLead(chord, prev, { floor: 55, maxNotes: chord.tones.length });
    prev = upper;
    return { symbol, midis: [bassMidi(chord), ...upper] };
  });
  const answer = romans.join(' - ');
  return {
    category: `ear:progression:${setId}`,
    notes: [],
    together: false,
    choices: choices.map((c) => ({ id: c, label: c })),
    answer,
    reveal: `${koreanKeyName(tonic, mode)}(${fmt(tonic)}): ${chords.map((c) => fmt(c.symbol)).join(' - ')}`,
    chords,
  };
}

/** 정답 확인용: 음이 실제로 그 음정인지 */
export function semitonesBetween(a: string, b: string): number {
  return Math.abs(midiOf(b) - midiOf(a));
}
