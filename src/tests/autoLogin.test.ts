// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { disconnect, getCloud, reloadAccount, renderGoogleButton, startAutoSync } from '@/sync/pauly';
import { startAutoSync as startDriveSync, useCloud as useDrive } from '@/store/cloud';
import { OWNER_KEY } from '@/store/recordScope';

// 로그인은 탭 세션에서 토큰이 만료될 때까지만 유지합니다.
// 토큰이 없거나 만료되면 포커스나 화면 복귀로 구글 로그인을 다시 부르지 않고 다시 연결 상태로 둡니다.

function fakeGoogle() {
  const id = { initialize: vi.fn(), prompt: vi.fn(), renderButton: vi.fn(), disableAutoSelect: vi.fn() };
  const requestAccessToken = vi.fn();
  const oauth2 = { initTokenClient: vi.fn(() => ({ requestAccessToken })), revoke: vi.fn() };
  (window as unknown as { google: unknown }).google = { accounts: { id, oauth2 } };
  return { id, oauth2, requestAccessToken };
}

const idToken = (sub: string, exp: number) => 'x.' + btoa(JSON.stringify({ sub, exp, email: sub + '@example.test' })) + '.x';

function comeBack() {
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
  window.dispatchEvent(new Event('focus'));
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function savedAccount(id: string) {
  localStorage.setItem(OWNER_KEY, id);
  localStorage.setItem(`music-lab:account:${id}:pauly-cloud`, JSON.stringify({ enabled: true, email: id + '@example.test', name: '', lastRev: 1, lastFingerprint: null, lastSyncedAt: 1 }));
}

let google: ReturnType<typeof fakeGoogle>;
let fetcher: ReturnType<typeof vi.fn>;
const stops: (() => void)[] = [];

beforeEach(() => {
  disconnect();
  localStorage.clear();
  sessionStorage.clear();
  google = fakeGoogle();
  fetcher = vi.fn(async () => new Response(null, { status: 500 }));
  vi.stubGlobal('fetch', fetcher);
});
afterEach(() => {
  stops.splice(0).forEach((s) => s());
  useDrive.setState({ enabled: false, email: '', name: '', lastRev: null, lastSyncedAt: null, token: null, status: 'off', error: '' });
  disconnect();
  vi.unstubAllGlobals();
});

function expectNoGoogleLogin() {
  expect(google.id.prompt).not.toHaveBeenCalled();
  expect(google.id.initialize).not.toHaveBeenCalled();
  expect(google.oauth2.initTokenClient).not.toHaveBeenCalled();
  expect(google.requestAccessToken).not.toHaveBeenCalled();
  expect(fetcher).not.toHaveBeenCalled();
}

describe('공통 서버 로그인 유지', () => {
  it('토큰이 없으면 화면 복귀와 기록 변경에도 구글 로그인을 부르지 않고 다시 연결 상태로 둡니다', async () => {
    savedAccount('u1');
    reloadAccount();
    stops.push(startAutoSync(5));
    comeBack();
    comeBack();
    await wait(20);
    expect(getCloud().status).toBe('reconnect');
    expectNoGoogleLogin();
  });

  it('만료된 토큰은 지우고 서버에 요청하지 않습니다', async () => {
    savedAccount('u1');
    sessionStorage.setItem('music-lab:pauly-id-token', JSON.stringify({ token: idToken('u1', Math.floor(Date.now() / 1000) - 60), owner: 'u1' }));
    reloadAccount();
    stops.push(startAutoSync(5));
    comeBack();
    await wait(20);
    expect(getCloud().status).toBe('reconnect');
    expect(sessionStorage.getItem('music-lab:pauly-id-token')).toBeNull();
    expectNoGoogleLogin();
  });

  it('다른 탭에서 로그아웃했으면 탭에 남은 토큰으로 다시 연결하지 않습니다', async () => {
    sessionStorage.setItem('music-lab:pauly-id-token', JSON.stringify({ token: idToken('u1', Math.floor(Date.now() / 1000) + 3000), owner: 'u1' }));
    reloadAccount();
    stops.push(startAutoSync(5));
    comeBack();
    await wait(20);
    expect(getCloud().enabled).toBe(false);
    expectNoGoogleLogin();
  });

  it('로그인 버튼은 자동 선택을 끄고 One Tap 을 띄우지 않습니다', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    await renderGoogleButton(el, () => undefined);
    expect(google.id.initialize).toHaveBeenCalledWith(expect.objectContaining({ auto_select: false }));
    expect(google.id.renderButton).toHaveBeenCalledTimes(1);
    expect(google.id.prompt).not.toHaveBeenCalled();
    el.remove();
  });
});

describe('구글 드라이브 연결 유지', () => {
  it('액세스 토큰이 만료되면 화면 복귀에도 토큰을 다시 받지 않고 다시 연결 상태로 둡니다', async () => {
    useDrive.setState({ enabled: true, email: 'u1@example.test', token: { accessToken: 'expired', expiresAt: Date.now() - 1000 }, status: 'synced' });
    stops.push(startDriveSync(5));
    comeBack();
    await wait(20);
    expect(useDrive.getState().status).toBe('reconnect');
    expect(useDrive.getState().token).toBeNull();
    expectNoGoogleLogin();
  });

  it('연결한 적이 없으면 화면 복귀에도 아무 요청을 하지 않습니다', async () => {
    stops.push(startDriveSync(5));
    comeBack();
    await wait(20);
    expect(useDrive.getState().status).toBe('off');
    expectNoGoogleLogin();
  });
});

describe('자동 다시 로그인 코드', () => {
  const files = import.meta.glob(['/src/**/*.{ts,tsx}', '!/src/tests/**'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  it('auto_select 켜기와 One Tap prompt 호출과 세션 되살리기 코드가 없습니다', () => {
    const bad = Object.entries(files)
      .filter(([, src]) => /auto_select:\s*true|\.prompt\(|resumeSession/.test(src))
      .map(([path]) => path);
    expect(Object.keys(files).length).toBeGreaterThan(50);
    expect(bad).toEqual([]);
  });
});
