import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Blocks } from '@/components/content/Blocks';
import { Rich } from '@/components/content/Rich';
import { cn } from '@/components/ui';
import { CURRICULUM } from '@/content/curriculum';
import { LESSON_MAP, neighbors } from '@/content/lessons';
import type { QuizItem } from '@/content/types';
import { TERM_MAP } from '@/content/dictionary';
import { useProgress } from '@/store/progress';
import NotFoundPage from '@/features/planned/NotFoundPage';

export default function LessonPage() {
  const { lessonId = '' } = useParams();
  const lesson = LESSON_MAP[lessonId];
  const { completed, toggleComplete, toggleFavorite, favorites } = useProgress();
  if (!lesson) return <NotFoundPage />;
  const level = CURRICULUM.find((l) => l.level === lesson.level);
  const { prev, next } = neighbors(lesson.id);
  const done = Boolean(completed[lesson.id]);
  const fav = favorites.some((f) => f.kind === 'lesson' && f.id === lesson.id);

  return (
    <article className="mx-auto max-w-3xl">
      <nav className="faint text-xs">
        <Link to="/learn" className="hover:underline">
          학습
        </Link>{' '}
        /{' '}
        <Link to={`/learn/level/${lesson.level}`} className="hover:underline">
          레벨 {lesson.level} / {level?.title}
        </Link>
      </nav>
      <header className="mt-1 mb-4">
        <h1 className="page-title">{lesson.title}</h1>
        {lesson.titleEn ? <p className="faint text-sm">{lesson.titleEn}</p> : null}
        <p className="muted mt-2">{lesson.summary}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className={cn('btn btn-sm', done && 'btn-primary')} onClick={() => toggleComplete(lesson.id)} aria-pressed={done}>
            {done ? '완료함' : '완료 표시'}
          </button>
          <button
            className="btn btn-sm"
            aria-pressed={fav}
            onClick={() => toggleFavorite({ kind: 'lesson', id: lesson.id, label: lesson.title, path: `/learn/${lesson.id}` })}
          >
            {fav ? '즐겨찾기 해제' : '즐겨찾기'}
          </button>
        </div>
      </header>

      <Blocks blocks={lesson.blocks} />

      <section className="mt-8">
        <h2 className="h2">핵심 정리</h2>
        <ul className="mt-2 list-disc pl-5 text-sm leading-7">
          {lesson.keyPoints.map((k) => (
            <li key={k}>
              <Rich text={k} />
            </li>
          ))}
        </ul>
      </section>

      {lesson.quiz?.length ? (
        <section className="mt-8">
          <h2 className="h2">확인 문제</h2>
          <div className="mt-2 space-y-4">
            {lesson.quiz.map((q, i) => (
              <QuizCard key={`${lesson.id}-${i}`} item={q} category={`lesson:${lesson.id}`} />
            ))}
          </div>
        </section>
      ) : null}

      {lesson.terms?.length ? (
        <section className="mt-8">
          <h2 className="h2">관련 용어</h2>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {lesson.terms
              .filter((t) => TERM_MAP[t])
              .map((t) => (
                <Link key={t} to={`/library/dictionary/${t}`} className="link">
                  {TERM_MAP[t].ko}
                </Link>
              ))}
          </div>
        </section>
      ) : null}

      <nav className="mt-10 flex flex-wrap justify-between gap-3 border-t border-[var(--border)] pt-4 text-sm">
        {prev ? (
          <Link to={`/learn/${prev.id}`} className="link">
            이전: {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={`/learn/${next.id}`} className="link">
            다음: {next.title}
          </Link>
        ) : null}
      </nav>
    </article>
  );
}

function QuizCard({ item, category }: { item: QuizItem; category: string }) {
  const [picked, setPicked] = useState<number | null>(null);
  const recordAnswer = useProgress((s) => s.recordAnswer);
  const answered = picked !== null;
  const choose = (i: number) => {
    if (answered) return;
    setPicked(i);
    const ok = i === item.answer;
    recordAnswer(category, ok, ok ? undefined : { question: item.q, answer: item.choices[item.answer], given: item.choices[i] });
  };
  return (
    <div className="panel p-3">
      <p className="text-sm font-medium">
        <Rich text={item.q} />
      </p>
      <div className="mt-2 grid gap-1 sm:grid-cols-2">
        {item.choices.map((c, i) => {
          const state = !answered ? '' : i === item.answer ? 'correct' : i === picked ? 'wrong' : '';
          return (
            <button
              key={i}
              className={cn(
                'btn justify-start text-left whitespace-normal',
                state === 'correct' && 'border-[var(--ok)] text-[var(--ok)]',
                state === 'wrong' && 'border-[var(--bad)] text-[var(--bad)]',
              )}
              disabled={answered && state === ''}
              onClick={() => choose(i)}
            >
              {c}
            </button>
          );
        })}
      </div>
      {answered ? (
        <p className="mt-2 text-sm">
          <span className={picked === item.answer ? 'text-[var(--ok)]' : 'text-[var(--bad)]'}>{picked === item.answer ? '정답' : '오답'}</span>
          <span className="muted"> {item.explain}</span>
          <button className="ml-2 text-xs underline" onClick={() => setPicked(null)}>
            다시 풀기
          </button>
        </p>
      ) : null}
    </div>
  );
}
