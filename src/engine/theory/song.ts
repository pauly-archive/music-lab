/**
 * 곡 분석 화면용 계산
 * - 구간 재생 이벤트 (한 마디 = 4박, 마디 안의 코드는 똑같이 나눈다)
 * - 조 옮기기
 * - 곡 데이터에서 화성 문제 만들기 (seed 로 결정되는 순수 함수)
 */
import type { ScheduledEvent } from '../audio/engine';
import { Interval, Note } from 'tonal';
import { analyzeChordInKey, bassMidi, transposeSymbol, voiceLead, type KeyMode } from './progression';
import { midiOf, pcOf } from './notes';

export interface ChordSlot {
  symbol: string;
  bar: number;
  /** 마디 안에서 몇 박을 차지하는지 */
  beats: number;
}

export function flattenBars(bars: string[][]): ChordSlot[] {
  return bars.flatMap((chords, bar) => chords.map((symbol) => ({ symbol, bar, beats: 4 / chords.length })));
}

export function transposeBars(bars: string[][], from: string, to: string): string[][] {
  if (from === to) return bars;
  return bars.map((b) => b.map((s) => transposeSymbol(s, from, to)));
}

/** 조 이름 옮기기. 장화음 기호로 옮긴 뒤 근음만 쓴다 */
export function transposeKey(key: string, from: string, to: string): string {
  return transposeSymbol(key, from, to);
}

export function songEvents(slots: ChordSlot[], key: string, mode: KeyMode, bpm: number, click = false): { events: ScheduledEvent[]; length: number } {
  const beat = 60 / bpm;
  const events: ScheduledEvent[] = [];
  let t = 0;
  let prev: number[] | null = null;
  slots.forEach((slot, i) => {
    const a = analyzeChordInKey(slot.symbol, key, mode);
    const dur = slot.beats * beat;
    if (a) {
      const upper = voiceLead(a.chord, prev);
      prev = upper;
      events.push({ time: t, midis: upper, duration: dur * 0.95, instrument: 'piano', velocity: 0.7, index: i });
      events.push({ time: t, midis: [bassMidi(a.chord, a.bass)], duration: dur * 0.95, instrument: 'bass', velocity: 0.85, index: i });
    } else events.push({ time: t, midis: [], duration: 0, index: i });
    t += dur;
  });
  if (click) {
    const beats = Math.round(t / beat);
    for (let b = 0; b < beats; b++) events.push({ time: b * beat, midis: [], duration: 0.04, instrument: b % 4 === 0 ? 'click-accent' : 'click', velocity: 0.6 });
  }
  return { events, length: t };
}

/** mulberry32: seed 가 같으면 같은 수열 */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SongQuestion {
  kind: 'roman' | 'kind' | 'outside' | 'blank';
  prompt: string;
  choices: string[];
  answer: number;
  explain: string;
  /** blank 문제: 구간 번호와 가린 칸 번호 */
  section?: number;
  slot?: number;
}

interface SongLike {
  key: string;
  mode: KeyMode;
  sections: { name: string; bars: string[][]; key?: string }[];
}

const FALLBACK_ROMANS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'iv', 'V/V', 'V/vi', '♭VII'];
const KINDS = ['다이어토닉', '세컨더리 도미넌트', '차용화음 (같은으뜸음 단조)'];

function shuffle<T>(arr: T[], r: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function withChoices(correct: string, pool: string[], r: () => number, n = 4): { choices: string[]; answer: number } {
  const others = shuffle([...new Set(pool.filter((x) => x !== correct))], r).slice(0, n - 1);
  const choices = shuffle([correct, ...others], r);
  return { choices, answer: choices.indexOf(correct) };
}

export function songQuestion(song: SongLike, seed: number): SongQuestion {
  const r = rng(seed);
  const items = song.sections.flatMap((sec, si) =>
    flattenBars(sec.bars).map((slot, k) => ({ si, k, symbol: slot.symbol, key: sec.key ?? song.key, a: analyzeChordInKey(slot.symbol, sec.key ?? song.key, song.mode) })),
  );
  const valid = items.filter((x) => x.a);
  // 조 밖의 화음이 들어간 문제를 더 자주 낸다
  const pick = () => {
    const special = valid.filter((x) => !x.a!.diatonic);
    const from = special.length && r() < 0.6 ? special : valid;
    return from[Math.floor(r() * from.length)];
  };
  const kinds: SongQuestion['kind'][] = ['roman', 'kind', 'outside', 'blank'];
  const it = pick();
  const a = it.a!;
  let kind = kinds[Math.floor(r() * kinds.length)];
  if (kind === 'kind' && !KINDS.includes(a.kind)) kind = 'roman';
  const keyName = `${it.key} ${song.mode === 'major' ? '장조' : '단조'}`;

  if (kind === 'roman') {
    const pool = [...valid.filter((x) => x.key === it.key).map((x) => x.a!.roman), ...FALLBACK_ROMANS];
    const { choices, answer } = withChoices(a.roman, pool, r);
    return { kind, prompt: `${keyName}에서 ${it.symbol}의 로마 숫자는?`, choices, answer, explain: `${keyName}에서 ${it.symbol}의 로마 숫자는 ${a.roman}이고, ${a.kind}에 해당한다.` };
  }
  if (kind === 'kind') {
    const choices = KINDS;
    const idx = Math.max(0, choices.indexOf(a.kind));
    return { kind, prompt: `${keyName}에서 ${it.symbol}은 어떤 화음인가?`, choices, answer: idx, explain: `${it.symbol}은 ${a.roman} 자리의 ${a.kind}에 해당한다.${a.fnLabel ? ` 화성 기능으로는 ${a.fnLabel}에 속한다.` : ''}` };
  }
  if (kind === 'outside') {
    const correct = a.outside.length ? a.outside.join(', ') : '없음';
    const pool = [...a.chord.tones.map((t) => t.pc), '없음'];
    const { choices, answer } = withChoices(correct, pool, r);
    return {
      kind,
      prompt: `${it.symbol}의 구성음 중 ${keyName} 음계 밖에 있는 음은?`,
      choices,
      answer,
      explain: `${it.symbol}을 이루는 음은 ${a.chord.tones.map((t) => t.pc).join(', ')}이다. ${a.outside.length ? `${correct}가 조 밖의 음이다.` : '모두 조 안의 음이다.'}`,
    };
  }
  // blank: 같은 구간의 다른 코드와 곡에 나온 코드로 보기를 만든다
  const pool = [...new Set(items.map((x) => x.symbol))];
  const { choices, answer } = withChoices(it.symbol, pool, r);
  return {
    kind,
    prompt: `${song.sections[it.si].name}의 빈칸에 들어갈 코드는? 재생해서 소리로 찾아보세요.`,
    choices,
    answer,
    explain: `정답은 ${it.symbol} (${a.roman})이다.`,
    section: it.si,
    slot: it.k,
  };
}

const DEGREE: Record<number, string> = { 0: '1', 1: '♭2', 2: '2', 3: '♭3', 4: '3', 5: '4', 6: '♯4', 7: '5', 8: '♭6', 9: '6', 10: '♭7', 11: '7' };

/** 근음이 조의 으뜸음에서 몇 반음 위인지 */
function semis(root: string, key: string): number {
  return (((midiOf(`${pcOf(root)}4`) - midiOf(`${pcOf(key)}4`)) % 12) + 12) % 12;
}

/**
 * 로마 숫자 대신 쓰는 쉬운 표기. 예: "1도", "4도 단화음", "2도 장화음, 조 밖".
 * 조 안의 기본 화음은 도수만 적고, 조 안에서 원래 나오는 화음과 장단이 다르면 그 사실을 적는다.
 */
export function plainLabel(symbol: string, key: string, mode: KeyMode): string {
  const a = analyzeChordInKey(symbol, key, mode);
  if (!a) return '?';
  const deg = `${DEGREE[semis(a.chord.root, key)]}도`;
  if (a.diatonic) return deg;
  const minor = a.chord.tones.some((t) => t.token === 'b3');
  const seventh = a.chord.tones.some((t) => t.token === 'b7');
  const q = minor ? '단화음' : seventh ? '7화음' : '장화음';
  return `${deg} ${q}, 조 밖`;
}

/** 카포를 capo 프렛에 끼웠을 때 같은 소리를 내는 코드 모양 */
export function capoShape(symbol: string, capo: number): string {
  if (!capo) return symbol;
  const to = Note.transpose('C4', Interval.fromSemitones(-capo));
  return transposeSymbol(symbol, 'C', pcOf(to));
}

const OPEN_SHAPES = new Set(['C', 'D', 'E', 'G', 'A', 'Am', 'Em', 'Dm', 'C7', 'D7', 'E7', 'G7', 'A7', 'B7', 'Am7', 'Em7', 'Dm7', 'Cmaj7', 'Fmaj7', 'Dsus4', 'Asus4', 'Esus4', 'Dsus2', 'Asus2']);

/** 카포 0 ~ 7 가운데 개방현 코드 모양이 많은 순서. 같으면 낮은 프렛을 앞에 둔다. */
export function capoOptions(bars: string[][], maxCapo = 7): { capo: number; open: number; total: number }[] {
  const chords = [...new Set(bars.flat())];
  const out = [];
  for (let capo = 0; capo <= maxCapo; capo++) {
    const open = chords.filter((c) => OPEN_SHAPES.has(capoShape(c, capo))).length;
    out.push({ capo, open, total: chords.length });
  }
  return out.sort((x, y) => y.open - x.open || x.capo - y.capo);
}

/**
 * 통기타 스트로크 반주. 한 박을 8분음표 둘로 나누어 "다운, 다운 업, 업 다운 업" 패턴으로 친다.
 * 다운은 낮은 줄부터, 업은 높은 줄부터 소리가 나도록 음 순서를 바꾼다.
 */
export function strumEvents(slots: ChordSlot[], key: string, mode: KeyMode, bpm: number, click = false): { events: ScheduledEvent[]; length: number } {
  const beat = 60 / bpm;
  const eighth = beat / 2;
  // 4박 기준 8분음표 8칸 가운데 치는 칸과 방향
  const PATTERN: [number, 'D' | 'U'][] = [[0, 'D'], [2, 'D'], [3, 'U'], [5, 'U'], [6, 'D'], [7, 'U']];
  const events: ScheduledEvent[] = [];
  let t = 0;
  let prev: number[] | null = null;
  slots.forEach((slot, i) => {
    const a = analyzeChordInKey(slot.symbol, key, mode);
    const cells = Math.round(slot.beats * 2);
    if (a) {
      const upper = voiceLead(a.chord, prev, { floor: 52, maxNotes: 4 });
      prev = upper;
      const low = bassMidi(a.chord, a.bass);
      const notes = [low, ...upper.filter((m) => m > low)];
      // 코드 길이에 맞춰 패턴 앞부분만 쓴다. 2박이면 다운, 다운 업이다.
      const hits = PATTERN.filter(([c]) => c < cells);
      hits.forEach(([c, dir], h) => {
        const next = hits[h + 1]?.[0] ?? cells;
        const midis = dir === 'D' ? notes : [...notes].reverse().slice(0, 4);
        events.push({ time: t + c * eighth, midis, duration: (next - c) * eighth * 0.98, instrument: 'guitar-acoustic', velocity: dir === 'D' ? 0.8 : 0.55, index: h === 0 ? i : undefined });
      });
      if (!hits.length) events.push({ time: t, midis: [], duration: 0, index: i });
    } else events.push({ time: t, midis: [], duration: 0, index: i });
    t += slot.beats * beat;
  });
  if (click) {
    const beats = Math.round(t / beat);
    for (let b = 0; b < beats; b++) events.push({ time: b * beat, midis: [], duration: 0.04, instrument: b % 4 === 0 ? 'click-accent' : 'click', velocity: 0.6 });
  }
  return { events, length: t };
}
