import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { audio, type Instrument, type LoopHandle, type ScheduledEvent } from '@/engine/audio/engine';
import { midiOf } from '@/engine/theory/notes';

/** 지금 소리 나고 있는 MIDI 음 집합 */
export function useActiveNotes(): ReadonlySet<number> {
  return useSyncExternalStore(audio.subscribe, audio.getActive, audio.getActive);
}

const toMidi = (n: string | number) => (typeof n === 'number' ? n : midiOf(n));

/**
 * 듣기 버튼을 새로 누르면 앞의 소리가 끝나기를 기다리지 않고 바로 끊고 새 소리를 낸다.
 * 한 번에 하나의 재생기(usePlayer)만 소리를 내고, 단발 재생(playNotes)은 앞의 단발 재생을 끊는다.
 */
let currentPlayer: { stop: () => void } | null = null;
let lastShot: LoopHandle | null = null;
let shotToken = 0;

/** 앞서 울리던 단발 재생을 끊는다 */
export function stopShot() {
  shotToken += 1;
  lastShot?.stop();
  lastShot = null;
}

export async function playNotes(notes: (string | number)[], duration = 1.4, instrument: Instrument = 'piano') {
  stopShot();
  const my = shotToken;
  if (!(await audio.unlock())) return;
  await audio.prepare([instrument], 4000);
  if (my !== shotToken) return;
  lastShot = audio.play(notes.map(toMidi), { duration, instrument });
}

/** 여러 음을 조금씩 늦게 울리는 단발 재생. 앞의 단발 재생은 바로 끊는다 */
export async function strumNotes(notes: (string | number)[], gap = 0.03, duration = 1.6, instrument: Instrument = 'guitar-acoustic') {
  stopShot();
  const my = shotToken;
  if (!(await audio.unlock())) return;
  await audio.prepare([instrument], 4000);
  if (my !== shotToken) return;
  const hs = notes.map((n, i) => audio.play([toMidi(n)], { at: i * gap, duration: duration - i * gap, instrument }));
  lastShot = { stop: () => hs.forEach((h) => h.stop()) };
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
  const me = useRef({ stop });

  /** 다른 재생기나 단발 재생이 울리고 있으면 바로 끊고 이 재생기가 소리를 낸다 */
  const takeOver = useCallback(() => {
    stopShot();
    if (currentPlayer && currentPlayer !== me.current) currentPlayer.stop();
    currentPlayer = me.current;
  }, []);

  useEffect(
    () => () => {
      handle.current?.stop();
      if (currentPlayer === me.current) currentPlayer = null;
    },
    [],
  );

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
      takeOver();
      handle.current?.stop();
      handle.current = null;
      setStep(null);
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
    [ready, takeOver],
  );

  /** 반복 재생 */
  const loop = useCallback(async (events: ScheduledEvent[], lengthSec: number) => {
    takeOver();
    handle.current?.stop();
    handle.current = null;
    if (!(await audio.unlock())) return;
    if (!(await ready(events))) return;
    setPlaying(true);
    handle.current = audio.loop(events, lengthSec, (e) => {
          // index 가 없는 이벤트(반주 드럼, 클릭)는 화면의 재생 위치를 바꾸지 않는다.
          if (e.index !== undefined) setStep(e.index);
        });
  }, [ready, takeOver]);

  return { playing, step, loading, run, loop, stop };
}

/** 음 목록을 순서대로 (gap 초 간격) 재생하는 이벤트 */
export function sequential(notes: (string | number)[], gap = 0.45, duration = 0.6, instrument: Instrument = 'piano'): ScheduledEvent[] {
  return notes.map((n, i) => ({ time: i * gap, midis: [toMidi(n)], duration, instrument, index: i }));
}

export function simultaneous(notes: (string | number)[], duration = 1.6, instrument: Instrument = 'piano'): ScheduledEvent[] {
  return [{ time: 0, midis: notes.map(toMidi), duration, instrument, index: 0 }];
}
