# 계정과 보안 설계

이 문서는 두 부분으로 되어 있습니다.
1부는 지금 배포된 구글 로그인과 동기화의 보안 구조입니다.
2부는 아직 만들지 않은 아이디와 비밀번호 회원가입의 보안 설계 초안입니다.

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

### 운영자가 할 일

1. Google Cloud Console에서 OAuth 동의 화면을 만들고 웹 애플리케이션 클라이언트 ID를 발급합니다.
2. 승인된 자바스크립트 원본에 https://pauly-archive.github.io 를 넣습니다. 개발용으로 http://localhost:5173 도 넣을 수 있습니다.
3. Google Drive API를 사용 설정합니다.
4. 발급한 클라이언트 ID를 src/sync/config.ts에 넣습니다. 클라이언트 ID는 공개되어도 되는 값입니다.
5. 동의 화면이 테스트 상태이면 테스트 사용자로 등록한 계정만 로그인할 수 있습니다.

## 2부. 아이디와 비밀번호 회원가입 설계 초안

상태: 설계 초안. 구현하지 않았습니다.

### 왜 지금 구조로는 안 되는가

비밀번호 확인은 반드시 서버에서 해야 합니다. 브라우저에서 확인하면 누구나 검사 코드를 건너뛸 수 있습니다.
GitHub Pages는 정적 파일만 제공하므로 서버와 데이터베이스를 따로 두어야 합니다.

### 제안 구성

| 구성 요소 | 후보 | 메모 |
| --- | --- | --- |
| 서버 | Cloudflare Workers | 무료 플랜은 요청당 CPU 시간이 10ms입니다 |
| 데이터베이스 | Cloudflare D1, SQLite 기반 | 무료 플랜은 하루 읽기 500만 행, 쓰기 10만 행, 저장 5GB입니다 |
| 사이트 | 지금처럼 GitHub Pages | Workers API를 fetch로 부릅니다 |

### 비밀번호 저장

OWASP Password Storage Cheat Sheet의 권장값을 따릅니다.

| 방식 | 최소 설정 |
| --- | --- |
| Argon2id, 1순위 | 메모리 19MiB, 반복 2, 병렬 1 |
| scrypt | N 2의 17제곱, r 8, p 1 |
| PBKDF2, FIPS가 필요할 때 | HMAC-SHA-256, 반복 600,000회 이상 |

주의할 점: 이 정도의 해시 계산은 Workers 무료 플랜의 CPU 10ms 제한을 넘을 가능성이 큽니다.
그래서 회원가입을 만든다면 유료 플랜을 쓰거나, 검증된 인증 서비스를 쓰는 쪽을 먼저 검토해야 합니다.
CPU 제한에 맞추려고 반복 횟수를 권장값보다 낮추지 않습니다.

### 계정 규칙

1. 비밀번호 길이: 최소 15자, 다중 인증을 함께 쓰면 최소 8자. 최대 길이는 64자 이상을 허용합니다. NIST SP800-63B를 인용한 OWASP Authentication Cheat Sheet 기준입니다.
2. 유출된 적이 있는 흔한 비밀번호는 거부합니다.
3. 문자 종류 조합 강제와 주기적 변경 강제는 하지 않습니다.
4. 아이디는 이메일로 받고, 이메일 확인을 마쳐야 계정이 활성화됩니다.
5. 로그인 실패 시 아이디가 틀렸는지 비밀번호가 틀렸는지 구분해 알려 주지 않습니다.

### 세션

1. 로그인에 성공하면 무작위 세션 토큰을 만들고, 데이터베이스에는 토큰의 해시만 저장합니다.
2. 쿠키는 HttpOnly, Secure, SameSite 설정을 씁니다. 사이트와 API의 도메인이 다르면 SameSite None과 CORS 허용 목록이 필요하므로, 가능하면 같은 상위 도메인 아래에 둡니다.
3. 세션은 일정 시간 쓰지 않으면 만료하고, 비밀번호를 바꾸면 모든 세션을 끊습니다.
4. 상태를 바꾸는 요청에는 CSRF 방어를 둡니다.

### 공격 대응

| 공격 | 대응 |
| --- | --- |
| 비밀번호 대입 | 계정과 IP 기준 속도 제한, 실패가 이어지면 지연 시간 증가 |
| 계정 존재 확인 | 가입, 로그인, 비밀번호 찾기의 응답 문구와 응답 시간을 같게 함 |
| SQL 주입 | D1의 prepared statement와 bind만 사용 |
| 비밀번호 재설정 악용 | 한 번만 쓰는 짧은 만료 토큰, 사용 후 즉시 폐기 |
| 로그 유출 | 비밀번호, 토큰, 이메일 원문을 로그에 남기지 않음 |

### 데이터 테이블 초안

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  email_verified_at INTEGER,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE progress (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  rev INTEGER NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
```

progress 테이블은 구글 동기화와 같은 문서 형식과 rev 규칙을 쓰므로 병합 코드를 그대로 다시 씁니다.

### 결정이 필요한 것

1. 회원가입을 정말 만들지, 아니면 구글 로그인만으로 충분한지
2. 만든다면 유료 플랜이나 외부 인증 서비스를 쓸지
3. 개인정보 처리방침과 회원 탈퇴 시 데이터 삭제 절차

## 참고 자료

- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [Cloudflare D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)
- [Google Identity Services, token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model)
- [Google Drive API, application data folder](https://developers.google.com/workspace/drive/api/guides/appdata)
