/**
 * Cloudflare Workers 진입점. D1 바인딩과 환경 변수를 app.ts 에 연결한다.
 * 배포 방법과 필요한 설정은 docs/SECURITY.md 2부에 있다.
 */
import { createApp, type Db } from './app';
import { hashPassword, isBreached, verifyPassword } from './password';

interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
}
interface D1Database {
  prepare(sql: string): D1Statement;
}

export interface Env {
  DB: D1Database;
  /** 예: https://pauly-archive.github.io */
  ALLOWED_ORIGIN: string;
  /** 예: https://pauly-archive.github.io/music-lab */
  SITE_URL: string;
  /** 메일 발송 서비스의 HTTP 주소와 보내는 주소. 토큰은 wrangler secret 으로만 넣는다. 셋 중 하나라도 없으면 가입을 받지 않는다. */
  MAIL_ENDPOINT?: string;
  MAIL_TOKEN?: string;
  MAIL_FROM?: string;
}

function d1(db: D1Database): Db {
  return {
    first: (sql, ...b) => db.prepare(sql).bind(...b).first(),
    run: async (sql, ...b) => {
      await db.prepare(sql).bind(...b).run();
    },
  };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { MAIL_ENDPOINT, MAIL_TOKEN, MAIL_FROM } = env;
    const sendMail =
      MAIL_ENDPOINT && MAIL_TOKEN && MAIL_FROM
        ? async (to: string, subject: string, text: string) => {
            const res = await fetch(MAIL_ENDPOINT, {
              method: 'POST',
              headers: { Authorization: `Bearer ${MAIL_TOKEN}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({ from: MAIL_FROM, to, subject, text }),
            });
            if (!res.ok) throw new Error('mail failed');
          }
        : null;
    const app = createApp({
      db: d1(env.DB),
      now: () => Date.now(),
      randomBytes: (n) => crypto.getRandomValues(new Uint8Array(n)),
      hashPassword: (pw) => hashPassword(pw),
      verifyPassword,
      isBreached: (pw) => isBreached(pw),
      sendMail,
      allowedOrigin: env.ALLOWED_ORIGIN,
      siteUrl: env.SITE_URL,
    });
    return app(req);
  },
};
