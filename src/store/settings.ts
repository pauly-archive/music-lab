import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AccidentalPref, LabelMode } from '@/engine/theory/notes';
import type { BassTone, GuitarTone } from '@/engine/audio/engine';

export type Theme = 'system' | 'light' | 'dark';

export interface Settings {
  theme: Theme;
  noteLabels: LabelMode;
  accidental: AccidentalPref;
  volume: number;
  muted: boolean;
  showFrequency: boolean;
  showKeyHints: boolean;
  tuning: string;
  guitarTone: GuitarTone;
  bassTone: BassTone;
  set: <K extends keyof Omit<Settings, 'set' | 'reset'>>(key: K, value: Settings[K]) => void;
  reset: () => void;
}

export const DEFAULT_SETTINGS = {
  theme: 'system' as Theme,
  noteLabels: 'letter' as LabelMode,
  accidental: 'flat' as AccidentalPref,
  volume: 0.8,
  muted: false,
  showFrequency: true,
  showKeyHints: true,
  tuning: 'standard',
  guitarTone: 'distortion' as GuitarTone,
  bassTone: 'finger' as BassTone,
};

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (key, value) => set({ [key]: value } as Partial<Settings>),
      reset: () => set({ ...DEFAULT_SETTINGS }),
    }),
    { name: 'music-lab:settings', version: 1 },
  ),
);
