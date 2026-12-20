// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { connect, disconnect, getCloud, importGuest, reloadAccount, syncNow, withdraw } from '@/sync/pauly';
import { owner, records, selectOwner, writeRecord } from '@/store/recordScope';
import { useProgress } from '@/store/progress';

function credential(id: string) {
  return 'x.' + btoa(JSON.stringify({ sub: id, exp: Math.floor(Date.now() / 1000) + 3600, email: id + '@example.test' })) + '.x';
}
function testServer() {
  const database = new Map<string, { version: number; data: Record<string, unknown> }>();
  const requests: { id: string; method: string }[] = [];
  const fetcher = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    const h = new Headers(init?.headers);
    const token = h.get('Authorization')!.split(' ')[1];
    const id = (JSON.parse(atob(token.split('.')[1])) as { sub: string }).sub;
    const method = init?.method ?? 'GET';
    requests.push({ id, method });
    if (String(url).endsWith('/me')) return Response.json({ data: { userId: id } });
    const existing = database.get(id);
    if (method === 'GET') return existing ? Response.json({ data: { version: existing.version, value: { data: existing.data } } }) : new Response(null, { status: 404 });
    if (method === 'DELETE') { database.delete(id); return new Response(null, { status: 204 }); }
    if (existing ? h.get('If-Match') !== '"' + existing.version + '"' : h.get('If-None-Match') !== '*') return new Response(null, { status: 409 });
    const data = JSON.parse(String(init?.body)).data;
    const version = (existing?.version ?? 0) + 1;
    database.set(id, { version, data });
    return Response.json({ data: { version } });
  }) as typeof fetch;
  return { database, requests, fetcher };
}

const progress = (lesson: string) => ({ version: 1, state: { completed: { [lesson]: 1 }, favorites: [], stats: {}, mistakes: [], progressions: [] } });
beforeEach(() => { disconnect(); localStorage.clear(); sessionStorage.clear(); reloadAccount(); void useProgress.persist.rehydrate(); });
afterEach(() => { disconnect(); vi.unstubAllGlobals(); });
describe('공통 서버 계정 동기화', () => {
  it('기존 브라우저 기록을 자동 복사하지 않고 계정별로 분리하며 로그아웃 후 원본을 돌려줍니다', async () => {
    const s = testServer();
    writeRecord('progress', JSON.stringify(progress('legacy')));
    await connect(credential('first'), s.fetcher);
    expect(owner()).toBe('first');
    expect(records()).toEqual({});
    expect(s.database.has('first')).toBe(false);
    useProgress.getState().toggleComplete('first-learning');
    await syncNow(s.fetcher);
    expect(s.database.get('first')?.data.progress).toEqual(records().progress);
    await connect(credential('second'), s.fetcher);
    expect(records()).toEqual({});
    expect(useProgress.getState().completed).toEqual({});
    disconnect();
    expect(records().progress).toEqual(progress('legacy'));
    expect(useProgress.getState().completed).toEqual({ legacy: 1 });
    await connect(credential('first'), s.fetcher);
    expect(useProgress.getState().completed).toHaveProperty('first-learning');
  });
  it('명시적 브라우저 복사는 원본을 유지합니다', async () => {
    const s = testServer();
    vi.stubGlobal('fetch', s.fetcher);
    writeRecord('progress', JSON.stringify(progress('legacy')));
    await connect(credential('first'), s.fetcher);
    await importGuest();
    expect(s.database.get('first')?.data.progress).toEqual(progress('legacy'));
    expect(records(null).progress).toEqual(progress('legacy'));
  });
  it('서버의 기존 기록은 처음 연결한 기기에서 복원되고 충돌하면 덮어쓰지 않습니다', async () => {
    const s = testServer();
    s.database.set('first', { version: 1, data: { progress: progress('server') } });
    await connect(credential('first'), s.fetcher);
    expect(useProgress.getState().completed).toEqual({ server: 1 });
    useProgress.getState().toggleComplete('local');
    s.database.set('first', { version: 2, data: { progress: progress('other') } });
    await syncNow(s.fetcher);
    expect(getCloud().status).toBe('conflict');
    expect(s.database.get('first')?.version).toBe(2);
  });
  it('다른 탭에서 계정이 바뀌면 이전 토큰으로 새 계정의 기록을 쓰지 않습니다', async () => {
    const s = testServer();
    await connect(credential('first'), s.fetcher);
    const count = s.requests.length;
    selectOwner('second');
    writeRecord('progress', JSON.stringify(progress('second')));
    await syncNow(s.fetcher);
    expect(s.requests).toHaveLength(count);
    expect(s.database.size).toBe(0);
  });
  it('서버 장애에도 기록이 남으며 삭제는 Music Lab 데이터만 요청합니다', async () => {
    const s = testServer();
    await connect(credential('first'), s.fetcher);
    useProgress.getState().toggleComplete('test');
    await syncNow(vi.fn(async () => { throw new Error('offline'); }) as typeof fetch);
    expect(getCloud().status).toBe('error');
    expect(useProgress.getState().completed).toHaveProperty('test');
    await syncNow(s.fetcher);
    await withdraw({ clearLocal: true }, s.fetcher);
    expect(s.database.has('first')).toBe(false);
    expect(owner()).toBe(null);
    const last = s.requests.at(-1);
    expect(last?.method).toBe('DELETE');
  });
});
