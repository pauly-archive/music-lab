/**
 * 연습 기록 자료 모양과 계산
 *
 * 문제를 풀 때마다 기기 시간대의 날짜와 영역별로 맞힌 수, 푼 수, 걸린 초를 하루 단위로 더합니다.
 * 메트로놈은 정지할 때마다 한 번의 연습을 남깁니다. 날짜별 기록과 메트로놈 기록 모두 최근 365일만 둡니다.
 * 저장과 동기화는 src/store/practice.ts 가 맡고 여기에는 순수 함수만 둡니다.
 */

export const AREAS = ['ear', 'quiz', 'rhythm', 'reading', 'lesson', 'song', 'metronome', 'other'] as const;
export type Area = (typeof AREAS)[number];
export const AREA_LABEL: Record<Area, string> = {
  ear: '청음',
  quiz: '이론 퀴즈',
  rhythm: '리듬',
  reading: '악보 읽기',
  lesson: '레슨 문제',
  song: '곡 분석 퀴즈',
  metronome: '메트로놈',
  other: '그 밖의 문제',
};

export interface DayArea {
  correct: number;
  total: number;
  seconds: number;
}
export type Day = Partial<Record<Area, DayArea>>;
export interface MetronomeSession {
  id: string;
  startedAt: number;
  seconds: number;
  bpm: number;
  beats: number;
  unit: number;
}
export interface PracticeData {
  days: Record<string, Day>;
  metronome: MetronomeSession[];
}

export const EMPTY_PRACTICE: PracticeData = { days: {}, metronome: [] };
export const KEEP_DAYS = 365;
/** 한 문제에 세는 가장 긴 시간(초). 자리를 비운 시간을 연습으로 세지 않으려는 값입니다 */
export const MAX_ANSWER_SECONDS = 120;
export const MIN_METRONOME_SECONDS = 10;
export const MAX_METRONOME_SESSIONS = 500;

export function areaOf(category: string): Area {
  const head = category.split(':')[0];
  if (head === 'ear' || head === 'quiz' || head === 'reading' || head === 'lesson' || head === 'song') return head;
  if (head === 'rhythm' || head.startsWith('rhythm-')) return 'rhythm';
  return 'other';
}

const pad = (n: number) => String(n).padStart(2, '0');
/** 기기 시간대의 날짜. 2026-12-25 처럼 씁니다 */
export function dayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
/** 오늘에서 n일 전의 날짜. 여름 시간이 있어도 날짜 단위로 셉니다 */
export function dayBefore(now: number, n: number): string {
  const d = new Date(now);
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12).getTime());
}
/** 오늘을 끝으로 n일의 날짜를 오래된 것부터 */
export function lastDays(now: number, n: number): string[] {
  return Array.from({ length: n }, (_, i) => dayBefore(now, n - 1 - i));
}
const dayStart = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
};

/** 최근 365일보다 오래된 날짜와 메트로놈 기록을 버리고 메트로놈 기록 수를 줄입니다 */
export function prune(data: PracticeData, now: number): PracticeData {
  const first = dayBefore(now, KEEP_DAYS - 1);
  const days: Record<string, Day> = {};
  for (const [k, v] of Object.entries(data.days)) if (k >= first) days[k] = v;
  const since = dayStart(first);
  const metronome = data.metronome
    .filter((s) => s.startedAt >= since)
    .sort((a, b) => a.startedAt - b.startedAt)
    .slice(-MAX_METRONOME_SESSIONS);
  return { days, metronome };
}

export function addAnswer(data: PracticeData, category: string, correct: boolean, seconds: number, now: number): PracticeData {
  const key = dayKey(now);
  const area = areaOf(category);
  const day = data.days[key] ?? {};
  const prev = day[area] ?? { correct: 0, total: 0, seconds: 0 };
  const sec = Math.max(0, Math.min(MAX_ANSWER_SECONDS, Math.round(seconds)));
  const next = { correct: prev.correct + (correct ? 1 : 0), total: prev.total + 1, seconds: prev.seconds + sec };
  return prune({ ...data, days: { ...data.days, [key]: { ...day, [area]: next } } }, now);
}

/** 10초 미만은 버립니다 */
export function addSession(data: PracticeData, session: Omit<MetronomeSession, 'id'>, now: number, id = `${now.toString(36)}-${session.startedAt.toString(36)}`): PracticeData {
  const seconds = Math.round(session.seconds);
  if (!(seconds >= MIN_METRONOME_SECONDS)) return data;
  return prune({ ...data, metronome: [...data.metronome, { ...session, seconds, id }] }, now);
}

// ---------- 값 검사와 병합 ----------

const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v: unknown, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max;
const DAY_KEY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const AREA_SET = new Set<string>(AREAS);
const UNITS = new Set([1, 2, 4, 8, 16]);

function parseDayArea(v: unknown): DayArea | null {
  if (!obj(v) || !count(v.total, 1_000_000) || !count(v.correct, 1_000_000) || !count(v.seconds, 100_000_000)) return null;
  return v.correct <= v.total ? { correct: v.correct, total: v.total, seconds: v.seconds } : null;
}
function parseSession(v: unknown): MetronomeSession | null {
  if (!obj(v) || typeof v.id !== 'string' || v.id.length === 0 || v.id.length > 64) return null;
  if (typeof v.startedAt !== 'number' || !Number.isFinite(v.startedAt) || v.startedAt <= 0) return null;
  if (!count(v.seconds, 86_400) || v.seconds < MIN_METRONOME_SECONDS) return null;
  if (typeof v.bpm !== 'number' || !Number.isFinite(v.bpm) || v.bpm < 20 || v.bpm > 400) return null;
  if (!count(v.beats, 32) || v.beats < 1 || typeof v.unit !== 'number' || !UNITS.has(v.unit)) return null;
  return { id: v.id, startedAt: v.startedAt, seconds: v.seconds, bpm: v.bpm, beats: v.beats, unit: v.unit };
}

/** 저장된 값을 검사합니다. 겉모양이 틀리면 null 이고, 안쪽의 틀린 항목은 버리고 버린 수를 셉니다 */
export function parsePractice(v: unknown): { data: PracticeData; dropped: number } | null {
  if (!obj(v) || !obj(v.days) || !Array.isArray(v.metronome)) return null;
  let dropped = 0;
  const days: Record<string, Day> = {};
  for (const [key, day] of Object.entries(v.days)) {
    if (!DAY_KEY.test(key) || !obj(day)) {
      dropped++;
      continue;
    }
    const out: Day = {};
    for (const [area, value] of Object.entries(day)) {
      const parsed = AREA_SET.has(area) ? parseDayArea(value) : null;
      if (parsed) out[area as Area] = parsed;
      else dropped++;
    }
    if (Object.keys(out).length) days[key] = out;
  }
  const seen = new Set<string>();
  const metronome: MetronomeSession[] = [];
  for (const s of v.metronome) {
    const parsed = parseSession(s);
    if (parsed && !seen.has(parsed.id)) {
      seen.add(parsed.id);
      metronome.push(parsed);
    } else dropped++;
  }
  return { data: { days, metronome }, dropped };
}

/**
 * 두 기기의 연습 기록을 합칩니다. 같은 날짜와 영역은 푼 수가 많은 쪽을, 같으면 걸린 시간이 긴 쪽을 씁니다.
 * 메트로놈 기록은 id 로 합칩니다.
 */
export function mergePractice(a: PracticeData, b: PracticeData, now: number): PracticeData {
  const days: Record<string, Day> = { ...b.days };
  for (const [key, day] of Object.entries(a.days)) {
    const other = days[key] ?? {};
    const out: Day = { ...other };
    for (const area of AREAS) {
      const x = day[area];
      const y = other[area];
      if (x && (!y || x.total > y.total || (x.total === y.total && x.seconds >= y.seconds))) out[area] = x;
    }
    days[key] = out;
  }
  const ids = new Set(a.metronome.map((s) => s.id));
  return prune({ days, metronome: [...a.metronome, ...b.metronome.filter((s) => !ids.has(s.id))] }, now);
}

// ---------- 화면에 보여 줄 값 ----------

export interface DaySummary {
  day: string;
  answers: number;
  correct: number;
  answerSeconds: number;
  metronomeSeconds: number;
}

export function daySummaries(data: PracticeData, keys: string[]): DaySummary[] {
  const metro = new Map<string, number>();
  for (const s of data.metronome) {
    const k = dayKey(s.startedAt);
    metro.set(k, (metro.get(k) ?? 0) + s.seconds);
  }
  return keys.map((day) => {
    const areas = Object.values(data.days[day] ?? {});
    return {
      day,
      answers: areas.reduce((n, a) => n + a.total, 0),
      correct: areas.reduce((n, a) => n + a.correct, 0),
      answerSeconds: areas.reduce((n, a) => n + a.seconds, 0),
      metronomeSeconds: metro.get(day) ?? 0,
    };
  });
}

const practiced = (d: DaySummary) => d.answers > 0 || d.metronomeSeconds > 0;

export function rangeTotal(data: PracticeData, now: number, n: number) {
  const days = daySummaries(data, lastDays(now, n));
  return {
    answers: days.reduce((s, d) => s + d.answers, 0),
    correct: days.reduce((s, d) => s + d.correct, 0),
    seconds: days.reduce((s, d) => s + d.answerSeconds + d.metronomeSeconds, 0),
    activeDays: days.filter(practiced).length,
  };
}

/** 오늘까지 이어진 연속 연습 일수. 오늘 아직 연습하지 않았으면 어제까지 셉니다. longest 는 최근 365일 안에서 가장 긴 값입니다 */
export function streaks(data: PracticeData, now: number): { current: number; longest: number } {
  const days = daySummaries(data, lastDays(now, KEEP_DAYS)).map(practiced);
  let longest = 0;
  let run = 0;
  for (const p of days) {
    run = p ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  let end = days.length - 1;
  if (!days[end]) end--;
  let current = 0;
  while (end >= 0 && days[end]) {
    current++;
    end--;
  }
  return { current, longest };
}

export interface AreaRate {
  area: Area;
  correct: number;
  total: number;
  seconds: number;
}

/** 최근 n일 영역별 정답률. 푼 수가 많은 영역부터 */
export function areaRates(data: PracticeData, now: number, n: number): AreaRate[] {
  const sums = new Map<Area, AreaRate>();
  for (const day of lastDays(now, n)) {
    for (const [area, v] of Object.entries(data.days[day] ?? {}) as [Area, DayArea][]) {
      const r = sums.get(area) ?? { area, correct: 0, total: 0, seconds: 0 };
      r.correct += v.correct;
      r.total += v.total;
      r.seconds += v.seconds;
      sums.set(area, r);
    }
  }
  return [...sums.values()].filter((r) => r.total > 0).sort((a, b) => b.total - a.total || AREAS.indexOf(a.area) - AREAS.indexOf(b.area));
}

export interface FrequentMistake {
  category: string;
  answer: string;
  count: number;
  lastAt: number;
}

/** 오답 기록을 분류와 정답으로 묶어 자주 틀린 것부터 */
export function frequentMistakes(mistakes: { category: string; answer: string; at: number }[], since: number, limit = 10): FrequentMistake[] {
  const groups = new Map<string, FrequentMistake>();
  for (const m of mistakes) {
    if (m.at < since) continue;
    const key = JSON.stringify([m.category, m.answer]);
    const g = groups.get(key) ?? { category: m.category, answer: m.answer, count: 0, lastAt: 0 };
    g.count++;
    g.lastAt = Math.max(g.lastAt, m.at);
    groups.set(key, g);
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || b.lastAt - a.lastAt).slice(0, limit);
}

/** 그 날짜가 시작하는 시각 */
export const startOfDay = dayStart;

/** 30 -> "30초", 90 -> "2분", 3900 -> "1시간 5분" */
export function formatDuration(seconds: number): string {
  if (seconds <= 0) return '0분';
  if (seconds < 60) return `${Math.round(seconds)}초`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}분`;
  return minutes % 60 ? `${Math.floor(minutes / 60)}시간 ${minutes % 60}분` : `${minutes / 60}시간`;
}
