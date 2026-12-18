/**
 * 구글 OAuth 클라이언트 ID
 *
 * Google Cloud Console에서 웹 애플리케이션 유형으로 발급한 값이다. 발급 방법은 docs/SECURITY.md에 있다.
 * 클라이언트 ID는 공개되어도 되는 값이며 비밀번호나 비밀 키가 아니다.
 * 비어 있으면 화면에서 구글 로그인을 숨기고 설정이 필요하다고 안내한다.
 * 개발할 때는 환경 변수 VITE_GOOGLE_CLIENT_ID로 덮어쓸 수 있다.
 */
const COMMITTED_CLIENT_ID = '297174594193-r6801jnhgkg6turee9nhutbdujpsqc5s.apps.googleusercontent.com';

export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID || COMMITTED_CLIENT_ID;
