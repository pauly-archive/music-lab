import type { Lesson } from '../types';

export const LESSONS: Lesson[] = [];

export const LESSON_MAP: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
