/**
 * Music Lab 이메일 계정 서버
 *
 * Cloudflare Workers와 D1에서 돌도록 만든 코드다. 저장소, 시간, 난수, 메일 발송, 해시를 밖에서 넣어 주므로
 * 테스트에서는 메모리 저장소로 같은 코드를 실행한다. 보안 설계는 docs/SECURITY.md 2부에 있다.
 */
import { checkEmail, checkPassword } from '../../src/auth/policy';

export interface Db {
  first<T>(sql: string, ...binds: unknown[]): Promise<T | null>;
  run(sql: string, ...binds: unknown[]): Promise<void>;
}

export interface Deps {
  db: Db;
  now: () => number;
  randomBytes: (n: number) => Uint8Array;
  hashPassword: (pw: string) => Promise<string>;
  verifyPassword: (pw: string, encoded: string) => Promise<boolean>;
  /** 유출된 비밀번호면 true. 확인할 수 없으면 false 를 돌려주고 가입을 막지 않는다. */
  isBreached: (pw: string) => Promise<boolean>;
  /** 확인 메일 발송. 발송 수단이 없으면 null */
  sendMail: ((to: string, subject: string, text: string) => Promise<void>) | null;
  /** 허용할 사이트 주소. 예: https://pauly-archive.github.io */
  allowedOrigin: string;
  /** 확인 링크가 열릴 사이트 주소. 예: https://pauly-archive.github.io/music-lab */
  siteUrl: string;
}

const DAY = 86_400_000;
const SESSION_TTL = 30 * DAY;
const VERIFY_TTL = DAY;
const LIMIT_WINDOW = 15 * 60_000;
const LIMIT_LOGIN = 10;
const LIMIT_SIGNUP = 5;
const MAX_BODY = 200_000;

/** 계정이 있든 없든 같은 문구를 돌려주어 가입 여부가 드러나지 않게 한다. */
const SIGNUP_DONE = '확인 메일을 보냈습니다. 메일의 링크를 눌러 가입을 마쳐 주세요.';
const LOGIN_FAIL = '이메일 또는 비밀번호가 맞지 않습니다.';

export function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function createApp(d: Deps) {
  // 없는 계정으로 로그인할 때도 해시 검증 시간을 똑같이 쓰기 위한 값
  let dummyHash: Promise<string> | null = null;
  const dummy = () => (dummyHash ??= d.hashPassword(b64url(d.randomBytes(24))));

  const cors = (origin: string | null): Record<string, string> =>
    origin === d.allowedOrigin
      ? {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '600',
          Vary: 'Origin',
        }
      : { Vary: 'Origin' };

  const json = (status: number, body: unknown, origin: string | null) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(origin) },
    });

  async function body(req: Request): Promise<Record<string, unknown>> {
    const text = await req.text();
    if (text.length > MAX_BODY) throw new HttpError(413, '요청이 너무 큽니다.');
    try {
      const v = JSON.parse(text) as unknown;
      if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>;
    } catch {
      /* 아래에서 처리 */
    }
    throw new HttpError(400, '요청 형식이 올바르지 않습니다.');
  }

  /** 정해진 시간 안에 시도 횟수를 넘으면 막는다. key 에는 이메일이나 IP의 해시만 쓴다. */
  async function limit(key: string, max: number) {
    const now = d.now();
    const row = await d.db.first<{ count: number; window_start: number }>('SELECT count, window_start FROM attempts WHERE key = ?', key);
    if (!row || now - row.window_start > LIMIT_WINDOW) {
      await d.db.run('INSERT OR REPLACE INTO attempts (key, count, window_start) VALUES (?, 1, ?)', key, now);
      return;
    }
    if (row.count >= max) throw new HttpError(429, '시도가 너무 많습니다. 15분 뒤에 다시 해 주세요.');
    await d.db.run('UPDATE attempts SET count = count + 1 WHERE key = ?', key);
  }

  async function newToken() {
    const token = b64url(d.randomBytes(32));
    return { token, hash: await sha256Hex(token) };
  }

  async function sessionUser(req: Request) {
    const auth = req.headers.get('Authorization') ?? '';
    const m = /^Bearer ([A-Za-z0-9_-]{20,100})$/.exec(auth);
    if (!m) throw new HttpError(401, '로그인이 필요합니다.');
    const hash = await sha256Hex(m[1]);
    const row = await d.db.first<{ user_id: string; expires_at: number; email: string }>(
      'SELECT s.user_id, s.expires_at, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?',
      hash,
    );
    if (!row || row.expires_at < d.now()) {
      if (row) await d.db.run('DELETE FROM sessions WHERE token_hash = ?', hash);
      throw new HttpError(401, '로그인이 만료되었습니다. 다시 로그인해 주세요.');
    }
    return { id: row.user_id, email: row.email, tokenHash: hash };
  }

  async function signup(req: Request, ip: string) {
    const b = await body(req);
    const e = checkEmail(String(b.email ?? ''));
    if (!e.ok) throw new HttpError(400, e.reason);
    const pw = String(b.password ?? '');
    const p = checkPassword(pw, e.email);
    if (!p.ok) throw new HttpError(400, p.reason);
    if (!d.sendMail) throw new HttpError(503, '확인 메일을 보낼 수 없어 지금은 가입을 받지 않습니다.');
    await limit('signup-ip:' + (await sha256Hex(ip)), LIMIT_SIGNUP);
    if (await d.isBreached(pw)) throw new HttpError(400, '유출된 적이 있는 비밀번호입니다. 다른 비밀번호를 정해 주세요.');

    const existing = await d.db.first<{ id: string; email_verified_at: number | null }>(
      'SELECT id, email_verified_at FROM users WHERE email = ?',
      e.email,
    );
    if (existing?.email_verified_at) return SIGNUP_DONE;
    const now = d.now();
    let userId = existing?.id;
    const hash = await d.hashPassword(pw);
    if (userId) await d.db.run('UPDATE users SET password_hash = ? WHERE id = ?', hash, userId);
    else {
      userId = b64url(d.randomBytes(16));
      await d.db.run('INSERT INTO users (id, email, email_verified_at, password_hash, created_at) VALUES (?, ?, NULL, ?, ?)', userId, e.email, hash, now);
    }
    const t = await newToken();
    await d.db.run('DELETE FROM email_tokens WHERE user_id = ?', userId);
    await d.db.run('INSERT INTO email_tokens (token_hash, user_id, expires_at) VALUES (?, ?, ?)', t.hash, userId, now + VERIFY_TTL);
    const link = `${d.siteUrl}/login?verify=${t.token}`;
    await d.sendMail(e.email, 'Music Lab 가입 확인', `아래 링크를 열면 가입이 끝납니다. 링크는 24시간 동안 한 번만 쓸 수 있습니다.\n\n${link}\n\n가입한 적이 없다면 이 메일을 무시해 주세요.`);
    return SIGNUP_DONE;
  }

  async function verify(req: Request) {
    const b = await body(req);
    const token = String(b.token ?? '');
    if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) throw new HttpError(400, '확인 링크가 올바르지 않습니다.');
    const hash = await sha256Hex(token);
    const row = await d.db.first<{ user_id: string; expires_at: number }>('SELECT user_id, expires_at FROM email_tokens WHERE token_hash = ?', hash);
    await d.db.run('DELETE FROM email_tokens WHERE token_hash = ?', hash);
    if (!row || row.expires_at < d.now()) throw new HttpError(400, '확인 링크가 만료되었거나 이미 쓰였습니다. 다시 가입해 주세요.');
    await d.db.run('UPDATE users SET email_verified_at = ? WHERE id = ? AND email_verified_at IS NULL', d.now(), row.user_id);
    return '가입이 끝났습니다. 이제 로그인할 수 있습니다.';
  }

  async function login(req: Request, ip: string) {
    const b = await body(req);
    const e = checkEmail(String(b.email ?? ''));
    const pw = String(b.password ?? '');
    const emailKey = e.ok ? e.email : String(b.email ?? '').trim().toLowerCase();
    await limit('login-ip:' + (await sha256Hex(ip)), LIMIT_LOGIN * 3);
    await limit('login-email:' + (await sha256Hex(emailKey)), LIMIT_LOGIN);
    const user = e.ok && pw.length <= 1024
      ? await d.db.first<{ id: string; email: string; password_hash: string; email_verified_at: number | null }>(
          'SELECT id, email, password_hash, email_verified_at FROM users WHERE email = ?',
          e.email,
        )
      : null;
    const ok = await d.verifyPassword(pw.slice(0, 1024), user?.password_hash ?? (await dummy()));
    if (!user || !ok) throw new HttpError(401, LOGIN_FAIL);
    if (!user.email_verified_at) throw new HttpError(403, '메일 확인이 끝나지 않았습니다. 가입 확인 메일의 링크를 열어 주세요.');
    const t = await newToken();
    const now = d.now();
    await d.db.run('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)', t.hash, user.id, now + SESSION_TTL, now);
    await d.db.run('DELETE FROM attempts WHERE key = ?', 'login-email:' + (await sha256Hex(emailKey)));
    return { token: t.token, email: user.email, expiresAt: now + SESSION_TTL };
  }

  async function route(req: Request): Promise<unknown> {
    const url = new URL(req.url);
    const ip = req.headers.get('CF-Connecting-IP') ?? 'unknown';
    const key = `${req.method} ${url.pathname}`;
    switch (key) {
      case 'POST /auth/signup':
        return { message: await signup(req, ip) };
      case 'POST /auth/verify':
        return { message: await verify(req) };
      case 'POST /auth/login':
        return login(req, ip);
      case 'POST /auth/logout': {
        const u = await sessionUser(req);
        await d.db.run('DELETE FROM sessions WHERE token_hash = ?', u.tokenHash);
        return { ok: true };
      }
      case 'GET /auth/me': {
        const u = await sessionUser(req);
        return { email: u.email };
      }
      case 'DELETE /auth/account': {
        const u = await sessionUser(req);
        const b = await body(req);
        const row = await d.db.first<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = ?', u.id);
        if (!row || !(await d.verifyPassword(String(b.password ?? '').slice(0, 1024), row.password_hash))) throw new HttpError(401, LOGIN_FAIL);
        for (const t of ['sessions', 'email_tokens', 'progress']) await d.db.run(`DELETE FROM ${t} WHERE user_id = ?`, u.id);
        await d.db.run('DELETE FROM users WHERE id = ?', u.id);
        return { ok: true };
      }
      case 'GET /progress': {
        const u = await sessionUser(req);
        const row = await d.db.first<{ rev: number; data: string; updated_at: number }>('SELECT rev, data, updated_at FROM progress WHERE user_id = ?', u.id);
        return row ? { rev: row.rev, updatedAt: row.updated_at, progress: JSON.parse(row.data) as unknown } : { rev: 0, updatedAt: 0, progress: null };
      }
      case 'PUT /progress': {
        const u = await sessionUser(req);
        const b = await body(req);
        const base = Number(b.baseRev);
        if (!Number.isInteger(base) || base < 0 || !b.progress || typeof b.progress !== 'object') throw new HttpError(400, '요청 형식이 올바르지 않습니다.');
        const cur = await d.db.first<{ rev: number }>('SELECT rev FROM progress WHERE user_id = ?', u.id);
        // 다른 기기가 먼저 저장했으면 거절한다. 브라우저가 서버 기록을 받아 병합한 뒤 다시 보낸다.
        if ((cur?.rev ?? 0) !== base) throw new HttpError(409, '다른 기기에서 먼저 저장했습니다.');
        const now = d.now();
        await d.db.run(
          'INSERT INTO progress (user_id, rev, data, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET rev = excluded.rev, data = excluded.data, updated_at = excluded.updated_at',
          u.id,
          base + 1,
          JSON.stringify(b.progress),
          now,
        );
        return { rev: base + 1, updatedAt: now };
      }
      default:
        throw new HttpError(404, '없는 주소입니다.');
    }
  }

  return async function handle(req: Request): Promise<Response> {
    const origin = req.headers.get('Origin');
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    // 다른 사이트에서 오는 요청은 받지 않는다.
    if (origin && origin !== d.allowedOrigin) return json(403, { error: '허용되지 않은 사이트입니다.' }, null);
    try {
      return json(200, await route(req), origin);
    } catch (err) {
      if (err instanceof HttpError) return json(err.status, { error: err.message }, origin);
      // 내부 오류 내용은 응답과 로그에 남기지 않는다. 비밀번호나 이메일이 섞일 수 있기 때문이다.
      return json(500, { error: '서버 오류가 났습니다. 잠시 뒤 다시 해 주세요.' }, origin);
    }
  };
}
