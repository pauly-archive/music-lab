import { useEffect, useRef, useState } from 'react';
import { Staff } from '@/components/sheet-music/Staff';
import { Field, More, PageHeader, Segmented, cn } from '@/components/ui';
import {
  CLEF_LABEL,
  LETTERS,
  keySignatureNotes,
  readingCategory,
  readingQuestion,
  type ReadingAcc,
  type ReadingClef,
  type ReadingQuestion,
  type ReadingRange,
} from '@/engine/reading';
import { fmt, koreanKeyName, koreanNoteName, noteLabel } from '@/engine/theory/notes';
import { simultaneous, usePlayer } from '@/hooks/useAudio';
import { useKeys } from '@/hooks/useKeys';
import { useProgress } from '@/store/progress';
import { useSettings } from '@/store/settings';

type ClefPick = ReadingClef | 'mixed';

const EMPTY_SESSION = { correct: 0, total: 0, streak: 0, best: 0, timeMs: 0 };

export default function NoteReadingPage() {
  const player = usePlayer();
  const labelMode = useSettings((s) => s.noteLabels);
  const recordAnswer = useProgress((s) => s.recordAnswer);
  const [clef, setClef] = useState<ClefPick>('treble');
  const [range, setRange] = useState<ReadingRange>('staff');
  const [acc, setAcc] = useState<ReadingAcc>('none');
  const [sound, setSound] = useState(true);
  const [auto, setAuto] = useState(true);
  const [q, setQ] = useState<ReadingQuestion | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [session, setSession] = useState(EMPTY_SESSION);
  const shownAt = useRef(0);
  const timer = useRef<number | null>(null);

  const clearTimer = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => clearTimer, []);

  const label = (pc: string) => noteLabel(pc, labelMode === 'none' ? 'both' : labelMode);

  const next = () => {
    clearTimer();
    const c: ReadingClef = clef === 'mixed' ? (Math.random() < 0.5 ? 'treble' : 'bass') : clef;
    setQ(readingQuestion(Math.random, c, range, acc, q?.pitch));
    setPicked(null);
    shownAt.current = performance.now();
  };

  /** 설정을 바꾸면 진행 중인 문제를 지우고 새 설정으로 다시 시작한다 */
  const change = <T,>(set: (v: T) => void) => (v: T) => {
    clearTimer();
    set(v);
    setQ(null);
    setPicked(null);
  };

  const answer = (id: string) => {
    if (!q || picked) return;
    const ok = id === q.answer;
    const ms = performance.now() - shownAt.current;
    setPicked(id);
    setSession((s) => {
      const streak = ok ? s.streak + 1 : 0;
      return { correct: s.correct + (ok ? 1 : 0), total: s.total + 1, streak, best: Math.max(s.best, streak), timeMs: s.timeMs + (ok ? ms : 0) };
    });
    const where = `${CLEF_LABEL[q.clef]} ${fmt(q.pitch)}${q.keySig ? `, ${koreanKeyName(q.keySig, 'major')} 조표` : ''}`;
    recordAnswer(readingCategory(q), ok, ok ? undefined : { question: `악보 읽기: ${where}`, answer: label(q.answer), given: label(id) });
    if (sound) void player.run(simultaneous([q.pitch], 1.2));
    if (ok && auto) timer.current = window.setTimeout(next, 700);
  };

  const keys: Record<string, () => void> = {
    Enter: () => (!q || picked ? next() : undefined),
    ' ': () => (!q || picked ? next() : undefined),
  };
  if (q && !picked) {
    if (q.acc === 'none') for (const l of LETTERS) keys[l.toLowerCase()] = () => answer(l);
    else q.choices.forEach((c, i) => (keys[String(i + 1)] = () => answer(c)));
  }
  useKeys(keys);

  const ok = q && picked ? picked === q.answer : null;
  const avg = session.correct ? (session.timeMs / session.correct / 1000).toFixed(1) : null;

  return (
    <div>
      <PageHeader title="악보 읽기" desc="오선에 나온 음표의 이름을 맞힙니다. 결과는 내 학습의 통계와 오답 기록에 남습니다." />
      <div className="flex flex-wrap items-end gap-4">
        <Field label="음자리표">
          <Segmented
            label="음자리표"
            size="sm"
            value={clef}
            onChange={change(setClef)}
            options={[
              { value: 'treble' as const, label: '높은음자리표' },
              { value: 'bass' as const, label: '낮은음자리표' },
              { value: 'mixed' as const, label: '섞어서' },
            ]}
          />
        </Field>
        <Field label="범위">
          <Segmented
            label="범위"
            size="sm"
            value={range}
            onChange={change(setRange)}
            options={[
              { value: 'staff' as const, label: '오선 안' },
              { value: 'ledger' as const, label: '덧줄 2개까지' },
            ]}
          />
        </Field>
        <Field label="변화표">
          <Segmented
            label="변화표"
            size="sm"
            value={acc}
            onChange={change(setAcc)}
            options={[
              { value: 'none' as const, label: '없음' },
              { value: 'accidentals' as const, label: '임시표' },
              { value: 'key' as const, label: '조표' },
            ]}
          />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> 답하면 소리 듣기
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> 맞히면 바로 다음 문제
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button className="btn btn-primary" onClick={next}>
          {q ? '다음 문제' : '시작'}
        </button>
        <button className="btn" onClick={() => q && void player.run(simultaneous([q.pitch], 1.2))} disabled={!q || !picked}>
          소리 듣기
        </button>
        <button className="btn" onClick={player.stop} disabled={!player.playing}>
          정지
        </button>
        <span className="faint ml-2 text-sm" aria-live="polite">
          이번 세션 {session.correct}/{session.total}, 연속 {session.streak} (최고 {session.best}){avg ? `, 평균 ${avg}초` : ''}
        </span>
      </div>

      {q ? (
        <div className="mt-4">
          <div className="max-w-sm">
            <Staff
              notes={[q.pitch]}
              clef={q.clef}
              keySig={q.keySig}
              colors={ok === null ? undefined : [ok ? '--ok' : '--bad']}
              label={picked ? `${CLEF_LABEL[q.clef]} ${fmt(q.pitch)}` : `${CLEF_LABEL[q.clef]} 문제 음표`}
            />
          </div>
          <div className={cn('mt-2 grid gap-1', q.acc === 'none' ? 'grid-cols-4 sm:grid-cols-7' : 'grid-cols-2 sm:grid-cols-4')}>
            {q.choices.map((c, i) => {
              const state = !picked ? '' : c === q.answer ? 'ok' : c === picked ? 'bad' : '';
              return (
                <button
                  key={c}
                  className={cn('btn justify-center', state === 'ok' && 'border-[var(--ok)] text-[var(--ok)]', state === 'bad' && 'border-[var(--bad)] text-[var(--bad)]')}
                  onClick={() => answer(c)}
                  disabled={Boolean(picked) && !state}
                >
                  {label(c)}
                  <span className="faint ml-1 text-xs" aria-hidden>
                    {q.acc === 'none' ? c.toLowerCase() : i + 1}
                  </span>
                </button>
              );
            })}
          </div>
          {picked ? (
            <p className="mt-3 text-sm">
              <span className={ok ? 'text-[var(--ok)]' : 'text-[var(--bad)]'}>{ok ? '정답' : '오답'}</span>
              <span className="muted">
                {' '}
                {fmt(q.pitch)} ({koreanNoteName(q.pitch)})
                {q.keySig ? `, ${koreanKeyName(q.keySig, 'major')}(${fmt(q.keySig)}) 조표 ${keySignatureNotes(q.keySig).map(fmt).join(' ')}` : ''}
              </span>
            </p>
          ) : (
            <p className="faint mt-3 text-sm">{q.acc === 'key' ? '조표를 보고 음이름을 고르세요.' : '음표의 이름을 고르세요.'}</p>
          )}
        </div>
      ) : (
        <p className="faint mt-4 text-sm">시작을 누르면 음표가 나옵니다.</p>
      )}

      <More summary="읽는 방법">
        <ul className="list-disc pl-5">
          <li>높은음자리표는 오선의 둘째 줄을 G4로 정하는 기호입니다. 줄은 아래부터 E4, G4, B4, D5, F5이고 칸은 F4, A4, C5, E5입니다.</li>
          <li>낮은음자리표는 넷째 줄을 F3으로 정하는 기호입니다. 줄은 아래부터 G2, B2, D3, F3, A3이고 칸은 A2, C3, E3, G3입니다.</li>
          <li>가운데 C(C4)는 높은음자리표에서는 아래 첫째 덧줄, 낮은음자리표에서는 위 첫째 덧줄에 있습니다.</li>
          <li>조표 문제는 음표에 임시표가 없어도 조표에 있는 음이면 ♯이나 ♭을 붙여 읽습니다.</li>
          <li>키보드로도 답할 수 있습니다. 임시표 없음은 c, d, e, f, g, a, b 키, 나머지는 숫자 1, 2, 3, 4 키입니다. 다음 문제는 Enter나 스페이스입니다.</li>
        </ul>
      </More>
    </div>
  );
}
