/**
 * 비밀번호 해시 (scrypt)
 *
 * OWASP Password Storage Cheat Sheet가 같은 수준으로 제시한 scrypt 설정 가운데
 * N=2^15 (32MiB), r=8, p=3 을 쓴다. Cloudflare Workers는 isolate 메모리가 128MB이고
 * 실행 중 WebAssembly 컴파일을 허용하지 않으므로, 순수 JavaScript 구현(@noble/hashes)을 쓰고
 * 128MiB가 필요한 N=2^17 설정은 고르지 않는다.
 */
import { scryptAsync } from '@noble/hashes/scrypt.js';

export const SCRYPT = { N: 2 ** 15, r: 8, p: 3, dkLen: 32 } as const;

const toB64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function hashPassword(pw: string, salt: Uint8Array = crypto.getRandomValues(new Uint8Array(16))): Promise<string> {
  const dk = await scryptAsync(pw.normalize('NFKC'), salt, SCRYPT);
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, toB64(salt), toB64(dk)].join('$');
}

export async function verifyPassword(pw: string, encoded: string): Promise<boolean> {
  const parts = encoded.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [N, r, p] = parts.slice(1, 4).map(Number);
  if (!(N >= 2 ** 10 && N <= 2 ** 16 && r >= 1 && r <= 16 && p >= 1 && p <= 16)) return false;
  const salt = fromB64(parts[4]);
  const want = fromB64(parts[5]);
  const got = await scryptAsync(pw.normalize('NFKC'), salt, { N, r, p, dkLen: want.length });
  // 걸린 시간으로 일치 여부가 드러나지 않도록 끝까지 비교한다.
  let diff = got.length ^ want.length;
  for (let i = 0; i < want.length; i++) diff |= got[i] ^ want[i];
  return diff === 0;
}

/**
 * Have I Been Pwned의 Pwned Passwords 범위 API로 유출 여부를 확인한다.
 * SHA-1 해시의 앞 5글자만 보내므로 비밀번호나 전체 해시는 밖으로 나가지 않는다.
 * API 키가 필요 없다. 응답을 받지 못하면 가입을 막지 않고 false 를 돌려준다.
 */
export async function isBreached(pw: string, fetcher: typeof fetch = fetch): Promise<boolean> {
  try {
    const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(pw));
    const hex = [...new Uint8Array(buf)]
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    const res = await fetcher(`https://api.pwnedpasswords.com/range/${hex.slice(0, 5)}`, {
      headers: { 'Add-Padding': 'true', 'User-Agent': 'MusicLabAuth/1.0' },
    });
    if (!res.ok) return false;
    const rest = hex.slice(5);
    for (const line of (await res.text()).split('\n')) {
      const [suffix, count] = line.trim().split(':');
      if (suffix === rest && Number(count) > 0) return true;
    }
    return false;
  } catch {
    return false;
  }
}
