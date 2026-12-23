# 기여 안내

이 저장소는 개인 학습용 프로젝트입니다. 사람이든 AI 에이전트든 작업 전에 AGENTS.md의 규칙을 먼저 읽습니다.
이 문서는 실제 작업 순서와 콘텐츠를 추가하는 방법을 설명합니다.

## 1. 준비

Node.js 22 이상이 필요합니다.

```bash
npm ci
```

```bash
npm run dev
```

개발 서버 주소는 http://localhost:5173/music-lab/ 입니다. Vite base가 /music-lab/ 이므로 경로 앞부분을 빼면 화면이 열리지 않습니다.

## 2. 명령어

| 명령 | 하는 일 |
| --- | --- |
| npm run dev | 개발 서버 |
| npm run typecheck | TypeScript 타입 검사 |
| npm run lint | oxlint 검사, 경고도 실패 |
| npm test | Vitest 단위 테스트 |
| npm run build | 타입 검사 뒤 dist 빌드, 404.html과 주소별 html 생성 |
| npm run preview | 빌드 결과 미리 보기 |
| npm run check | 위 검사를 모두 차례로 실행 |

## 3. 작업 순서

1. 원격 상태를 먼저 받습니다. `git fetch origin main`
2. 작은 단위로 고치고, 엔진을 바꿨다면 테스트를 함께 고칩니다.
3. 화면을 바꿨다면 브라우저에서 직접 열어 보고, 콘솔 오류가 없는지 확인합니다.
4. 기능이 바뀌었다면 README와 docs의 해당 문서를 함께 고칩니다.
5. 커밋 전에 `git status`, `git diff`로 올릴 내용을 확인합니다.
6. `npm run check`를 통과시킵니다.
7. `node scripts/check-commits.mjs origin/main HEAD`로 커밋 메시지를 검사합니다.
8. 원격 main이 내 브랜치의 조상인지 확인한 뒤 일반 push를 합니다.

```bash
git merge-base --is-ancestor origin/main HEAD && git push origin main
```

조상이 아니면 원격 변경을 병합해 보존한 뒤 다시 검사합니다. 강제 push는 어떤 경우에도 쓰지 않습니다.

## 4. 커밋 메시지

`<type>: <설명>` 형식으로 씁니다. type은 영어로, 설명은 한국어로 쓰고, type 뒤에 괄호로 범위를 붙이지 않습니다.

```text
feat: 한로로 곡으로 배우는 화성 분석과 테스트 추가
fix: 장비 항목 출처 보강과 확인되지 않은 설명 수정
test: 리프 분석 테스트 추가
docs: 작업 규칙 AGENTS.md와 보고서형 README 추가
ci: Pages 빌드 요청과 배포 완료 확인 단계 추가
```

| type | 쓰는 때 |
| --- | --- |
| feat | 새 기능, 새 콘텐츠 |
| fix | 버그 수정, 잘못된 정보 수정 |
| docs | 문서만 바꿈 |
| style | 동작과 관계없는 서식 |
| refactor | 동작을 바꾸지 않는 구조 변경 |
| perf | 성능 개선 |
| test | 테스트 추가와 수정 |
| build | 빌드 설정, 의존성 |
| ci | GitHub Actions |
| chore | 그 밖의 관리 작업 |
| revert | 이미 반영된 커밋 되돌리기, git revert로 만든 커밋 |

## 5. 콘텐츠 추가 방법

### 곡 분석 추가

1. 키, 템포, 코드 진행을 둘 이상의 출처에서 확인합니다. 사용자 채보 사이트만 있으면 그 사실을 dataNote에 적습니다.
2. src/content/songs 아래에 데이터 파일을 만들거나 기존 파일에 추가합니다. 형식은 src/content/songs/types.ts의 Song입니다.
3. 가사, 멜로디, 악보 이미지는 넣지 않습니다. 코드와 구간 이름만 넣고 구간 이름은 직접 붙인 일반 이름을 씁니다.
4. 카포 표기로 된 자료는 실제로 울리는 키로 옮기고 capo 필드에 원래 표기를 설명합니다.
5. sources에 확인한 모든 출처 URL을 넣습니다.
6. src/tests/songs.test.ts의 무결성 테스트를 통과하는지 확인합니다. 모든 코드 기호가 해석되어야 합니다.

### 아티스트, 장르, 기법, 장비 추가

1. src/content/metal 아래 해당 파일에 항목을 추가합니다. 형식은 src/content/metal/types.ts에 있습니다.
2. 결성 연도, 국가, 멤버, 앨범처럼 사실인 값은 출처에서 확인한 것만 적고 나머지는 비워 둡니다.
3. 공식 사이트가 있으면 함께 넣고, 사진은 라이선스를 확인할 수 없으면 넣지 않습니다.
4. 장르와 기법 사이의 참조 id는 실제로 있는 id여야 합니다. 테스트가 검사합니다.

### 레슨과 사전 용어 추가

1. 레슨은 src/content/lessons의 레벨별 파일에, 용어는 src/content/dictionary.ts에 추가합니다.
2. 레슨 본문의 코드, 음계, 음정은 엔진이 계산하도록 블록으로 넣고 구성음을 손으로 적지 않습니다.
3. 클래식 용어와 재즈, 대중음악 용어가 다르면 둘을 함께 적습니다.

### 예제 리프 추가

1. src/content/metal/riffs.ts의 RIFF_PRESETS에 직접 만든 패턴만 추가합니다.
2. 실제 곡의 리프를 옮기거나 비슷하게 바꾸어 넣지 않습니다.

## 6. 확인 목록

- [ ] npm run check 통과
- [ ] 커밋 메시지 검사 통과
- [ ] 바꾼 화면을 브라우저에서 직접 열어 확인
- [ ] 새 사실 정보에 출처가 있음
- [ ] 저작권이 있는 음원, 악보, 타브, 가사가 없음
- [ ] 가운데점 문자를 쓰지 않음
- [ ] 관련 문서의 상태 표기를 실제와 맞춤
