/**
 * 학습 기록 동기화 문서와 병합 규칙 (순수 함수)
 *
 * 동기화 문서는 사용자의 구글 드라이브 앱 전용 폴더에 JSON 하나로 저장한다.
 * rev는 문서를 올릴 때마다 1씩 오른다. 마지막으로 맞춘 rev와 원격 rev가 같으면
 * 그 사이에 다른 기기가 올린 것이 없으므로 이 기기 기록으로 덮어쓰고, 다르면 병합한다.
 */
import type { Favorite, Mistake, ProgressData, QuizStat, SavedProgression } from '@/store/progress';

export const SYNC_FILE_NAME = 'music-lab-progress.json';
const MISTAKE_LIMIT = 200;

export interface SyncDoc {
  app: 'music-lab';
  kind: 'progress';
  version: 1;
  rev: number;
  updatedAt: string;
  progress: ProgressData;
}

export const EMPTY_PROGRESS: ProgressData = { completed: {}, favorites: [], stats: {}, mistakes: [], progressions: [] };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === 'string';

/** 원격에서 받은 값을 검사해 안전한 형태만 남긴다. 형식이 맞지 않으면 null. */
export function parseSyncDoc(raw: unknown): SyncDoc | null {
  if (!isObj(raw) || raw.app !== 'music-lab' || raw.kind !== 'progress' || raw.version !== 1) return null;
  if (!isNum(raw.rev) || raw.rev < 0) return null;
  const p = isObj(raw.progress) ? raw.progress : {};
  const completed: Record<string, number> = {};
  if (isObj(p.completed)) for (const [k, v] of Object.entries(p.completed)) if (isNum(v)) completed[k] = v;
  const stats: Record<string, QuizStat> = {};
  if (isObj(p.stats))
    for (const [k, v] of Object.entries(p.stats))
      if (isObj(v) && isNum(v.correct) && isNum(v.total) && v.correct >= 0 && v.correct <= v.total) stats[k] = { correct: v.correct, total: v.total };
  const favorites = (Array.isArray(p.favorites) ? p.favorites : []).filter(
    (f): f is Favorite => isObj(f) && isStr(f.kind) && isStr(f.id) && isStr(f.label) && isStr(f.path) && isNum(f.addedAt) && f.path.startsWith('/'),
  );
  const mistakes = (Array.isArray(p.mistakes) ? p.mistakes : []).filter(
    (m): m is Mistake => isObj(m) && isStr(m.id) && isStr(m.category) && isStr(m.question) && isStr(m.answer) && isStr(m.given) && isNum(m.at),
  );
  const progressions = (Array.isArray(p.progressions) ? p.progressions : []).filter(
    (x): x is SavedProgression => isObj(x) && isStr(x.id) && isStr(x.name) && isNum(x.savedAt),
  );
  return {
    app: 'music-lab',
    kind: 'progress',
    version: 1,
    rev: raw.rev,
    updatedAt: isStr(raw.updatedAt) ? raw.updatedAt : '',
    progress: { completed, favorites, stats, mistakes: mistakes.slice(0, MISTAKE_LIMIT), progressions },
  };
}

export function makeSyncDoc(progress: ProgressData, rev: number, now: Date): SyncDoc {
  return { app: 'music-lab', kind: 'progress', version: 1, rev, updatedAt: now.toISOString(), progress };
}

/**
 * 두 기기의 기록을 합친다. 순서와 관계없이 같은 결과가 나온다.
 * - 완료한 레슨: 합집합, 시각은 더 이른 쪽
 * - 즐겨찾기: 종류와 id 기준 합집합, 추가 시각은 더 이른 쪽
 * - 정답 통계: 분야마다 문제 수가 많은 쪽. 같은 기록을 두 번 더하지 않기 위해 합산하지 않는다
 * - 오답: id 기준 합집합, 최근 200개
 * - 저장한 진행: id 기준 합집합, 더 최근에 저장한 쪽
 * 한쪽에서 지운 항목은 다른 쪽에 남아 있으면 되살아난다. 그래서 병합은 두 기기가 동시에 바뀐 경우에만 쓴다.
 */
export function mergeProgress(a: ProgressData, b: ProgressData): ProgressData {
  const completed: Record<string, number> = { ...a.completed };
  for (const [k, v] of Object.entries(b.completed)) completed[k] = k in completed ? Math.min(completed[k], v) : v;

  const fav = new Map<string, Favorite>();
  for (const f of [...a.favorites, ...b.favorites]) {
    const key = `${f.kind}:${f.id}`;
    const prev = fav.get(key);
    if (!prev || f.addedAt < prev.addedAt || (f.addedAt === prev.addedAt && f.label < prev.label)) fav.set(key, f);
  }
  const favorites = [...fav.values()].sort((x, y) => y.addedAt - x.addedAt || (x.kind + x.id < y.kind + y.id ? -1 : 1));

  const stats: Record<string, QuizStat> = { ...a.stats };
  for (const [k, v] of Object.entries(b.stats)) {
    const prev = stats[k];
    if (!prev || v.total > prev.total || (v.total === prev.total && v.correct > prev.correct)) stats[k] = v;
  }

  const mis = new Map<string, Mistake>();
  for (const m of [...a.mistakes, ...b.mistakes]) if (!mis.has(m.id)) mis.set(m.id, m);
  const mistakes = [...mis.values()].sort((x, y) => y.at - x.at || (x.id < y.id ? -1 : 1)).slice(0, MISTAKE_LIMIT);

  const prog = new Map<string, SavedProgression>();
  for (const p of [...a.progressions, ...b.progressions]) {
    const prev = prog.get(p.id);
    if (!prev || p.savedAt > prev.savedAt) prog.set(p.id, p);
  }
  const progressions = [...prog.values()].sort((x, y) => y.savedAt - x.savedAt || (x.id < y.id ? -1 : 1));

  return { completed: sortKeys(completed), favorites, stats: sortKeys(stats), mistakes, progressions };
}

function sortKeys<T>(o: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(o).sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0)));
}

export type SyncPlan =
  | { action: 'upload'; progress: ProgressData; rev: number }
  | { action: 'merge'; progress: ProgressData; rev: number };

/**
 * 원격 문서와 이 기기 기록, 마지막으로 맞춘 rev를 보고 할 일을 정한다.
 * - 원격 문서가 없으면 이 기기 기록을 rev 1로 올린다.
 * - 원격 rev가 마지막으로 맞춘 rev와 같으면 이 기기 기록으로 덮어쓴다. 이 기기에서 지운 항목도 그대로 반영된다.
 * - 다르면 다른 기기가 그 사이에 올린 것이므로 병합해서 이 기기와 원격에 모두 반영한다.
 */
export function planSync(local: ProgressData, remote: SyncDoc | null, lastRev: number | null): SyncPlan {
  if (!remote) return { action: 'upload', progress: local, rev: 1 };
  if (lastRev !== null && remote.rev === lastRev) return { action: 'upload', progress: local, rev: remote.rev + 1 };
  return { action: 'merge', progress: mergeProgress(local, remote.progress), rev: remote.rev + 1 };
}

/** 기록이 같은지 비교한다. 바뀐 것이 없으면 올리지 않기 위해 쓴다. */
export function sameProgress(a: ProgressData, b: ProgressData): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
