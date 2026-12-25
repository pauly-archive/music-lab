# Music Lab 문서

Music Lab 의 기능과 구조와 서버 연동과 학습 내용 설계를 문서별로 나누어 적습니다. 사이트 주소는 https://pauly-archive.github.io/music-lab/ 입니다.

## 처음 읽을 문서

| 문서 | 내용 |
| --- | --- |
| [FEATURES.md](FEATURES.md) | 기능 설명서. 메뉴와 화면마다 하는 일 |
| [ARCHITECTURE.md](ARCHITECTURE.md) | 구조와 설계 결정. 이론 엔진과 오디오 엔진과 저장 구조와 배포 |
| [BACKEND.md](BACKEND.md) | 공통 서버 pauly-api 와 구글 드라이브와 이메일 계정 서버 연동 |
| [SECURITY.md](SECURITY.md) | 계정과 보안 설계와 운영자가 할 일 |

## 내용과 계획 문서

| 문서 | 내용 |
| --- | --- |
| [REQUIREMENTS.md](REQUIREMENTS.md) | 요구사항과 진행 상태 |
| [CURRICULUM.md](CURRICULUM.md) | 12단계 커리큘럼과 레슨 구성 |
| [THEORY_REFERENCES.md](THEORY_REFERENCES.md) | 이론 참고 자료 |
| [DESIGN.md](DESIGN.md) | 디자인 규칙 |
| [ROADMAP.md](ROADMAP.md) | 완료한 단계와 남은 계획 |

## 다른 문서

- 저장소 README 는 개요와 저작권 원칙을 적습니다
- AGENTS.md 는 사람과 AI 도구가 지킬 작업 규칙입니다
- NOTICE 는 라이선스 범위와 책임의 한계와 외부 자료 출처입니다
- 공통 서버의 API 명세는 pauly-api 저장소의 docs/API.md 에 있습니다

## 문서 규칙

- 지금 동작하는 것과 아직 없는 것을 나누어 적습니다
- 화면이나 저장 항목을 바꾸면 같은 커밋에서 FEATURES 문서와 ARCHITECTURE 문서를 고칩니다
- FEATURES 와 BACKEND 문서는 2026-12-25 코드 기준입니다
