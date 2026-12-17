/**
 * 타브 악보 (TAB)
 *
 * 타브는 오선보 대신 '몇 번 줄의 몇 번 프렛'을 적는 기타 악보다. 위쪽 줄이 가장 높은 줄(1번 줄)이다.
 * 여기서는 연습용 프레이즈를 데이터로 표현하고, 텍스트 타브와 재생 이벤트를 만든다.
 * 음높이 계산은 기타 지판 엔진(guitar.ts)과 같은 방식(개방현 + 프렛 수)을 쓴다.
 */
import type { ScheduledEvent } from '../audio/engine';
import { midiOf } from './notes';
import type { Tuning } from './guitar';

/** 줄 번호 s 는 0 = 가장 낮은 줄 */
export interface TabNote {
  s: number;
  f: number;
}

export type TabMark = 'h' | 'p' | '/' | '\\' | 'b' | '~' | 't' | 'w' | 'NH' | 'PH' | 'AH';

export interface TabStep {
  /** 동시에 치는 음들 (빈 배열이면 쉼) */
  notes: TabNote[];
  /** 길이: 16분음표 단위 */
  len: number;
  pm?: boolean;
  /**
   * 기호: h 해머온, p 풀오프, / 슬라이드 업, \ 슬라이드 다운, b 벤딩(목표음 표시), ~ 비브라토,
   * t 태핑, w 웜미 바, NH 내추럴 하모닉스, PH 피치 하모닉스, AH 인공 하모닉스
   */
  mark?: TabMark;
  accent?: boolean;
  /** 피킹 방향 */
  pick?: 'D' | 'U';
}

export interface TabPhrase {
  title: string;
  /** TUNING_MAP id */
  tuning: string;
  bpm: number;
  steps: TabStep[];
  note?: string;
}

export const TAB_MARK_LABEL: Record<TabMark, string> = {
  h: '해머온',
  p: '풀오프',
  '/': '슬라이드 업',
  '\\': '슬라이드 다운',
  b: '벤딩 (숫자는 목표음 프렛)',
  '~': '비브라토',
  t: '오른손 태핑',
  w: '웜미 바 (숫자는 바로 바꾼 음높이의 프렛 위치)',
  NH: '내추럴 하모닉스',
  PH: '피치 하모닉스',
  AH: '인공 하모닉스',
};

/**
 * 하모닉스 음높이
 * - 내추럴: 줄의 1/2(12프렛) = 옥타브 위, 1/3(7프렛) = 옥타브 + 완전5도, 1/4(5프렛) = 2옥타브
 * - 인공: 누른 음의 12프렛 위를 건드려 옥타브 위 소리
 * - 피치: 피크와 엄지로 배음을 끌어내며 위치에 따라 다르다. 여기서는 옥타브 + 완전5도로 근사한다
 */
const NATURAL_HARMONIC: Record<number, number> = { 12: 12, 7: 19, 19: 19, 5: 24, 24: 24, 4: 28, 9: 28, 16: 28 };

export function stepMidi(tuning: Tuning, note: TabNote, mark?: TabMark): number {
  const open = midiOf(tuning.strings[note.s]);
  if (mark === 'NH') return open + (NATURAL_HARMONIC[note.f] ?? note.f);
  if (mark === 'AH') return open + note.f + 12;
  if (mark === 'PH') return open + note.f + 19;
  return open + note.f;
}

export function phraseLength(p: TabPhrase): number {
  return p.steps.reduce((sum, s) => sum + s.len, 0);
}

/**
 * 텍스트 타브. 위쪽이 1번 줄(가장 높은 줄).
 * 한 칸은 16분음표 하나 너비, 마디(16칸)마다 세로줄을 넣는다.
 */
export function renderTab(p: TabPhrase, tuning: Tuning): string[] {
  const n = tuning.strings.length;
  const rows: string[][] = Array.from({ length: n }, () => []);
  const top: string[] = [];
  let pos = 0;
  const cellW = 3;
  for (const st of p.steps) {
    const mark = st.mark ?? '';
    for (let s = 0; s < n; s++) {
      const hit = st.notes.find((x) => x.s === s);
      let txt = '';
      if (hit) {
        const f = String(hit.f);
        txt = mark === 'NH' ? `<${f}>` : mark === 'AH' ? `[${f}]` : mark === 'PH' ? `${f}*` : mark === '~' ? `${f}~` : `${mark}${f}`;
      }
      const width = Math.max(cellW, txt.length + 1) + (st.len - 1) * 2;
      rows[s].push(txt.padEnd(width, '-'));
    }
    const width = rows[0][rows[0].length - 1].length;
    const label = (st.pm ? 'PM' : '') + (st.pick ?? '') + (st.accent ? '>' : '');
    top.push(label.padEnd(width, ' '));
    pos += st.len;
    if (pos % 16 === 0) {
      for (let s = 0; s < n; s++) rows[s].push('|');
      top.push(' ');
    }
  }
  const names = tuning.strings.map((x) => x.replace(/\d+$/, ''));
  const pad = Math.max(...names.map((x) => x.length));
  const lines = [' '.repeat(pad + 1) + top.join('')];
  for (let i = n - 1; i >= 0; i--) lines.push(`${names[i].padEnd(pad)}|${rows[i].join('')}`);
  return lines;
}

/**
 * 재생 이벤트. index 는 step 번호.
 * 팜 뮤트는 짧고 어두운 소리(guitar-mute), 나머지는 디스토션 기타 합성음으로 재생한다.
 */
export function tabEvents(p: TabPhrase, tuning: Tuning, bpm = p.bpm): { events: ScheduledEvent[]; length: number } {
  const sixteenth = 60 / bpm / 4;
  const events: ScheduledEvent[] = [];
  let t = 0;
  p.steps.forEach((st, i) => {
    if (st.notes.length) {
      const legatoMark = st.mark === 'h' || st.mark === 'p' || st.mark === '/' || st.mark === '\\' || st.mark === 'b' || st.mark === 'w';
      events.push({
        time: t,
        midis: st.notes.map((x) => stepMidi(tuning, x, st.mark)),
        duration: st.pm ? Math.min(0.18, st.len * sixteenth) : st.len * sixteenth * 0.95,
        instrument: st.pm ? 'guitar-mute' : 'guitar',
        velocity: (st.accent ? 1 : 0.8) * (legatoMark ? 0.75 : 1),
        index: i,
      });
    } else {
      events.push({ time: t, midis: [], duration: 0, index: i });
    }
    t += st.len * sixteenth;
  });
  return { events, length: t };
}

/** 각 step 이 연주하는 위치 (지판 하이라이트용) */
export function stepPositions(st: TabStep | undefined): TabNote[] {
  return st?.notes ?? [];
}
