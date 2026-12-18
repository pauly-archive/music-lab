import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { audio, type Instrument, type LoopHandle, type ScheduledEvent } from '@/engine/audio/engine';
import { midiOf } from '@/engine/theory/notes';

/** 지금 소리 나고 있는 MIDI 음 집합 */
export function useActiveNotes(): ReadonlySet<number> {
  return useSyncExternalStore(audio.subscribe, audio.getActive, audio.getActive);
}

const toMidi = (n: string | number) => (typeof n === 'number' ? n : midiOf(n));

export async function playNotes(notes: (string | number)[], duration = 1.4, instrument: Instrument = 'piano') {
  if (!(await audio.unlock())) return;
  await audio.prepare([instrument], 4000);
  audio.play(notes.map(toMidi), { duration, instrument });
}

/**
 * 재생 상태를 관리하는 훅. 컴포넌트가 사라지면 재생을 멈춘다.
 * playing: 재생 중 여부, step: 현재 재생 중인 이벤트 index
 */
export function usePlayer() {
  const handle = useRef<LoopHandle | null>(null);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const token = useRef(0);

  const stop = useCallback(() => {
    token.current += 1;
    setLoading(false);
    handle.current?.stop();
    handle.current = null;
    setPlaying(false);
    setStep(null);
  }, []);

  useEffect(() => () => handle.current?.stop(), []);

  /** 기타, 베이스 샘플을 기다린다. 기다리는 동안 정지를 누르면 false 를 돌려준다. */
  const ready = useCallback(async (events: ScheduledEvent[]) => {
    const my = ++token.current;
    const insts = new Set(events.map((e) => e.instrument ?? 'piano'));
    setLoading(true);
    await audio.prepare(insts);
    if (my !== token.current) return false;
    setLoading(false);
    return true;
  }, []);

  /** 한 번 재생 */
  const run = useCallback(
    async (events: ScheduledEvent[]) => {
      handle.current?.stop();
      if (!(await audio.unlock())) return;
      if (!(await ready(events))) return;
      setPlaying(true);
      handle.current = audio.sequence(
        events,
        (e) => {
          // index 가 없는 이벤트(반주 드럼, 클릭)는 화면의 재생 위치를 바꾸지 않는다.
          if (e.index !== undefined) setStep(e.index);
        },
        () => {
          handle.current = null;
          setPlaying(false);
          setStep(null);
        },
      );
    },
    [ready],
  );

  /** 반복 재생 */
  const loop = useCallback(async (events: ScheduledEvent[], lengthSec: number) => {
    handle.current?.stop();
    if (!(await audio.unlock())) return;
    if (!(await ready(events))) return;
    setPlaying(true);
    handle.current = audio.loop(events, lengthSec, (e) => {
          // index 가 없는 이벤트(반주 드럼, 클릭)는 화면의 재생 위치를 바꾸지 않는다.
          if (e.index !== undefined) setStep(e.index);
        });
  }, [ready]);

  return { playing, step, loading, run, loop, stop };
}

/** 음 목록을 순서대로 (gap 초 간격) 재생하는 이벤트 */
export function sequential(notes: (string | number)[], gap = 0.45, duration = 0.6, instrument: Instrument = 'piano'): ScheduledEvent[] {
  return notes.map((n, i) => ({ time: i * gap, midis: [toMidi(n)], duration, instrument, index: i }));
}

export function simultaneous(notes: (string | number)[], duration = 1.6, instrument: Instrument = 'piano'): ScheduledEvent[] {
  return [{ time: 0, midis: notes.map(toMidi), duration, instrument, index: 0 }];
}
