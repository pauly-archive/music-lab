import { ADVANCED, PRACTICAL } from './advanced';
import type { Lesson } from '../types';
import { LEVEL1 } from './level1';
import { LEVEL2 } from './level2';
import { LEVEL3 } from './level3';
import { LEVEL4, LEVEL5 } from './level4-5';
import { LEVEL6, LEVEL7 } from './level6-7';
import { LEVEL8, LEVEL9, LEVEL10, LEVEL11, METAL_LESSONS } from './level8-11';

/** 레벨 순서대로 정렬된 전체 레슨. 새 레슨은 해당 레벨 파일에 추가한다. */
export const LESSONS: Lesson[] = [
  ...LEVEL1,
  ...LEVEL2,
  ...LEVEL3,
  ...LEVEL4,
  ...METAL_LESSONS,
  ...LEVEL5,
  ...LEVEL6,
  ...LEVEL7,
  ...LEVEL8,
  ...LEVEL9,
  ...LEVEL10,
  ...ADVANCED,
  ...LEVEL11,
  ...PRACTICAL,
];

export const LESSON_MAP: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));

export function lessonsOfLevel(level: number): Lesson[] {
  return LESSONS.filter((l) => l.level === level);
}

/** 레슨 순서상 이전과 다음 레슨 */
export function neighbors(id: string): { prev?: Lesson; next?: Lesson } {
  const i = LESSONS.findIndex((l) => l.id === id);
  if (i < 0) return {};
  return { prev: LESSONS[i - 1], next: LESSONS[i + 1] };
}
