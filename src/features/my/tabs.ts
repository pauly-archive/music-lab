/** 내 학습 화면의 탭. /my/progress 처럼 주소로도 연다 */
export type Tab = 'progress' | 'practice' | 'favorites' | 'mistakes' | 'progressions' | 'settings' | 'storage';
export const TABS: { value: Tab; label: string }[] = [
  { value: 'progress', label: '학습 진도' },
  { value: 'practice', label: '연습 기록' },
  { value: 'favorites', label: '즐겨찾기' },
  { value: 'mistakes', label: '오답 기록' },
  { value: 'progressions', label: '저장한 코드 진행' },
  { value: 'settings', label: '설정과 데이터' },
  { value: 'storage', label: '저장 상태' },
];
