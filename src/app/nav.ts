/**
 * 메뉴 구조 (상단 내비게이션, 모바일 메뉴, 홈 화면이 공통으로 사용)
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
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    id: 'learn',
    label: '학습',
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
    id: 'explore',
    label: '탐색',
    items: [
      { path: '/explore/piano', label: '피아노', status: 'ready' },
      { path: '/explore/intervals', label: '음정 탐색기', status: 'ready' },
      { path: '/explore/scales', label: '음계 탐색기', status: 'ready' },
      { path: '/explore/chords', label: '코드 탐색기', status: 'ready' },
      { path: '/explore/chord-finder', label: '코드 역검색', status: 'ready' },
      { path: '/explore/circle-of-fifths', label: '5도권', status: 'ready' },
    ],
  },
  {
    id: 'practice',
    label: '연습',
    items: [
      { path: '/practice/ear-training', label: '청음 훈련', status: 'ready' },
      { path: '/practice/quiz', label: '이론 퀴즈', status: 'ready' },
      { path: '/practice/rhythm', label: '리듬 훈련', status: 'planned' },
    ],
  },
  {
    id: 'lab',
    label: '실험실',
    items: [
      { path: '/lab/progression', label: '코드 진행 실험실', status: 'ready' },
      { path: '/lab/metronome', label: '메트로놈', status: 'ready' },
      { path: '/lab/composition', label: '작곡 실험실', status: 'planned' },
    ],
  },
  {
    id: 'library',
    label: '자료실',
    items: [
      { path: '/library/dictionary', label: '음악 사전', status: 'ready' },
      { path: '/library/chords', label: '코드 사전', status: 'ready' },
      { path: '/library/scales', label: '음계 사전', status: 'ready' },
      { path: '/library/songs', label: '곡으로 배우기', status: 'ready' },
    ],
  },
  {
    id: 'metal',
    label: 'Metal & Guitar',
    items: [
      { path: '/metal/genres', label: '메탈 장르', status: 'ready' },
      { path: '/metal/artists', label: '밴드와 아티스트', status: 'ready' },
      { path: '/metal/guitar', label: '기타 기초', status: 'ready' },
      { path: '/metal/techniques', label: '기타 연주 기법', status: 'ready' },
      { path: '/metal/gear', label: '기타 장비', status: 'ready' },
      { path: '/metal/bass', label: '베이스 기초', status: 'ready' },
      { path: '/metal/drums', label: '드럼 기초', status: 'ready' },
      { path: '/metal/riff-lab', label: '리프 실험실', status: 'ready' },
      { path: '/metal/ensemble', label: '밴드와 합주', status: 'ready' },
      { path: '/metal/history', label: '음악 역사', status: 'ready' },
      { path: '/metal/harmony', label: '메탈과 화성학', status: 'ready' },
    ],
  },
  {
    id: 'my',
    label: '내 학습',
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
  '/practice/rhythm': {
    title: '리듬 훈련',
    phase: 'Phase 4 (실전 음악 도구)',
    items: ['리듬 패턴 듣고 맞히기', '박자표별 강박, 약박 연습', '셋잇단음표, 싱코페이션, 스윙 연습'],
  },
  '/lab/composition': {
    title: '작곡 실험실',
    phase: 'Phase 4 (실전 음악 도구)',
    items: ['멜로디 입력과 피아노 롤', '코드 진행 위 멜로디 배치', '기초 반주 패턴', '조성 변경', 'MIDI 내보내기', '작업 저장과 불러오기'],
  },
};
