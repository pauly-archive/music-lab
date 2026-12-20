/**
 * 학습 기록 (브라우저 LocalStorage 에만 저장, 서버 동기화 없음)
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { onReplace, readRecord, writeRecord, removeRecord } from './recordScope';
import { parseSyncDoc } from '@/sync/merge';

export interface Favorite {
  kind: 'lesson' | 'chord' | 'scale' | 'term' | 'artist' | 'genre' | 'technique';
  id: string;
  label: string;
  path: string;
  addedAt: number;
}

export interface Mistake {
  id: string;
  category: string;
  question: string;
  answer: string;
  given: string;
  at: number;
}

export interface QuizStat {
  correct: number;
  total: number;
}

export interface SavedProgression {
  id: string;
  name: string;
  savedAt: number;
  data: unknown;
}

interface ProgressState {
  completed: Record<string, number>;
  favorites: Favorite[];
  stats: Record<string, QuizStat>;
  mistakes: Mistake[];
  progressions: SavedProgression[];
  toggleComplete: (lessonId: string) => void;
  toggleFavorite: (f: Omit<Favorite, 'addedAt'>) => void;
  isFavorite: (kind: Favorite['kind'], id: string) => boolean;
  recordAnswer: (category: string, correct: boolean, mistake?: Omit<Mistake, 'id' | 'at' | 'category'>) => void;
  clearMistakes: () => void;
  removeMistake: (id: string) => void;
  saveProgression: (p: Omit<SavedProgression, 'savedAt'>) => void;
  deleteProgression: (id: string) => void;
  replaceAll: (data: Partial<ProgressData>) => void;
  resetAll: () => void;
}

export type ProgressData = Pick<ProgressState, 'completed' | 'favorites' | 'stats' | 'mistakes' | 'progressions'>;

const EMPTY: ProgressData = { completed: {}, favorites: [], stats: {}, mistakes: [], progressions: [] };

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      ...EMPTY,
      toggleComplete: (id) =>
        set((s) => {
          const next = { ...s.completed };
          if (next[id]) delete next[id];
          else next[id] = Date.now();
          return { completed: next };
        }),
      toggleFavorite: (f) =>
        set((s) => {
          const exists = s.favorites.some((x) => x.kind === f.kind && x.id === f.id);
          return {
            favorites: exists
              ? s.favorites.filter((x) => !(x.kind === f.kind && x.id === f.id))
              : [{ ...f, addedAt: Date.now() }, ...s.favorites],
          };
        }),
      isFavorite: (kind, id) => get().favorites.some((x) => x.kind === kind && x.id === id),
      recordAnswer: (category, correct, mistake) =>
        set((s) => {
          const prev = s.stats[category] ?? { correct: 0, total: 0 };
          const stats = { ...s.stats, [category]: { correct: prev.correct + (correct ? 1 : 0), total: prev.total + 1 } };
          if (correct || !mistake) return { stats };
          const m: Mistake = { ...mistake, category, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: Date.now() };
          return { stats, mistakes: [m, ...s.mistakes].slice(0, 200) };
        }),
      clearMistakes: () => set({ mistakes: [] }),
      removeMistake: (id) => set((s) => ({ mistakes: s.mistakes.filter((m) => m.id !== id) })),
      saveProgression: (p) =>
        set((s) => ({
          progressions: [{ ...p, savedAt: Date.now() }, ...s.progressions.filter((x) => x.id !== p.id)],
        })),
      deleteProgression: (id) => set((s) => ({ progressions: s.progressions.filter((x) => x.id !== id) })),
      replaceAll: (data) => set({ ...EMPTY, ...data }),
      resetAll: () => set({ ...EMPTY }),
    }),
    {
      name: 'progress', version: 1,
      storage: createJSONStorage(() => {
        if (typeof localStorage === 'undefined') throw new Error('storage');
        return { getItem: readRecord, setItem: (key, value) => writeRecord(key, value), removeItem: (key) => removeRecord(key) };
      }),
      partialize: ({ completed, favorites, stats, mistakes, progressions }) => ({ completed, favorites, stats, mistakes, progressions }),
      merge: (stored, current) => ({
        ...current, ...EMPTY,
        ...(parseSyncDoc({ app: 'music-lab', kind: 'progress', version: 1, rev: 0, progress: stored })?.progress ?? EMPTY),
      }),
    },
  ),
);

if (typeof window !== 'undefined') onReplace(() => void useProgress.persist.rehydrate());

export interface ExportFile {
  app: 'music-lab';
  version: 1;
  exportedAt: string;
  progress: ProgressData;
  settings: Record<string, unknown>;
}

export function validateImport(raw: unknown): ExportFile | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<ExportFile>;
  if (r.app !== 'music-lab' || r.version !== 1 || !r.progress || typeof r.progress !== 'object') return null;
  const p = r.progress as Partial<ProgressData>;
  return {
    app: 'music-lab',
    version: 1,
    exportedAt: String(r.exportedAt ?? ''),
    settings: (r.settings && typeof r.settings === 'object' ? r.settings : {}) as Record<string, unknown>,
    progress: {
      completed: p.completed && typeof p.completed === 'object' ? p.completed : {},
      favorites: Array.isArray(p.favorites) ? p.favorites : [],
      stats: p.stats && typeof p.stats === 'object' ? p.stats : {},
      mistakes: Array.isArray(p.mistakes) ? p.mistakes : [],
      progressions: Array.isArray(p.progressions) ? p.progressions : [],
    },
  };
}
