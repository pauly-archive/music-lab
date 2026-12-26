/**
 * 메트로놈 한 번의 연습을 잽니다.
 * 시작부터 정지까지를 한 번으로 세고, 도중에 템포나 박자를 바꾸면 가장 오래 쓴 값을 남깁니다.
 * 저장은 save 가 맡고 10초 미만은 src/engine/practice.ts 의 addSession 이 버립니다.
 */
import type { MetronomeSession } from '@/engine/practice';

export interface MetronomeParams {
  bpm: number;
  beats: number;
  unit: number;
}

export function createSessionTracker(save: (session: Omit<MetronomeSession, 'id'>) => void) {
  let run: { startedAt: number; last: number; key: string; spent: Map<string, number> } | null = null;
  const keyOf = (p: MetronomeParams) => `${p.bpm}|${p.beats}|${p.unit}`;
  const spend = (now: number) => {
    if (!run) return;
    run.spent.set(run.key, (run.spent.get(run.key) ?? 0) + Math.max(0, now - run.last));
    run.last = now;
  };
  return {
    start(p: MetronomeParams, now = Date.now()) {
      if (run) this.stop(now);
      run = { startedAt: now, last: now, key: keyOf(p), spent: new Map() };
    },
    change(p: MetronomeParams, now = Date.now()) {
      if (!run) return;
      spend(now);
      run.key = keyOf(p);
    },
    stop(now = Date.now()) {
      if (!run) return;
      spend(now);
      const r = run;
      run = null;
      const [best] = [...r.spent].sort((a, b) => b[1] - a[1])[0] ?? [r.key];
      const [bpm, beats, unit] = best.split('|').map(Number);
      save({ startedAt: r.startedAt, seconds: (now - r.startedAt) / 1000, bpm, beats, unit });
    },
    running: () => run !== null,
  };
}
