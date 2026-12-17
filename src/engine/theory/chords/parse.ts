/**
 * 코드 심볼 해석: 'Cmaj7', 'F#m7b5', 'Bb13(#11)', 'C/E', 'Dm7/G', 'C6/9'
 * 카탈로그 별칭으로 먼저 찾고, 없으면 Tonal.js 의 코드 사전으로 해석한 뒤 도수 공식으로 변환한다.
 */
import { Chord as TChord } from 'tonal';
import { intervalToToken } from '../intervals';
import { normalizeInput, pcOf } from '../notes';
import { CHORD_TYPES } from './catalog';
import { resolveFormula, type ResolvedChordType } from './build';

export interface ParsedChord {
  root: string;
  type: ResolvedChordType;
  bass?: string;
}

function normSuffix(s: string): string {
  return s
    .replace(/\s+/g, '')
    .replace(/[(),]/g, '')
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/Maj|MAJ/g, 'maj')
    .replace(/^min/, 'm')
    .replace(/^mi(?!n)/, 'm')
    .replace(/^-/, 'm');
}

const SUFFIX_INDEX = new Map<string, ResolvedChordType>();
for (const t of CHORD_TYPES) {
  for (const key of [t.suffix, ...t.aliases]) {
    const k = normSuffix(key);
    if (!SUFFIX_INDEX.has(k)) SUFFIX_INDEX.set(k, t);
  }
}

const ROOT_RE = /^([A-Ga-g])(𝄪|𝄫|##|bb|#|b|♯|♭)?/;
const BASS_RE = /^(.*)\/([A-Ga-g](?:##|bb|#|b|♯|♭)?)$/;

export function parseSuffix(suffix: string): ResolvedChordType | undefined {
  const k = normSuffix(suffix);
  const hit = SUFFIX_INDEX.get(k);
  if (hit) return hit;
  const tc = TChord.get(`C${suffix.replace(/♯/g, '#').replace(/♭/g, 'b')}`);
  if (!tc.empty && tc.intervals.length > 0) {
    try {
      return resolveFormula(tc.intervals.map(intervalToToken));
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function parseChordSymbol(input: string): ParsedChord | null {
  const raw = input.trim().replace(/\s+/g, '');
  if (!raw) return null;
  let body = raw;
  let bass: string | undefined;
  const bm = BASS_RE.exec(raw);
  if (bm && ROOT_RE.test(bm[2])) {
    body = bm[1];
    bass = pcOf(normalizeInput(bm[2]));
  }
  const rm = ROOT_RE.exec(body);
  if (!rm) return null;
  const root = pcOf(normalizeInput(rm[0]));
  if (!root) return null;
  const type = parseSuffix(body.slice(rm[0].length));
  if (!type) return null;
  return { root, type, bass: bass && bass !== root ? bass : undefined };
}
