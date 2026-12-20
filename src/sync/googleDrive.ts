/**
 * 구글 드라이브 앱 전용 폴더 접근
 *
 * appDataFolder는 이 앱의 클라이언트 ID로만 읽고 쓸 수 있는 숨김 폴더다.
 * 사용자의 다른 드라이브 파일은 볼 수 없고, 사이트 운영자도 이 데이터에 접근할 수 없다.
 * fetch를 인자로 받아 테스트에서 가짜 응답으로 검사한다.
 */
import { SYNC_FILE_NAME } from './merge';

const DRIVE = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const USERINFO = 'https://www.googleapis.com/oauth2/v3/userinfo';

export type Fetch = typeof fetch;

export class AuthError extends Error {
  constructor() {
    super('구글 인증이 만료되었거나 취소되었습니다.');
    this.name = 'AuthError';
  }
}

export class DriveError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'DriveError';
  }
}

async function call(f: Fetch, token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const res = await f(url, { ...init, headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${token}` } });
  if (res.status === 401 || res.status === 403) throw new AuthError();
  if (!res.ok) throw new DriveError(res.status, `구글 드라이브 요청이 실패했습니다. 상태 ${res.status}`);
  return res;
}

export interface UserInfo {
  email: string;
  name: string;
}

export async function getUserInfo(f: Fetch, token: string): Promise<UserInfo> {
  const j = (await (await call(f, token, USERINFO)).json()) as { email?: unknown; name?: unknown };
  return { email: typeof j.email === 'string' ? j.email : '', name: typeof j.name === 'string' ? j.name : '' };
}

export async function findSyncFile(f: Fetch, token: string): Promise<string | null> {
  const q = encodeURIComponent(`name = '${SYNC_FILE_NAME}' and trashed = false`);
  const url = `${DRIVE}/files?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime)&orderBy=modifiedTime desc&pageSize=1`;
  const j = (await (await call(f, token, url)).json()) as { files?: { id: string }[] };
  return j.files?.[0]?.id ?? null;
}

export async function readFile(f: Fetch, token: string, id: string): Promise<unknown> {
  const res = await call(f, token, `${DRIVE}/files/${encodeURIComponent(id)}?alt=media`);
  try {
    return await res.json();
  } catch {
    return null;
  }
}

/** 파일이 없으면 만들고, 있으면 내용을 바꾼다. 파일 id를 돌려준다. */
export async function writeFile(f: Fetch, token: string, id: string | null, data: unknown): Promise<string> {
  const body = JSON.stringify(data);
  if (id) {
    await call(f, token, `${UPLOAD}/files/${encodeURIComponent(id)}?uploadType=media`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    return id;
  }
  const boundary = `music-lab-${Math.random().toString(36).slice(2)}`;
  const meta = JSON.stringify({ name: SYNC_FILE_NAME, parents: ['appDataFolder'], mimeType: 'application/json' });
  const multipart =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
  const res = await call(f, token, `${UPLOAD}/files?uploadType=multipart&fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: multipart,
  });
  const j = (await res.json()) as { id?: string };
  if (!j.id) throw new DriveError(500, '구글 드라이브에 파일을 만들지 못했습니다.');
  return j.id;
}

export async function deleteFile(f: Fetch, token: string, id: string): Promise<void> {
  await call(f, token, `${DRIVE}/files/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/** 드라이브 가져오기 계정이 인증된 ID 토큰의 주체와 같은지 확인합니다. */
export async function getDriveSubject(f: Fetch, token: string): Promise<string> {
  const j = (await (await call(f, token, USERINFO)).json()) as { sub?: unknown };
  return typeof j.sub === 'string' ? j.sub : '';
}
