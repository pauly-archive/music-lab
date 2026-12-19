/**
 * 통기타 코드 소리
 *
 * 피아노는 손가락 사이가 가까운 밀집 화음으로 치지만, 기타는 여섯 줄 위에서 손으로 잡을 수 있는 모양으로만 칠 수 있다.
 * 그래서 같은 코드라도 기타는 음이 넓게 퍼지고 같은 음이 겹치며, 개방현이 섞인다.
 * 이 파일은 표준 튜닝에서 실제로 잡는 코드 모양을 골라 그 음높이를 돌려준다.
 *
 * 1. 기타 교본에 나오는 기본 개방현 코드는 그 모양을 그대로 쓴다.
 * 2. 장3화음, 단3화음, 7화음처럼 흔한 코드는 E 모양이나 A 모양 바레 코드 가운데 낮은 프렛 쪽을 쓴다.
 * 3. 그 밖의 코드는 네 프렛 안에서 손가락 네 개(바레 하나 포함)로 잡을 수 있는 모양을 찾는다.
 * 카포를 끼우면 모양은 카포 기준 프렛으로 잡고, 소리는 카포만큼 올라간다.
 */
import { parseChordSymbol } from './chords/parse';
import { buildChord } from './chords/build';
import { chromaOf } from './notes';

/** 6번 줄부터 1번 줄까지 개방현 MIDI 번호. E2 A2 D3 G3 B3 E4 */
export const STANDARD_STRINGS = [40, 45, 50, 55, 59, 64];

/** 프렛 배열. 6번 줄부터, null 은 치지 않는 줄 */
export type Frets = (number | null)[];

const shape = (s: string): Frets => [...s].map((c) => (c === 'x' ? null : Number(c)));

/** 기본 개방현 코드 모양. 6번 줄부터 적었다 */
export const OPEN_SHAPES: Record<string, Frets> = {
  'C': shape('x32010'),
  'Cmaj7': shape('x32000'),
  'C7': shape('x32310'),
  'Cadd9': shape('x32030'),
  'C/E': shape('032010'),
  'C/G': shape('332010'),
  'D': shape('xx0232'),
  'Dm': shape('xx0231'),
  'D7': shape('xx0212'),
  'Dm7': shape('xx0211'),
  'Dmaj7': shape('xx0222'),
  'Dsus4': shape('xx0233'),
  'Dsus2': shape('xx0230'),
  'D/F#': shape('2x0232'),
  'E': shape('022100'),
  'Em': shape('022000'),
  'E7': shape('020100'),
  'Em7': shape('022030'),
  'Emaj7': shape('021100'),
  'Esus4': shape('022200'),
  'Fmaj7': shape('xx3210'),
  'G': shape('320003'),
  'G7': shape('320001'),
  'Gmaj7': shape('320002'),
  'G/B': shape('x20003'),
  'A': shape('x02220'),
  'Am': shape('x02210'),
  'A7': shape('x02020'),
  'Am7': shape('x02010'),
  'Amaj7': shape('x02120'),
  'Asus4': shape('x02230'),
  'Asus2': shape('x02200'),
  'Am/G': shape('3x2210'),
  'B7': shape('x21202'),
};

/**
 * 옮겨 잡는 바레 코드 모양. 근음을 누르는 프렛에서 몇 프렛 떨어졌는지 적었다.
 * E 모양은 6번 줄에, A 모양은 5번 줄에 근음이 있다.
 */
const n = null;
export const BARRE_FORMS: { string: 0 | 1; type: string; offsets: Frets }[] = [
  { string: 0, type: 'maj', offsets: [0, 2, 2, 1, 0, 0] },
  { string: 0, type: 'm', offsets: [0, 2, 2, 0, 0, 0] },
  { string: 0, type: '7', offsets: [0, 2, 0, 1, 0, 0] },
  { string: 0, type: 'm7', offsets: [0, 2, 0, 0, 0, 0] },
  { string: 0, type: 'maj7', offsets: [0, n, 1, 1, 0, n] },
  { string: 0, type: 'sus4', offsets: [0, 2, 2, 2, 0, 0] },
  { string: 0, type: '7sus4', offsets: [0, 2, 0, 2, 0, 0] },
  { string: 0, type: 'm7b5', offsets: [0, n, 0, 0, -1, n] },
  { string: 1, type: 'maj', offsets: [n, 0, 2, 2, 2, 0] },
  { string: 1, type: 'm', offsets: [n, 0, 2, 2, 1, 0] },
  { string: 1, type: '7', offsets: [n, 0, 2, 0, 2, 0] },
  { string: 1, type: 'm7', offsets: [n, 0, 2, 0, 1, 0] },
  { string: 1, type: 'maj7', offsets: [n, 0, 2, 1, 2, 0] },
  { string: 1, type: 'sus4', offsets: [n, 0, 2, 2, 3, 0] },
  { string: 1, type: 'sus2', offsets: [n, 0, 2, 2, 0, 0] },
  { string: 1, type: '7sus4', offsets: [n, 0, 2, 0, 3, 0] },
  { string: 1, type: 'm7b5', offsets: [n, 0, 1, 0, 1, n] },
  { string: 1, type: 'dim', offsets: [n, 0, 1, 2, 1, n] },
  { string: 1, type: 'dim7', offsets: [n, 0, 1, -1, 1, n] },
];

function barre(symbol: string): Frets | null {
  const p = parseChordSymbol(symbol);
  if (!p || p.bass) return null;
  const root = chromaOf(p.root);
  let best: { frets: Frets; fret: number } | null = null;
  for (const form of BARRE_FORMS) {
    if (form.type !== p.type.id) continue;
    let fret = (((root - STANDARD_STRINGS[form.string]) % 12) + 12) % 12;
    if (fret === 0) fret = 12;
    if (fret > 9) continue;
    if (!best || fret < best.fret) best = { frets: form.offsets.map((o) => (o === null ? null : fret + o)), fret };
  }
  return best ? best.frets : null;
}

interface Target {
  /** 코드 구성음의 반음 번호 */
  all: Set<number>;
  /** 꼭 들어가야 하는 음. 음이 다섯 개 이상이면 5음은 빼도 된다 */
  need: number[];
  bass: number;
}

function targetOf(symbol: string): Target | null {
  const p = parseChordSymbol(symbol);
  if (!p) return null;
  const chord = buildChord(p.root, p.type);
  const tones = chord.tones.map((t) => ({ token: t.token, c: chromaOf(t.pc) }));
  const bass = chromaOf(p.bass ?? p.root);
  const all = new Set([...tones.map((t) => t.c), bass]);
  let need = tones.filter((t) => !(tones.length >= 4 && t.token === '5')).map((t) => t.c);
  // 음이 다섯 개 이상이면 근음도 베이스에 맡기지 않고 꼭 넣되, 11음과 13음 같은 위쪽 음은 셋까지만 요구한다
  if (need.length > 4) need = need.slice(0, 4);
  return { all, need: [...new Set([...need, bass])], bass };
}

/** 프렛 배열이 코드 구성음만 쓰고, 맨 아래 음이 베이스이며, 필요한 음을 다 넣었는지 */
export function fitsChord(frets: Frets, symbol: string, strings = STANDARD_STRINGS): boolean {
  const t = targetOf(symbol);
  if (!t) return false;
  const played = frets.map((f, i) => (f === null ? null : (strings[i] + f) % 12));
  const sounding = played.filter((c): c is number => c !== null);
  if (!sounding.length || sounding[0] !== t.bass) return false;
  return sounding.every((c) => t.all.has(c)) && t.need.every((c) => sounding.includes(c));
}

/** 손가락 수. 가장 낮은 프렛은 바레 하나로 누른다고 본다 */
function fingers(frets: Frets): number {
  const pressed = frets.filter((f): f is number => f !== null && f > 0);
  if (!pressed.length) return 0;
  const low = Math.min(...pressed);
  const atLow = pressed.filter((f) => f === low).length;
  return pressed.length - atLow + 1;
}

/** 바레로 누르는 줄 사이에는 개방현이 올 수 없다 */
function barreOk(frets: Frets): boolean {
  const pressed = frets.filter((f): f is number => f !== null && f > 0);
  if (!pressed.length) return true;
  const low = Math.min(...pressed);
  const at = frets.flatMap((f, i) => (f === low ? [i] : []));
  if (at.length < 2) return true;
  return frets.slice(at[0], at[at.length - 1] + 1).every((f) => f !== 0);
}

function search(t: Target): Frets | null {
  let best: { frets: Frets; score: number } | null = null;
  for (let start = 1; start <= 10; start++) {
    const options = STANDARD_STRINGS.map((open) => {
      const list: (number | null)[] = [null];
      if (t.all.has(open % 12)) list.push(0);
      for (let f = start; f < start + 4; f++) if (t.all.has((open + f) % 12)) list.push(f);
      return list;
    });
    const cur: Frets = [];
    const walk = (i: number) => {
      if (i === 6) {
        const sounding = cur.map((f, k) => (f === null ? null : (STANDARD_STRINGS[k] + f) % 12));
        const first = sounding.findIndex((c) => c !== null);
        if (first < 0 || sounding[first] !== t.bass) return;
        // 치는 줄은 사이에 빈 줄 없이 붙어 있어야 한다
        const last = 5 - [...sounding].reverse().findIndex((c) => c !== null);
        if (sounding.slice(first, last + 1).some((c) => c === null)) return;
        const count = last - first + 1;
        // 파워 코드처럼 음이 둘뿐인 코드는 세 줄, 나머지는 네 줄 이상 친다
        if (count < (t.all.size <= 2 ? 3 : 4)) return;
        if (!barreOk(cur)) return;
        if (!t.need.every((c) => sounding.includes(c))) return;
        if (fingers(cur) > 4) return;
        const pressed = cur.filter((f): f is number => f !== null && f > 0);
        const opens = cur.filter((f) => f === 0).length;
        const score = (pressed.length ? Math.min(...pressed) : 0) * 2 + fingers(cur) - count * 3 - opens;
        if (!best || score < best.score) best = { frets: [...cur], score };
        return;
      }
      for (const f of options[i]) {
        cur.push(f);
        walk(i + 1);
        cur.pop();
      }
    };
    walk(0);
  }
  return best ? (best as { frets: Frets }).frets : null;
}

const cache = new Map<string, Frets | null>();

/** 코드 모양 이름으로 프렛 배열을 찾는다. 카포를 끼웠다면 카포 기준 모양 이름을 넘긴다 */
export function guitarFrets(shapeSymbol: string): Frets | null {
  if (cache.has(shapeSymbol)) return cache.get(shapeSymbol)!;
  const t = targetOf(shapeSymbol);
  let out: Frets | null = null;
  if (t) {
    const open = Object.entries(OPEN_SHAPES).find(([name]) => {
      const o = targetOf(name);
      return o && o.bass === t.bass && o.all.size === t.all.size && [...o.all].every((c) => t.all.has(c));
    });
    out = open ? open[1] : (barre(shapeSymbol) ?? search(t));
  }
  cache.set(shapeSymbol, out);
  return out;
}

/** 기타로 친 코드의 음높이. 낮은 줄부터 올라간다 */
export function guitarVoicing(shapeSymbol: string, capo = 0): number[] | null {
  const frets = guitarFrets(shapeSymbol);
  if (!frets) return null;
  return frets.flatMap((f, i) => (f === null ? [] : [STANDARD_STRINGS[i] + capo + f]));
}
