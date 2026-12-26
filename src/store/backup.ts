/**
 * 학습 기록 백업 파일과 충돌 사본
 *
 * 형식은 pauly-archive 앱이 함께 쓰는 공통 백업 형식(src/lib/common.ts)입니다.
 * data 는 공통 서버에 올리는 기록과 같고, 지금 보고 있는 저장 공간(로그인한 계정 공간 또는 로그인 전 공간)만 담습니다.
 * 예전 내보내기 파일과 예전 충돌 사본도 계속 읽습니다.
 * 노래, 리프, 작곡처럼 기록 전체가 아닌 내용 파일은 이 형식을 쓰지 않습니다.
 */
import { useSyncExternalStore } from 'react';
import { backupFileName, backupText, makeBackup, parseBackup } from '@/lib/common';
import { APP, cleanRecord, recordPrefix, records, replaceLocal } from './recordScope';

const CONFLICT_KEY = 'conflict-backup';
const CHANGED = APP + ':backup-changed';
const backupKey = () => recordPrefix() + CONFLICT_KEY;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export const RECORD_LABEL: Record<string, string> = {
  progress: '학습 기록',
  compositions: '저장한 작곡',
  'composition-current': '작성 중인 작곡',
  practice: '연습 기록',
};

/**
 * 지금 기록을 충돌 사본으로 남깁니다. 사본은 저장 공간마다 하나이며 새 사본이 앞 사본을 바꿉니다.
 * 남길 기록이 없으면 앞 사본을 지우지 않도록 아무것도 하지 않습니다.
 */
export function preserve(data: Record<string, unknown>, now = new Date()) {
  if (!Object.keys(data).length) return;
  localStorage.setItem(backupKey(), backupText(makeBackup(APP, data, 'conflict-backup', now)));
  window.dispatchEvent(new Event(CHANGED));
}

/** 예전 Music Lab 파일을 공통 data 로 바꿉니다. 모르는 모양이면 null 입니다 */
export function legacyData(raw: Record<string, unknown>): Record<string, unknown> | null {
  if (raw.app !== APP) return null;
  // 예전 내보내기: { app, version: 1, exportedAt, progress, settings }
  if (raw.version === 1 && isObj(raw.progress)) return { progress: { version: 1, state: raw.progress } };
  // 예전 충돌 사본: { app, exportedAt, data }
  if (isObj(raw.data)) return raw.data;
  return null;
}

export type BackupRead =
  | { ok: true; data: Record<string, unknown>; dropped: number; legacy: boolean; exportedAt: string | null; settingsSkipped: boolean }
  | { ok: false; error: string };

/** 파일 글을 읽어 공통 형식인지, 이 앱의 파일인지, 값 모양이 맞는지 확인합니다. */
export function readBackup(text: string): BackupRead {
  let settingsSkipped = false;
  const parsed = parseBackup(text, APP, (raw) => {
    settingsSkipped = isObj(raw.settings) && Object.keys(raw.settings).length > 0;
    return legacyData(raw);
  });
  if (!parsed.ok) return parsed;
  const data: Record<string, unknown> = {};
  let dropped = 0;
  for (const [key, value] of Object.entries(parsed.data)) {
    const clean = cleanRecord(key, value);
    if (!clean) {
      dropped += 1;
      continue;
    }
    data[key] = clean.value;
    dropped += clean.dropped;
  }
  if (!Object.keys(data).length) return { ok: false, error: Object.keys(parsed.data).length ? '파일의 기록 모양이 맞지 않아 가져올 수 있는 기록이 없습니다.' : '파일에 기록이 없습니다.' };
  return { ok: true, data, dropped, legacy: parsed.legacy, exportedAt: parsed.exportedAt, settingsSkipped };
}

/**
 * 지금 기록을 충돌 사본으로 남긴 뒤 파일 내용을 키 단위로 합칩니다.
 * 같은 키는 파일이 이기고 파일에 없는 키는 그대로 둡니다. 로그인 중이면 평소 동기화가 서버에 올립니다.
 */
export function applyBackup(data: Record<string, unknown>, now = new Date()) {
  const current = records();
  preserve(current, now);
  replaceLocal({ ...current, ...data });
}

/** 지금 보고 있는 저장 공간을 내보낼 파일 */
export function exportFile(now = new Date()) {
  return { name: backupFileName(APP, 'export', now), text: backupText(makeBackup(APP, records(), 'export', now)) };
}

/** 남아 있는 충돌 사본을 공통 형식 파일로 돌려줍니다. 예전 모양으로 남은 사본도 공통 형식으로 바꿉니다. */
export function conflictFile() {
  const raw = localStorage.getItem(backupKey());
  if (!raw) return null;
  const parsed = parseBackup(raw, APP, legacyData);
  if (!parsed.ok) return null;
  const at = new Date(parsed.exportedAt ?? '');
  const when = Number.isNaN(at.getTime()) ? new Date() : at;
  return { name: backupFileName(APP, 'conflict-backup', when), text: backupText(makeBackup(APP, parsed.data, 'conflict-backup', when)) };
}

function subscribe(l: () => void) {
  window.addEventListener(CHANGED, l);
  window.addEventListener('storage', l);
  return () => {
    window.removeEventListener(CHANGED, l);
    window.removeEventListener('storage', l);
  };
}
/** 충돌 사본이 있는지. 사본을 새로 남기면 다시 그립니다 */
export function useHasConflictBackup(): boolean {
  return useSyncExternalStore(subscribe, () => localStorage.getItem(backupKey()) !== null, () => false);
}

/** 브라우저에서 글 파일 하나를 내려받습니다 */
export function downloadText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
