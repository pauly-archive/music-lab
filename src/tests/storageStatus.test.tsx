// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { StorageStatus } from '@/features/my/StorageStatus';
import { formatBytes, MAX_STATUS_EVENTS, storageUsage, totalBytes } from '@/lib/common';
import { exportFile } from '@/store/backup';
import { OWNER_KEY, writeRecord } from '@/store/recordScope';
import { clearProblems, logProblem, problems, STATUS_LOG_KEY } from '@/store/statusLog';
import { LOCAL_ONLY, reloadAccount } from '@/sync/pauly';

const idToken = (sub: string, exp: number) => 'x.' + btoa(JSON.stringify({ sub, exp, email: sub + '@example.test' })) + '.x';
const show = () =>
  render(
    <MemoryRouter>
      <StorageStatus />
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  clearProblems();
  reloadAccount();
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('테스트에서는 서버에 요청하지 않습니다.'))));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('저장 공간 사용량', () => {
  it('앱별로 키 수와 크기를 세고 합계를 냅니다', () => {
    const map = new Map([
      ['music-lab:progress', 'abc'],
      ['music-lab:account:u1:progress', 'abcdef'],
      ['art-lab:board', 'x'],
      ['someone-else', 'yy'],
    ]);
    const fake = { length: map.size, key: (i: number) => [...map.keys()][i] ?? null, getItem: (k: string) => map.get(k) ?? null };
    const rows = storageUsage(fake);
    const by = Object.fromEntries(rows.map((r) => [r.app, r]));
    expect(by['music-lab']).toEqual({ app: 'music-lab', keys: 2, bytes: ('music-lab:progress'.length + 3 + 'music-lab:account:u1:progress'.length + 6) * 2 });
    expect(by['art-lab'].keys).toBe(1);
    expect(by['기타'].keys).toBe(1);
    expect(totalBytes(rows)).toBe([...map].reduce((s, [k, v]) => s + (k.length + v.length) * 2, 0));
    expect(formatBytes(1536)).toBe('1.5 KB');
  });

  it('화면에 이 앱 줄과 합계, 약 5 MiB 대비 비율을 보여 줍니다', () => {
    writeRecord('progress', JSON.stringify({ version: 1, state: {} }));
    localStorage.setItem('art-lab:board', 'x'.repeat(100));
    show();
    expect(screen.getByRole('heading', { name: '브라우저 저장 공간' })).toBeTruthy();
    const mine = screen.getByRole('rowheader', { name: 'music-lab 이 앱' });
    expect(mine).toBeTruthy();
    expect(screen.getByRole('rowheader', { name: 'art-lab' })).toBeTruthy();
    expect(screen.getByRole('rowheader', { name: '합계' })).toBeTruthy();
    const meter = screen.getByRole('meter', { name: '브라우저 저장 공간 사용량' });
    expect(meter.getAttribute('aria-valuetext')).toMatch(/^약 5 MiB 중 .+, (0\.1% 미만|\d+\.\d%)$/);
    expect(screen.getByText(/같은 주소의 앱들이 브라우저 저장 공간을 함께 씁니다/)).toBeTruthy();
  });
});

describe('최근 문제 기록', () => {
  it('문제를 최근 것부터 20개까지 남기고 비우기로 지웁니다', () => {
    for (let i = 0; i < MAX_STATUS_EVENTS + 5; i++) logProblem('sync', `동기화 오류 ${i}`);
    logProblem('import', '가져오지 않았습니다. 다른 앱의 백업 파일입니다. (art-lab)');
    logProblem('import', '가져오지 않았습니다. 다른 앱의 백업 파일입니다. (art-lab)');
    const list = problems();
    expect(list).toHaveLength(MAX_STATUS_EVENTS);
    expect(list[0]).toMatchObject({ kind: 'import' });
    expect(list.filter((e) => e.kind === 'import')).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem(STATUS_LOG_KEY) ?? '[]')).toHaveLength(MAX_STATUS_EVENTS);
    show();
    expect(screen.getByText('가져오지 않았습니다. 다른 앱의 백업 파일입니다. (art-lab)')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '비우기' }));
    expect(screen.getByText('기록된 문제가 없습니다.')).toBeTruthy();
    expect(localStorage.getItem(STATUS_LOG_KEY)).toBeNull();
  });

  it('다른 탭이 남긴 문제를 다시 읽고 덮어쓰지 않습니다', () => {
    logProblem('sync', '이 탭의 문제입니다.');
    const other = [{ at: Date.now(), kind: 'conflict', message: '다른 탭의 문제입니다.' }];
    localStorage.setItem(STATUS_LOG_KEY, JSON.stringify(other));
    window.dispatchEvent(new StorageEvent('storage', { key: STATUS_LOG_KEY }));
    expect(problems().map((e) => e.message)).toEqual(['다른 탭의 문제입니다.']);
    logProblem('auth', '로그인 시간이 지났습니다.');
    expect(JSON.parse(localStorage.getItem(STATUS_LOG_KEY) ?? '[]')).toHaveLength(2);
  });

  it('문제 기록은 이 기기에만 두고 백업 파일과 동기화에 넣지 않습니다', () => {
    logProblem('sync', '동기화하지 못했습니다.');
    expect(LOCAL_ONLY.has('status-log')).toBe(true);
    expect(LOCAL_ONLY.has('conflict-backup')).toBe(true);
    expect(exportFile().text).not.toContain('동기화하지 못했습니다.');
  });
});

describe('저장 공간이 가득 찼을 때', () => {
  it('쓰기가 실패하면 문제를 남기고 화면은 그대로 보입니다', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('가득 참', 'QuotaExceededError');
    });
    expect(() => writeRecord('progress', JSON.stringify({ version: 1, state: {} }))).toThrow();
    expect(problems()[0]).toMatchObject({ kind: 'storage' });
    show();
    expect(screen.getByRole('heading', { name: '최근 문제' })).toBeTruthy();
    expect(screen.getByText(/브라우저 저장 공간에 기록을 저장하지 못했습니다/)).toBeTruthy();
    expect(screen.getByRole('meter')).toBeTruthy();
  });

  it('저장 공간을 읽을 수 없어도 안내를 보이고 나머지 구역은 그립니다', () => {
    localStorage.setItem('art-lab:board', 'x');
    vi.spyOn(Storage.prototype, 'key').mockImplementation(() => {
      throw new DOMException('막힘', 'SecurityError');
    });
    show();
    expect(screen.getByText(/브라우저 저장 공간을 읽지 못했습니다/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: '동기화' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'JSON 내보내기' })).toBeTruthy();
  });
});

describe('동기화 구역', () => {
  it('로그인하지 않았으면 지금 동기화 버튼을 숨깁니다', () => {
    show();
    expect(screen.queryByRole('button', { name: '지금 동기화' })).toBeNull();
    expect(screen.getAllByText('로그인하지 않음').length).toBeGreaterThan(0);
  });

  it('로그인했으면 계정과 남은 시간, 지금 동기화 버튼을 보여 줍니다', () => {
    localStorage.setItem(OWNER_KEY, 'u1');
    localStorage.setItem('music-lab:account:u1:pauly-cloud', JSON.stringify({ enabled: true, email: 'u1@example.test', name: '', lastRev: 1, lastFingerprint: null, lastSyncedAt: Date.now() }));
    sessionStorage.setItem('music-lab:pauly-id-token', JSON.stringify({ token: idToken('u1', Math.floor(Date.now() / 1000) + 30 * 60), owner: 'u1' }));
    reloadAccount();
    show();
    expect(screen.getByText('u1@example.test')).toBeTruthy();
    expect(screen.getByText(/^약 (29|30)분$/)).toBeTruthy();
    expect(screen.getByRole('button', { name: '지금 동기화' })).toBeTruthy();
  });
});
