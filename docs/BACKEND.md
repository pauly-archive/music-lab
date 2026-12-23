# 서버 연동

Music Lab 의 화면은 GitHub Pages 의 정적 파일이고 기록은 먼저 브라우저에 저장합니다. 다른 기기와 기록을 맞추는 길은 세 가지이며 지금 쓰는 기본 방식은 공통 서버 pauly-api 입니다.

| 방식 | 상태 | 저장 위치 | 코드 |
| --- | --- | --- | --- |
| 공통 서버 계정 | 운영 중 | Cloudflare Workers 와 D1 의 pauly-api | `src/sync/pauly.ts` 와 `src/store/recordScope.ts` |
| 기존 구글 드라이브 연결 | 운영 중. 공통 서버에 연결하면 멈춤 | 사용자 구글 드라이브의 앱 전용 숨김 폴더 | `src/sync/googleDrive.ts` 와 `src/store/cloud.ts` |
| 이메일 계정 | 서버 코드만 있고 배포하지 않음 | worker 폴더의 Cloudflare Workers 와 D1 | `worker/` 와 `src/store/account.ts` |

## 공통 서버 계정

### 쓰는 API

| 메서드 | 경로 | 쓰는 때 |
| --- | --- | --- |
| GET | `/api/v1/me` | 로그인 직후 내부 사용자 ID 를 확인할 때 |
| GET | `/api/v1/projects/music-lab/records/data` | 서버 기록과 버전을 읽을 때 |
| PUT | `/api/v1/projects/music-lab/records/data` | 기록을 처음 만들거나 고칠 때 |
| DELETE | `/api/v1/projects/music-lab/records/data` | Music Lab 서버 기록 삭제 |

- 서버 주소는 https://pauly-api.pauly1234.workers.dev 이고 개발 중에는 `VITE_API_BASE` 로 바꿀 수 있습니다
- 모든 요청은 `Authorization: Bearer <Google ID 토큰>` 머리글을 씁니다
- 처음 만들 때는 `If-None-Match: *` 를 보내고 고칠 때는 `If-Match` 에 서버 버전을 보냅니다
- 서버 명세는 pauly-api 저장소의 docs/API.md 에 있습니다

### 올리는 기록과 올리지 않는 기록

| 항목 | 내용 | 서버에 올림 |
| --- | --- | --- |
| `progress` | 완료한 레슨과 즐겨찾기와 분야별 정답 통계와 오답 기록과 저장한 코드 진행 | 올림 |
| `compositions` | 작곡 실험실에 저장한 작업 | 올림 |
| `composition-current` | 작곡 실험실에서 지금 고치고 있는 작업 | 올림 |
| `music-lab:settings` | 테마와 음이름 표기와 음량과 기타 튜닝 같은 환경 설정 | 올리지 않음 |
| 곡별 직접 입력 멜로디 | 전곡 모드에서 찍은 음 | 올리지 않음 |
| `riffs` | 리프 실험실에 저장한 리프. 다른 기기로는 JSON 파일로 옮깁니다 | 올리지 않음 |

```json
{ "app": "music-lab", "savedAt": "2026-12-23T00:00:00.000Z", "data": { "progress": {}, "compositions": [], "composition-current": {} } }
```

- 로그인하지 않은 기록은 `music-lab:progress` 처럼 앱 이름 바로 뒤에 두고 로그인한 기록은 `music-lab:account:<내부 ID>:progress` 처럼 계정마다 따로 둡니다
- 내려받은 기록은 세 항목 말고 다른 항목이 있거나 모양이 틀리면 쓰지 않습니다

### 로그인

1. 로그인 화면이나 내 학습의 동기화 설정에서 공통 서버 계정의 Google 버튼을 누릅니다
2. 앱이 `/api/v1/me` 로 서버가 확인한 내부 사용자 ID 를 받아 `music-lab:active-owner` 에 둡니다
3. ID 토큰은 내부 ID 와 묶어 탭 저장소에만 둡니다. 새 탭에서는 계정 기록이 보이지만 토큰이 없으면 다시 연결해야 서버에 저장합니다
4. 공통 서버에 연결하면 기존 구글 드라이브 자동 동기화는 멈춥니다

### 기존 기록 가져오기

- 브라우저 기록 복사는 로그인 전에 이 브라우저에 쌓인 학습과 작곡 기록을 계정 공간에 합칩니다
- 드라이브 기록 복사는 공통 서버와 같은 구글 계정인지 확인한 뒤 드라이브의 학습 기록을 읽어 합칩니다. 드라이브 파일은 고치거나 지우지 않습니다
- 둘 다 사용자가 누를 때만 하고 원본은 그대로 둡니다. 합치기 전 기록은 백업으로 남겨 `music-lab-backup.json` 으로 내려받을 수 있습니다

### 동기화와 충돌

- 기록이 바뀌고 1초 뒤와 탭으로 돌아왔을 때와 다른 탭이 기록을 바꿨을 때 자동으로 맞춥니다. 지금 동기화 버튼도 있습니다
- 서버만 바뀌었으면 내려받고 이 기기만 바뀌었으면 올립니다
- 양쪽이 다르게 바뀌면 덮어쓰지 않고 멈춥니다. 이 기기 기록 사용과 서버 기록 사용 가운데 고르고 고르지 않은 쪽은 백업으로 남습니다

### 서버 기록 삭제

- 확인 창을 거친 뒤 서버의 Music Lab 기록과 이 계정의 브라우저 동기화 기록을 지우고 로그아웃합니다
- 로그인 전 브라우저 기록과 다른 앱의 서버 기록과 구글 드라이브 파일은 그대로 둡니다

## 기존 구글 드라이브 연결

- Google Identity Services 로 drive.appdata 권한의 액세스 토큰을 받아 사용자 드라이브의 앱 전용 숨김 폴더에 JSON 파일 하나로 저장합니다
- 운영자는 이 파일을 볼 수 없습니다. 토큰은 탭 저장소에만 둡니다
- 문서마다 rev 를 두고 다른 기기가 바꾸지 않았으면 이 기기 기록으로 덮어쓰고 바꿨으면 두 기록을 합칩니다
- 자세한 구조는 [ARCHITECTURE.md](ARCHITECTURE.md) 의 상태와 저장 장과 [SECURITY.md](SECURITY.md) 1부에 있습니다

## 이메일 계정

- 가입과 로그인 화면과 Cloudflare Workers 용 서버 코드가 `worker/` 에 있지만 서버는 배포하지 않았습니다
- 화면은 `VITE_AUTH_API` 에 서버 주소가 있을 때만 켜집니다. 지금은 비어 있어 입력 규칙 확인까지만 됩니다
- 가입은 Gmail 과 네이버와 카카오 같은 주요 메일 서비스 주소만 받습니다
- 설계와 배포 전에 정할 일은 [SECURITY.md](SECURITY.md) 2부에 있습니다

## 장애

- 서버에 연결하지 못해도 브라우저 기록으로 모든 기능을 씁니다
- 토큰이 만료되면 다시 연결 상태로 바뀝니다. 다시 로그인하면 이어서 맞춥니다
