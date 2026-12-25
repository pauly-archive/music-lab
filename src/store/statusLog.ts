/**
 * 최근 문제 기록
 *
 * 저장 공간 부족, 동기화 오류, 충돌, 로그인 만료나 거절, 가져오기 실패를 이 기기에만 최근 20개 남깁니다.
 * 키는 music-lab:status-log 하나이며 계정 공간이 아니라 앱 전체에 하나입니다. 동기화와 백업 파일에는 넣지 않습니다.
 */
import { useSyncExternalStore } from 'react';
import { createStatusLog, type StatusEvent, type StatusKind } from '@/lib/common';

export const STATUS_LOG_KEY = 'music-lab:status-log';

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

let log = createStatusLog(STATUS_LOG_KEY, storage());
let snapshot: StatusEvent[] = log.list();
const listeners = new Set<() => void>();
function changed() {
  snapshot = log.list();
  listeners.forEach((l) => l());
}
let stop = log.subscribe(changed);

// 다른 탭이 남기거나 비운 기록을 다시 읽어 탭끼리 서로 덮어쓰지 않게 합니다.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== null && e.key !== STATUS_LOG_KEY) return;
    stop();
    log = createStatusLog(STATUS_LOG_KEY, storage());
    stop = log.subscribe(changed);
    changed();
  });
}

/** 최근 것부터 */
export const problems = (): StatusEvent[] => snapshot;

/** 기록하다 실패해도 원래 하던 일을 막지 않습니다 */
export function logProblem(kind: StatusKind, message: string) {
  try {
    log.add(kind, message);
  } catch {
    // 기록하지 못해도 화면은 그대로 둡니다
  }
}

export function clearProblems() {
  log.clear();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useStatusLog(): StatusEvent[] {
  return useSyncExternalStore(subscribe, problems, problems);
}
