/**
 * 구글 계정 연결과 학습 기록 자동 동기화
 *
 * 저장하는 것: 연결 여부, 계정 이메일과 이름, 마지막으로 맞춘 rev와 시각은 LocalStorage에 둔다.
 * 액세스 토큰은 새로고침해도 이어지도록 sessionStorage에만 두고, 탭을 닫거나 만료되면 사라진다.
 * 동기화 흐름:
 * 1. 연결하면 드라이브의 기록을 읽고 planSync로 덮어쓸지 병합할지 정한다.
 * 2. 그 뒤 학습 기록이 바뀌면 몇 초 기다렸다가 같은 과정을 자동으로 한다.
 * 3. 토큰이 만료되면 다시 연결 상태로 바뀌고, 버튼 한 번으로 다시 이어진다.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { GOOGLE_CLIENT_ID } from '@/sync/config';
import { preloadGoogle, requestToken, revokeToken, type Token } from '@/sync/google';
import { AuthError, deleteFile, findSyncFile, getUserInfo, readFile, writeFile } from '@/sync/googleDrive';
import { makeSyncDoc, parseSyncDoc, planSync, sameProgress } from '@/sync/merge';
import { useProgress, type ProgressData } from './progress';
import { owner } from './recordScope';
import { logProblem } from './statusLog';

export type CloudStatus = 'off' | 'reconnect' | 'connecting' | 'syncing' | 'synced' | 'error';

interface CloudState {
  enabled: boolean;
  email: string;
  name: string;
  lastRev: number | null;
  lastSyncedAt: number | null;
  token: Token | null;
  status: CloudStatus;
  error: string;
  connect: () => Promise<void>;
  syncNow: () => Promise<void>;
  disconnect: (opts?: { deleteRemote?: boolean }) => Promise<void>;
  /** 탈퇴: 드라이브의 기록을 지우고 구글 접근 권한을 해제한다. clearLocal 이면 이 브라우저의 학습 기록도 지운다. */
  withdraw: (opts?: { clearLocal?: boolean }) => Promise<void>;
}

const snapshot = (): ProgressData => {
  const s = useProgress.getState();
  return { completed: s.completed, favorites: s.favorites, stats: s.stats, mistakes: s.mistakes, progressions: s.progressions };
};

const TOKEN_KEY = 'music-lab:google-token';

function loadToken(): Token | null {
  try {
    const t = JSON.parse(sessionStorage.getItem(TOKEN_KEY) ?? 'null') as Token | null;
    return t && typeof t.accessToken === 'string' && typeof t.expiresAt === 'number' && Date.now() < t.expiresAt ? t : null;
  } catch {
    return null;
  }
}

function saveToken(t: Token | null) {
  try {
    if (t) sessionStorage.setItem(TOKEN_KEY, JSON.stringify(t));
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // 저장소를 쓸 수 없는 환경에서는 메모리에만 둔다.
  }
}

let running: Promise<void> | null = null;
let pending = false;
let applyingRemote = false;

export const cloudAvailable = () => GOOGLE_CLIENT_ID.length > 0;

export const useCloud = create<CloudState>()(
  persist(
    (set, get) => {
      const validToken = () => {
        const t = get().token;
        if (!t || Date.now() >= t.expiresAt) {
          saveToken(null);
          if (get().enabled) {
            if (get().status !== 'reconnect') logProblem('auth', '구글 드라이브 연결 시간이 지났습니다. 다시 연결해야 드라이브와 맞춥니다.');
            set({ token: null, status: 'reconnect' });
          }
          return null;
        }
        return t.accessToken;
      };

      const sync = async () => {
        const token = validToken();
        if (!token || owner()) return;
        set({ status: 'syncing', error: '' });
        try {
          const fileId = await findSyncFile(fetch, token);
          const remote = fileId ? parseSyncDoc(await readFile(fetch, token, fileId)) : null;
          if (owner() || get().token?.accessToken !== token) return;
          const local = snapshot();
          const plan = planSync(local, remote, get().lastRev);
          if (plan.action === 'merge' && !sameProgress(plan.progress, local)) {
            applyingRemote = true;
            useProgress.getState().replaceAll(plan.progress);
            applyingRemote = false;
          }
          if (remote && plan.action === 'merge' && sameProgress(plan.progress, remote.progress)) {
            // 원격이 이미 최신이면 올리지 않고 rev만 맞춘다.
            set({ lastRev: remote.rev, lastSyncedAt: Date.now(), status: 'synced' });
            return;
          }
          if (remote && plan.action === 'upload' && sameProgress(plan.progress, remote.progress)) {
            set({ lastRev: remote.rev, lastSyncedAt: Date.now(), status: 'synced' });
            return;
          }
          await writeFile(fetch, token, fileId, makeSyncDoc(plan.progress, plan.rev, new Date()));
          set({ lastRev: plan.rev, lastSyncedAt: Date.now(), status: 'synced' });
        } catch (e) {
          applyingRemote = false;
          if (e instanceof AuthError) {
            saveToken(null);
            set({ token: null, status: 'reconnect', error: e.message });
            logProblem('auth', e.message);
          } else {
            const message = e instanceof Error ? e.message : '동기화하지 못했습니다.';
            set({ status: 'error', error: message });
            logProblem('sync', `구글 드라이브: ${message}`);
          }
        }
      };

      return {
        enabled: false,
        email: '',
        name: '',
        lastRev: null,
        lastSyncedAt: null,
        token: null,
        status: 'off',
        error: '',
        connect: async () => {
          if (!cloudAvailable() || owner()) return;
          set({ status: 'connecting', error: '' });
          try {
            const wasEnabled = get().enabled;
            const token = await requestToken(GOOGLE_CLIENT_ID, { silent: wasEnabled, hint: get().email || undefined });
            const info = await getUserInfo(fetch, token.accessToken);
            if (owner()) return;
            saveToken(token);
            // 다른 계정으로 연결하면 이전 계정 기준의 rev를 버린다.
            const sameAccount = wasEnabled && info.email === get().email;
            set({ enabled: true, token, email: info.email, name: info.name, lastRev: sameAccount ? get().lastRev : null });
            await get().syncNow();
          } catch (e) {
            const message = e instanceof Error ? e.message : '구글 로그인을 마치지 못했습니다.';
            set({ status: get().enabled ? 'reconnect' : 'off', error: message });
            logProblem('auth', `구글 드라이브: ${message}`);
          }
        },
        syncNow: async () => {
          // 동기화 중에 기록이 또 바뀌면 끝난 뒤 한 번 더 돌린다.
          if (running) {
            pending = true;
            return running;
          }
          running = (async () => {
            do {
              pending = false;
              await sync();
            } while (pending && get().status === 'synced');
          })().finally(() => {
            running = null;
          });
          return running;
        },
        disconnect: async ({ deleteRemote = false } = {}) => {
          const token = validToken();
          if (deleteRemote && token) {
            try {
              const id = await findSyncFile(fetch, token);
              if (id) await deleteFile(fetch, token, id);
            } catch {
              set({ error: '드라이브의 기록을 지우지 못했습니다. 연결은 해제합니다.' });
            }
          }
          if (token) revokeToken(token);
          saveToken(null);
          set({ enabled: false, email: '', name: '', lastRev: null, lastSyncedAt: null, token: null, status: 'off' });
        },
        withdraw: async ({ clearLocal = false } = {}) => {
          let token = validToken();
          if (!token) {
            // 토큰이 만료되었으면 기록을 지우기 위해 한 번 더 구글 확인을 받는다.
            const t = await requestToken(GOOGLE_CLIENT_ID, { silent: false, hint: get().email || undefined });
            saveToken(t);
            set({ token: t });
            token = t.accessToken;
          }
          // 드라이브 기록을 지우지 못하면 탈퇴를 멈추고 오류를 넘긴다.
          const id = await findSyncFile(fetch, token);
          if (id) await deleteFile(fetch, token, id);
          revokeToken(token);
          saveToken(null);
          set({ enabled: false, email: '', name: '', lastRev: null, lastSyncedAt: null, token: null, status: 'off', error: '' });
          if (clearLocal && !owner()) useProgress.getState().resetAll();
        },
      };
    },
    {
      name: 'music-lab:cloud',
      version: 1,
      partialize: (s) => ({ enabled: s.enabled, email: s.email, name: s.name, lastRev: s.lastRev, lastSyncedAt: s.lastSyncedAt }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<CloudState>;
        const token = p.enabled ? loadToken() : null;
        return { ...current, ...p, token, status: !p.enabled ? 'off' : token ? 'synced' : 'reconnect' };
      },
    },
  ),
);

/** 학습 기록이 바뀌면 잠시 뒤 자동으로 동기화한다. Layout에서 한 번 시작한다. */
export function startAutoSync(delayMs = 4000): () => void {
  if (!cloudAvailable()) return () => undefined;
  preloadGoogle();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const unsub = useProgress.subscribe(() => {
    if (applyingRemote || owner()) return;
    const c = useCloud.getState();
    if (!c.enabled || !c.token) return;
    clearTimeout(timer);
    timer = setTimeout(() => void useCloud.getState().syncNow(), delayMs);
  });
  const onFocus = () => {
    const c = useCloud.getState();
    if (!owner() && c.enabled && c.token && document.visibilityState === 'visible') void c.syncNow();
  };
  document.addEventListener('visibilitychange', onFocus);
  // 새로고침 뒤 토큰이 남아 있으면 다른 기기에서 바뀐 기록을 바로 받아 온다.
  onFocus();
  return () => {
    unsub();
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onFocus);
  };
}
