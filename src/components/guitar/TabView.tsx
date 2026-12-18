/**
 * 타브 악보 보기와 재생
 * - 칸 너비는 음 길이(16분음표 단위)에 비례한다
 * - 재생 중인 칸을 강조하고 지판에 현재 위치를 표시한다
 * - 기타 소리는 FluidR3_GM 사운드폰트 샘플이며, 설정에서 기타 종류를 고를 수 있다
 */
import { useState } from 'react';
import { Fretboard, posKey } from './Fretboard';
import type { KeyMark } from '@/components/piano/Piano';
import { More, cn } from '@/components/ui';
import { TUNING_MAP } from '@/engine/theory/guitar';
import { TAB_MARK_LABEL, renderTab, tabEvents, type TabMark, type TabPhrase } from '@/engine/theory/tab';
import { usePlayer } from '@/hooks/useAudio';
import { GuitarToneSelect } from './ToneSelect';

const CELL = 13;

export function TabView({ phrase, fretboard = true }: { phrase: TabPhrase; fretboard?: boolean }) {
  const tuning = TUNING_MAP[phrase.tuning] ?? TUNING_MAP.standard;
  const player = usePlayer();
  const [bpm, setBpm] = useState(phrase.bpm);

  const play = (loop: boolean) => {
    const { events, length } = tabEvents(phrase, tuning, bpm);
    if (loop) void player.loop(events, length);
    else void player.run(events);
  };
  const changeBpm = (v: number) => {
    const next = Math.max(40, Math.min(240, Math.round(v) || phrase.bpm));
    setBpm(next);
    if (player.playing) {
      const { events, length } = tabEvents(phrase, tuning, next);
      void player.loop(events, length);
    }
  };

  const current = player.step !== null ? phrase.steps[player.step] : undefined;
  const posMarks = new Map<string, KeyMark>();
  const shown = current ? [current] : phrase.steps;
  for (const st of shown) for (const nt of st.notes) posMarks.set(posKey(nt.s, nt.f), { role: current ? 'added' : 'other', label: String(nt.f) });
  const marksUsed = [...new Set(phrase.steps.map((s) => s.mark).filter(Boolean))] as TabMark[];

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => play(false)}>
          재생
        </button>
        <button type="button" className="btn btn-sm" onClick={() => play(true)}>
          반복 재생
        </button>
        <button type="button" className="btn btn-sm" onClick={player.stop} disabled={!player.playing}>
          정지
        </button>
        <label className="flex items-center gap-1 text-sm">
          <span className="muted">BPM</span>
          <input
            type="number"
            className="input w-20"
            min={40}
            max={240}
            value={bpm}
            onChange={(e) => changeBpm(Number(e.target.value))}
          />
        </label>
        <GuitarToneSelect loading={player.loading} />
        <span className="faint text-xs">튜닝 {tuning.name}</span>
      </div>

      <TabGrid phrase={phrase} active={player.step} />
      <p className="faint mt-1 text-xs">
        위쪽이 가장 높은 1번 줄입니다. 기호는 ⊓ 다운 / V 업 / PM 팜 뮤트 / &gt; 강세입니다.
        {marksUsed.length ? ` 이 리프에는 ${marksUsed.map((m) => `${m} ${TAB_MARK_LABEL[m]}`).join(' / ')} 기호도 나옵니다.` : ''}
      </p>
      {phrase.note ? <p className="muted mt-1 text-sm">{phrase.note}</p> : null}

      {fretboard ? (
        <div className="mt-3 max-w-3xl">
          <Fretboard tuning={tuning} frets={Math.max(12, ...phrase.steps.flatMap((s) => s.notes.map((x) => x.f + 2)))} posMarks={posMarks} labels="letter" />
          <p className="faint mt-1 text-xs">{current ? '노란색: 지금 연주하는 위치' : '회색: 이 패턴에서 쓰는 위치입니다. 재생하면 현재 위치가 노란색으로 바뀝니다.'}</p>
        </div>
      ) : null}

      <More summary="텍스트 타브">
        <pre className="overflow-x-auto text-xs leading-5">{renderTab(phrase, tuning).join('\n')}</pre>
      </More>
    </div>
  );
}

/** 타브 표시만 하는 격자. active 는 강조할 step 번호 */
export function TabGrid({ phrase, active = null, barLength = 16 }: { phrase: TabPhrase; active?: number | null; barLength?: number }) {
  const tuning = TUNING_MAP[phrase.tuning] ?? TUNING_MAP.standard;
  const n = tuning.strings.length;
  const names = tuning.strings.map((s) => s.replace(/-?\d+$/, ''));
  const starts = phrase.steps.reduce<number[]>((acc, _st, i) => [...acc, i ? acc[i - 1] + phrase.steps[i - 1].len : 0], []);
  return (
      <div className="overflow-x-auto rounded border border-[var(--border)] bg-[var(--bg-subtle)] p-2">
        <div className="flex font-mono text-xs leading-5" role="img" aria-label={`${phrase.title} 타브`}>
          <div className="pr-1 text-right">
            <div className="h-5" />
            {[...names].reverse().map((nm, i) => (
              <div key={i} className="faint">
                {nm}
              </div>
            ))}
          </div>
          {phrase.steps.map((st, i) => {
            const barStart = starts[i] % barLength === 0;
            const on = active === i;
            const head = (st.pm ? 'PM ' : '') + (st.pick === 'D' ? '⊓' : st.pick === 'U' ? 'V' : '') + (st.accent ? '>' : '');
            return (
              <div
                key={i}
                className={cn('shrink-0 text-center', barStart && 'border-l border-[var(--border-strong)]', on && 'bg-[var(--bg)] font-bold')}
                style={{ width: Math.max(26, st.len * CELL) }}
              >
                <div className="faint h-5 text-[10px] whitespace-nowrap">{head}</div>
                {Array.from({ length: n }, (_, k) => n - 1 - k).map((s) => {
                  const hit = st.notes.find((x) => x.s === s);
                  return (
                    <div key={s} className="relative">
                      <span className="absolute inset-x-0 top-1/2 border-t border-[var(--border)]" aria-hidden />
                      <span className={cn('relative px-0.5', hit && 'bg-[var(--bg-subtle)]', on && hit && 'text-[var(--accent)]')}>
                        {hit ? cellText(hit.f, st.mark) : '\u00a0'}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
          <div className="shrink-0 border-l border-[var(--border-strong)]" />
        </div>
      </div>
  );
}

function cellText(f: number, mark?: TabMark): string {
  if (mark === 'NH') return `<${f}>`;
  if (mark === 'AH') return `[${f}]`;
  if (mark === 'PH') return `${f}*`;
  if (mark === '~') return `${f}~`;
  return `${mark ?? ''}${f}`;
}
