import type { Lesson } from '../types';

export const ADVANCED: Lesson[] = [
  {
    id: 'l10-modulation', level: 10, difficulty: 3, title: '전조와 잠깐의 으뜸화음화',
    summary: '새로운 조가 자리 잡았는지 종지와 뒤따르는 구절에서 확인합니다.',
    blocks: [
      { type: 'p', text: '다장조에서 F♯이 한 번 나왔다고 바로 사장조로 바뀌었다고 판단하기는 어렵습니다. 사장조의 이끎음 F♯이 G를 강조해도 그 G는 여전히 다장조의 딸림음일 수 있습니다.' },
      { type: 'h', text: '두 조에서 역할을 바꾸는 화음' },
      { type: 'table', head: ['화음', '다장조에서', '사장조에서'], rows: [['Am', 'vi', 'ii'], ['Em', 'iii', 'vi'], ['G', 'V', 'I']] },
      { type: 'p', text: 'Am처럼 두 조에 모두 속하는 화음을 공통화음으로 이용할 수 있습니다. 악보에서 구절의 끝을 먼저 표시하고 새 조에서 종지가 만들어지는지 살핍니다. 다음 구절에서도 그 중심이 유지되는지 확인합니다.' },
      { type: 'note', text: '공통화음 없이 구절 경계에서 조를 바꾸는 방법도 있습니다.' },
    ],
    keyPoints: ['임시표만으로 전조를 단정하지 않습니다.', '새 조의 종지와 구절의 맥락을 살핍니다.'],
    quiz: [{ q: '다장조의 vi인 Am을 사장조에서 어떻게 해석합니까?', choices: ['ii', 'IV', 'V', 'I'], answer: 0, explain: '사장조의 두 번째 음 A를 근음으로 하는 단3화음입니다.' }],
  },
  {
    id: 'l10-modal-harmony', level: 10, difficulty: 2, title: '모달 하모니와 중심음',
    summary: '음의 목록이 같아도 중심음이 다르면 다른 선법으로 들릴 수 있습니다.',
    blocks: [
      { type: 'p', text: '피아노 흰건반만 사용한 음악을 분석할 때는 어느 음에서 안정되는지 먼저 살핍니다. C가 중심이면 C 장음계로, D가 중심이면 D 도리안으로 해석할 수 있습니다.' },
      { type: 'table', head: ['선법', '중심음', '3도', '6도'], rows: [['D 도리안', 'D', 'F', 'B'], ['D 자연단음계', 'D', 'F', 'B♭']] },
      { type: 'p', text: 'D를 기준으로 두 음계의 단3도는 같습니다. 도리안의 장6도 B가 자연단음계의 단6도 B♭과 구별되는 단서입니다. 반복되는 저음이나 길게 머무르는 음이 그 해석과 맞는지도 확인합니다.' },
      { type: 'tools', links: [{ to: '/explore/scales', label: '음계 비교' }] },
    ],
    keyPoints: ['같은 음 목록에서도 중심음이 달라질 수 있습니다.', '도리안과 자연단음계의 6도를 비교합니다.'],
    quiz: [{ q: 'D 도리안에서 D 자연단음계와 구별되는 6도는 무엇입니까?', choices: ['B♭', 'B', 'F♯', 'C♯'], answer: 1, explain: 'D에서 장6도 위의 음은 B입니다.' }],
  },
  {
    id: 'l10-upper-structure', level: 10, difficulty: 3, title: '어퍼 스트럭처로 텐션 읽기',
    summary: '도미넌트 화음 위의 3화음을 아래 근음 기준으로 다시 읽습니다.',
    blocks: [
      { type: 'p', text: '베이스가 C를 맡고 낮은 성부가 E와 B♭을 담당한다고 가정합니다. 두 음은 C7의 3음과 7음입니다. 높은 성부의 D 장3화음을 C 기준으로 분석합니다.' },
      { type: 'chord', symbol: 'D', caption: '높은 성부만 따로 확인합니다.' },
      { type: 'table', head: ['음', 'D 기준', 'C 기준'], rows: [['D', '근음', '9음'], ['F♯', '장3도', '올린 11음'], ['A', '완전5도', '13음']] },
      { type: 'p', text: '위쪽의 모양은 D 장3화음으로 기억하고 전체 화음의 색채는 C를 기준으로 설명합니다. 아래 성부를 모르면 위의 세 음만으로 전체 화음의 이름을 확정할 수 없습니다.' },
    ],
    keyPoints: ['아래 화음의 3음과 7음을 먼저 찾습니다.', '텐션은 전체 화음의 근음을 기준으로 셉니다.'],
    quiz: [{ q: 'C를 근음으로 볼 때 높은 성부의 F♯은 어떤 텐션입니까?', choices: ['9음', '13음', '올린 11음', '내린 9음'], answer: 2, explain: 'C의 11음인 F를 반음 올린 음입니다.' }],
  },
  {
    id: 'l10-quartal', level: 10, difficulty: 2, title: '4도 화성과 음정 쌓기',
    summary: '이웃한 음의 간격으로 3도 쌓기와 4도 쌓기를 구별합니다.',
    blocks: [
      { type: 'p', text: '가장 낮은 음부터 바로 위의 음까지 간격을 하나씩 잽니다. 음을 재배열하기 전에 실제로 어떤 높이에 놓였는지 확인합니다.' },
      { type: 'table', head: ['낮은 음부터', '첫 간격', '둘째 간격'], rows: [['D, F, A', '단3도', '장3도'], ['D, G, C', '완전4도', '완전4도']] },
      { type: 'p', text: 'D, G, C는 각 간격이 반음 다섯 개입니다. 세 음에 D의 장3도인 F♯과 단3도인 F가 모두 없으므로 이 배치만으로 D 장화음이나 단화음으로 단정하지 않습니다.' },
      { type: 'note', text: '음계 안에서 4도씩 쌓으면 증4도가 포함되기도 합니다. 흰건반의 F와 B 사이가 그 예입니다.' },
    ],
    keyPoints: ['인접한 성부 사이의 간격을 확인합니다.', '화음의 역할은 저음과 앞뒤 맥락까지 고려합니다.'],
    quiz: [{ q: 'G 위에 완전4도를 쌓으면 어떤 음입니까?', choices: ['B', 'C', 'D', 'C♯'], answer: 1, explain: 'G에서 C까지는 반음 다섯 개입니다.' }],
  },
];

export const PRACTICAL: Lesson[] = [
  {
    id: 'l12-ear-review', level: 12, difficulty: 2, title: '청음 오답을 분석하는 방법',
    summary: '틀린 답을 음높이와 음정의 문제로 나누어 다시 확인합니다.',
    blocks: [
      { type: 'p', text: '청음 훈련에서 화음의 종류를 고릅니다. 답을 보기 전에 근음과 3음 사이가 얼마나 떨어져 있을지 예상합니다.' },
      { type: 'list', ordered: true, items: ['틀린 문항에서 고른 답과 정답을 적습니다.', '같은 근음으로 두 화음의 구성음을 비교합니다.', '서로 다른 음만 표시하고 다시 들을 때 주목할 성부를 정합니다.'] },
      { type: 'chord', symbol: 'Cm', caption: 'C 단3화음의 3음을 찾습니다.' },
      { type: 'p', text: 'C 장3화음으로 잘못 들었다면 C와 G는 그대로 두고 E와 E♭의 차이를 확인합니다. 다음에는 근음을 바꾸어 같은 구별이 가능한지 점검합니다.' },
      { type: 'tools', links: [{ to: '/practice/ear-training', label: '청음 훈련' }, { to: '/practice/quiz', label: '이론 퀴즈' }] },
    ],
    keyPoints: ['근음을 고정해 비교합니다.', '오답의 원인을 구체적인 구성음으로 기록합니다.'],
    quiz: [{ q: 'C 장3화음과 C 단3화음을 구별할 때 가장 먼저 비교할 음은 무엇입니까?', choices: ['근음', '3음', '5음', '근음의 옥타브'], answer: 1, explain: '두 화음의 근음과 5음은 같고 3음이 반음 차이 납니다.' }],
  },

  {
    id: 'l12-minor-cadence', level: 12, difficulty: 2, title: '단조에서 딸림화음 구별하기',
    summary: '같은 베이스 위에서 3음만 바꿔 해결감을 비교합니다.',
    blocks: [
      { type: 'p', text: '가단조에서 E를 낮게 유지하고 Em과 E를 번갈아 연주합니다. 각 화음 뒤에 Am을 붙여 가운데 성부를 듣습니다.' },
      { type: 'chord', symbol: 'Em', caption: '자연단음계의 G를 확인합니다.' },
      { type: 'chord', symbol: 'E', caption: 'G♯에서 A로 반음 올라가는 느낌을 비교합니다.' },
      { type: 'p', text: '단조 청음에서는 장3화음인 V를 사용합니다. 앞에 붙은 플랫은 같은 으뜸음의 장음계를 기준으로 근음을 반음 낮추라는 뜻입니다.' },
      { type: 'tools', links: [{ to: '/practice/ear-training', label: '단조 진행 듣기' }] },
    ],
    keyPoints: ['근음이 같아도 3음이 달라집니다.', '이끎음이 으뜸음에 도착하는지 확인합니다.'],
    quiz: [{ q: '가단조에서 E 화음의 이끎음은 무엇입니까?', choices: ['G', 'B', 'G♯', 'E'], answer: 2, explain: 'G♯은 A보다 반음 낮습니다.' }],
  },
  {
    id: 'l12-guide-tones', level: 12, difficulty: 3, title: '베이스와 건반의 역할 나누기',
    summary: '7화음의 3음과 7음만 남겨 성부 이동을 듣습니다.',
    blocks: [
      { type: 'p', text: '베이스는 G에서 C로 움직입니다. 건반은 G7의 B와 F를 누르고 CMaj7에서 B를 유지한 채 F만 E로 내립니다.' },
      { type: 'table', head: ['화음', '베이스', '건반'], rows: [['G7', 'G', 'B, F'], ['Cmaj7', 'C', 'B, E']] },
      { type: 'p', text: '이번에는 베이스를 멈추고 높은 두 음만 연주합니다. 다시 베이스를 더해 같은 B가 어떤 역할로 들리는지 비교합니다.' },
      { type: 'tools', links: [{ to: '/practice/ear-training', label: '7화음 진행 듣기' }] },
    ],
    keyPoints: ['같은 음을 유지해도 화음 안에서 역할이 바뀝니다.', '근음과 윗성부를 분리해서 듣습니다.'],
    quiz: [{ q: 'G7의 B는 Cmaj7에서 어떤 역할입니까?', choices: ['근음', '3음', '5음', '장7음'], answer: 3, explain: 'C에서 B까지는 장7도입니다.' }],
  },
];
