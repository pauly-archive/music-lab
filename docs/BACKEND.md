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

### 로그인 유지 시간

로그인은 탭 세션에서 ID 토큰이 만료될 때까지만 유지합니다. 구글 문서에 따르면 사용자 ID 토큰은 발급 뒤 1시간 동안 유효하고, 앱은 토큰의 exp 값으로 만료를 판단합니다.

| 상황 | 동작 |
| --- | --- |
| 로그인한 탭 | 토큰이 만료되기 전까지 자동으로 서버와 맞춥니다 |
| 토큰 만료, 탭 닫음, 새 탭 | 다시 연결 상태가 됩니다. 계정 공간의 브라우저 기록은 보이지만 서버에는 올리지 않습니다 |
| 다시 연결 | 사용자가 Google 버튼을 눌러야 합니다. 포커스나 화면 복귀로 로그인을 다시 부르지 않습니다 |

- Google 버튼은 `auto_select: false` 로 초기화하고 One Tap 을 띄우는 `prompt()` 는 부르지 않습니다. 로그아웃할 때는 `disableAutoSelect()` 도 부릅니다
- 앱이 만드는 쿠키는 없습니다. 토큰은 sessionStorage 에만 둡니다. 구글 계정에 이미 로그인되어 있으면 버튼을 누른 뒤 구글 창이 바로 닫힐 수 있지만, 이것도 사용자가 버튼을 누른 뒤에만 일어납니다
- 기존 구글 드라이브 연결의 액세스 토큰도 만료 시각과 함께 sessionStorage 에 둡니다. 만료되면 다시 연결 버튼을 눌러야 하고 화면 복귀 때 새 토큰을 받지 않습니다
- `src/tests/autoLogin.test.ts` 가 토큰이 없거나 만료된 상태에서 화면 복귀와 기록 변경이 구글 로그인 함수와 서버 요청을 부르지 않는지, 소스에 auto_select 켜기와 prompt 호출이 없는지 검사합니다
- 2026-12-25 확인 결과 자동 다시 로그인 코드는 원래 없었습니다. 계정이 없을 때 탭에 남은 토큰으로 다시 연결하려던 분기는 실행될 수 없는 코드여서 지웠습니다
- 출처: https://docs.cloud.google.com/docs/authentication/token-types 의 "User ID tokens are valid for one hour"

### 기존 기록 가져오기

- 브라우저 기록 복사는 로그인 전에 이 브라우저에 쌓인 학습과 작곡 기록을 계정 공간에 합칩니다
- 드라이브 기록 복사는 공통 서버와 같은 구글 계정인지 확인한 뒤 드라이브의 학습 기록을 읽어 합칩니다. 드라이브 파일은 고치거나 지우지 않습니다
- 둘 다 사용자가 누를 때만 하고 원본은 그대로 둡니다. 합치기 전 기록은 충돌 사본으로 남겨 `music-lab-conflict-backup-YYYY-MM-DD.json` 으로 내려받을 수 있습니다

### 백업 파일

내보내기 파일과 충돌 사본은 pauly-archive 앱이 함께 쓰는 공통 백업 형식입니다. 코드는 `src/lib/common.ts` 와 `src/store/backup.ts` 에 있습니다.

```json
{ "format": "pauly-archive-backup", "version": 1, "app": "music-lab", "kind": "export", "exportedAt": "2026-12-25T00:00:00.000Z", "data": { "progress": {}, "compositions": [], "composition-current": {} } }
```

| 항목 | 내용 |
| --- | --- |
| data | 공통 서버에 올리는 기록과 같은 항목입니다. 키는 `music-lab:` 과 계정 접두사를 뺀 이름입니다 |
| 저장 공간 | 지금 보고 있는 공간만 담습니다. 로그인했으면 그 계정 공간, 아니면 로그인 전 공간입니다 |
| kind | 내보내기는 `export`, 충돌이나 가져오기 때 남긴 사본은 `conflict-backup` 입니다 |
| 파일 이름 | `music-lab-backup-YYYY-MM-DD.json`, 충돌 사본은 `music-lab-conflict-backup-YYYY-MM-DD.json` 입니다. 날짜는 exportedAt 의 UTC 날짜입니다 |
| 넣지 않는 것 | 환경 설정, 곡별 직접 입력 멜로디, 저장한 리프입니다. 리프는 리프 실험실의 리프 JSON 으로, 작곡은 작곡 실험실의 JSON 과 MIDI 로 따로 내보내며 이 내용 파일의 형식은 바꾸지 않았습니다 |

가져오기는 다음 순서로 합니다.

1. 공통 형식을 읽습니다. 예전 내보내기 파일 `{ app, version: 1, exportedAt, progress, settings }` 와 예전 충돌 사본 `{ app, exportedAt, data }` 도 공통 data 로 바꿔 읽습니다
2. 다른 앱 파일, 다른 버전, 깨진 JSON, 모르는 파일은 이유를 보여 주고 가져오지 않습니다
3. 값은 동기화 검사와 같은 기준으로 확인합니다. `__proto__` 같은 키와 접두사가 섞인 키, 모르는 항목, 모양이 틀린 항목은 버리고 버린 수를 알려 줍니다
4. 확인 창에서 바뀌는 항목을 보여 주고 지금 기록은 충돌 사본으로 남는다고 알립니다
5. 지금 기록을 충돌 사본으로 남긴 뒤 파일 내용을 키 단위로 합칩니다. 같은 키는 파일 것으로 바뀌고 나머지는 그대로입니다. 로그인 중이면 이어서 서버와 맞춥니다

- 예전 내보내기 파일에 있던 환경 설정은 기기마다 따로 두는 값이라 가져오지 않고 그 사실을 알려 줍니다
- 충돌 사본은 저장 공간마다 하나만 두고 새 사본이 앞 사본을 바꿉니다. 남길 기록이 없으면 앞 사본을 그대로 둡니다
- 예전 모양으로 남아 있는 충돌 사본도 내려받을 때 공통 형식으로 바꿉니다
- `src/tests/backup.test.ts` 가 왕복, 다른 앱 거절, 예전 형식 읽기, `__proto__` 거르기, 가져오기 전 사본 남기기를 검사합니다
- 계획: 저장한 리프를 동기화 대상에 넣게 되면 백업 data 에도 함께 들어갑니다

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

## 저장 상태 화면

`/my/storage` 화면은 브라우저 저장 공간과 동기화 상태와 최근 문제를 한곳에서 보여 줍니다. 내 학습의 저장 상태 탭과 바닥글의 저장 상태 링크로 엽니다. 코드는 `src/features/my/StorageStatus.tsx` 에 있습니다.

| 구역 | 보여 주는 것 |
| --- | --- |
| 브라우저 저장 공간 | 이 주소의 LocalStorage 를 앱별로 묶은 키 수와 어림 크기, 합계, 약 5 MiB 대비 비율입니다. 이 앱 줄을 표시하고 다른 앱 기록은 보여 주기만 합니다 |
| 동기화 | 공통 서버 연결 상태, 계정, 마지막 동기화 시각, 로그인 남은 시간입니다. 로그인했을 때만 지금 동기화 버튼이 보입니다 |
| 최근 문제 | 저장 공간 부족, 동기화 오류, 기록 충돌, 로그인 만료나 거절, 가져오기 실패를 최근 20개까지 보여 주고 비우기 버튼으로 지웁니다 |
| 기록 파일 | 내 학습의 데이터 구역과 같은 내보내기와 가져오기, 충돌 사본이 있을 때만 보이는 충돌 사본 내려받기입니다 |

- 크기는 키와 값의 글자 수에 2바이트를 곱한 어림값입니다. 브라우저가 실제로 쓰는 크기와 다를 수 있습니다
- 5 MiB 는 MDN 의 [Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria#web_storage) 에 있는 "Browsers can store up to 5 MiB of local storage, and 5 MiB of session storage per origin." 를 따른 값입니다. 같은 주소 `pauly-archive.github.io` 의 앱들이 이 공간을 함께 씁니다
- 최근 문제는 `music-lab:status-log` 키 하나에 앱 전체로 남깁니다. 계정 공간을 나누지 않고, 동기화와 백업 파일에 넣지 않으며, 같은 내용이 1분 안에 다시 오면 시각만 바꿉니다. 저장 공간이 가득 차 쓰지 못하면 화면이 열려 있는 동안 메모리에만 둡니다
- 저장 공간에 쓰지 못하면 `src/store/recordScope.ts` 가 최근 문제에 남기고 로그인 중이면 동기화 상태를 오류로 바꿉니다. 원래 기록은 그대로 둡니다
- 공통 서버와 기존 구글 드라이브 연결의 동기화 오류, 충돌, 로그인 만료나 거절과 백업 파일 가져오기 실패도 같은 곳에 남습니다
- `src/tests/storageStatus.test.tsx` 가 사용량 계산, 문제 기록 추가와 비우기, 저장 공간이 가득 차거나 읽히지 않을 때 화면이 그려지는지 검사합니다
- 계획: 다른 앱 기록을 이 화면에서 지우는 기능은 두지 않습니다. 각 앱이 자기 기록만 지웁니다

## 장애

- 서버에 연결하지 못해도 브라우저 기록으로 모든 기능을 씁니다
- 토큰이 만료되면 다시 연결 상태로 바뀝니다. 다시 로그인하면 이어서 맞춥니다
