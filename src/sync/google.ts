/**
 * Google Identity Services 토큰 로그인
 *
 * 서버가 없으므로 브라우저에서 액세스 토큰만 받는다. 토큰은 store/cloud.ts가 sessionStorage에만 보관한다.
 * 토큰은 보통 한 시간 뒤 만료되고, 그 뒤에는 다시 연결 버튼으로 새로 받는다.
 */

export const GOOGLE_SCOPES = 'openid email profile https://www.googleapis.com/auth/drive.appdata';
const GSI_SRC = 'https://accounts.google.com/gsi/client';

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface TokenClient {
  requestAccessToken(overrides?: { prompt?: string; login_hint?: string }): void;
}

interface GoogleOAuth2 {
  initTokenClient(config: {
    client_id: string;
    scope: string;
    callback: (r: TokenResponse) => void;
    error_callback?: (e: { type?: string; message?: string }) => void;
  }): TokenClient;
  revoke(token: string, done?: () => void): void;
}

declare global {
  interface Window {
    google?: { accounts?: { oauth2?: GoogleOAuth2; id?: import('./pauly').GsiId } };
  }
}

let loading: Promise<GoogleOAuth2> | null = null;

function loadGsi(): Promise<GoogleOAuth2> {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google.accounts.oauth2);
  loading ??= new Promise<GoogleOAuth2>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src^="https://accounts.google.com/gsi/client"]');
    const s = existing ?? document.createElement('script');
    if (!existing) s.src = GSI_SRC;
    s.async = true;
    s.addEventListener('load', () => (window.google?.accounts?.oauth2 ? resolve(window.google.accounts.oauth2) : reject(new Error('구글 로그인 도구를 불러오지 못했습니다.'))), { once: true });
    s.addEventListener('error', () => {
      loading = null;
      s.remove();
      reject(new Error('구글 로그인 도구를 불러오지 못했습니다. 네트워크나 광고 차단 설정을 확인하세요.'));
    }, { once: true });
    if (!existing) document.head.appendChild(s);
  });
  return loading;
}

/** 페이지에 들어오면 미리 불러 두어 버튼을 누르는 순간 팝업이 막히지 않게 한다. */
export function preloadGoogle(): void {
  void loadGsi().catch(() => undefined);
}

export interface Token {
  accessToken: string;
  expiresAt: number;
}

/**
 * 구글 동의 팝업을 열어 토큰을 받는다. 반드시 사용자의 클릭 안에서 불러야 한다.
 * silent가 참이면 이미 동의한 사용자는 동의 화면 없이 바로 받는다.
 */
export async function requestToken(clientId: string, opts: { silent?: boolean; hint?: string } = {}): Promise<Token> {
  const oauth2 = await loadGsi();
  return new Promise<Token>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_SCOPES,
      callback: (r) => {
        if (r.error || !r.access_token) reject(new Error(r.error_description || r.error || '구글 로그인을 마치지 못했습니다.'));
        else resolve({ accessToken: r.access_token, expiresAt: Date.now() + (r.expires_in ?? 3600) * 1000 - 60_000 });
      },
      error_callback: (e) => reject(new Error(e.type === 'popup_closed' ? '로그인 창이 닫혔습니다.' : e.message || '구글 로그인 창을 열지 못했습니다.')),
    });
    client.requestAccessToken({ prompt: opts.silent ? '' : 'consent', login_hint: opts.hint });
  });
}

export function revokeToken(token: string): void {
  window.google?.accounts?.oauth2?.revoke(token);
}
