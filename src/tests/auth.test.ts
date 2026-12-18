// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { checkEmail, checkPassword } from '@/auth/policy';
import { createApp, type Db, type Deps } from '../../worker/src/app';
import { hashPassword, isBreached, verifyPassword } from '../../worker/src/password';

import schema from '../../worker/schema.sql?raw';

type Stmt = { get(...b: unknown[]): unknown; run(...b: unknown[]): unknown };
type SqliteModule = { DatabaseSync: new (p: string) => { exec(s: string): void; prepare(s: string): Stmt } };
// Node 22 에 들어 있는 SQLite 로 D1 과 같은 SQL 을 실행한다.
const { DatabaseSync } = (globalThis as unknown as { process: { getBuiltinModule(id: string): unknown } }).process.getBuiltinModule('node:sqlite') as SqliteModule;

const ORIGIN = 'https://pauly-archive.github.io';

function setup(over: Partial<Deps> = {}) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(schema);
  const db: Db = {
    first: async <T,>(q: string, ...b: unknown[]) => (sql.prepare(q).get(...b) as T | undefined) ?? null,
    run: async (q, ...b) => {
      sql.prepare(q).run(...b);
    },
  };
  const mails: { to: string; text: string }[] = [];
  let clock = 1_700_000_000_000;
  let seed = 1;
  const deps: Deps = {
    db,
    now: () => clock,
    randomBytes: (n) => Uint8Array.from({ length: n }, () => (seed = (seed * 48271) % 2147483647) & 255),
    // 테스트 속도를 위해 해시는 가벼운 가짜를 쓴다. 실제 scrypt 는 아래에서 따로 검사한다.
    hashPassword: async (pw) => 'fake:' + pw,
    verifyPassword: async (pw, enc) => enc === 'fake:' + pw,
    isBreached: async (pw) => pw === 'password123456789',
    sendMail: async (to, _s, text) => {
      mails.push({ to, text });
    },
    allowedOrigin: ORIGIN,
    siteUrl: ORIGIN + '/music-lab',
    ...over,
  };
  const app = createApp(deps);
  const call = async (method: string, path: string, body?: unknown, token?: string, origin = ORIGIN) => {
    const headers: Record<string, string> = { Origin: origin, 'CF-Connecting-IP': '203.0.113.7' };
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await app(new Request('https://auth.example' + path, { method, headers, body: body ? JSON.stringify(body) : undefined }));
    return { status: res.status, data: (await res.json()) as Record<string, unknown>, headers: res.headers };
  };
  return { call, mails, tick: (ms: number) => (clock += ms), sql };
}

const PW = '기타 연습은 매일 조금씩 한다';

describe('가입 규칙', () => {
  it('허용한 메일 서비스만 받는다', () => {
    expect(checkEmail('Someone@Gmail.com')).toEqual({ ok: true, email: 'someone@gmail.com', provider: 'Gmail' });
    expect(checkEmail('a@naver.com').ok).toBe(true);
    expect(checkEmail('a@kakao.com').ok).toBe(true);
    expect(checkEmail('a@hanmail.net').ok).toBe(true);
    expect(checkEmail('a@mailinator.com').ok).toBe(false);
    expect(checkEmail('a@10minutemail.com').ok).toBe(false);
    expect(checkEmail('a@gmail.com.evil.io').ok).toBe(false);
    expect(checkEmail('a@@gmail.com').ok).toBe(false);
    expect(checkEmail('.a@gmail.com').ok).toBe(false);
    expect(checkEmail('a..b@gmail.com').ok).toBe(false);
  });
  it('비밀번호는 길이로 검사한다', () => {
    expect(checkPassword('short').ok).toBe(false);
    expect(checkPassword('aaaaaaaaaaaaaaaaaaaa').ok).toBe(false);
    expect(checkPassword(PW).ok).toBe(true);
    expect(checkPassword('myname-is-long-enough', 'myname@gmail.com').ok).toBe(false);
  });
});

describe('계정 서버', () => {
  it('가입, 메일 확인, 로그인, 기록 저장, 로그아웃이 이어진다', async () => {
    const { call, mails } = setup();
    const s = await call('POST', '/auth/signup', { email: 'Learner@Naver.com', password: PW });
    expect(s.status).toBe(200);
    expect(mails).toHaveLength(1);
    expect(mails[0].to).toBe('learner@naver.com');

    // 확인 전에는 로그인할 수 없다.
    expect((await call('POST', '/auth/login', { email: 'learner@naver.com', password: PW })).status).toBe(403);

    const token = /verify=([A-Za-z0-9_-]+)/.exec(mails[0].text)![1];
    expect((await call('POST', '/auth/verify', { token })).status).toBe(200);
    // 확인 토큰은 한 번만 쓸 수 있다.
    expect((await call('POST', '/auth/verify', { token })).status).toBe(400);

    const login = await call('POST', '/auth/login', { email: 'learner@naver.com', password: PW });
    expect(login.status).toBe(200);
    const session = String(login.data.token);
    expect(login.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);

    expect((await call('GET', '/auth/me', undefined, session)).data.email).toBe('learner@naver.com');
    expect((await call('GET', '/progress', undefined, session)).data.rev).toBe(0);
    const put = await call('PUT', '/progress', { baseRev: 0, progress: { completed: { a: 1 } } }, session);
    expect(put.data.rev).toBe(1);
    // 오래된 rev 로 덮어쓰려 하면 거절한다.
    expect((await call('PUT', '/progress', { baseRev: 0, progress: {} }, session)).status).toBe(409);
    expect((await call('GET', '/progress', undefined, session)).data.progress).toEqual({ completed: { a: 1 } });

    expect((await call('POST', '/auth/logout', undefined, session)).status).toBe(200);
    expect((await call('GET', '/auth/me', undefined, session)).status).toBe(401);
  });

  it('허용하지 않은 메일과 유출된 비밀번호는 가입을 막는다', async () => {
    const { call, mails } = setup();
    expect((await call('POST', '/auth/signup', { email: 'x@mailinator.com', password: PW })).status).toBe(400);
    expect((await call('POST', '/auth/signup', { email: 'x@gmail.com', password: 'short' })).status).toBe(400);
    expect((await call('POST', '/auth/signup', { email: 'x@gmail.com', password: 'password123456789' })).status).toBe(400);
    expect(mails).toHaveLength(0);
  });

  it('이미 가입한 메일도 같은 응답을 주어 가입 여부가 드러나지 않는다', async () => {
    const { call, mails } = setup();
    const first = await call('POST', '/auth/signup', { email: 'a@gmail.com', password: PW });
    const token = /verify=([A-Za-z0-9_-]+)/.exec(mails[0].text)![1];
    await call('POST', '/auth/verify', { token });
    const again = await call('POST', '/auth/signup', { email: 'a@gmail.com', password: PW + ' 다시' });
    expect(again.status).toBe(first.status);
    expect(again.data).toEqual(first.data);
    expect(mails).toHaveLength(1);
    // 기존 비밀번호는 그대로다.
    expect((await call('POST', '/auth/login', { email: 'a@gmail.com', password: PW })).status).toBe(200);
  });

  it('틀린 비밀번호와 없는 계정에 같은 문구를 쓰고, 반복 시도를 막는다', async () => {
    const { call, mails, tick } = setup();
    await call('POST', '/auth/signup', { email: 'b@gmail.com', password: PW });
    await call('POST', '/auth/verify', { token: /verify=([A-Za-z0-9_-]+)/.exec(mails[0].text)![1] });
    const wrong = await call('POST', '/auth/login', { email: 'b@gmail.com', password: 'wrong password here' });
    const none = await call('POST', '/auth/login', { email: 'nobody@gmail.com', password: 'wrong password here' });
    expect(wrong.status).toBe(401);
    expect(none.data).toEqual(wrong.data);
    for (let i = 0; i < 9; i++) await call('POST', '/auth/login', { email: 'b@gmail.com', password: 'wrong password here' });
    expect((await call('POST', '/auth/login', { email: 'b@gmail.com', password: PW })).status).toBe(429);
    tick(16 * 60_000);
    expect((await call('POST', '/auth/login', { email: 'b@gmail.com', password: PW })).status).toBe(200);
  });

  it('세션은 30일 뒤 만료되고, 다른 사이트의 요청은 거절한다', async () => {
    const { call, mails, tick } = setup();
    await call('POST', '/auth/signup', { email: 'c@kakao.com', password: PW });
    await call('POST', '/auth/verify', { token: /verify=([A-Za-z0-9_-]+)/.exec(mails[0].text)![1] });
    const session = String((await call('POST', '/auth/login', { email: 'c@kakao.com', password: PW })).data.token);
    expect((await call('GET', '/auth/me', undefined, session, 'https://evil.example')).status).toBe(403);
    tick(31 * 86_400_000);
    expect((await call('GET', '/auth/me', undefined, session)).status).toBe(401);
  });

  it('메일 발송 수단이 없으면 가입을 받지 않는다', async () => {
    const { call } = setup({ sendMail: null });
    expect((await call('POST', '/auth/signup', { email: 'd@gmail.com', password: PW })).status).toBe(503);
  });

  it('탈퇴하면 계정과 기록을 모두 지운다', async () => {
    const { call, mails, sql } = setup();
    await call('POST', '/auth/signup', { email: 'e@gmail.com', password: PW });
    await call('POST', '/auth/verify', { token: /verify=([A-Za-z0-9_-]+)/.exec(mails[0].text)![1] });
    const session = String((await call('POST', '/auth/login', { email: 'e@gmail.com', password: PW })).data.token);
    await call('PUT', '/progress', { baseRev: 0, progress: { x: 1 } }, session);
    expect((await call('DELETE', '/auth/account', { password: PW }, session)).status).toBe(200);
    for (const t of ['users', 'sessions', 'progress', 'email_tokens'])
      expect((sql.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n).toBe(0);
  });

  it('데이터베이스에는 비밀번호와 토큰 원문이 없다', async () => {
    const { call, mails, sql } = setup({ hashPassword, verifyPassword });
    await call('POST', '/auth/signup', { email: 'f@gmail.com', password: PW });
    const verifyToken = /verify=([A-Za-z0-9_-]+)/.exec(mails[0].text)![1];
    await call('POST', '/auth/verify', { token: verifyToken });
    const session = String((await call('POST', '/auth/login', { email: 'f@gmail.com', password: PW })).data.token);
    const dump = JSON.stringify([
      sql.prepare('SELECT * FROM users').get(),
      sql.prepare('SELECT * FROM sessions').get(),
    ]);
    expect(dump).not.toContain(PW);
    expect(dump).not.toContain(session);
    expect(dump).toContain('scrypt$32768$8$3$');
  }, 20_000);
});

describe('비밀번호 해시', () => {
  it('scrypt 해시는 맞는 비밀번호만 통과한다', async () => {
    const h = await hashPassword(PW);
    expect(await verifyPassword(PW, h)).toBe(true);
    expect(await verifyPassword(PW + ' ', h)).toBe(false);
    expect(await verifyPassword(PW, 'scrypt$1048576$8$1$AA==$AA==')).toBe(false);
  }, 20_000);

  it('유출 확인은 해시 앞 5글자만 보낸다', async () => {
    let url = '';
    // "password" 의 SHA-1 은 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8 이다.
    const fake = (async (u: string) => {
      url = u;
      return new Response('1E4C9B93F3F0682250B6CF8331B7EE68FD8:3\r\nAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA:0');
    }) as unknown as typeof fetch;
    expect(await isBreached('password', fake)).toBe(true);
    expect(url).toBe('https://api.pwnedpasswords.com/range/5BAA6');
    expect(await isBreached('other', fake)).toBe(false);
  });
});

describe('브라우저의 회원 탈퇴', () => {
  it('서버가 탈퇴를 처리하지 못하면 로그인 상태와 학습 기록을 그대로 둔다', async () => {
    const { useAccount } = await import('@/store/account');
    const { useProgress } = await import('@/store/progress');
    useProgress.getState().replaceAll({ completed: { 'l1-semitone-whole': 1 } });
    useAccount.setState({ email: 'a@gmail.com', token: 'x'.repeat(40), expiresAt: Date.now() + 1000 });
    await expect(useAccount.getState().deleteAccount('pw', { clearLocal: true })).rejects.toThrow();
    expect(useAccount.getState().token).toBe('x'.repeat(40));
    expect(useProgress.getState().completed).toEqual({ 'l1-semitone-whole': 1 });
  });
});
