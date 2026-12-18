import type { Lesson } from '../types';

export const LEVEL8: Lesson[] = [
  {
    id: 'l8-what-is-harmony',
    level: 8,
    title: '화성학이란',
    titleEn: 'What is harmony',
    difficulty: 1,
    summary: '화성학은 동시에 울리는 음들과 그 음들이 이어지는 방식을 설명하는 이론입니다. 양식마다 쓰는 용어가 다릅니다.',
    blocks: [
      { type: 'p', text: '멜로디가 시간 위의 **가로 흐름**이라면, 화성은 같은 순간에 겹치는 **세로 쌓임**과 그 쌓임이 다음으로 이어지는 방식입니다. 화성학은 왜 어떤 진행은 안정적으로, 어떤 진행은 긴장되게 들리는지를 설명합니다.' },
      { type: 'h', text: '두 가지 관점' },
      {
        type: 'table',
        head: ['', '클래식 화성학', '재즈, 팝 화성'],
        rows: [
          ['표기', '로마 숫자, 숫자저음 (I, V6, ii6/5)', '코드 기호 (C, G/B, Dm7)'],
          ['중심 관심', '성부 진행 (각 음이 어디로 움직이는가)', '코드의 색채와 기능, 코드 스케일'],
          ['9, 11, 13도', '주로 비화성음 또는 9화음으로 설명', '텐션으로서 화음의 일부'],
          ['도미넌트', '딸림화음 V, 속7화음 V7', '도미넌트 세븐스, 세컨더리 도미넌트'],
        ],
      },
      { type: 'p', text: '두 관점은 서로 틀린 것이 아니라 다른 음악을 설명하기 위해 발전했습니다. 이 사이트는 코드 기호와 로마 숫자를 함께 쓰고, 용어가 다를 때는 둘 다 표시합니다.' },
      { type: 'note', text: '화성학은 "이렇게 해야 합니다"는 법칙보다 "많은 음악에서 이렇게 들립니다"는 관찰을 정리한 것입니다. 규칙을 의도적으로 벗어난 음악도 많습니다.' },
    ],
    keyPoints: ['화성은 동시에 울리는 음과 그 연결입니다.', '클래식과 재즈, 팝은 같은 현상을 다른 용어로 설명합니다.', '화성학은 관찰의 정리이며 절대 법칙이 아니다.'],
    terms: ['diatonic', 'roman-numeral'],
  },
  {
    id: 'l8-diatonic',
    level: 8,
    title: '다이어토닉 코드',
    titleEn: 'Diatonic chords',
    difficulty: 2,
    summary: '장음계의 각 음 위에 음계 안의 음만으로 3화음을 쌓으면 일곱 개의 다이어토닉 코드가 생깁니다.',
    blocks: [
      { type: 'p', text: '[[term:diatonic|다이어토닉]]은 "조 안의 음만 쓰는"이라는 뜻입니다. C장조의 각 음 위에 C장음계 음만으로 3도를 쌓으면 다음 코드가 생깁니다.' },
      {
        type: 'table',
        head: ['도수', '3화음', '7화음', '종류'],
        rows: [
          ['I', 'C', 'Cmaj7', '메이저'],
          ['ii', 'Dm', 'Dm7', '마이너'],
          ['iii', 'Em', 'Em7', '마이너'],
          ['IV', 'F', 'Fmaj7', '메이저'],
          ['V', 'G', 'G7', '메이저 (7화음은 도미넌트)'],
          ['vi', 'Am', 'Am7', '마이너'],
          ['vii°', 'Bdim', 'Bm7♭5', '감 (7화음은 반감)'],
        ],
      },
      { type: 'chords', symbols: ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'] },
      { type: 'p', text: '[[term:roman-numeral|로마 숫자]]는 조와 상관없이 코드의 위치를 나타냅니다. 대문자는 메이저, 소문자는 마이너, °는 감화음입니다. G장조에서 I-IV-V는 G-C-D이고, C장조에서는 C-F-G입니다.' },
      { type: 'tools', links: [{ to: '/explore/scales?root=C&type=major', label: '다이어토닉 표 보기' }, { to: '/lab/progression', label: '진행 실험실' }] },
    ],
    keyPoints: ['장조의 다이어토닉 3화음: I ii iii IV V vi vii°입니다.', '대문자는 메이저, 소문자는 마이너입니다.', '로마 숫자는 조를 바꿔도 같은 관계를 나타냅니다.'],
    quiz: [
      { q: 'G장조의 vi 코드는?', choices: ['Em', 'E', 'Am', 'Bm'], answer: 0, explain: 'G장음계 6번째 음 E 위의 3화음은 E G B, Em입니다.' },
      { q: 'C장조에서 유일한 감화음은?', choices: ['Dm', 'Bdim', 'Em', 'G7'], answer: 1, explain: 'B D F는 단3도 + 단3도입니다.' },
    ],
    terms: ['diatonic', 'roman-numeral'],
  },
  {
    id: 'l8-functions',
    level: 8,
    title: '화성 기능: 토닉, 서브도미넌트, 도미넌트',
    titleEn: 'Harmonic function',
    difficulty: 2,
    summary: '다이어토닉 코드는 안정(T), 이동(SD), 긴장(D)의 세 기능으로 묶을 수 있습니다. V7의 트라이톤이 긴장의 핵심입니다.',
    blocks: [
      {
        type: 'table',
        head: ['기능', '장조 코드', '성격'],
        rows: [
          ['토닉 (T)', 'I, (iii), vi', '안정, 도착점'],
          ['서브도미넌트 (SD)', 'IV, ii', '토닉에서 벗어나는 움직임'],
          ['도미넌트 (D)', 'V, vii°', '토닉으로 돌아가려는 긴장'],
        ],
      },
      { type: 'p', text: 'G7(G B D F)에는 B와 F 사이의 [[term:tritone|트라이톤]]이 있습니다. 이 두 음이 반음씩 안쪽으로 움직이면 C와 E가 되어 C 코드에 도착합니다. B는 이끎음이라 C로, F는 E로 내려갑니다.' },
      { type: 'chords', symbols: ['G7', 'C'], caption: 'B → C, F → E' },
      { type: 'note', tone: 'warn', text: '"긴장"과 "해결"은 서양 조성 음악에 익숙한 청자의 일반적인 인식입니다. 물리적으로 측정되는 객관적인 값이 아니며, 블루스처럼 도미넌트 7화음을 해결 없이 으뜸화음으로 쓰는 양식도 있습니다.' },
      { type: 'p', text: 'iii 코드는 I와 공통음이 두 개라 토닉으로 분류하지만, V와도 공통음이 두 개라 책에 따라 분류가 다릅니다.' },
      { type: 'tools', links: [{ to: '/lab/progression', label: '진행 실험실에서 기능 보기' }] },
    ],
    keyPoints: ['T는 안정, SD는 이동, D는 긴장입니다.', 'V7의 트라이톤이 안쪽으로 해결됩니다.', '긴장과 해결은 양식에 따라 다르게 인식됩니다.'],
    quiz: [
      { q: 'C장조에서 서브도미넌트 기능의 코드는?', choices: ['Am', 'Dm', 'G', 'Bdim'], answer: 1, explain: 'ii(Dm)와 IV(F)가 서브도미넌트입니다.' },
      { q: 'G7의 트라이톤을 이루는 두 음은?', choices: ['G, D', 'B, F', 'G, B', 'D, F'], answer: 1, explain: 'B에서 F까지 감5도, 반음 6개입니다.' },
    ],
    terms: ['harmonic-function', 'tonic', 'subdominant', 'dominant', 'cadence'],
  },
];

export const LEVEL9: Lesson[] = [
  {
    id: 'l9-progressions',
    level: 9,
    title: '기본 코드 진행',
    titleEn: 'Common progressions',
    difficulty: 2,
    summary: 'I-IV-V-I, ii-V-I, I-V-vi-IV 같은 진행은 기능의 흐름으로 이해하면 조가 바뀌어도 쓸 수 있습니다.',
    blocks: [
      {
        type: 'table',
        head: ['진행', 'C장조', '기능 흐름', '주로 쓰이는 곳'],
        rows: [
          ['I - IV - V - I', 'C F G C', 'T SD D T', '클래식, 포크, 록'],
          ['ii - V - I', 'Dm7 G7 Cmaj7', 'SD D T', '재즈의 기본 단위'],
          ['I - V - vi - IV', 'C G Am F', 'T D T SD', '팝'],
          ['I - vi - IV - V', 'C Am F G', 'T T SD D', '1950년대 팝, 두왑'],
          ['vi - IV - I - V', 'Am F C G', 'T SD T D', '팝, 록'],
          ['I - vi - ii - V', 'C Am Dm G', 'T T SD D', '재즈 턴어라운드'],
        ],
      },
      { type: 'chords', symbols: ['Dm7', 'G7', 'Cmaj7'], caption: 'ii-V-I' },
      { type: 'p', text: '[[term:cadence|종지]]는 구절의 끝을 만드는 코드 움직임입니다. V-I은 정격종지(완전히 끝나는 느낌), IV-I은 변격종지, I-V처럼 V에서 멈추면 반종지, V-vi는 기대와 다르게 가는 거짓종지(위종지)입니다.' },
      { type: 'note', text: '코드 진행은 수많은 곡이 공유하는 공통 재료입니다. 이 사이트의 예시는 진행만 보여 주며 특정 곡의 멜로디나 가사는 담지 않습니다.' },
      { type: 'tools', links: [{ to: '/lab/progression', label: '진행 실험실' }] },
    ],
    keyPoints: ['진행은 로마 숫자와 기능으로 기억합니다.', 'ii-V-I은 재즈의 기본 단위입니다.', '종지는 정격, 변격, 반, 거짓종지로 나눕니다.'],
    quiz: [
      { q: 'F장조의 ii-V-I은?', choices: ['Gm7 C7 Fmaj7', 'Dm7 G7 Cmaj7', 'Gm7 C7 F7', 'Am7 D7 Gmaj7'], answer: 0, explain: 'F장조 2음 G, 5음 C, 1음 F입니다.' },
      { q: 'V 다음에 I 대신 vi가 오는 종지는?', choices: ['정격종지', '변격종지', '반종지', '거짓종지'], answer: 3, explain: '기대한 I 대신 vi로 가서 거짓종지(위종지)라고 합니다.' },
    ],
    terms: ['cadence', 'roman-numeral', 'harmonic-function'],
  },
  {
    id: 'l9-secondary-dominant',
    level: 9,
    title: '세컨더리 도미넌트',
    titleEn: 'Secondary dominants',
    difficulty: 3,
    summary: '조 안의 다른 코드를 잠시 으뜸화음처럼 보고, 그 코드의 V7을 앞에 붙이는 방법입니다.',
    blocks: [
      { type: 'p', text: '[[term:secondary-dominant|세컨더리 도미넌트]]는 I이 아닌 다른 다이어토닉 코드로 향하는 도미넌트 7화음입니다. "V7/ii"는 "ii로 가는 V7"이라는 뜻입니다.' },
      {
        type: 'table',
        head: ['표기', 'C장조', '향하는 코드', '조 밖의 음'],
        rows: [
          ['V7/ii', 'A7', 'Dm', 'C♯'],
          ['V7/iii', 'B7', 'Em', 'D♯, F♯'],
          ['V7/IV', 'C7', 'F', 'B♭'],
          ['V7/V', 'D7', 'G', 'F♯'],
          ['V7/vi', 'E7', 'Am', 'G♯'],
        ],
      },
      { type: 'chords', symbols: ['C', 'A7', 'Dm7', 'G7', 'C'], caption: 'I - V7/ii - ii - V - I' },
      { type: 'p', text: '조 밖의 음이 하나 이상 들어가 순간적으로 다른 조처럼 들리지만, 곧 원래 조의 코드로 해결되므로 조바꿈으로 보지 않습니다.' },
      { type: 'tools', links: [{ to: '/lab/progression', label: '진행 실험실에서 붙여 보기' }] },
    ],
    keyPoints: ['V7/x는 x로 향하는 도미넌트입니다.', '조 밖의 음이 들어가지만 조는 그대로입니다.', 'vii°는 감화음이라 보통 V7/vii°는 쓰지 않습니다.'],
    quiz: [
      { q: 'C장조에서 V7/V는?', choices: ['G7', 'D7', 'A7', 'E7'], answer: 1, explain: 'V는 G이고, G로 가는 V7은 D7입니다.' },
    ],
    terms: ['secondary-dominant', 'dominant'],
  },
  {
    id: 'l9-borrowed',
    level: 9,
    title: '차용화음 (모달 인터체인지)',
    titleEn: 'Borrowed chords',
    difficulty: 3,
    summary: '같은 으뜸음의 단조에서 코드를 빌려오면 장조 진행에 어두운 색을 섞을 수 있습니다.',
    blocks: [
      { type: 'p', text: '[[term:borrowed-chord|차용화음]]은 같은 으뜸음을 가진 다른 조나 선법([[term:parallel-key|같은으뜸음조]])에서 가져온 코드입니다. C장조에서 C단조의 코드를 빌려오는 경우가 가장 흔합니다.' },
      {
        type: 'table',
        head: ['표기', 'C장조에서', '원래 조', '특징음'],
        rows: [
          ['iv', 'Fm', 'C단조', 'A♭'],
          ['♭VI', 'A♭', 'C단조', 'A♭, E♭'],
          ['♭VII', 'B♭', 'C단조, C 믹솔리디안', 'B♭'],
          ['♭III', 'E♭', 'C단조', 'E♭, B♭'],
          ['ii°', 'Dm7♭5', 'C단조', 'A♭'],
        ],
      },
      { type: 'chords', symbols: ['C', 'F', 'Fm', 'C'], caption: 'IV - iv - I: A가 A♭으로 내려갑니다' },
      { type: 'p', text: 'IV에서 iv로 갈 때 A가 반음 내려 A♭이 되고, 다시 I의 G로 내려갑니다. 이 반음 하행이 특유의 아련한 느낌을 만듭니다.' },
      { type: 'note', text: '클래식에서는 "준고유화음" 또는 "혼합화음"이라고 부르기도 합니다.' },
    ],
    keyPoints: ['차용화음은 같은 으뜸음의 다른 조에서 빌려옵니다.', 'iv, ♭VI, ♭VII이 가장 흔합니다.', '반음 하행 성부가 특유의 색을 만듭니다.'],
    quiz: [
      { q: 'C장조에서 ♭VII 코드는?', choices: ['B', 'Bdim', 'B♭', 'Bm'], answer: 2, explain: '7음을 반음 내린 B♭ 위의 메이저 코드입니다.' },
    ],
    terms: ['borrowed-chord', 'parallel-key'],
  },
];

export const LEVEL10: Lesson[] = [
  {
    id: 'l10-tritone-sub',
    level: 10,
    title: '트라이톤 대리',
    titleEn: 'Tritone substitution',
    difficulty: 3,
    summary: 'G7 대신 근음이 트라이톤 떨어진 D♭7을 쓸 수 있습니다. 두 코드는 같은 트라이톤을 공유합니다.',
    blocks: [
      { type: 'p', text: 'G7의 3음 B와 7음 F는 트라이톤입니다. D♭7(D♭ F A♭ C♭)의 3음 F와 7음 C♭도 트라이톤이고, C♭은 B와 같은 높이입니다. 두 코드는 **같은 두 음**을 공유합니다.' },
      { type: 'chords', symbols: ['G7', 'Db7'], caption: 'B와 C♭은 이명동음' },
      { type: 'p', text: '그래서 Dm7 - G7 - Cmaj7 대신 Dm7 - D♭7 - Cmaj7로 연주하면 베이스가 D - D♭ - C로 반음씩 내려갑니다. 이것을 [[term:tritone-sub|트라이톤 대리]]라고 합니다.' },
      { type: 'chords', symbols: ['Dm7', 'Db7', 'Cmaj7'], caption: 'ii - ♭II7 - I' },
      { type: 'note', text: 'D♭7의 7음을 B로 적는 악보도 있습니다. 엄밀한 철자는 C♭이지만, 연주자에게 읽기 쉽게 B로 쓰는 경우가 흔합니다.' },
    ],
    keyPoints: ['트라이톤 대리는 근음이 트라이톤 떨어진 도미넌트입니다.', '두 코드는 3음과 7음을 맞바꿔 공유합니다.', '베이스가 반음 하행하는 효과가 있습니다.'],
    quiz: [
      { q: 'D7의 트라이톤 대리 코드는?', choices: ['A♭7', 'G7', 'E♭7', 'A7'], answer: 0, explain: 'D에서 트라이톤 떨어진 음은 A♭입니다.' },
    ],
    terms: ['tritone-sub', 'tritone'],
  },
];

export const LEVEL11: Lesson[] = [
  {
    id: 'l11-rhythm-basics',
    level: 11,
    title: '박, 박자, 음표 길이',
    titleEn: 'Beat, meter, note values',
    difficulty: 1,
    summary: '박은 음악의 일정한 맥박이고, 박자표는 한 마디에 몇 박이 있는지와 어떤 음표를 한 박으로 세는지를 알려 줍니다.',
    blocks: [
      { type: 'p', text: '[[term:beat|박]](beat)은 음악을 들으며 발로 박자를 맞출 때의 일정한 간격입니다. [[term:bpm|BPM]]은 1분에 박이 몇 번 오는지를 나타냅니다. 120 BPM이면 한 박은 0.5초입니다.' },
      {
        type: 'table',
        head: ['음표', '4분음표 기준 길이'],
        rows: [
          ['온음표', '4박'],
          ['2분음표', '2박'],
          ['4분음표', '1박'],
          ['8분음표', '1/2박'],
          ['16분음표', '1/4박'],
          ['셋잇단 8분음표', '1박에 3개'],
        ],
      },
      { type: 'p', text: '[[term:time-signature|박자표]] 4/4는 한 마디에 4분음표 네 개, 3/4는 세 개를 뜻합니다. 6/8은 8분음표 여섯 개지만 보통 3개씩 묶어 **두 박**으로 느낍니다.' },
      { type: 'note', text: '메탈의 갤럽(gallop) 리듬은 8분음표 하나 + 16분음표 두 개 묶음이 반복되는 패턴입니다. 리프 실험실에서 직접 들어 볼 수 있습니다.' },
      { type: 'tools', links: [{ to: '/lab/metronome', label: '메트로놈' }, { to: '/metal/riff-lab', label: '리프 실험실' }] },
    ],
    keyPoints: ['BPM은 1분당 박 수입니다.', '4/4는 한 마디에 4분음표 4개입니다.', '6/8은 보통 두 박으로 느낍니다.'],
    quiz: [
      { q: '60 BPM에서 8분음표 하나의 길이는?', choices: ['1초', '0.5초', '0.25초', '2초'], answer: 1, explain: '한 박이 1초이고, 8분음표는 반 박입니다.' },
    ],
    terms: ['beat', 'bpm', 'time-signature'],
  },
];

export const METAL_LESSONS: Lesson[] = [
  {
    id: 'mg-power-chord',
    level: 4,
    title: '파워코드는 메이저도 마이너도 아니다',
    titleEn: 'Power chords',
    difficulty: 1,
    summary: '파워코드는 근음과 완전5도만으로 된 코드입니다. 3음이 없어 장단이 정해지지 않고, 디스토션에서도 탁해지지 않습니다.',
    blocks: [
      { type: 'p', text: '[[term:power-chord|파워코드]]는 근음과 완전5도(흔히 위에 근음 옥타브를 더해)로 연주하는 코드입니다. 기호로는 E5, A5처럼 숫자 5를 붙입니다.' },
      { type: 'chord', symbol: 'E5', caption: 'E5: E와 B' },
      {
        type: 'table',
        head: ['항목', 'E5'],
        rows: [
          ['근음', 'E'],
          ['구성음', 'E, B (옥타브 E를 더하기도 함)'],
          ['음정', '완전5도 (반음 7개)'],
          ['3음', '없음'],
        ],
      },
      { type: 'p', text: '메이저와 마이너를 가르는 3음이 없기 때문에 E5는 E 메이저 코드 자리에도, E 마이너 코드 자리에도 쓸 수 있습니다. 장단은 리프의 다른 음이나 베이스, 보컬 멜로디가 정합니다.' },
      { type: 'chords', symbols: ['E5', 'E', 'Em'], caption: '3음 G♯ 또는 G가 더해지면 장단이 정해집니다' },
      { type: 'h', text: '디스토션과 파워코드' },
      { type: 'p', text: '디스토션은 여러 음이 섞일 때 원래 없던 주파수(합음과 차음)를 크게 만듭니다. 평균율 완전5도는 순정 비율 3:2에 매우 가까워 이 부산물이 원래 음과 잘 맞습니다. 반면 평균율 장3도는 순정 비율 5:4와 약 14센트 차이가 있어 맥놀이와 탁한 소리가 두드러집니다. 그래서 하이게인 톤에서는 3음을 뺀 파워코드가 선명하게 들립니다.' },
      { type: 'note', text: '파워코드가 메탈 전용은 아니다. 펑크, 그런지, 하드록에서도 기본 재료이고, 반대로 메탈에서도 3화음과 확장 화음을 많이 씁니다.' },
      { type: 'tools', links: [{ to: '/metal/harmony', label: '메탈과 화성학' }, { to: '/metal/riff-lab', label: '리프 실험실' }, { to: '/explore/chords?c=E5', label: 'E5 탐색' }] },
    ],
    keyPoints: ['파워코드 = 근음 + 완전5도입니다.', '3음이 없어 메이저도 마이너도 아니다.', '완전5도는 디스토션에서도 선명합니다.'],
    quiz: [
      { q: 'A5의 구성음은?', choices: ['A C♯ E', 'A C E', 'A E', 'A D'], answer: 2, explain: 'A와 그 완전5도 위의 E로 이루어집니다.' },
      { q: '파워코드가 장단을 갖지 않는 이유는?', choices: ['5음이 없어서', '3음이 없어서', '근음이 없어서', '7음이 없어서'], answer: 1, explain: '장단은 근음과 3음의 거리로 정해집니다.' },
    ],
    terms: ['power-chord', 'fifth'],
  },
];
