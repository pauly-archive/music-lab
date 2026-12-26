/** 공통 서버에 연결된 계정의 학습 기록을 기존 브라우저 기록과 분리합니다. */
import { useSyncExternalStore } from 'react';
import { parseSyncDoc } from '@/sync/merge';
import { isComposition } from '@/engine/theory/composition';
import { parsePractice } from '@/engine/practice';
import { logProblem } from './statusLog';

export const APP = 'music-lab';
export const PREFIX = APP + ':';
export const OWNER_KEY = PREFIX + 'active-owner';
const CHANGE = APP + ':pauly-changed';
const REPLACE = APP + ':replaced';
const keys = ['progress', 'compositions', 'composition-current', 'practice'] as const;
const keySet = new Set<string>(keys);
/** 공통 서버에 올리는 기록 이름. 백업 파일의 data 도 이 이름만 씁니다 */
export const SYNC_KEYS: readonly string[] = keys;
export const owner = () => typeof localStorage === 'undefined' ? null : localStorage.getItem(OWNER_KEY);
export const recordPrefix = (id = owner()) => id ? PREFIX + 'account:' + encodeURIComponent(id) + ':' : PREFIX;
const read = (id: string | null, name: string) => localStorage.getItem(recordPrefix(id) + name);
export function readRecord(name: string, id = owner()) { return read(id, name); }
/** 저장 공간에 쓰지 못한 일을 최근 문제에 남기고, 동기화 화면도 알 수 있게 알립니다 */
function reportStorageProblem() {
  logProblem('storage', '브라우저 저장 공간에 기록을 저장하지 못했습니다. 공간이 부족하거나 저장이 막혀 있을 수 있습니다.');
  window.dispatchEvent(new Event(APP + ':storage-error'));
}
export function writeRecord(name: string, raw: string, id = owner()) {
  if (id !== owner()) return;
  const k = recordPrefix(id) + name;
  if (localStorage.getItem(k) === raw) return;
  try {
    localStorage.setItem(k, raw);
  } catch (e) {
    reportStorageProblem();
    throw e;
  }
  if (keySet.has(name)) window.dispatchEvent(new CustomEvent(CHANGE, { detail: name }));
}
export function removeRecord(name: string, id = owner()) {
  if (id !== owner()) return;
  localStorage.removeItem(recordPrefix(id) + name);
  if (keySet.has(name)) window.dispatchEvent(new CustomEvent(CHANGE, { detail: name }));
}
let revision = 0;
export function notifyReplaced() {
  revision++;
  window.dispatchEvent(new Event(REPLACE));
}
export function onReplace(fn: () => void) {
  window.addEventListener(REPLACE, fn);
  return () => window.removeEventListener(REPLACE, fn);
}
export function useRecordRevision() { return useSyncExternalStore(onReplace, () => revision, () => 0); }
export function selectOwner(id: string | null) {
  if (id) localStorage.setItem(OWNER_KEY, id);
  else localStorage.removeItem(OWNER_KEY);
  notifyReplaced();
}
export function records(id = owner()): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of keys) {
    const raw = read(id, key);
    if (raw !== null) {
      try { result[key] = JSON.parse(raw); }
      catch { throw new Error('브라우저 기록을 읽지 못했습니다. 기존 기록은 유지합니다.'); }
    }
  }
  return result;
}
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export function validateRecords(data: unknown): Record<string, unknown> {
  if (!obj(data)) throw new Error('기록 형식이 맞지 않습니다.');
  for (const [key, value] of Object.entries(data)) {
    if (!keySet.has(key)) throw new Error('지원하지 않는 기록이 있습니다.');
    if (key === 'progress' && (!obj(value) || value.version !== 1 || !obj(value.state) ||
      !parseSyncDoc({ app: APP, kind: 'progress', version: 1, rev: 0, progress: value.state }))) throw new Error('학습 기록 형식이 맞지 않습니다.');
    if (key === 'compositions' && (!Array.isArray(value) || !value.every(v => obj(v) && typeof v.id === 'string' && typeof v.savedAt === 'string' && isComposition(v.data)))) throw new Error('작곡 기록 형식이 맞지 않습니다.');
    if (key === 'composition-current' && !isComposition(value)) throw new Error('작성 중인 작곡 기록 형식이 맞지 않습니다.');
    if (key === 'practice' && (!obj(value) || value.version !== 1 || !parsePractice(value.state))) throw new Error('연습 기록 형식이 맞지 않습니다.');
  }
  return data;
}
const count = (v: unknown) => (Array.isArray(v) ? v.length : obj(v) ? Object.keys(v).length : 0);
const isSavedComposition = (v: unknown) => obj(v) && typeof v.id === 'string' && typeof v.savedAt === 'string' && isComposition(v.data);

/**
 * 파일에서 가져온 기록 하나를 검사합니다. 쓸 수 없는 값이면 null 입니다.
 * 안쪽 항목은 동기화 검사와 같은 기준으로 거르고, 버린 항목 수를 dropped 로 돌려줍니다.
 */
export function cleanRecord(key: string, value: unknown): { value: unknown; dropped: number } | null {
  if (key === 'progress') {
    if (!obj(value) || value.version !== 1 || !obj(value.state)) return null;
    const doc = parseSyncDoc({ app: APP, kind: 'progress', version: 1, rev: 0, progress: value.state });
    if (!doc) return null;
    const s = value.state, p = doc.progress;
    const dropped = (['completed', 'favorites', 'stats', 'mistakes', 'progressions'] as const).reduce((n, k) => n + Math.max(0, count(s[k]) - count(p[k])), 0);
    return { value: { version: 1, state: p }, dropped };
  }
  if (key === 'compositions') {
    if (!Array.isArray(value)) return null;
    const kept = value.filter(isSavedComposition);
    return { value: kept, dropped: value.length - kept.length };
  }
  if (key === 'composition-current') return isComposition(value) ? { value, dropped: 0 } : null;
  if (key === 'practice') {
    const parsed = obj(value) && value.version === 1 ? parsePractice(value.state) : null;
    return parsed ? { value: { version: 1, state: parsed.data }, dropped: parsed.dropped } : null;
  }
  return null;
}

export function replaceLocal(data: Record<string, unknown>, _keep?: Set<string>) {
  validateRecords(data);
  const id = owner(), old = records(id);
  try {
    for (const [key, value] of Object.entries(data)) localStorage.setItem(recordPrefix(id) + key, JSON.stringify(value));
    for (const key of keys) if (!(key in data)) localStorage.removeItem(recordPrefix(id) + key);
  } catch {
    for (const key of keys) if (!(key in old)) localStorage.removeItem(recordPrefix(id) + key);
    for (const [key, value] of Object.entries(old)) localStorage.setItem(recordPrefix(id) + key, JSON.stringify(value));
    reportStorageProblem();
    throw new Error('브라우저 저장 공간이 부족해 기록을 바꾸지 못했습니다. 기존 기록은 그대로 둡니다.');
  }
  notifyReplaced();
}
export function onLocalChange(fn: (key: string) => void) {
  const handler = (e: Event) => fn(String((e as CustomEvent).detail));
  window.addEventListener(CHANGE, handler);
  return () => window.removeEventListener(CHANGE, handler);
}
