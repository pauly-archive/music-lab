/**
 * 연습 기록 저장소
 *
 * 계정 공간의 practice 키에 zustand persist 모양 { version: 1, state: { days, metronome } } 으로 저장하고 공통 서버에 동기화합니다.
 * 자료 모양과 계산은 src/engine/practice.ts 에 있습니다.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { addAnswer, addSession, EMPTY_PRACTICE, MAX_ANSWER_SECONDS, parsePractice, type MetronomeSession, type PracticeData } from '@/engine/practice';
import { onReplace, readRecord, removeRecord, writeRecord } from './recordScope';

interface PracticeState extends PracticeData {
  recordAnswer: (category: string, correct: boolean, now?: number) => void;
  recordMetronome: (session: Omit<MetronomeSession, 'id'>, now?: number) => void;
  reset: () => void;
}

// 걸린 시간은 앞 답이나 화면을 연 때부터 셉니다. 화면을 옮기거나 탭으로 돌아오면 다시 셉니다.
let mark = 0;
export function markPracticeStart(now = Date.now()) {
  mark = now;
}
function elapsed(now: number) {
  const seconds = mark ? (now - mark) / 1000 : 0;
  mark = now;
  return Math.max(0, Math.min(MAX_ANSWER_SECONDS, seconds));
}

export const usePractice = create<PracticeState>()(
  persist(
    (set) => ({
      ...EMPTY_PRACTICE,
      recordAnswer: (category, correct, now = Date.now()) => {
        const seconds = elapsed(now);
        set((s) => addAnswer(s, category, correct, seconds, now));
      },
      recordMetronome: (session, now = Date.now()) => set((s) => addSession(s, session, now)),
      reset: () => set({ ...EMPTY_PRACTICE }),
    }),
    {
      name: 'practice',
      version: 1,
      storage: createJSONStorage(() => {
        if (typeof localStorage === 'undefined') throw new Error('storage');
        return { getItem: readRecord, setItem: (key, value) => writeRecord(key, value), removeItem: (key) => removeRecord(key) };
      }),
      partialize: ({ days, metronome }) => ({ days, metronome }),
      merge: (stored, current) => ({ ...current, ...EMPTY_PRACTICE, ...(parsePractice(stored)?.data ?? {}) }),
    },
  ),
);

if (typeof window !== 'undefined') {
  onReplace(() => void usePractice.persist.rehydrate());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') markPracticeStart();
  });
}
