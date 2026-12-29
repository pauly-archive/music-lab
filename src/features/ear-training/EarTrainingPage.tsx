import { useState } from 'react';
import { Piano, rangeFor, type KeyMark } from '@/components/piano/Piano';
import { Field, More, PageHeader, Segmented, Tabs, cn } from '@/components/ui';
import {
  EAR_CHORD_SETS,
  EAR_INTERVAL_SETS,
  EAR_PROGRESSION_SETS,
  EAR_SCALE_SETS,
  earChordQuestion,
  earIntervalQuestion,
  earProgressionQuestion,
  earScaleQuestion,
  type EarQuestion,
} from '@/engine/quiz';
import { fmt, midiOf, midiToName } from '@/engine/theory/notes';
import { sequential, simultaneous, usePlayer } from '@/hooks/useAudio';
import { useProgress } from '@/store/progress';
import { useSettings } from '@/store/settings';

type Kind = 'interval' | 'chord' | 'scale' | 'progression';

const SETS: Record<Kind, Record<string, { label: string }>> = {
  interval: EAR_INTERVAL_SETS,
  chord: EAR_CHORD_SETS,
  scale: EAR_SCALE_SETS,
  progression: EAR_PROGRESSION_SETS,
};

/** 코드 진행 문제에서 코드 하나가 울리는 시간(초) */
const CHORD_GAP = 1.25;

export default function EarTrainingPage() {
  const player = usePlayer();
  const labels = useSettings((s) => s.noteLabels);
  const recordAnswer = useProgress((s) => s.recordAnswer);
  const [kind, setKind] = useState<Kind>('interval');
  const [setId, setSetId] = useState('basic');
  const [direction, setDirection] = useState<'up' | 'down' | 'together'>('up');
  const [arp, setArp] = useState(false);
  const [q, setQ] = useState<EarQuestion | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const playQ = (x: EarQuestion) => {
    if (x.chords) player.run(x.chords.map((c, i) => ({ time: i * CHORD_GAP, midis: c.midis, duration: CHORD_GAP - 0.1, instrument: 'piano' as const, index: i })));
    else if (x.together) player.run(simultaneous(x.notes, 1.8));
    else player.run(sequential(x.notes, kind === 'scale' ? 0.38 : 0.7, kind === 'scale' ? 0.5 : 0.9));
  };

  const next = () => {
    const x =
      kind === 'interval'
        ? earIntervalQuestion(Math.random, setId, direction)
        : kind === 'chord'
          ? earChordQuestion(Math.random, setId, arp)
          : kind === 'scale'
            ? earScaleQuestion(Math.random, setId)
            : earProgressionQuestion(Math.random, setId);
    setQ(x);
    setPicked(null);
    playQ(x);
  };

  const changeKind = (k: Kind) => {
    setKind(k);
    setSetId(Object.keys(SETS[k])[0]);
    setQ(null);
    setPicked(null);
  };

  const answer = (id: string) => {
    if (!q || picked) return;
    setPicked(id);
    const ok = id === q.answer;
    setScore((s) => ({ correct: s.correct + (ok ? 1 : 0), total: s.total + 1 }));
    const label = (x: string) => q.choices.find((c) => c.id === x)?.label ?? x;
    recordAnswer(q.category, ok, ok ? undefined : { question: `청음: ${q.reveal}`, answer: label(q.answer), given: label(id) });
  };

  const marks = new Map<number, KeyMark>();
  // 코드 진행은 재생 중인 코드를, 멈춰 있으면 첫 코드를 건반에 표시한다
  const chordIdx = q?.chords ? Math.min(player.step ?? 0, q.chords.length - 1) : 0;
  const shown = q?.chords ? q.chords[chordIdx].midis.map((m) => midiToName(m, 'flat')) : (q?.notes ?? []);
  if (q && picked) shown.forEach((n, i) => marks.set(midiOf(n), { role: i === 0 ? 'root' : 'selected', label: fmt(n.replace(/\d+$/, '')) }));
  const r = q ? rangeFor(q.chords ? q.chords.flatMap((c) => c.midis) : q.notes.map(midiOf), 2) : { from: 48, to: 72 };

  return (
    <div>
      <PageHeader title="청음 훈련" desc="소리를 듣고 음정, 코드 종류, 음계를 맞힙니다. 결과는 내 학습의 통계와 오답 기록에 남습니다." />
      <Tabs
        value={kind}
        onChange={changeKind}
        tabs={[
          { value: 'interval', label: '음정' },
          { value: 'chord', label: '코드 종류' },
          { value: 'scale', label: '음계' },
          { value: 'progression', label: '코드 진행' },
        ]}
      />
      <div className="flex flex-wrap items-end gap-4">
        <Field label="문제 범위">
          <Segmented
            size="sm"
            value={setId}
            onChange={(v) => {
              setSetId(v);
              setQ(null);
            }}
            options={Object.entries(SETS[kind]).map(([id, s]) => ({ value: id, label: s.label }))}
          />
        </Field>
        {kind === 'interval' ? (
          <Field label="재생 방식">
            <Segmented
              size="sm"
              value={direction}
              onChange={setDirection}
              options={[
                { value: 'up' as const, label: '올라감' },
                { value: 'down' as const, label: '내려감' },
                { value: 'together' as const, label: '동시에' },
              ]}
            />
          </Field>
        ) : null}
        {kind === 'chord' ? (
          <label className="flex items-center gap-1.5 text-sm">
            <input type="checkbox" checked={arp} onChange={(e) => setArp(e.target.checked)} /> 분산화음으로
          </label>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button className="btn btn-primary" onClick={next}>
          {q ? '다음 문제' : '문제 듣기'}
        </button>
        <button className="btn" onClick={() => q && playQ(q)} disabled={!q}>
          다시 듣기
        </button>
        <button className="btn" onClick={player.stop} disabled={!player.playing}>
          정지
        </button>
        <span className="faint ml-2 text-sm">
          이번 세션 {score.correct}/{score.total}
        </span>
      </div>

      {q ? (
        <div className="mt-4">
          <div className={cn('grid gap-1', q.chords ? 'sm:grid-cols-2' : 'sm:grid-cols-3 md:grid-cols-4')}>
            {q.choices.map((c) => {
              const state = !picked ? '' : c.id === q.answer ? 'ok' : c.id === picked ? 'bad' : '';
              return (
                <button
                  key={c.id}
                  className={cn('btn justify-start', state === 'ok' && 'border-[var(--ok)] text-[var(--ok)]', state === 'bad' && 'border-[var(--bad)] text-[var(--bad)]')}
                  onClick={() => answer(c.id)}
                  disabled={Boolean(picked) && !state}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
          {picked ? (
            <p className="mt-3 text-sm">
              <span className={picked === q.answer ? 'text-[var(--ok)]' : 'text-[var(--bad)]'}>{picked === q.answer ? '정답' : '오답'}</span>
              <span className="muted"> {q.reveal}</span>
            </p>
          ) : (
            <p className="faint mt-3 text-sm">{q.chords ? '첫 코드는 으뜸화음입니다. 들은 진행을 고르세요.' : '들은 소리를 고르세요.'}</p>
          )}
          {q.chords && picked ? (
            <div className="mt-3 flex flex-wrap gap-1 text-sm">
              {q.chords.map((c, i) => (
                <span key={i} className={cn('rounded border px-2 py-1', player.playing && player.step === i ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--border)]')}>
                  {q.answer.split(' - ')[i]} <span className="muted">{fmt(c.symbol)}</span>
                </span>
              ))}
            </div>
          ) : null}
          <div className="mt-3 overflow-x-auto">
            <Piano from={r.from} to={r.to} marks={marks} labels={labels} height={100} />
          </div>
        </div>
      ) : (
        <p className="faint mt-4 text-sm">문제 듣기를 누르면 소리가 재생됩니다.</p>
      )}

      <More summary="연습 방법">
        <ul className="list-disc pl-5">
          <li>음정은 아는 노래의 첫 두 음과 연결해 기억하는 방법이 흔히 쓰입니다. 다만 노래 기억은 사람마다 다르니 직접 만든 기준을 쓰는 편이 좋습니다.</li>
          <li>장3도와 단3도, 장음계와 자연단음계처럼 차이가 하나뿐인 쌍부터 비교해 듣습니다.</li>
          <li>장조와 단조를 구별하고 7화음에서는 7음의 움직임을 확인합니다. 베이스 음이 어디로 움직이는지 따라가며 들어 봅니다.</li>
          <li>틀린 문제는 내 학습의 오답 기록에서 다시 볼 수 있습니다.</li>
        </ul>
      </More>
    </div>
  );
}
