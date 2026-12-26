# 구조와 설계 결정

## 1. 전체 구조

Music Lab은 브라우저에서 동작하는 정적 단일 페이지 애플리케이션입니다.
빌드 결과는 GitHub Pages에서 제공하고, 사용자 기록은 먼저 브라우저 LocalStorage에 저장합니다.
공통 서버 계정으로 로그인하면 학습 기록과 작곡 작업을 pauly-api에 계정별로 저장하고 기기 사이에서 맞춥니다. pauly-api는 pauly-archive 여섯 앱이 함께 쓰는 Cloudflare Workers와 D1 서버이며 코드는 pauly-api 저장소에 있습니다.
공통 서버에 연결하지 않았다면 예전처럼 구글 드라이브 앱 전용 폴더와 동기화할 수 있고, 이 방식은 별도 서버를 거치지 않습니다.
서버 연동 전체는 docs/BACKEND.md에 있습니다.

```text
src
  app         라우팅, 레이아웃, 메뉴 정의
  engine
    theory    음악 이론 계산. React를 모르는 순수 함수
    audio     Web Audio 합성 엔진
    quiz.ts   퀴즈와 청음 문제 생성 (코드 진행 청음 포함)
    reading.ts 악보 읽기 문제 생성
  content     레슨, 커리큘럼, 사전, 메탈과 기타, 곡 분석 데이터
  components  피아노, 지판, 오선, 타브, 공통 UI
  features    화면 단위 컴포넌트
  hooks       오디오 재생 훅
  lib         pauly-archive 앱 공통 코드. 백업 파일 형식, 저장 공간 계산, 최근 문제 기록
  store       zustand 상태
  styles      Tailwind 설정과 역할 색 변수
  tests       Vitest 테스트
```

의존 방향은 features에서 components, content, engine으로 한 방향입니다.
engine은 React와 화면을 모르고, content는 engine의 타입만 씁니다.

## 2. 이론 엔진

| 파일 | 역할 |
| --- | --- |
| notes.ts | 음이름 표기 fmt, 코드 기호 표기 fmtSymbol, 계이름, 샵과 플랫 선택 |
| intervals.ts | 음정 이름, 성질, 반음 수, 전위. 같은 건반이라도 철자에 따라 다른 음정을 구분 |
| scales | 음계 22종 카탈로그와 구성 계산, 다이어토닉 코드 |
| chords | 코드 47종 카탈로그, 기호 해석, 구성음, 보이싱, 루트리스 A형과 B형, 역검색 |
| keys.ts | 조표, 5도권, 나란한조 |
| progression.ts | 조 안에서의 로마 숫자와 기능 분석, 이조, 성부 진행, 내슈빌 넘버, 진행 프리셋 |
| guitar.ts | 튜닝, 지판 위치 계산 |
| tab.ts | 타브 표현과 재생 이벤트 변환 |
| riff.ts | 리프 칸 데이터, 재생 이벤트, 리프 분석 |
| ensemble.ts | 밴드 파트별 반주 패턴 생성. 트랙마다 고를 패턴, 드럼 16칸 편집, 트랙 음량, 구간 반복, 템포 변화 연습 이벤트 |
| song.ts | 곡 데이터의 마디 펼치기, 이조, 재생 이벤트, 화성 테스트 문제 생성 |
| songGroove.ts | 기본 보이싱을 보존하며 곡별, 구간별 반주 리듬과 드럼 표 생성 |
| bandNotes.ts | 밴드 자동 채보 음표와 타격 데이터를 선택 파트별로 예약하고 마디마다 음이름 표시 |

### 설계 결정

1. Tonal.js를 기반으로 쓰되, 표기와 교육용 해석은 직접 만든 함수로 감쌉니다. 화면에서 Tonal을 직접 부르지 않습니다.
2. 코드 구성음은 이론 구성음과 실제 연주 보이싱을 따로 계산합니다. Cmaj13의 이론 구성음은 일곱 음이지만 실제 보이싱은 11음을 뺍니다.
3. 로마 숫자는 대문자가 장화음, 소문자가 단화음, °가 감화음, ø가 반감7화음입니다. ♭과 ♯는 같은 으뜸음의 장음계 기준 도수에 붙입니다. 따라서 단조의 VI는 ♭VI로 적습니다.
4. 내슈빌 넘버는 으뜸음을 1로 두고 단화음은 숫자 뒤에 - 를 붙입니다. 예를 들어 F 장조의 Am은 3-, Bbm은 4-입니다.
5. 무작위 문제는 seed를 받는 순수 함수로 만듭니다. 렌더 중에 Math.random을 부르지 않아 React Compiler 규칙과 테스트 재현성을 모두 지킵니다.

## 3. 오디오 엔진

### 왜 Web Audio API를 직접 쓰는가

- 합성음은 음원 파일이 없어 라이선스 문제가 없고 배포 용량이 작습니다.
- 다만 합성 피아노와 합성 기타는 실제 악기와 많이 달라 녹음 샘플을 씁니다. 기타, 베이스, 가이드 멜로디의 플루트는 FluidR3_GM 사운드폰트(CC BY 3.0)를 smplr의 Soundfont로 불러오며, 처음 재생할 때 gleitz.github.io에서 고른 악기 하나만 내려받고 Cache Storage에 둡니다. 피아노는 smplr 라이브러리와 Splendid Grand Piano 샘플을 쓰며, 샘플은 오디오를 처음 켤 때 smpldsnds.github.io에서 내려받습니다. 내려받는 동안과 실패했을 때는 합성 피아노로 대신 재생합니다.
- 필요한 기능이 음 하나 재생, 화음 재생, 반복 재생, 재생 중인 음 표시로 단순합니다.
- Tone.js 같은 라이브러리보다 의존성이 적고 동작을 직접 통제할 수 있습니다.

### 구조

- 악기는 piano, guitar, guitar-mute, bass, lead, click, click-accent, kick, snare, hat입니다. piano, guitar, guitar-mute, bass, lead는 녹음 샘플을 쓰고, 드럼과 클릭, 샘플을 쓸 수 없을 때의 대체음은 오실레이터와 필터, 잡음으로 합성합니다.
- guitar와 bass는 설정의 guitarTone, bassTone에 따라 General MIDI 악기(distortion_guitar, acoustic_guitar_steel, electric_bass_finger 등)를 고릅니다. guitar-mute는 같은 샘플을 짧게 끊고 저역 통과 필터를 거쳐 팜 뮤트를 흉내 냅니다.
- usePlayer는 재생 전에 audio.prepare로 필요한 샘플을 최대 8초 기다리고, 그동안 loading 값을 화면에 넘깁니다.
- 재생은 시간과 MIDI 번호를 가진 이벤트 목록으로 표현합니다. 엔진은 25ms마다 0.15초 앞까지를 미리 예약하는 방식으로 반복 재생합니다.
- 이벤트의 index로 화면이 지금 재생 중인 칸, 마디, 코드를 표시합니다.
- 브라우저 자동 재생 정책 때문에 AudioContext는 사용자의 첫 클릭, 터치, 키 입력 뒤에 시작합니다.
- 화면을 옮기거나 탭이 숨겨지면 Layout이 stopAll을 불러 모든 소리와 예약을 정리합니다.
- 화면에서는 usePlayer 훅으로 재생 상태, 현재 칸, 재생, 반복, 정지를 다룹니다.

## 4. 상태와 저장

| 저장소 | LocalStorage 키 | 내용 |
| --- | --- | --- |
| settings | music-lab:settings | 테마, 음이름 표기, 샵과 플랫 선호, 음량과 음소거, 주파수와 키 안내 표시, 기타 튜닝 |
| progress | music-lab:progress | 완료한 레슨, 즐겨찾기, 분야별 정답 통계, 오답 기록, 저장한 코드 진행 |
| 작곡 실험실 | music-lab:compositions, music-lab:composition-current | 저장한 작곡 작업과 지금 고치는 작업 |
| 연습 기록 | music-lab:practice | 날짜와 영역별 맞힌 수, 푼 수, 걸린 초와 메트로놈 연습. 최근 365일 |
| 리프 실험실 | music-lab:riffs | 저장한 리프 최대 30개. JSON 파일로 내보내고 가져옵니다 |
| 충돌 사본 | music-lab:conflict-backup | 충돌이나 가져오기 때 남긴 이전 기록 하나. 계정 공간마다 따로 둡니다 |
| 최근 문제 | music-lab:status-log | 저장 공간 부족, 동기화 오류, 충돌, 로그인 문제, 가져오기 실패 최근 20개. 앱 전체에 하나이며 동기화하지 않습니다 |

- 공통 서버 계정으로 로그인하면 progress와 작곡 기록 키 앞에 music-lab:account:<내부 ID>: 가 붙어 계정마다 따로 저장합니다. src/store/recordScope.ts가 이 공간을 나눕니다.
- 공통 서버에 올리는 것은 progress와 compositions와 composition-current와 practice 네 항목뿐입니다. 환경 설정과 곡별 직접 입력 멜로디와 저장한 리프는 브라우저에만 남습니다. 리프도 로그인하면 계정별 접두사가 붙은 키에 따로 저장합니다.
- 저장한 리프를 서버에 올리지 않는 이유는 서버 기록 검사(validateRecords)가 모르는 항목을 거부하기 때문입니다. 새 항목을 더하면 예전 화면이 열린 기기에서 동기화 오류가 날 수 있어, 호환을 확인한 뒤에만 동기화 대상에 넣습니다.

- zustand persist로 저장하고 version 필드를 둡니다.
- 내 학습 화면에서 공통 백업 형식의 JSON 파일로 내보내고 가져옵니다. src/store/backup.ts가 예전 파일도 읽고, 값을 동기화 검사와 같은 기준으로 확인하며, 가져오기 전 기록을 충돌 사본으로 남깁니다. 형식은 docs/BACKEND.md의 백업 파일 절에 있습니다.
- 구글 동기화 상태는 music-lab:cloud 키에 연결 여부, 이메일, 이름, 마지막 rev와 시각만 저장합니다. 액세스 토큰은 sessionStorage에만 둡니다.

### 공통 서버 동기화

| 파일 | 역할 |
| --- | --- |
| src/sync/pauly.ts | Google ID 토큰 로그인, pauly-api 조건부 저장, 충돌 처리, 기존 기록 복사, 서버 기록 삭제 |
| src/store/recordScope.ts | 계정별 저장 공간과 올리는 네 항목의 형식 검사 |
| src/features/my/PaulySync.tsx | 공통 서버 계정 화면 |

자세한 흐름은 docs/BACKEND.md에 있습니다.

### 구글 드라이브 동기화

| 파일 | 역할 |
| --- | --- |
| src/sync/merge.ts | 동기화 문서 형식, 원격 문서 검사, 병합 규칙, 동기화 계획. 순수 함수 |
| src/sync/googleDrive.ts | 드라이브 appDataFolder의 파일 찾기, 읽기, 쓰기, 삭제, 사용자 정보 |
| src/sync/google.ts | Google Identity Services 스크립트 불러오기와 토큰 요청 |
| src/sync/config.ts | OAuth 클라이언트 ID |
| src/store/cloud.ts | 연결 상태, 자동 동기화 |

1. 문서에는 rev가 있고 올릴 때마다 1씩 오릅니다.
2. 원격 rev가 이 기기가 마지막으로 맞춘 rev와 같으면 다른 기기가 바꾸지 않은 것이므로 이 기기 기록으로 덮어씁니다. 그래서 지운 항목도 반영됩니다.
3. 다르면 두 기록을 병합해 이 기기와 원격에 모두 반영합니다. 정답 통계는 같은 기록을 두 번 더하지 않도록 합산하지 않고 문제 수가 많은 쪽을 고릅니다.
4. 학습 기록이 바뀌면 4초 뒤, 탭이 다시 보일 때, 새로고침 직후에 자동으로 동기화합니다.
5. 보안 구조와 운영자가 할 일은 docs/SECURITY.md에 있습니다.

## 5. 라우팅과 배포 경로

- react-router-dom의 BrowserRouter를 쓰고 basename은 Vite base와 같은 /music-lab/ 입니다.
- GitHub Pages는 SPA 경로를 모르므로 빌드할 때 index.html을 404.html로 복사합니다. 목록에 없는 주소로 직접 접속해도 앱이 열리고 라우터가 화면을 고릅니다. 이때 HTTP 상태 코드는 404이지만 화면은 정상입니다.
- 빌드할 때 src/app/staticPages.ts가 고른 주소마다 index.html과 같은 내용의 html도 만듭니다. 고정 화면과 레벨, 레슨, 용어, 곡, 장르, 아티스트, 테크닉, 내 학습 탭 주소는 직접 접속해도 HTTP 상태 코드가 200입니다. 예를 들어 /music-lab/explore/chords는 explore/chords.html이 받습니다. 아래에 다른 주소가 있는 learn과 metal 같은 주소는 learn/index.html처럼 폴더의 index.html도 만듭니다.
- src/tests/staticPages.test.ts가 App.tsx의 경로를 빠짐없이 다루는지 확인합니다. 내 학습 탭 목록은 주소 목록과 화면이 함께 쓰도록 src/features/my/tabs.ts에 둡니다.
- 빌드 마지막에 dist/routes.json을 씁니다. 모양은 `{ "app": "music-lab", "routes": ["", "explore/chord-finder", ...] }` 이고 배포한 사이트에서 200을 받는 주소를 앱 기준 경로로 적습니다. 첫 항목 ""은 첫 화면이고, 미리 만드는 주소 전부와 public 폴더의 privacy.html과 terms.html이 뒤따릅니다.
- routes.json의 주소는 끝에 빗금을 붙이지 않습니다. GitHub Pages는 /music-lab/explore/chords에는 200을 주지만 /music-lab/explore/chords/에는 404를 주기 때문입니다. 빌드 시각처럼 바뀌는 값은 넣지 않아 같은 코드면 같은 파일이 나옵니다.
- 목록의 주소마다 dist에 파일이 있는지 빌드가 확인하고 없으면 멈춥니다. 정기 점검이나 접근성 점검이 주소 목록을 따로 관리하지 않고 이 파일을 읽어 쓸 수 있습니다.
- 화면 컴포넌트는 React.lazy로 나누어 처음 접속할 때 내려받는 양을 줄입니다. VexFlow도 오선이 필요한 화면에서만 불러옵니다.

## 6. 콘텐츠 데이터

- 레슨은 블록 배열로 표현합니다. 문단, 표, 안내, 코드, 음계, 음정, 음 묶음, 보이싱 비교, 펼침 영역, 도구 링크 블록이 있고, 코드와 음계와 음정 블록은 엔진이 계산해 그립니다. 보이싱 비교 블록은 레슨에 적은 높이 그대로 여러 보이싱을 차례로 들려주고, 앞 보이싱에 없던 음을 표시합니다. 10단계 레슨의 보이싱과 표는 src/tests/advancedHarmony.test.ts가 엔진 계산과 맞는지 확인합니다. 레슨 퀴즈는 블록과 따로 둡니다.
- 메탈과 기타 콘텐츠의 사실 정보에는 sources 필드가 있습니다. 확인하지 못한 값은 비워 두고 화면에서 확인된 자료가 없다고 표시합니다.
- 곡별 리듬 설정은 content/songs/grooves.ts에 둡니다. songGroove.ts는 기존 보이싱과 코드 길이를 사용하고, 박 안의 타격 위치와 강약을 바꾸며 드럼 표와 재생 데이터를 같은 함수로 계산합니다. 기본 마디와 변화 마디의 타격 위치 및 음 수를 달리하여 반복 반주를 완화합니다. 공개 자료를 참고한 독립 편곡이며 원곡의 정확한 리듬 채보가 아닙니다.
- 곡 분석 데이터는 구간, 마디, 코드 기호를 가집니다. 구간마다 위치를 찾기 위한 가사 첫머리(cue, 세 단어 이내)와 코드마다 부르는 낱말 하나(words, 세 글자 이내)를 둘 수 있습니다. 원곡 멜로디와 그 밖의 가사는 넣지 않습니다. 전곡 모드의 가이드 멜로디는 곡 데이터에서 따로 가져오지 않고 코드와 박자로 생성합니다.
- 공개 라이선스 밴드 곡은 공식 리믹스 키트에서 음높이, 길이, 강약 및 드럼 타격을 16분음표 칸 단위로 추정한 학습용 데이터입니다. scripts/transcribe-band-notes.py로 다시 생성할 수 있습니다. BandNotePlayer는 기존 usePlayer 및 ScheduledEvent 경로를 사용하며, 원곡 녹음 MP3 파일을 재생하지 않습니다. 마림바와 색소폰도 기존 FluidR3_GM 샘플을 사용하며, 샘플이 없으면 합성음으로 연주합니다.
- 테스트가 참조 id, 코드 기호 해석 가능 여부, 출처 존재, 가운데점 문자 사용 여부를 검사합니다.

## 7. 품질 도구

| 도구 | 이유 |
| --- | --- |
| TypeScript strict | 이론 계산의 타입 실수를 빌드 전에 잡습니다 |
| oxlint | ESLint보다 빠르고 설정이 단순합니다. React Compiler 규칙도 함께 검사하며 경고도 실패로 처리합니다 |
| Vitest | Vite 설정을 그대로 쓰고 엔진의 순수 함수를 빠르게 검사합니다 |
| scripts/check-commits.mjs | 새 커밋의 메시지가 Conventional Commits 형식인지 검사합니다 |

- src/tests/links.test.ts는 코드와 콘텐츠에 적힌 앱 안 주소를 모두 모아 미리 만드는 주소 목록에 있는지 확인합니다. pauly-api 주간 링크 점검에서 나온 /practice/metronome 과 /metal/techniques/palm-muting 같은 끊긴 링크를 빌드 전에 잡습니다. 변수로 만드는 주소는 검사하지 않습니다.
- src/tests/a11y.test.tsx는 접근성 점검에서 고친 고르기 버튼의 aria 속성과 초점 테두리가 되돌아가지 않았는지 확인합니다. 화면 전체 점검 결과는 docs/DESIGN.md의 접근성 절에 있습니다.

## 8. CI와 배포

.github/workflows/deploy.yml 하나가 검사와 배포를 모두 맡습니다.

1. check 작업: 커밋 메시지 검사, 타입 검사, 린트, 테스트, 빌드를 차례로 실행하고 dist를 아티팩트로 남깁니다. pull request에서도 실행합니다.
2. deploy 작업: main에 push된 경우에만 실행합니다. dist를 gh-pages 브랜치에 일반 커밋으로 올립니다. 바뀐 내용이 없으면 커밋하지 않습니다.
3. Pages 빌드 요청: GITHUB_TOKEN으로 올린 커밋은 Pages 빌드를 자동으로 시작하지 않으므로 워크플로가 Pages 빌드 API를 직접 호출합니다. 그 뒤 최신 빌드가 방금 올린 커밋으로 완료될 때까지 기다리고, 실패하면 작업을 실패로 표시합니다.
4. Pages가 꺼져 있으면 워크플로가 gh-pages 브랜치 루트를 소스로 켜기를 시도합니다.

이 방식에서는 저장소 설정 화면을 직접 바꾸지 않아도 main에 push하는 것만으로 배포가 끝납니다.
강제 push를 쓰지 않으므로 gh-pages 브랜치에는 배포 이력이 커밋으로 쌓입니다.
