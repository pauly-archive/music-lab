/**
 * 블루스에서 현대 메탈까지의 흐름
 *
 * 시기 구분은 이해를 돕기 위한 대략적인 묶음이다. 각 항목의 사실은 genres.ts, artists.ts 와
 * 같은 출처(영어 위키백과의 장르, 밴드 문서)에서 가져왔다.
 * 흐름(links)은 출처에서 언급된 영향 관계를 화살표로 단순화한 것이며 확정된 계보가 아니다.
 */

export interface Era {
  id: string;
  title: string;
  period: string;
  points: string[];
  /** GENRES id */
  genres: string[];
  /** ARTISTS id */
  artists: string[];
}

export const ERAS: Era[] = [
  {
    id: 'blues-rock',
    title: '블루스에서 록으로',
    period: '1960년대 초 ~ 중반',
    points: ['일렉트릭 블루스의 편성과 즉흥 연주를 록 밴드가 받아들였습니다', '펜타토닉, 블루 노트, 벤딩이 록 기타의 기본 어휘가 되었습니다'],
    genres: ['blues-rock'],
    artists: [],
  },
  {
    id: 'hard-rock',
    title: '하드 록',
    period: '1960년대 중반 ~ 1970년대',
    points: ['개러지, 사이키델릭, 블루스 록에서 더 거칠고 기타 중심적인 록이 나왔습니다', '1970년대에 주요 대중음악 장르가 되었습니다'],
    genres: ['hard-rock'],
    artists: ['deep-purple', 'rainbow'],
  },
  {
    id: 'early-metal',
    title: '초기 헤비메탈',
    period: '1968 ~ 1970년대',
    points: [
      '1968년 Led Zeppelin, Black Sabbath, Deep Purple 결성',
      'Black Sabbath의 첫 세 앨범(1970 ~ 1971)이 헤비메탈 발전의 선구작으로 꼽힙니다',
      '1970년대 중반 Judas Priest가 블루스 색을 덜어냈습니다',
    ],
    genres: ['heavy-metal', 'doom-metal'],
    artists: ['black-sabbath', 'deep-purple', 'judas-priest'],
  },
  {
    id: 'nwobhm',
    title: 'NWOBHM',
    period: '1970년대 중반 ~ 1980년대 초',
    points: ['펑크가 쇠퇴하던 영국에서 헤비메탈에 펑크의 강렬함을 더한 밴드들이 등장', '1979년 Sounds 지에서 이름이 붙었습니다', 'Iron Maiden의 The Number of the Beast(1982)'],
    genres: ['nwobhm', 'traditional-heavy-metal', 'speed-metal'],
    artists: ['iron-maiden', 'judas-priest'],
  },
  {
    id: 'eighties',
    title: '1980년대: 갈라지는 흐름',
    period: '1980년대',
    points: [
      '로스앤젤레스 선셋 스트립을 중심으로 글램 메탈이 크게 성공',
      '유럽에서 Helloween이 선율 중심 파워 메탈을 이끌었습니다',
      'Yngwie Malmsteen 등이 네오클래시컬 스타일을 발전시켰습니다',
      'Steve Vai, Joe Satriani 같은 비르투오소 기타리스트가 주목받았습니다',
    ],
    genres: ['glam-metal', 'power-metal', 'neoclassical-metal'],
    artists: ['helloween', 'blind-guardian', 'yngwie-malmsteen', 'steve-vai', 'joe-satriani'],
  },
  {
    id: 'thrash',
    title: '스래시 메탈',
    period: '1980년대 초 ~ 1991년 무렵',
    points: ['NWOBHM의 드럼과 기타에 하드코어 펑크의 속도와 공격성을 결합', '독립 레이블과 테이프 교환으로 퍼졌습니다', 'Metallica, Megadeth, Slayer, Anthrax (Big Four)'],
    genres: ['thrash-metal'],
    artists: ['metallica', 'megadeth', 'slayer', 'anthrax'],
  },
  {
    id: 'extreme',
    title: '데스 메탈과 블랙 메탈',
    period: '1980년대 중반 ~ 1990년대 초',
    points: [
      '스래시와 초기 블랙 메탈에서 데스 메탈이 나왔다 (플로리다 씬)',
      'Venom의 Black Metal(1982)에서 이름이 온 블랙 메탈은 1990년대 초 노르웨이에서 2차 흐름을 맞았습니다',
      '1990년대 스웨덴 예테보리에서 멜로딕 데스 메탈이 발전',
    ],
    genres: ['death-metal', 'black-metal', 'melodic-death-metal', 'technical-death-metal'],
    artists: ['death', 'deicide', 'cannibal-corpse', 'in-flames', 'arch-enemy'],
  },
  {
    id: 'prog-power',
    title: '프로그레시브와 심포닉, 파워 메탈의 확장',
    period: '1980년대 후반 ~ 1990년대',
    points: ['Dream Theater 등으로 프로그레시브 메탈이 1990년대에 성공', '1990년대 후반 Rhapsody, Nightwish와 함께 심포닉 갈래가 확장'],
    genres: ['progressive-metal', 'symphonic-metal', 'power-metal'],
    artists: ['dream-theater', 'stratovarius', 'rhapsody-of-fire', 'nightwish'],
  },
  {
    id: 'nineties',
    title: '1990년대 이후',
    period: '1990년대',
    points: [
      'Pantera 등이 그루브 메탈을 대중화했습니다',
      '그런지, 얼터너티브 메탈이 주류로 떠올랐습니다',
      '얼터너티브 메탈과 그루브 메탈의 영향을 받은 뉴 메탈이 1990년대 후반 크게 성공',
    ],
    genres: ['groove-metal', 'alternative-metal', 'grunge', 'nu-metal', 'industrial-metal', 'gothic-metal'],
    artists: ['pantera'],
  },
  {
    id: 'modern',
    title: '현대 메탈',
    period: '2000년대 이후',
    points: ['메탈코어, 데스코어가 인기를 얻었습니다', '7, 8현 확장음역 기타와 젠트 같은 리듬 중심 스타일', '포크 메탈이 2000년대 초 크게 알려졌습니다'],
    genres: ['metalcore', 'deathcore', 'djent', 'folk-metal'],
    artists: ['dragonforce', 'children-of-bodom'],
  },
];
