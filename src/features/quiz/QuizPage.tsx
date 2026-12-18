import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Field, PageHeader, Segmented, cn } from '@/components/ui';
import { LESSONS } from '@/content/lessons';
import { pick, THEORY_GENERATORS, type Question, type TheoryKind } from '@/engine/quiz';
import { playNotes } from '@/hooks/useAudio';
import { useProgress } from '@/store/progress';

type Source = TheoryKind | 'mixed' | 'lessons';

const LESSON_BANK = LESSONS.flatMap((l) =>
  (l.quiz ?? []).map((q) => ({ ...q, lessonId: l.id, lessonTitle: l.title })),
);

function makeQuestion(source: Source): Question {
  if (source === 'lessons') {
    const q = pick(Math.random, LESSON_BANK);
    return { category: `lesson:${q.lessonId}`, prompt: q.q, choices: q.choices, answer: q.answer, explain: q.explain, link: `/learn/${q.lessonId}` };
  }
  const kind: TheoryKind = source === 'mixed' ? pick(Math.random, Object.keys(THEORY_GENERATORS) as TheoryKind[]) : source;
  return THEORY_GENERATORS[kind].make(Math.random);
}

export default function QuizPage() {
  const recordAnswer = useProgress((s) => s.recordAnswer);
  const [source, setSource] = useState<Source>('mixed');
  const [q, setQ] = useState<Question>(() => makeQuestion('mixed'));
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const next = (s: Source = source) => {
    setQ(makeQuestion(s));
    setPicked(null);
  };
  const choose = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const ok = i === q.answer;
    setScore((x) => ({ correct: x.correct + (ok ? 1 : 0), total: x.total + 1 }));
    recordAnswer(q.category, ok, ok ? undefined : { question: q.prompt, answer: q.choices[q.answer], given: q.choices[i] });
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="이론 퀴즈" desc={`문제는 이론 엔진이 매번 새로 만듭니다. 레슨 문제 ${LESSON_BANK.length}개도 함께 풀 수 있습니다.`} />
      <Field label="문제 종류">
        <Segmented
          size="sm"
          value={source}
          onChange={(v) => {
            setSource(v);
            next(v);
          }}
          options={[
            { value: 'mixed' as const, label: '섞어서' },
            ...(Object.entries(THEORY_GENERATORS) as [TheoryKind, { label: string }][]).map(([k, g]) => ({ value: k, label: g.label })),
            { value: 'lessons' as const, label: '레슨 문제' },
          ]}
        />
      </Field>

      <div className="panel mt-4 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="text-lg font-medium">{q.prompt}</p>
          {q.notes ? (
            <button className="btn btn-sm" onClick={() => playNotes(q.notes!, 1.6)}>
              듣기
            </button>
          ) : null}
        </div>
        <div className="mt-3 grid gap-1 sm:grid-cols-2">
          {q.choices.map((c, i) => {
            const state = picked === null ? '' : i === q.answer ? 'ok' : i === picked ? 'bad' : '';
            return (
              <button
                key={`${c}-${i}`}
                className={cn('btn justify-start text-left whitespace-normal', state === 'ok' && 'border-[var(--ok)] text-[var(--ok)]', state === 'bad' && 'border-[var(--bad)] text-[var(--bad)]')}
                onClick={() => choose(i)}
                disabled={picked !== null && !state}
              >
                {c}
              </button>
            );
          })}
        </div>
        {picked !== null ? (
          <div className="mt-3 text-sm">
            <span className={picked === q.answer ? 'text-[var(--ok)]' : 'text-[var(--bad)]'}>{picked === q.answer ? '정답' : '오답'}</span>
            <span className="muted"> {q.explain}</span>
            {q.link ? (
              <Link to={q.link} className="link ml-2">
                자세히 보기
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button className="btn btn-primary" onClick={() => next()}>
          다음 문제
        </button>
        <span className="faint text-sm">
          이번 세션 {score.correct}/{score.total}
        </span>
        <Link to="/my/mistakes" className="link ml-auto text-sm">
          오답 기록
        </Link>
      </div>
    </div>
  );
}
