# 라이선스와 이용 안내

마지막 확인: 2026-12-18

이 문서는 Music Lab 저장소와 사이트를 무엇을 어디까지 써도 되는지, 그리고 운영자가 무엇을 보장하지 않는지 설명합니다.
법률 자문을 받아 쓴 문서는 아니며, 내용이 LICENSE 파일과 다르면 LICENSE 파일의 영어 원문이 우선합니다.

## 1. 만든 목적

1. Music Lab은 저장소 주인이 음악 이론과 화성학을 혼자 공부하려고 만든 개인 학습 프로젝트입니다.
2. 영리 목적이 없습니다. 광고, 유료 기능, 후원, 판매, 제휴 링크가 없고 어떤 수익도 얻지 않습니다.
3. 사용자 정보를 팔거나 분석하지 않습니다. 개인정보 처리 방식은 [개인정보처리방침](https://pauly-archive.github.io/music-lab/privacy.html)에 있습니다.

## 2. 코드 라이선스

이 저장소의 소스 코드와 직접 쓴 문서는 [MIT 라이선스](LICENSE)를 따릅니다. 요점은 다음과 같습니다.

1. 누구나 무료로 사용, 복사, 수정, 병합, 배포, 재라이선스, 판매할 수 있습니다.
2. 복사본이나 상당 부분을 쓸 때는 저작권 표시와 LICENSE 전문을 함께 넣어야 합니다.
3. 소프트웨어는 있는 그대로 제공됩니다. 상품성, 특정 목적 적합성, 권리 비침해를 포함해 어떤 보증도 하지 않습니다.
4. 저작자와 저작권자는 계약, 불법행위, 그 밖의 어떤 이유로든 소프트웨어나 그 사용 때문에 생긴 청구, 손해, 책임을 지지 않습니다.

## 3. MIT 라이선스가 적용되지 않는 것

아래 자료는 이 저장소의 것이 아니며 각자의 라이선스나 권리를 따릅니다. 다시 쓰려면 원래 조건을 직접 확인해 주세요.

| 자료 | 권리와 라이선스 | 쓰는 방식 |
| --- | --- | --- |
| 피아노 소리 | Splendid Grand Piano 녹음 샘플, 퍼블릭 도메인 | smplr 라이브러리가 공개 주소에서 불러옵니다 |
| 기타, 베이스, 플루트 소리 | FluidR3_GM 사운드폰트, CC BY 3.0 | 사이트 하단에 출처와 라이선스를 표시합니다 |
| 악보 글꼴 | VexFlow에 들어 있는 Bravura 등 SMuFL 글꼴, SIL Open Font License 1.1 | VexFlow 패키지에 라이선스 파일이 함께 있습니다 |
| 라이브러리 | React, React Router, zustand, Tonal, VexFlow, smplr 모두 MIT | package.json과 각 패키지의 LICENSE를 따릅니다 |
| 곡 제목, 아티스트 이름, 상표 | 각 권리자 | 무엇을 분석했는지 가리키는 데만 씁니다 |
| 곡의 코드 진행, 키, 템포 | 곡의 권리는 각 권리자에게 있습니다 | 공부를 위한 분석으로만 싣고, 참고한 채보와 자료의 출처를 곡마다 밝힙니다 |
| 가사 낱말 | 각 곡의 저작권자 | 위치를 찾는 데 필요한 구간 첫머리 세 단어, 또는 코드마다 세 글자 이내 낱말만 적습니다 |
| 아티스트, 장르, 장비 설명 | 참고한 문서의 저작권자 | 출처를 확인한 사실을 새 문장으로 정리하고 출처를 링크합니다 |

클래식 원곡 연주의 바흐 BWV 846 전주곡과 푸가는 저작권이 만료된 작품입니다. 두 곡의 Kimiko Ishizaka 피아노 녹음과 전체 악보는 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)으로 공개된 자료이며 Wikimedia Commons의 원본에 연결합니다.

- [전주곡 녹음](https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_01_Prelude_No._1_in_C_major,_BWV_846.ogg)
- [푸가 녹음](https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_02_Fugue_No._1_in_C_major,_BWV_846.ogg)
- [전체 악보](https://commons.wikimedia.org/wiki/File:Bach-_Well-Tempered_Clavier,_Book_1_-_01_Prelude_No._1_in_C_major,_BWV_846.pdf)

밴드 합주로 배우기의 If I was alone 및 Friction called quest는 Lorenzo's Music이 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)으로 공개한 공식 발매 자료입니다. 공식 리믹스 키트의 독립 WAV 트랙에서 음높이, 음 길이, 강약과 드럼 타격을 자동으로 추정하고 16분음표 단위로 단순화했습니다. 공식 악보가 아니며 원곡과 다르게 들릴 수 있습니다. 자동 채보 데이터 src/content/songs/bandNotes.ts도 CC BY-SA 4.0을 따릅니다. 소스 코드의 MIT 라이선스가 이 음악 데이터에 적용되는 것은 아닙니다. 재생에는 기존 FluidR3_GM, 피아노와 드럼 샘플 및 대체 합성음을 사용합니다.

- [공식 리믹스 키트와 악기별 녹음](https://lorenzosmusic.blocsonic.com/)
- [Friction called quest 제작 자료](https://www.lorenzosmusic.com/2024/06/friction-called-quest-by-lorenzos-music.html)

자동 채보 스크립트는 원본 ZIP 파일의 SHA-256을 확인하고 음표 데이터를 생성합니다. 기존 녹음 변환 스크립트는 수동 비교용으로 남겨 두었으며 배포 빌드에서 실행하지 않습니다.

- [If I was alone EP](https://faircamp.lorenzosmusic.com/if-i-was-alone-ep/)
- [Friction](https://faircamp.lorenzosmusic.com/friction/index.html)

볼빨간사춘기 두 곡은 공개 코드 자료와 발매 정보, 템포를 참고한 연습용 편곡이며 코드 길이와 반복 횟수는 추정값입니다. 원곡의 악보, 리프, 선율, 드럼 타격 및 녹음을 옮기지 않았으며 참고 링크는 곡 화면에 표시합니다.

재배포 허가가 없는 음원, 악보, 타브, 가사 전문, 앨범 표지는 싣지 않습니다. 예제 리프, 선율, 편곡 패턴은 직접 만들었습니다.

## 4. 책임의 한계

1. 사이트의 음악 이론 설명, 곡 분석, 코드, 템포, 장비 정보에는 틀린 내용이 있을 수 있습니다. 정확성, 완전성, 최신성을 보장하지 않습니다.
2. 사이트와 코드를 쓰다가 생긴 데이터 손실, 학습 기록 유실, 기기 문제, 청력 문제, 그 밖의 직접적이거나 간접적인 손해에 대해 운영자는 관련 법이 허용하는 최대 범위에서 책임지지 않습니다.
3. 구글 로그인, 구글 드라이브, GitHub Pages, 음원 배포 서버 같은 외부 서비스의 장애, 정책 변경, 보안 사고는 운영자가 통제할 수 없으며 책임지지 않습니다.
4. 이 저장소의 코드를 가져다 쓰는 사람은 자신의 사용 방식이 법과 제3자의 권리를 지키는지 스스로 확인해야 합니다. 그 사용으로 생긴 문제의 책임은 사용한 사람에게 있습니다.
5. 사이트는 예고 없이 바뀌거나 중단될 수 있습니다.

## 5. 권리자 요청

자료가 권리를 침해한다고 생각하시면 [GitHub 이슈](https://github.com/pauly-archive/music-lab/issues)로 알려 주세요. 확인되면 해당 내용을 고치거나 지웁니다.
