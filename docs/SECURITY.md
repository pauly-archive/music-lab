# 계정과 보안 설계

이 문서는 두 부분으로 되어 있습니다.
1부는 지금 배포된 구글 로그인과 동기화의 보안 구조입니다.
2부는 이메일 회원가입의 보안 설계와 구현입니다.

마지막 확인: 2026-12-18

## 1부. 구글 로그인과 동기화

### 구조

| 항목 | 내용 |
| --- | --- |
| 로그인 | Google Identity Services 토큰 방식. 브라우저가 구글에서 액세스 토큰을 직접 받습니다 |
| 요청 권한 | openid, email, profile, drive.appdata |
| 저장 위치 | 사용자 본인의 구글 드라이브 appDataFolder에 있는 JSON 파일 하나 |
| 서버 | 없음. 사이트는 GitHub Pages의 정적 파일뿐입니다 |
| 토큰 보관 | sessionStorage. 탭을 닫으면 지워지고, 보통 한 시간 뒤 만료됩니다 |
| 브라우저에 남는 정보 | 연결 여부, 이메일, 이름, 마지막 동기화 rev와 시각. LocalStorage에 저장합니다 |

### 이 구조를 고른 이유

1. 서버와 데이터베이스가 없으면 유출될 사용자 데이터 저장소도 없습니다. 비밀번호를 받지 않으므로 비밀번호 유출도 없습니다.
2. drive.appdata 권한은 이 앱이 만든 숨김 폴더만 읽고 씁니다. 사용자의 다른 드라이브 파일은 볼 수 없습니다.
3. 운영자도 사용자의 기록을 볼 수 없습니다. 기록은 각 사용자의 드라이브에만 있습니다.
4. 비용이 들지 않습니다.

### 검토했지만 쓰지 않은 방식

| 방식 | 쓰지 않은 이유 |
| --- | --- |
| 저장소에 기록을 커밋하는 방식 | 저장소가 공개이므로 모든 사용자의 기록이 공개됩니다. 브라우저에서 커밋하려면 쓰기 권한 토큰을 페이지에 넣어야 해서 누구나 저장소를 바꿀 수 있게 됩니다 |
| 클라이언트 비밀 값을 쓰는 OAuth 방식 | 정적 사이트에서는 비밀 값을 숨길 수 없습니다 |
| 액세스 토큰을 LocalStorage에 영구 저장 | 탭과 기기를 닫아도 남아 노출 기간이 길어집니다 |

### 남은 위험과 대응

| 위험 | 대응 |
| --- | --- |
| 사이트에 악성 스크립트가 들어가는 XSS | React가 기본으로 글자를 이스케이프하고, dangerouslySetInnerHTML을 쓰지 않습니다. 원격에서 받은 기록은 parseSyncDoc으로 형식을 검사하고, 즐겨찾기 경로는 /로 시작하는 내부 경로만 받습니다 |
| 토큰 탈취 | 권한은 drive.appdata로 좁혔고 만료가 짧습니다. 로그아웃하면 토큰을 폐기합니다 |
| 두 기기의 동시 변경 | 병합 규칙으로 합칩니다. 한쪽에서 지운 항목이 되살아날 수 있다는 점을 화면에 안내합니다 |
| 잘못된 원격 파일 | 앱 이름, 종류, 버전, rev를 검사하고 맞지 않으면 무시합니다 |

### 회원 탈퇴

로그인 화면의 회원 탈퇴에서 구글 연결 탈퇴를 누르면 드라이브 appDataFolder의 기록 파일을 지우고 구글 접근 권한을 해제합니다.
토큰이 만료된 상태면 기록을 지우기 위해 구글 확인을 한 번 더 받습니다. 파일을 지우지 못하면 탈퇴를 멈추고 연결 상태를 그대로 둡니다.
구글 계정 자체는 지우지 않습니다. 이 브라우저의 학습 기록도 지울지는 사용자가 고릅니다.

### 운영자가 할 일

1. Google Cloud Console에서 OAuth 동의 화면을 만들고 웹 애플리케이션 클라이언트 ID를 발급합니다.
2. 승인된 자바스크립트 원본에 https://pauly-archive.github.io 를 넣습니다. 개발용으로 http://localhost:5173 도 넣을 수 있습니다.
3. Google Drive API를 사용 설정합니다.
4. 발급한 클라이언트 ID를 src/sync/config.ts에 넣습니다. 클라이언트 ID는 공개되어도 되는 값입니다.
5. 동의 화면이 테스트 상태이면 테스트 사용자로 등록한 계정만 로그인할 수 있습니다.

## 2부. 이메일 회원가입

상태: 화면, 서버 코드, 테스트까지 만들었고 서버는 아직 배포하지 않았습니다.
서버 주소(VITE_AUTH_API)가 비어 있으면 로그인 화면의 가입 양식은 입력 규칙만 보여 주고 보내기 버튼은 꺼집니다.

### 왜 서버가 필요한가

비밀번호 확인은 반드시 서버에서 해야 합니다. 브라우저에서 확인하면 누구나 검사 코드를 건너뛸 수 있습니다.
GitHub Pages는 정적 파일만 제공하므로 서버와 데이터베이스를 따로 둡니다.

### 구성

| 구성 요소 | 선택 | 파일 |
| --- | --- | --- |
| 서버 | Cloudflare Workers | worker/src/index.ts, worker/src/app.ts |
| 데이터베이스 | Cloudflare D1, SQLite 기반 | worker/schema.sql |
| 가입 규칙 | 브라우저와 서버가 같은 코드 사용 | src/auth/policy.ts |
| 화면 | 로그인 화면, 이메일 계정 동기화 | src/features/my/LoginPage.tsx, src/store/account.ts |

app.ts는 저장소, 시간, 난수, 해시, 메일 발송을 밖에서 받습니다. 테스트(src/tests/auth.test.ts)는 Node에 들어 있는 SQLite로 schema.sql을 그대로 만들어 같은 코드를 실행합니다.

### 가입 메일 제한

1. 스팸 가입을 막기 위해 허용 목록 방식을 씁니다. Gmail, 네이버, 카카오, 다음과 한메일, 네이트, iCloud, Outlook과 Hotmail과 Live, Yahoo, Proton 도메인만 받습니다.
2. 일회용 메일 도메인은 계속 새로 생기므로 차단 목록 방식은 쓰지 않습니다.
3. 허용한 도메인이라도 메일 확인 링크를 열어야 계정이 활성화됩니다. 확인 링크는 24시간 동안 한 번만 쓸 수 있습니다.

### 비밀번호 저장

1. scrypt, N=2^15(32MiB), r=8, p=3, 솔트 16바이트, 결과 32바이트를 씁니다. OWASP Password Storage Cheat Sheet가 같은 수준으로 제시한 설정 가운데 하나입니다.
2. Argon2id나 N=2^17 설정을 고르지 않은 이유: Cloudflare Workers는 실행 중 WebAssembly 컴파일을 허용하지 않고, isolate 메모리가 128MB입니다. 그래서 순수 JavaScript 구현(@noble/hashes)으로 메모리 32MiB 설정을 씁니다.
3. 이 계산은 Workers 무료 플랜의 요청당 CPU 10ms를 넘으므로 Workers Paid 플랜이 필요합니다. CPU 제한에 맞추려고 설정을 권장값보다 낮추지 않습니다.
4. 비교는 걸린 시간으로 결과가 드러나지 않도록 끝까지 합니다.

### 비밀번호 규칙

1. 길이 15자 이상, 128자 이하. 다중 인증이 없을 때의 NIST SP800-63B 기준이며, 문자 종류 조합과 주기적 변경은 강제하지 않습니다.
2. 같은 글자만 반복한 것과 이메일 아이디가 들어간 것은 거부합니다.
3. Have I Been Pwned의 Pwned Passwords 범위 API로 유출된 비밀번호를 거부합니다. SHA-1 해시의 앞 5글자만 보내고 Add-Padding 머리글을 씁니다. 응답을 받지 못하면 가입을 막지 않습니다.

### 세션

1. 로그인하면 32바이트 무작위 토큰을 만들고, 데이터베이스에는 SHA-256 해시만 저장합니다. 세션은 30일 뒤 만료됩니다.
2. 토큰은 쿠키가 아니라 Authorization 머리글로 보냅니다. 사이트(github.io)와 서버의 도메인이 달라 브라우저가 서버 쿠키를 제3자 쿠키로 막을 수 있기 때문입니다.
3. 그 대가로 토큰이 브라우저 LocalStorage에 있어, 사이트에 악성 스크립트가 들어오면 토큰을 읽을 수 있습니다. 외부 스크립트는 구글 로그인 스크립트만 쓰고, 사용자 입력을 HTML로 넣지 않습니다. 같은 상위 도메인을 쓰게 되면 HttpOnly 쿠키로 바꿉니다.
4. 쿠키를 쓰지 않으므로 CSRF 토큰은 필요 없습니다. 서버는 허용한 사이트 주소(ALLOWED_ORIGIN)가 아닌 Origin의 요청을 거절합니다.

### 공격 대응

| 공격 | 대응 |
| --- | --- |
| 비밀번호 대입 | 이메일 기준 15분에 10번, IP 기준 30번을 넘으면 거절. 로그인에 성공하면 이메일 기준 횟수를 지움 |
| 가입 폭주 | IP 기준 15분에 5번 |
| 계정 존재 확인 | 가입 응답은 계정이 있든 없든 같고, 로그인 실패 문구도 같음. 없는 계정도 가짜 해시로 같은 시간 동안 검증 |
| SQL 주입 | prepared statement와 bind만 사용 |
| 큰 요청 | 본문 200KB 초과는 거절, 비밀번호는 1024자까지만 검증 |
| 로그 유출 | 오류 내용, 비밀번호, 토큰, 이메일을 응답과 로그에 남기지 않음. 속도 제한 키도 해시로 저장 |
| 기록 덮어쓰기 | 학습 기록 저장은 rev가 맞을 때만 받고, 다르면 409로 거절한 뒤 브라우저가 병합해 다시 보냄 |

### 회원 탈퇴

로그인 화면의 회원 탈퇴에서 비밀번호를 다시 확인한 뒤 계정, 세션, 확인 토큰, 서버의 학습 기록을 모두 지웁니다.
서버가 거절하면 로그인 상태를 그대로 둡니다. 이 브라우저의 학습 기록도 지울지는 사용자가 고릅니다.

### 배포하려면 운영자가 할 일

1. Cloudflare 계정을 만들고 Workers Paid 플랜을 켭니다.
2. worker/wrangler.toml.example을 wrangler.toml로 복사하고, D1 데이터베이스를 만들어 schema.sql을 실행합니다.
3. 메일 발송 서비스를 정해 MAIL_ENDPOINT, MAIL_FROM을 넣고, 토큰은 wrangler secret으로만 넣습니다. 메일 발송 수단이 없으면 서버는 가입을 받지 않습니다.
4. 서버 주소를 GitHub 저장소 변수 VITE_AUTH_API에 넣으면 다음 배포부터 가입 양식이 켜집니다.
5. 개인정보 처리방침을 사이트에 둡니다.
6. 세션 유지 기간을 정합니다. 지금 설계는 30일이고, 배포된 구글 로그인은 탭 세션에서 1시간까지만 유지합니다. 두 기준을 맞출지는 배포 전에 정합니다.

## 책임의 한계

1. Music Lab은 저장소 주인이 개인 공부를 위해 만든 비영리 프로젝트이며 어떤 수익도 얻지 않습니다.
2. 이 문서의 보안 설계는 최선을 다한 것이지만 완전한 보안을 보장하지 않습니다. 사이트와 코드는 있는 그대로 제공됩니다.
3. 외부 서비스인 구글, GitHub, Cloudflare, 음원 배포 서버의 장애나 보안 사고, 사용자 기기와 브라우저의 문제로 생긴 손해에 대해 운영자는 관련 법이 허용하는 최대 범위에서 책임지지 않습니다.
4. 이 코드를 가져다 계정 서버를 운영하는 사람은 그 서버의 보안, 개인정보 보호, 법적 의무를 스스로 책임집니다.
5. 라이선스 범위와 나머지 면책 내용은 저장소의 NOTICE 문서에 있습니다.

## 보안 문제 신고

취약점을 찾으시면 비밀번호, 토큰, 개인정보를 빼고 GitHub 이슈로 알려 주세요. 재현 방법만 적어 주시면 됩니다.

## 참고 자료

- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [Cloudflare D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)
- [Cloudflare Workers web standards](https://developers.cloudflare.com/workers/runtime-apis/web-standards/)
- [Have I Been Pwned API v3](https://haveibeenpwned.com/API/v3)
- [Google Identity Services, token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model)
- [Google Drive API, application data folder](https://developers.google.com/workspace/drive/api/guides/appdata)
- [Google Cloud, Token types](https://docs.cloud.google.com/docs/authentication/token-types)

## 공통 서버 연결

공통 서버 pauly-api 로그인은 Google Identity Services의 ID 토큰을 서버에서 검증하고 서버가 반환한 사용자 ID를 기준으로 계정별 브라우저 저장 공간을 사용합니다. 토큰은 sessionStorage에 해당 ID와 함께 저장합니다. 새 탭에서 계정 기록은 보이지만 토큰이 없으면 다시 연결해야 서버에 저장할 수 있습니다. 이름과 이메일은 서버에 별도 저장하지 않습니다.

로그인은 탭 세션에서 ID 토큰의 exp까지만 유지합니다. 구글 사용자 ID 토큰은 발급 뒤 1시간 동안 유효합니다. 토큰이 만료되거나 탭을 닫으면 사용자가 Google 버튼을 다시 눌러야 하며, 포커스나 화면 복귀로 로그인을 다시 부르지 않습니다. Google 버튼은 auto_select를 끄고 One Tap prompt를 쓰지 않습니다. 앱이 만드는 쿠키는 없습니다. src/tests/autoLogin.test.ts가 이 동작을 검사합니다.

기존 구글 드라이브 OAuth 액세스 토큰과 공통 서버 ID 토큰은 서로 다른 용도로 사용합니다. 공통 서버에 연결하면 기존 드라이브 자동 동기화는 일시 중단합니다. 드라이브 복사는 동일한 sub를 확인한 뒤 원본을 읽고 복사하며 드라이브를 수정하지 않습니다. 비로그인 자료도 사용자가 복사하기를 선택해야 가져옵니다. 동시 수정은 조건부 쓰기와 충돌 해결 화면을 사용합니다.

공식 Google Identity Services 문서는 https://developers.google.com/identity/gsi/web/reference/js-reference 에서 확인합니다.
