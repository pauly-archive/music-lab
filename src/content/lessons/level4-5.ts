import type { Lesson } from '../types';

export const LEVEL4: Lesson[] = [
  {
    id: 'l4-triads',
    level: 4,
    title: '3화음이란',
    titleEn: 'Triads',
    difficulty: 1,
    summary: '근음 위에 3도를 두 번 쌓으면 3화음이 됩니다. 근음, 3음, 5음이 각각 다른 역할을 합니다.',
    blocks: [
      { type: 'p', text: '[[term:chord|화음]](코드)은 동시에 울리는 여러 음입니다. 서양 조성 음악의 기본 화음은 한 음 위에 **3도를 두 번 쌓은** [[term:triad|3화음]]입니다.' },
      { type: 'chord', symbol: 'C', caption: 'C 메이저: C, E, G' },
      {
        type: 'table',
        head: ['구성음', 'C 코드에서', '역할'],
        rows: [
          ['근음 (Root, 1)', 'C', '코드 이름의 기준입니다. 코드가 어떤 음 위에 서 있는지 정합니다.'],
          ['3음 (Third, 3)', 'E', '메이저인지 마이너인지 결정합니다.'],
          ['5음 (Fifth, 5)', 'G', '근음을 보강해 안정감을 줍니다. 생략해도 코드 성격은 크게 변하지 않습니다.'],
        ],
      },
      { type: 'p', text: '코드 이름의 첫 글자가 근음입니다. C, Cm, C7은 모두 근음이 C입니다. 근음은 꼭 맨 아래 음일 필요가 없습니다. 맨 아래 음은 [[term:bass|베이스]]라고 따로 부릅니다.' },
      { type: 'note', text: '이 사이트는 근음, 3음, 5음, 7음, 텐션을 항상 같은 색으로 표시합니다. 색을 보면 각 음의 역할을 바로 알 수 있습니다.' },
      { type: 'tools', links: [{ to: '/explore/chords?c=C', label: '코드 탐색기' }] },
    ],
    keyPoints: ['3화음 = 근음 + 3음 + 5음입니다.', '3음이 장단을 결정합니다.', '근음과 베이스는 다른 개념입니다.'],
    quiz: [
      { q: 'G 메이저 코드의 3음은?', choices: ['A', 'B', 'B♭', 'D'], answer: 1, explain: 'G 메이저 코드는 G B D로 이루어지며, G에서 장3도 위는 B입니다.' },
      { q: '코드의 장단을 결정하는 음은?', choices: ['근음', '3음', '5음', '베이스'], answer: 1, explain: '근음과 3음의 거리가 장3도면 메이저, 단3도면 마이너입니다.' },
    ],
    terms: ['chord', 'triad', 'root', 'third', 'fifth', 'bass'],
  },
  {
    id: 'l4-triad-types',
    level: 4,
    title: '3화음의 종류',
    titleEn: 'Major, minor, augmented, diminished, sus',
    difficulty: 1,
    summary: '3도 두 개의 조합으로 메이저, 마이너, 증, 감 네 가지 3화음이 생깁니다. sus는 3음을 바꾼 코드입니다.',
    blocks: [
      {
        type: 'table',
        head: ['종류', '기호', '공식', '쌓기', 'C에서'],
        rows: [
          ['메이저 (장3화음)', 'C', '1 3 5', '장3 + 단3', 'C E G'],
          ['마이너 (단3화음)', 'Cm', '1 ♭3 5', '단3 + 장3', 'C E♭ G'],
          ['증3화음 (Augmented)', 'Caug, C+', '1 3 ♯5', '장3 + 장3', 'C E G♯'],
          ['감3화음 (Diminished)', 'Cdim, C°', '1 ♭3 ♭5', '단3 + 단3', 'C E♭ G♭'],
        ],
      },
      { type: 'chords', symbols: ['C', 'Cm', 'Caug', 'Cdim'] },
      { type: 'p', text: '증3화음의 5음은 G♯이지 A♭이 아니다. 5도를 반음 올린 것이므로 글자 G를 유지합니다. 감3화음의 5음도 F♯이 아니라 G♭입니다.' },
      { type: 'h', text: 'sus 코드' },
      { type: 'p', text: '[[term:sus-chord|sus]]는 suspended의 줄임말로, 3음 대신 2도나 4도를 씁니다. 3음이 없으므로 메이저도 마이너도 아니다.' },
      { type: 'chords', symbols: ['Csus2', 'Csus4'], caption: 'C D G, C F G' },
      { type: 'note', text: '클래식 화성학에서 "계류음(suspension)"은 앞 화음의 음이 남았다가 아래로 해결되는 움직임을 말합니다. 팝과 재즈의 sus 코드는 해결하지 않고 그 자체의 색으로 쓰는 경우가 많습니다.' },
      { type: 'tools', links: [{ to: '/explore/chords?c=Caug', label: 'Caug' }, { to: '/explore/chords?c=Csus4', label: 'Csus4' }] },
    ],
    keyPoints: ['도수로 적으면 메이저는 1 3 5, 마이너는 1 ♭3 5, 증은 1 3 ♯5, 감은 1 ♭3 ♭5입니다.', '증, 감 3화음도 글자는 1, 3, 5도를 유지합니다.', 'sus는 3음이 없어 장단이 정해지지 않습니다.'],
    quiz: [
      { q: 'B 감3화음의 구성음은?', choices: ['B D F', 'B D♯ F', 'B D F♯', 'B C♯ F'], answer: 0, explain: 'B에서 단3도 D, 감5도 F입니다. B, C, D, E, F 중 1, 3, 5도입니다.' },
      { q: 'Eaug의 5음은?', choices: ['C', 'B♯', 'B', 'C♯'], answer: 1, explain: 'E의 5도는 B이고, 반음 올리면 B♯입니다. 높이는 C와 같지만 철자는 B♯입니다.' },
    ],
    terms: ['triad', 'sus-chord', 'augmented', 'diminished'],
  },
  {
    id: 'l4-inversions',
    level: 4,
    title: '자리바꿈과 슬래시 코드',
    titleEn: 'Inversions and slash chords',
    difficulty: 2,
    summary: '같은 구성음이라도 맨 아래 음이 바뀌면 자리바꿈이 됩니다. C/E처럼 베이스를 따로 표기할 수 있습니다.',
    blocks: [
      { type: 'p', text: '맨 아래에 근음이 있으면 기본형, 3음이 있으면 첫째 자리바꿈, 5음이 있으면 둘째 자리바꿈입니다.' },
      {
        type: 'table',
        head: ['형태', '베이스', 'C 코드', '숫자저음', '팝 표기'],
        rows: [
          ['기본형 (Root position)', '근음', 'C E G', '5/3', 'C'],
          ['첫째 자리바꿈 (1st inversion)', '3음', 'E G C', '6 (6/3)', 'C/E'],
          ['둘째 자리바꿈 (2nd inversion)', '5음', 'G C E', '6/4', 'C/G'],
        ],
      },
      { type: 'chord', symbol: 'C/E', caption: 'C/E: 근음은 C, 베이스는 E' },
      { type: 'p', text: '[[term:slash-chord|슬래시 코드]] X/Y는 "X 코드, 베이스는 Y"라는 뜻입니다. Y가 코드 구성음이면 자리바꿈이고, 구성음이 아니면 베이스 위에 다른 코드를 올린 것입니다. 예를 들어 D/C는 C가 D 코드의 구성음이 아니다.' },
      { type: 'note', text: '숫자저음(6, 6/4)은 클래식 화성학 표기이고, 슬래시 표기는 팝과 재즈 표기입니다. 같은 대상을 다른 방식으로 적습니다.' },
      { type: 'tools', links: [{ to: '/explore/chords?c=C&inv=1', label: '자리바꿈 바꿔 보기' }, { to: '/explore/chord-finder?n=E3,G3,C4', label: 'E G C 역검색' }] },
    ],
    keyPoints: ['맨 아래 음에 따라 기본형, 첫째, 둘째 자리바꿈입니다.', '근음과 베이스는 다를 수 있습니다.', 'X/Y는 X 코드 + Y 베이스입니다.'],
    quiz: [
      { q: 'G B D 중 B가 맨 아래에 있으면?', choices: ['기본형', '첫째 자리바꿈', '둘째 자리바꿈', '셋째 자리바꿈'], answer: 1, explain: 'B는 G 코드의 3음입니다.' },
      { q: 'Am/C를 숫자저음으로 표기하면?', choices: ['5/3', '6', '6/4', '7'], answer: 1, explain: 'C는 Am의 3음이므로 첫째 자리바꿈, 숫자저음으로 6입니다.' },
    ],
    terms: ['inversion', 'slash-chord', 'bass'],
  },
];

export const LEVEL5: Lesson[] = [
  {
    id: 'l5-sevenths',
    level: 5,
    title: '7화음: Cmaj7과 C7의 차이',
    titleEn: 'Seventh chords',
    difficulty: 1,
    summary: '3화음 위에 3도를 하나 더 쌓으면 7화음입니다. 7음이 B인지 B♭인지에 따라 완전히 다른 코드가 됩니다.',
    blocks: [
      { type: 'p', text: '3화음 위에 3도를 하나 더 쌓으면 [[term:seventh-chord|7화음]]이 됩니다. 근음에서 7도 위의 음이 추가됩니다.' },
      { type: 'chords', symbols: ['C', 'Cmaj7', 'C7'], caption: 'C에 B를 더하면 Cmaj7, B♭을 더하면 C7' },
      {
        type: 'table',
        head: ['코드', '구성음', '7음', '근음과 7음 사이'],
        rows: [
          ['Cmaj7', 'C E G B', 'B', '장7도 (반음 11)'],
          ['C7', 'C E G B♭', 'B♭', '단7도 (반음 10)'],
        ],
      },
      { type: 'p', text: '**Cmaj7**은 장3화음 + 장7도입니다. B와 위의 C가 반음 차이라 부드러운 긴장이 생기지만, 팝과 재즈에서는 안정된 으뜸화음으로 많이 씁니다.' },
      { type: 'p', text: '**C7**은 장3화음 + 단7도입니다. 이 코드는 F장조의 V7(딸림7화음)과 같은 구조입니다. E와 B♭ 사이의 [[term:tritone|트라이톤]] 때문에 다음 코드로 진행하려는 성격이 강합니다.' },
      { type: 'note', text: '기호 C7의 7은 "단7도"를 뜻합니다. 장7도를 쓰려면 maj7을 따로 적습니다. 숫자만 보고 장7도라고 생각하기 쉬운 부분입니다.' },
      { type: 'tools', links: [{ to: '/explore/chords?c=Cmaj7&cmp=C7', label: 'Cmaj7과 C7 비교' }] },
    ],
    keyPoints: ['7화음 = 3화음 + 7음입니다.', 'maj7은 장7도, 그냥 7은 단7도입니다.', 'C7은 트라이톤을 가져 진행하려는 힘이 강합니다.'],
    quiz: [
      { q: 'Gmaj7의 7음은?', choices: ['F', 'F♯', 'E', 'G♭'], answer: 1, explain: 'G에서 장7도 위는 F♯입니다.' },
      { q: 'D7의 구성음은?', choices: ['D F♯ A C♯', 'D F♯ A C', 'D F A C', 'D F A C♯'], answer: 1, explain: '장3화음 D F♯ A + 단7도 C입니다.' },
    ],
    terms: ['seventh-chord', 'dominant', 'tritone'],
  },
  {
    id: 'l5-seventh-types',
    level: 5,
    title: '7화음의 종류',
    titleEn: 'Seventh chord types',
    difficulty: 2,
    summary: '3화음 종류와 7음 종류의 조합으로 여러 7화음이 생깁니다. 클래식과 재즈는 이름이 다릅니다.',
    blocks: [
      {
        type: 'table',
        head: ['기호', '재즈, 팝 이름', '클래식 이름', '공식', 'C에서'],
        rows: [
          ['Cmaj7', '메이저 세븐스', '장7화음', '1 3 5 7', 'C E G B'],
          ['C7', '도미넌트 세븐스', '속7화음 (딸림7화음)', '1 3 5 ♭7', 'C E G B♭'],
          ['Cm7', '마이너 세븐스', '단7화음', '1 ♭3 5 ♭7', 'C E♭ G B♭'],
          ['Cm7♭5', '하프 디미니시드', '반감7화음', '1 ♭3 ♭5 ♭7', 'C E♭ G♭ B♭'],
          ['Cdim7', '디미니시드 세븐스', '감7화음', '1 ♭3 ♭5 𝄫7', 'C E♭ G♭ B𝄫'],
          ['Cm(maj7)', '마이너 메이저 세븐스', '', '1 ♭3 5 7', 'C E♭ G B'],
          ['C6', '식스', '부가6화음', '1 3 5 6', 'C E G A'],
        ],
      },
      { type: 'chords', symbols: ['Cmaj7', 'C7', 'Cm7', 'Cm7b5', 'Cdim7'] },
      { type: 'p', text: '감7화음 Cdim7의 7음은 A가 아니라 **B𝄫**(B 더블플랫)입니다. 7도를 두 번 낮춘 것이므로 글자 B를 유지합니다. 소리는 A와 같습니다.' },
      { type: 'p', text: '감7화음은 모든 음이 단3도 간격이라 어느 음을 근음으로 보아도 같은 모양입니다. 그래서 같은 네 음이 네 가지 이름을 가질 수 있습니다.' },
      { type: 'note', text: '"도미넌트"는 원래 음계의 5음(딸림음)을 뜻합니다. 도미넌트 세븐스 코드는 장조의 5음 위에 자연스럽게 생기는 7화음이라 그 이름이 붙었습니다. 다만 팝에서는 진행 방향과 상관없이 이 구조 자체를 도미넌트 코드라고 부릅니다.' },
      { type: 'tools', links: [{ to: '/explore/chords?c=Cdim7', label: 'Cdim7' }, { to: '/explore/chord-finder?n=C4,Eb4,Gb4,A4', label: '감7화음 역검색' }] },
    ],
    keyPoints: ['기본 7화음은 maj7, 7, m7, m7♭5, dim7의 다섯 가지입니다.', 'dim7의 7음은 𝄫7로 표기합니다.', '클래식과 재즈는 같은 코드를 다른 이름으로 부릅니다.'],
    quiz: [
      { q: 'Bm7♭5의 구성음은?', choices: ['B D F A', 'B D F♯ A', 'B D♯ F A', 'B D F A♭'], answer: 0, explain: '도수는 1 ♭3 ♭5 ♭7이고, B에서 세면 D, F, A입니다.' },
      { q: '클래식에서 C7 구조를 부르는 이름은?', choices: ['장7화음', '속7화음', '단7화음', '감7화음'], answer: 1, explain: '속음(딸림음) 위의 7화음이라 속7화음입니다.' },
    ],
    terms: ['seventh-chord', 'dominant'],
  },
];
