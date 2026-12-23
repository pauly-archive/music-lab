/**
 * 메뉴 구조 (상단 내비게이션, 모바일 메뉴, 홈 화면이 공통으로 사용)
 * 악기별 화면은 악기 메뉴에 모으고, 개념을 다루는 화면은 이론 도구와 자료실에 둔다.
 * 음악 역사와 밴드, 아티스트 화면은 메뉴에서 뺐다. 주소는 남겨 두어 예전 링크와 아티스트 이름 링크가 계속 열린다.
 * status 'planned' 인 항목은 화면에 '예정'으로 표시하고 개발 예정 안내 페이지로 연결한다.
 */
export interface NavItem {
  path: string;
  label: string;
  hint?: string;
  status: 'ready' | 'planned';
}

export interface NavGroup {
  id: string;
  label: string;
  /** 홈 화면에 보이는 한 줄 설명 */
  desc: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    id: 'learn',
    label: '학습',
    desc: '음악 기초부터 화성학까지 차례대로 읽고 듣는 커리큘럼입니다.',
    items: [
      { path: '/learn', label: '전체 커리큘럼', status: 'ready' },
      { path: '/learn/level/1', label: '음악 기초', status: 'ready' },
      { path: '/learn/level/2', label: '음정', status: 'ready' },
      { path: '/learn/level/3', label: '음계', status: 'ready' },
      { path: '/learn/level/4', label: '코드', status: 'ready' },
      { path: '/learn/level/8', label: '화성학', status: 'ready' },
      { path: '/learn/level/10', label: '고급 화성학', status: 'ready' },
      { path: '/learn/level/11', label: '리듬과 악보', status: 'ready' },
    ],
  },
  {
    id: 'theory',
    label: '이론 도구',
    desc: '음정, 음계, 코드를 골라 보고 들으며 구조를 확인합니다.',
    items: [
      { path: '/explore/intervals', label: '음정 탐색기', status: 'ready' },
      { path: '/explore/scales', label: '음계 탐색기', status: 'ready' },
      { path: '/explore/chords', label: '코드 탐색기', status: 'ready' },
      { path: '/explore/chord-finder', label: '코드 역검색', status: 'ready' },
      { path: '/explore/circle-of-fifths', label: '5도권', status: 'ready' },
      { path: '/metal/harmony', label: '메탈과 화성학', status: 'ready' },
    ],
  },
  {
    id: 'instruments',
    label: '악기',
    desc: '피아노, 기타, 베이스, 드럼을 악기별로 익힙니다.',
    items: [
      { path: '/explore/piano', label: '피아노', status: 'ready' },
      { path: '/metal/guitar', label: '기타 기초', status: 'ready' },
      { path: '/metal/techniques', label: '기타 연주 기법', status: 'ready' },
      { path: '/metal/gear', label: '기타 장비', status: 'ready' },
      { path: '/metal/bass', label: '베이스', status: 'ready' },
      { path: '/metal/drums', label: '드럼', status: 'ready' },
    ],
  },
  {
    id: 'practice',
    label: '연습',
    desc: '귀와 손을 훈련하고 실력을 확인합니다.',
    items: [
      { path: '/practice/ear-training', label: '청음 훈련', status: 'ready' },
      { path: '/practice/quiz', label: '이론 퀴즈', status: 'ready' },
      { path: '/practice/rhythm', label: '리듬 훈련', status: 'ready' },
      { path: '/practice/reading', label: '악보 읽기', status: 'ready' },
      { path: '/lab/metronome', label: '메트로놈', status: 'ready' },
    ],
  },
  {
    id: 'make',
    label: '만들기',
    desc: '코드 진행, 멜로디, 리프를 직접 만들어 들어 봅니다.',
    items: [
      { path: '/lab/progression', label: '코드 진행 실험실', status: 'ready' },
      { path: '/lab/composition', label: '작곡 실험실', status: 'ready' },
      { path: '/metal/riff-lab', label: '리프 실험실', status: 'ready' },
      { path: '/metal/ensemble', label: '밴드 합주', status: 'ready' },
    ],
  },
  {
    id: 'library',
    label: '자료실',
    desc: '실제 곡과 사전으로 찾아보고 복습합니다.',
    items: [
      { path: '/library/songs', label: '곡으로 배우기', status: 'ready' },
      { path: '/library/dictionary', label: '음악 사전', status: 'ready' },
      { path: '/library/chords', label: '코드 사전', status: 'ready' },
      { path: '/library/scales', label: '음계 사전', status: 'ready' },
      { path: '/metal/genres', label: '메탈 장르', status: 'ready' },
    ],
  },
  {
    id: 'my',
    label: '내 학습',
    desc: '진도, 즐겨찾기, 오답, 저장한 코드 진행을 모아 봅니다.',
    items: [
      { path: '/my/progress', label: '학습 진도', status: 'ready' },
      { path: '/my/favorites', label: '즐겨찾기', status: 'ready' },
      { path: '/my/mistakes', label: '오답 기록', status: 'ready' },
      { path: '/my/progressions', label: '저장한 코드 진행', status: 'ready' },
      { path: '/my/settings', label: '환경 설정', status: 'ready' },
    ],
  },
];

export const PLANNED_INFO: Record<string, { title: string; phase: string; items: string[] }> = {
};
