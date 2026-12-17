/**
 * 코드 역검색: 음 집합 -> 가능한 코드 이름 후보
 *
 * 같은 음 집합이라도 어떤 음을 근음으로 보느냐에 따라 여러 이름이 가능하다.
 * (예: A, C, E, G = Am7 또는 C6/A)
 * 베이스 음, 조성, 앞뒤 코드 진행 같은 문맥이 있어야 하나의 해석으로 좁혀진다.
 */
import { chromaOf, fmt, pcOf } from '../notes';
import { fmtToken, tokenSemitones } from '../intervals';
import { CHORD_TYPES, type ChordType } from './catalog';
import { buildChord, chordSymbol, type Chord } from './build';

export interface ChordCandidate {
  chord: Chord;
  symbol: string;
  root: string;
  bass?: string;
  exact: boolean;
  omitted: string[];
  score: number;
  notes: string[];
}

function typeChromas(t: ChordType): Set<number> {
  return new Set(t.formula.map((tok) => ((tokenSemitones(tok) % 12) + 12) % 12));
}

function allowedOmissions(t: ChordType): Set<string> {
  const s = new Set<string>(['5', ...(t.practical?.omit ?? [])]);
  if (t.formula.includes('13') || t.formula.includes('b13')) {
    s.add('9');
    s.add('11');
  }
  return s;
}

export interface FinderInput {
  /** 음이름 (옥타브 유무 상관 없음). 표기는 근음 이름에 그대로 사용 */
  notes: string[];
  /** 가장 낮은 음 (베이스). 없으면 순서 첫 음으로 보지 않는다 */
  bass?: string;
}

export function findChords({ notes, bass }: FinderInput, limit = 10): ChordCandidate[] {
  const pcs: string[] = [];
  const seen = new Set<number>();
  for (const n of notes) {
    const p = pcOf(n);
    const c = chromaOf(p);
    if (!p || seen.has(c)) continue;
    seen.add(c);
    pcs.push(p);
  }
  if (pcs.length < 2) return [];
  const bassPc = bass ? pcOf(bass) : undefined;
  const out: ChordCandidate[] = [];

  for (const root of pcs) {
    const rc = chromaOf(root);
    const input = new Set(pcs.map((p) => (chromaOf(p) - rc + 12) % 12));
    for (const t of CHORD_TYPES) {
      const tc = typeChromas(t);
      let ok = true;
      for (const x of input) if (!tc.has(x)) ok = false;
      if (!ok) continue;
      const missing = t.formula.filter((tok) => !input.has(((tokenSemitones(tok) % 12) + 12) % 12));
      if (missing.includes('1')) continue;
      const allowed = allowedOmissions(t);
      if (!missing.every((m) => allowed.has(m))) continue;
      if (t.id === '7alt' && missing.length > 0) continue;
      const exact = missing.length === 0;
      const chord = buildChord(root, t);
      const isRootBass = !bassPc || chromaOf(bassPc) === rc;
      let score = exact ? 100 : 88 - missing.length * 8;
      if (bassPc) score += isRootBass ? 8 : 0;
      score -= t.formula.length * 0.4 + t.level;
      const slashBass = bassPc && !isRootBass ? bassPc : undefined;
      out.push({
        chord,
        symbol: chordSymbol(chord, slashBass),
        root,
        bass: slashBass,
        exact,
        omitted: missing,
        score,
        notes: chord.tones.map((x) => x.pc),
      });
    }
  }
  const dedup = new Map<string, ChordCandidate>();
  for (const c of out.sort((a, b) => b.score - a.score)) if (!dedup.has(c.symbol)) dedup.set(c.symbol, c);
  return [...dedup.values()].slice(0, limit);
}

export function explainCandidate(c: ChordCandidate): string {
  const parts: string[] = [];
  if (c.exact) parts.push('입력한 음과 구성음이 정확히 일치합니다.');
  else
    parts.push(
      `${c.omitted.map((t) => `${fmtToken(t)}음`).join(', ')} 이 생략된 형태로 볼 수 있습니다. 실제 연주에서 흔히 빼는 음입니다.`,
    );
  if (c.bass) parts.push(`베이스가 근음이 아닌 ${fmt(c.bass)} 이므로 슬래시 코드(전위형)로 읽습니다.`);
  return parts.join(' ');
}
