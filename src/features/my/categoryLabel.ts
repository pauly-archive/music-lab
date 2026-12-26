/** 정답 통계와 오답 기록의 분류 이름. 내 학습 화면과 연습 기록 화면이 함께 씁니다 */
import { LESSONS } from '@/content/lessons';
import { SONG_MAP } from '@/content/songs';
import { EAR_CHORD_SETS, EAR_INTERVAL_SETS, EAR_PROGRESSION_SETS, EAR_SCALE_SETS } from '@/engine/quiz';
import { readingCategoryLabel } from '@/engine/reading';

const CATEGORY_LABEL: Record<string, string> = {
  'quiz:chord-tones': '퀴즈: 코드 구성음',
  'quiz:chord-name': '퀴즈: 코드 이름',
  'quiz:interval': '퀴즈: 음정 이름',
  'quiz:key-signature': '퀴즈: 조표',
  'quiz:diatonic': '퀴즈: 다이어토닉',
  rhythm: '리듬: 받아쓰기',
  'rhythm-tap': '리듬: 따라 치기',
  'rhythm-meter': '리듬: 박자표 맞히기',
  'rhythm-swing': '리듬: 스윙 구별',
};

const EAR_KINDS: Record<string, { label: string; sets: Record<string, { label: string }> }> = {
  interval: { label: '음정', sets: EAR_INTERVAL_SETS },
  chord: { label: '코드', sets: EAR_CHORD_SETS },
  scale: { label: '음계', sets: EAR_SCALE_SETS },
  progression: { label: '코드 진행', sets: EAR_PROGRESSION_SETS },
};

export function categoryLabel(c: string): string {
  if (CATEGORY_LABEL[c]) return CATEGORY_LABEL[c];
  if (c.startsWith('lesson:')) return `레슨: ${LESSONS.find((l) => l.id === c.slice(7))?.title ?? c.slice(7)}`;
  if (c.startsWith('song:')) return `곡 분석: ${SONG_MAP[c.slice(5)]?.title ?? c.slice(5)}`;
  if (c.startsWith('ear:')) {
    const [, kind, set] = c.split(':');
    const ear = EAR_KINDS[kind];
    return ear ? `청음: ${ear.label}, ${ear.sets[set]?.label ?? set}` : c;
  }
  return readingCategoryLabel(c) ?? c;
}
