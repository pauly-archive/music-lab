import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BpmInput } from '@/components/BpmInput';
import { Field, More, PageHeader, Segmented, cn } from '@/components/ui';
import type { ScheduledEvent } from '@/engine/audio/engine';
import { usePlayer } from '@/hooks/useAudio';
import { formatDuration } from '@/engine/practice';
import { usePractice } from '@/store/practice';
import { createSessionTracker } from './metronomeSession';

type Sub = 1 | 2 | 3 | 4;

interface Params {
  bpm: number;
  beats: number;
  unit: 4 | 8;
  sub: Sub;
  accent: boolean;
}

const SUB_LABEL: Record<Sub, string> = { 1: '없음', 2: '8분음표', 3: '셋잇단', 4: '16분음표' };

/** 한 마디 분량의 클릭 이벤트. index 는 박 번호. */
export function barEvents(p: Params): { events: ScheduledEvent[]; length: number } {
  // 8분음표 박자(6/8 등)는 8분음표를 한 박으로 센다
  const spb = 60 / p.bpm;
  const events: ScheduledEvent[] = [];
  for (let b = 0; b < p.beats; b++) {
    for (let s = 0; s < p.sub; s++) {
      const main = s === 0;
      const accent = main && b === 0 && p.accent;
      events.push({
        time: b * spb + (s * spb) / p.sub,
        midis: [accent ? 96 : main ? 88 : 84],
        duration: 0.04,
        instrument: accent ? 'click-accent' : 'click',
        velocity: main ? 1 : 0.45,
        index: b,
      });
    }
  }
  return { events, length: p.beats * spb };
}

// 메트로놈 화면은 한 번에 하나만 열리므로 연습 시간을 재는 것도 하나만 둡니다.
const tracker = createSessionTracker((session) => usePractice.getState().recordMetronome(session));
const sessionTime = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export default function MetronomePage() {
  const player = usePlayer();
  const [p, setP] = useState<Params>({ bpm: 100, beats: 4, unit: 4, sub: 1, accent: true });
  const taps = useRef<number[]>([]);
  const latest = useRef(p);
  const last = usePractice((s) => s.metronome[s.metronome.length - 1]);

  // 소리가 나기 시작하면 재기 시작하고, 정지하거나 다른 소리가 끼어들거나 화면을 떠나면 한 번의 연습으로 남깁니다.
  useEffect(() => {
    if (!player.playing) return;
    tracker.start(latest.current);
    return () => tracker.stop();
  }, [player.playing]);

  // 탭을 숨기면 소리가 멈추므로 화면도 정지로 맞춥니다.
  const { stop } = player;
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') stop();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [stop]);

  const apply = (patch: Partial<Params>) => {
    const next = { ...p, ...patch, bpm: Math.max(30, Math.min(260, Math.round(patch.bpm ?? p.bpm))) };
    setP(next);
    latest.current = next;
    tracker.change(next);
    if (player.playing) {
      const { events, length } = barEvents(next);
      player.loop(events, length);
    }
  };
  const start = () => {
    const { events, length } = barEvents(p);
    player.loop(events, length);
  };
  const tap = () => {
    const now = performance.now();
    const list = [...taps.current.filter((t) => now - t < 2500), now].slice(-5);
    taps.current = list;
    if (list.length >= 2) {
      const gaps = list.slice(1).map((t, i) => t - list[i]);
      const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      apply({ bpm: 60000 / avg });
    }
  };

  const current = player.playing ? player.step : null;

  return (
    <div className="max-w-3xl">
      <PageHeader title="메트로놈" desc="박자와 세분을 정해 일정한 박을 듣습니다." />
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn" onClick={() => apply({ bpm: p.bpm - 1 })} aria-label="1 느리게">
          -1
        </button>
        <div className="text-center">
          <div className="text-4xl font-semibold tabular-nums">{p.bpm}</div>
          <div className="faint text-xs">BPM</div>
          <BpmInput className="mt-1" value={p.bpm} onChange={(v) => apply({ bpm: v })} min={30} max={260} step={10} />
        </div>
        <button className="btn" onClick={() => apply({ bpm: p.bpm + 1 })} aria-label="1 빠르게">
          +1
        </button>
        <input type="range" min={30} max={260} value={p.bpm} onChange={(e) => apply({ bpm: Number(e.target.value) })} className="w-56" aria-label="템포" />
        <button className="btn" onClick={tap}>
          탭 템포
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        <Field label="박자">
          <div className="flex items-center gap-1">
            <select className="select" value={p.beats} onChange={(e) => apply({ beats: Number(e.target.value) })} aria-label="한 마디 박 수">
              {[1, 2, 3, 4, 5, 6, 7, 9, 12].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <span>/</span>
            <select className="select" value={p.unit} onChange={(e) => apply({ unit: Number(e.target.value) as 4 | 8 })} aria-label="한 박 음표">
              <option value={4}>4</option>
              <option value={8}>8</option>
            </select>
          </div>
        </Field>
        <Field label="세분">
          <Segmented size="sm" value={p.sub} onChange={(v) => apply({ sub: v })} options={([1, 2, 3, 4] as Sub[]).map((s) => ({ value: s, label: SUB_LABEL[s] }))} />
        </Field>
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={p.accent} onChange={(e) => apply({ accent: e.target.checked })} /> 첫 박 강세
        </label>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" aria-label="박 표시">
        {Array.from({ length: p.beats }, (_, i) => (
          <span
            key={i}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full border text-sm tabular-nums',
              current === i ? 'border-transparent bg-[var(--playing)] text-black' : 'border-[var(--border-strong)]',
              i === 0 && p.accent && current !== i && 'border-[var(--accent)]',
            )}
          >
            {i + 1}
          </span>
        ))}
      </div>

      <div className="mt-6 flex gap-2">
        <button className="btn btn-primary" onClick={start} disabled={player.playing}>
          시작
        </button>
        <button className="btn" onClick={player.stop} disabled={!player.playing}>
          정지
        </button>
      </div>

      <p className="muted mt-3 text-sm">
        정지하면 이번 연습의 시간과 템포를 <Link className="link" to="/my/practice">연습 기록</Link>에 남깁니다. 10초보다 짧으면 남기지 않습니다.
      </p>
      {last ? (
        <p className="muted mt-1 text-sm">
          최근 연습: {sessionTime.format(last.startedAt)}, {last.bpm} BPM {last.beats}/{last.unit}박자, {formatDuration(last.seconds)}
        </p>
      ) : null}

      <More summary="박자표와 세분">
        <ul className="list-disc pl-5">
          <li>여기서 한 박은 박자표 아래 숫자의 음표입니다. 6/8에서는 8분음표 하나를 한 번 클릭합니다. 6/8을 두 박으로 느끼며 연습하려면 2/4에 셋잇단 세분을 쓰면 됩니다.</li>
          <li>세분은 한 박을 같은 길이로 나눈 작은 클릭입니다. 16분음표 세분은 빠른 얼터네이트 피킹 연습에 쓰입니다.</li>
          <li>리듬 받아쓰기, 따라 치기, 박자표 맞히기는 연습 메뉴의 리듬 훈련에서 할 수 있습니다.</li>
        </ul>
      </More>
    </div>
  );
}
