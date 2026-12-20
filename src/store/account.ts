/**
 * 이메일 계정 로그인과 학습 기록 동기화
 *
 * 계정 서버(worker 폴더, Cloudflare Workers)가 배포되고 VITE_AUTH_API 에 주소가 들어 있을 때만 켜진다.
 * 서버 주소가 없으면 로그인 화면에 가입 양식만 보이고 보내기 버튼은 꺼진다.
 *
 * 세션 토큰은 이 브라우저의 LocalStorage에 둔다. 사이트(github.io)와 서버의 도메인이 달라
 * 브라우저가 서버 쿠키를 제3자 쿠키로 막을 수 있기 때문이다. 이유와 위험은 docs/SECURITY.md 에 적었다.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { mergeProgress, parseSyncDoc, sameProgress } from '@/sync/merge';
import { useProgress, type ProgressData } from './progress';
import { owner } from './recordScope';

export const AUTH_API: string = (import.meta.env.VITE_AUTH_API as string | undefined)?.replace(/\/$/, '') ?? '';
export const accountAvailable = () => AUTH_API.length > 0;

export type AccountStatus = 'off' | 'syncing' | 'synced' | 'error';

interface AccountState {
  email: string;
  token: string;
  expiresAt: number;
  lastRev: number;
  lastSyncedAt: number | null;
  status: AccountStatus;
  error: string;
  signup: (email: string, password: string) => Promise<string>;
  verify: (token: string) => Promise<string>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** 비밀번호를 다시 확인하고 서버의 계정과 기록을 지운다. clearLocal 이면 이 브라우저의 학습 기록도 지운다. */
  deleteAccount: (password: string, opts?: { clearLocal?: boolean }) => Promise<void>;
  syncNow: () => Promise<void>;
}

class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function api<T>(method: string, path: string, body?: unknown, token?: string): Promise<T> {
  if (!accountAvailable()) throw new ApiError(0, '계정 서버가 아직 연결되지 않았습니다.');
  let res: Response;
  try {
    res = await fetch(AUTH_API + path, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, '계정 서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.');
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new ApiError(res.status, data.error ?? '요청을 처리하지 못했습니다.');
  return data;
}

const snapshot = (): ProgressData => {
  const s = useProgress.getState();
  return { completed: s.completed, favorites: s.favorites, stats: s.stats, mistakes: s.mistakes, progressions: s.progressions };
};

let running: Promise<void> | null = null;
let applyingRemote = false;

export const useAccount = create<AccountState>()(
  persist(
    (set, get) => {
      const signedOut = (error = '') => set({ email: '', token: '', expiresAt: 0, lastRev: 0, lastSyncedAt: null, status: 'off', error });

      const syncOnce = async (retry: boolean): Promise<void> => {
        const { token } = get();
        const remote = await api<{ rev: number; progress: unknown }>('GET', '/progress', undefined, token);
        // 서버 기록도 구글 동기화와 같은 검사를 거친다.
        const parsed = remote.progress
          ? parseSyncDoc({ app: 'music-lab', kind: 'progress', version: 1, rev: remote.rev, updatedAt: new Date().toISOString(), progress: remote.progress })
          : null;
        if (owner() || get().token !== token) return;
        const local = snapshot();
        const merged = parsed ? mergeProgress(local, parsed.progress) : local;
        if (!sameProgress(merged, local)) {
          applyingRemote = true;
          useProgress.getState().replaceAll(merged);
          applyingRemote = false;
        }
        if (parsed && sameProgress(merged, parsed.progress)) {
          set({ lastRev: remote.rev, lastSyncedAt: Date.now(), status: 'synced' });
          return;
        }
        try {
          const put = await api<{ rev: number }>('PUT', '/progress', { baseRev: remote.rev, progress: merged }, token);
          set({ lastRev: put.rev, lastSyncedAt: Date.now(), status: 'synced' });
        } catch (e) {
          // 그 사이 다른 기기가 저장했으면 한 번 더 받아서 병합한다.
          if (e instanceof ApiError && e.status === 409 && retry) return syncOnce(false);
          throw e;
        }
      };

      return {
        email: '',
        token: '',
        expiresAt: 0,
        lastRev: 0,
        lastSyncedAt: null,
        status: 'off',
        error: '',
        signup: async (email, password) => (await api<{ message: string }>('POST', '/auth/signup', { email, password })).message,
        verify: async (token) => (await api<{ message: string }>('POST', '/auth/verify', { token })).message,
        login: async (email, password) => {
          const r = await api<{ token: string; email: string; expiresAt: number }>('POST', '/auth/login', { email, password });
          set({ token: r.token, email: r.email, expiresAt: r.expiresAt, lastRev: 0, error: '' });
          await get().syncNow();
        },
        logout: async () => {
          const { token } = get();
          signedOut();
          if (token) await api('POST', '/auth/logout', undefined, token).catch(() => undefined);
        },
        deleteAccount: async (password, { clearLocal = false } = {}) => {
          const { token } = get();
          if (!token) throw new ApiError(401, '로그인이 필요합니다.');
          // 실패하면 그대로 오류를 넘기고 로그인 상태를 유지한다.
          await api('DELETE', '/auth/account', { password }, token);
          signedOut();
          if (clearLocal && !owner()) useProgress.getState().resetAll();
        },
        syncNow: async () => {
          if (!get().token || owner()) return;
          if (Date.now() >= get().expiresAt) {
            signedOut('로그인이 만료되었습니다. 다시 로그인해 주세요.');
            return;
          }
          if (running) return running;
          set({ status: 'syncing', error: '' });
          running = syncOnce(true)
            .catch((e: unknown) => {
              applyingRemote = false;
              if (e instanceof ApiError && e.status === 401) signedOut(e.message);
              else set({ status: 'error', error: e instanceof Error ? e.message : '동기화하지 못했습니다.' });
            })
            .finally(() => {
              running = null;
            });
          return running;
        },
      };
    },
    {
      name: 'music-lab:account',
      version: 1,
      partialize: (s) => ({ email: s.email, token: s.token, expiresAt: s.expiresAt, lastRev: s.lastRev, lastSyncedAt: s.lastSyncedAt }),
    },
  ),
);

/** 로그인한 상태면 기록이 바뀔 때와 탭으로 돌아올 때 서버와 맞춘다. */
export function startAccountSync(delayMs = 4000): () => void {
  if (!accountAvailable()) return () => undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const unsub = useProgress.subscribe(() => {
    if (applyingRemote || !useAccount.getState().token) return;
    clearTimeout(timer);
    timer = setTimeout(() => void useAccount.getState().syncNow(), delayMs);
  });
  const onFocus = () => document.visibilityState === 'visible' && void useAccount.getState().syncNow();
  document.addEventListener('visibilitychange', onFocus);
  onFocus();
  return () => {
    unsub();
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onFocus);
  };
}
