/**
 * 코드 진행 분석
 *
 * 로마 숫자 표기 관습
 *  이 모듈은 팝과 재즈 분석에서 흔한 방식대로, 장조와 단조 모두 **같은 으뜸음의 장음계**를
 *  기준으로 도수를 센다. 그래서 A단조의 F 코드는 bVI, G 코드는 bVII 이다.
 *  (클래식 분석은 단조에서 VI, VII 로 쓴다. 화면에 이 차이를 안내한다.)
 */
import { Interval, Note } from 'tonal';
import { buildChord, chordSymbol, fmtSuffix, type Chord } from './chords/build';
import { parseChordSymbol } from './chords/parse';
import { intervalToToken, tokenToInterval } from './intervals';
import { chromaOf, midiOf, pcOf } from './notes';
import { buildScale, harmonicFunction } from './scales/build';

export type KeyMode = 'major' | 'minor';

const ROMANS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const MAJOR_DEGREE_TOKENS = ['1', '2', '3', '4', '5', '6', '7'];

function simplifyPc(pc: string): string {
  return /##|bb/.test(pc) ? Note.enharmonic(pc) : pc;
}

/** 으뜸음에서 도수 토큰(예: 'b6')만큼 떨어진 음 */
export function degreeRoot(tonic: string, token: string): string {
  return simplifyPc(pcOf(Note.transpose(`${pcOf(tonic)}4`, tokenToInterval(token))));
}

/** 으뜸음 기준 근음의 도수 토큰. 장음계 기준이며 예: C조의 Ab → 'b6' */
export function degreeTokenOf(tonic: string, root: string): string {
  const ivl = Interval.distance(`${pcOf(tonic)}4`, `${pcOf(root)}4`);
  const simple = Interval.simplify(ivl.startsWith('-') ? Interval.invert(ivl.slice(1)) : ivl) || '1P';
  return intervalToToken(simple === '8P' ? '1P' : simple);
}

interface RomanParts {
  acc: string;
  degree: number;
  upper: boolean;
  quality: '' | 'dim' | 'half' | 'aug';
  ext: string;
}

const ROMAN_RE = /^([b#♭♯]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)([°oø+]?)(.*)$/;

function parseRomanPart(s: string): RomanParts | null {
  const m = s.trim().match(ROMAN_RE);
  if (!m) return null;
  const [, accRaw, numeral, q, ext] = m;
  const degree = ROMANS.indexOf(numeral.toUpperCase()) + 1;
  const quality = q === '°' || q === 'o' ? 'dim' : q === 'ø' ? 'half' : q === '+' ? 'aug' : '';
  return { acc: accRaw.replace('♭', 'b').replace('♯', '#'), degree, upper: numeral === numeral.toUpperCase(), quality, ext: ext.trim() };
}

function suffixFor(p: RomanParts): string {
  const ext = p.ext;
  if (p.quality === 'half') return 'm7b5';
  if (p.quality === 'dim') return ext === '7' ? 'dim7' : 'dim';
  if (p.quality === 'aug') return ext === '7' ? '7(#5)' : 'aug';
  if (p.upper) {
    if (!ext) return '';
    return ext; // '7', 'maj7', '9', '6', 'sus4', 'add9', '7(b9)' 등은 코드 접미사와 같습니다
  }
  if (!ext) return 'm';
  if (ext === 'maj7') return 'm(maj7)';
  return `m${ext}`;
}

/**
 * 로마 숫자를 코드 기호로 바꾼다.
 * 예: ('V7/ii', 'C') → 'A7', ('bVII', 'C') → 'Bb', ('iiø7', 'A') → 'Bm7b5'
 */
export function romanToSymbol(roman: string, tonic: string): string | null {
  const [main, target] = roman.split('/');
  const p = parseRomanPart(main);
  if (!p) return null;
  let base = pcOf(tonic);
  if (target) {
    const t = parseRomanPart(target);
    if (!t) return null;
    base = degreeRoot(tonic, `${t.acc}${MAJOR_DEGREE_TOKENS[t.degree - 1]}`);
  }
  const root = degreeRoot(base, `${p.acc}${MAJOR_DEGREE_TOKENS[p.degree - 1]}`);
  return `${root}${suffixFor(p)}`;
}

export interface ChordAnalysis {
  symbol: string;
  chord: Chord;
  bass?: string;
  roman: string;
  /** T, SD, D 또는 null (조 밖의 코드 등) */
  fn: 'T' | 'SD' | 'D' | null;
  fnLabel: string;
  diatonic: boolean;
  /** 조의 음계 밖에 있는 구성음 */
  outside: string[];
  /** 분류 설명: 다이어토닉, 세컨더리 도미넌트, 차용화음 등 */
  kind: string;
}

function pcsIn(scalePcs: string[], pcs: string[]): boolean {
  const set = new Set(scalePcs.map(chromaOf));
  return pcs.every((p) => set.has(chromaOf(p)));
}

function romanOf(tonic: string, chord: Chord): string {
  const token = degreeTokenOf(tonic, chord.root);
  const num = Number(token.replace(/[#b]/g, ''));
  const acc = token.replace(/\d+/g, '').replace('b', '♭').replace('#', '♯');
  const id = chord.type.id;
  const tokens = new Set(chord.tones.map((t) => t.token));
  const minorLike = tokens.has('b3') && !tokens.has('3');
  let numeral = ROMANS[num - 1] ?? '?';
  if (minorLike) numeral = numeral.toLowerCase();
  let suffix = '';
  if (id === 'dim') suffix = '°';
  else if (id === 'dim7') suffix = '°7';
  else if (id === 'm7b5') suffix = 'ø7';
  else if (id === 'aug') suffix = '+';
  else if (id === 'maj' || id === 'm') suffix = '';
  else if (id === 'm7') suffix = '7';
  else if (id.startsWith('m') && id !== 'maj7' && !id.startsWith('maj')) suffix = chord.type.suffix.replace(/^m/, '');
  else suffix = chord.type.suffix;
  return `${acc}${numeral}${suffix}`;
}

const DOMINANT_IDS = new Set(['maj', '7', '9', '13', '7b9', '7s9', '7s11', '9s11', '7b13', '7b9b13', '13s11', '13b9', '7alt', '7sus4', '9sus4']);

/** 조 안에서 코드 하나를 분석한다. */
export function analyzeChordInKey(symbol: string, tonic: string, mode: KeyMode): ChordAnalysis | null {
  const parsed = parseChordSymbol(symbol);
  if (!parsed) return null;
  const chord = buildChord(parsed.root, parsed.type);
  const pcs = chord.tones.map((t) => t.pc);
  const scaleId = mode === 'major' ? 'major' : 'natural-minor';
  const scale = buildScale(tonic, scaleId).notes.map((n) => n.pc);
  const roman = romanOf(tonic, chord);
  const token = degreeTokenOf(tonic, chord.root);
  const base: Omit<ChordAnalysis, 'fn' | 'fnLabel' | 'diatonic' | 'kind'> = {
    symbol: chordSymbol(chord, parsed.bass),
    chord,
    bass: parsed.bass,
    roman,
    outside: pcs.filter((p) => !scale.some((s) => chromaOf(s) === chromaOf(p))),
  };

  // 조의 음계 안: 다이어토닉
  const scaleDegreeOk = mode === 'major' ? !/[#b]/.test(token) : ['1', '2', 'b3', '4', '5', 'b6', 'b7'].includes(token);
  if (pcsIn(scale, pcs) && scaleDegreeOk) {
    const f = harmonicFunction(scaleId, degreeIndexInScale(token));
    return { ...base, diatonic: true, fn: f?.fn ?? null, fnLabel: f?.label ?? '', kind: '다이어토닉' };
  }

  // 단조에서 화성단음계, 가락단음계로 생기는 코드 (V, vii° 등)
  if (mode === 'minor') {
    const hm = buildScale(tonic, 'harmonic-minor').notes.map((n) => n.pc);
    const mm = buildScale(tonic, 'melodic-minor').notes.map((n) => n.pc);
    if (pcsIn(hm, pcs) || pcsIn(mm, pcs)) {
      const f = harmonicFunction('harmonic-minor', degreeIndexInScale(token));
      return { ...base, diatonic: true, fn: f?.fn ?? null, fnLabel: f?.label ?? '', kind: pcsIn(hm, pcs) ? '다이어토닉 (화성단음계)' : '다이어토닉 (가락단음계)' };
    }
  }

  // 세컨더리 도미넌트: 메이저 또는 도미넌트 7 계열이고, 완전5도 아래 근음이 조 안의 장단 3화음
  if (DOMINANT_IDS.has(chord.type.id)) {
    const targetRoot = simplifyPc(pcOf(Note.transpose(`${chord.root}4`, '-5P')));
    const targetToken = degreeTokenOf(tonic, targetRoot);
    const targets = diatonicTargets(mode);
    const t = targets.find((x) => x.token === targetToken);
    if (t && targetToken !== '1') {
      return { ...base, roman: `V${chord.type.id === 'maj' ? '' : chord.type.suffix}/${t.roman}`, diatonic: false, fn: 'D', fnLabel: `${t.roman}(으)로 향하는 도미넌트`, kind: '세컨더리 도미넌트' };
    }
    // 트라이톤 대리: 근음이 목표보다 반음 위인 도미넌트 7
    const subTarget = simplifyPc(pcOf(Note.transpose(`${chord.root}4`, '-2m')));
    const st = targets.find((x) => x.token === degreeTokenOf(tonic, subTarget));
    if (st && chord.type.id !== 'maj') {
      return { ...base, roman: `subV7/${st.roman}`, diatonic: false, fn: 'D', fnLabel: `${st.roman}(으)로 향하는 트라이톤 대리`, kind: '트라이톤 대리' };
    }
  }

  // 차용화음: 같은 으뜸음의 다른 조(장조 ↔ 단조)의 음계 안에 있음
  const parallel = buildScale(tonic, mode === 'major' ? 'natural-minor' : 'major').notes.map((n) => n.pc);
  if (pcsIn(parallel, pcs)) {
    return { ...base, diatonic: false, fn: null, fnLabel: '', kind: mode === 'major' ? '차용화음 (같은으뜸음 단조)' : '차용화음 (같은으뜸음 장조)' };
  }
  const borrowedModes: [string, string][] = [
    ['dorian', '도리안'],
    ['phrygian', '프리지안'],
    ['lydian', '리디안'],
    ['mixolydian', '믹솔리디안'],
  ];
  for (const [id, name] of borrowedModes) {
    const sc = buildScale(tonic, id).notes.map((n) => n.pc);
    if (pcsIn(sc, pcs)) return { ...base, diatonic: false, fn: null, fnLabel: '', kind: `차용화음 (${name})` };
  }
  return { ...base, diatonic: false, fn: null, fnLabel: '', kind: '조 밖의 코드' };
}

function degreeIndexInScale(token: string): number {
  return Number(token.replace(/[#b]/g, ''));
}

/** 세컨더리 도미넌트의 목표가 될 수 있는 다이어토닉 장단 3화음 */
function diatonicTargets(mode: KeyMode): { token: string; roman: string }[] {
  if (mode === 'major')
    return [
      { token: '2', roman: 'ii' },
      { token: '3', roman: 'iii' },
      { token: '4', roman: 'IV' },
      { token: '5', roman: 'V' },
      { token: '6', roman: 'vi' },
      { token: '1', roman: 'I' },
    ];
  return [
    { token: 'b3', roman: '♭III' },
    { token: '4', roman: 'iv' },
    { token: '5', roman: 'v' },
    { token: 'b6', roman: '♭VI' },
    { token: 'b7', roman: '♭VII' },
    { token: '1', roman: 'i' },
  ];
}

/** 코드 기호를 반음 단위가 아닌 음정으로 옮긴다. 이중 임시표는 단순화한다. */
export function transposeSymbol(symbol: string, from: string, to: string): string {
  const p = parseChordSymbol(symbol);
  if (!p) return symbol;
  const ivl = Interval.distance(`${pcOf(from)}4`, `${pcOf(to)}4`);
  const move = (pc: string) => simplifyPc(pcOf(Note.transpose(`${pc}4`, ivl)));
  const bass = p.bass ? move(p.bass) : '';
  return `${move(p.root)}${p.type.suffix}${bass ? `/${bass}` : ''}`;
}

/**
 * 성부 진행을 고려한 보이싱: 이전 보이싱과의 이동 거리가 가장 작은 자리바꿈을 고른다.
 * range: 가장 낮은 음의 최소 MIDI (기본 F3)
 */
export function voiceLead(chord: Chord, prev: number[] | null, opts: { floor?: number; maxNotes?: number } = {}): number[] {
  const floor = opts.floor ?? 53;
  let pcs = chord.tones.map((t) => t.pc);
  const max = opts.maxNotes ?? 4;
  if (pcs.length > max) {
    // 5음부터 생략: 5음, 그 다음 근음 (베이스가 따로 연주한다고 가정)
    const tones = chord.tones.filter((t) => t.token !== '5');
    pcs = (tones.length > max ? tones.filter((t) => t.token !== '1') : tones).slice(0, max).map((t) => t.pc);
  }
  const candidates: number[][] = [];
  for (let inv = 0; inv < pcs.length; inv++) {
    const order = [...pcs.slice(inv), ...pcs.slice(0, inv)];
    for (const start of [floor, floor + 5]) {
      const out: number[] = [];
      let last = start - 1;
      for (const pc of order) {
        let m = midiOf(`${pc}2`);
        while (m <= last) m += 12;
        out.push(m);
        last = m;
      }
      if (out[out.length - 1] <= 84) candidates.push(out);
    }
  }
  if (!prev || !prev.length) {
    // 처음 코드는 가운데 C 근처의 기본형에 가깝게
    return candidates.sort((a, b) => Math.abs(avg(a) - 64) - Math.abs(avg(b) - 64))[0];
  }
  const cost = (c: number[]) => {
    const n = Math.max(c.length, prev.length);
    let sum = 0;
    for (let i = 0; i < n; i++) sum += Math.abs((c[Math.min(i, c.length - 1)] ?? 0) - (prev[Math.min(i, prev.length - 1)] ?? 0));
    return sum + Math.abs(avg(c) - 64) * 0.3;
  };
  return candidates.sort((a, b) => cost(a) - cost(b))[0];
}

function avg(xs: number[]) {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

/** 베이스 음 (근음 또는 슬래시 베이스)을 E2~D#3 사이에 둔다 */
export function bassMidi(chord: Chord, bass?: string): number {
  const pc = bass ?? chord.root;
  let m = midiOf(`${pcOf(pc)}2`);
  while (m < 40) m += 12;
  while (m > 51) m -= 12;
  return m;
}

export interface ProgressionPreset {
  id: string;
  name: string;
  mode: KeyMode;
  romans: string[];
  note: string;
}

export const PROGRESSION_PRESETS: ProgressionPreset[] = [
  { id: 'i-iv-v-i', name: 'I - IV - V - I', mode: 'major', romans: ['I', 'IV', 'V', 'I'], note: '가장 기본적인 T-SD-D-T 흐름입니다.' },
  { id: 'ii-v-i', name: 'ii - V - I (재즈)', mode: 'major', romans: ['ii7', 'V7', 'Imaj7', 'Imaj7'], note: '재즈의 기본 단위입니다. 근음이 완전4도씩 올라갑니다.' },
  { id: 'pop-axis', name: 'I - V - vi - IV', mode: 'major', romans: ['I', 'V', 'vi', 'IV'], note: '팝에서 매우 흔한 진행입니다.' },
  { id: 'fifties', name: 'I - vi - IV - V', mode: 'major', romans: ['I', 'vi', 'IV', 'V'], note: '1950년대 팝과 두왑에서 흔한 진행입니다.' },
  { id: 'turnaround', name: 'I - vi - ii - V', mode: 'major', romans: ['Imaj7', 'vi7', 'ii7', 'V7'], note: '곡의 끝에서 처음으로 돌아가는 턴어라운드입니다.' },
  { id: 'canon', name: 'I - V - vi - iii - IV - I - IV - V', mode: 'major', romans: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V'], note: '베이스가 순차적으로 내려가는 진행입니다. 파헬벨 카논에서 유래해 널리 쓰입니다.' },
  { id: 'blues', name: '12마디 블루스', mode: 'major', romans: ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'], note: '블루스는 I7처럼 도미넌트 7화음을 으뜸화음으로 씁니다.' },
  { id: 'secondary', name: 'I - V7/vi - vi - IV', mode: 'major', romans: ['I', 'V7/vi', 'vi', 'IV'], note: '세컨더리 도미넌트가 vi로 이끕니다.' },
  { id: 'borrowed', name: 'I - IV - iv - I', mode: 'major', romans: ['I', 'IV', 'iv', 'I'], note: '같은으뜸음 단조에서 빌린 iv로 반음씩 내려갑니다.' },
  { id: 'minor-basic', name: 'i - iv - V - i', mode: 'minor', romans: ['i', 'iv', 'V7', 'i'], note: '단조의 기본 진행입니다. V는 화성단음계에서 옵니다.' },
  { id: 'minor-rock', name: 'i - ♭VI - ♭III - ♭VII', mode: 'minor', romans: ['i', 'bVI', 'bIII', 'bVII'], note: '록과 메탈, 팝에서 흔한 단조 진행입니다.' },
  { id: 'andalusian', name: 'i - ♭VII - ♭VI - V', mode: 'minor', romans: ['i', 'bVII', 'bVI', 'V'], note: '베이스가 한 음씩 내려가는 안달루시아 종지입니다.' },
];

export function presetSymbols(preset: ProgressionPreset, tonic: string): string[] {
  return preset.romans.map((r) => romanToSymbol(r, tonic) ?? 'C');
}

/**
 * 내슈빌 넘버 표기. 으뜸음을 1로 두고 근음의 도수 숫자로 코드를 적는다.
 * 단화음은 '-' 를 붙인다. 예: C 조의 Am7 → '6-7', Bb → '♭7', G/B → '5/7'
 */
export function nashvilleOf(symbol: string, tonic: string): string {
  const p = parseChordSymbol(symbol);
  if (!p) return symbol;
  const num = (pc: string) => degreeTokenOf(tonic, pc).replace('b', '♭').replace('#', '♯');
  let suffix = p.type.suffix;
  let minor = '';
  if (/^m(?!aj)/.test(suffix)) {
    minor = '-';
    suffix = suffix.slice(1);
  }
  return `${num(p.root)}${minor}${fmtSuffix(suffix)}${p.bass ? `/${num(p.bass)}` : ''}`;
}
