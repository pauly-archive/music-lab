import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/ui';
import { CURRICULUM } from '@/content/curriculum';
import { LESSONS, lessonsOfLevel } from '@/content/lessons';
import { useProgress } from '@/store/progress';

const DIFFICULTY = ['기초', '중급', '심화'];

export default function LearnIndexPage() {
  const { level } = useParams();
  const completed = useProgress((s) => s.completed);
  const focus = level ? Number(level) : null;
  const levels = focus ? CURRICULUM.filter((l) => l.level === focus) : CURRICULUM;
  const done = LESSONS.filter((l) => completed[l.id]).length;

  return (
    <div>
      <PageHeader
        title={focus ? `레벨 ${focus}` : '학습'}
        desc={focus ? undefined : `레벨 1부터 12까지의 커리큘럼입니다. 작성된 레슨 ${LESSONS.length}개 가운데 ${done}개를 마쳤습니다.`}
        actions={
          focus ? (
            <Link to="/learn" className="btn btn-sm">
              전체 레벨
            </Link>
          ) : null
        }
      />
      <div className="space-y-6">
        {levels.map((lv) => {
          const lessons = lessonsOfLevel(lv.level);
          return (
            <section key={lv.level} id={`level-${lv.level}`} className="border-t border-[var(--border)] pt-4 first:border-t-0 first:pt-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="h2">
                  <Link to={`/learn/level/${lv.level}`} className="hover:underline">
                    레벨 {lv.level} / {lv.title}
                  </Link>
                </h2>
                <span className="faint text-xs">
                  {lessons.filter((l) => completed[l.id]).length}/{lessons.length} 완료
                </span>
              </div>
              <p className="muted mt-1 text-sm">{lv.goal}</p>
              {lessons.length ? (
                <ol className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                  {lessons.map((l) => (
                    <li key={l.id} className="flex items-baseline gap-2 text-sm">
                      <span aria-label={completed[l.id] ? '완료' : '미완료'} className={completed[l.id] ? 'text-[var(--ok)]' : 'faint'}>
                        {completed[l.id] ? '✓' : '○'}
                      </span>
                      <Link to={`/learn/${l.id}`} className="link">
                        {l.title}
                      </Link>
                      <span className="faint text-xs">{DIFFICULTY[l.difficulty - 1]}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="faint mt-3 text-sm">이 레벨의 레슨은 준비 중입니다. 아래 주제 목록과 도구로 먼저 살펴볼 수 있습니다.</p>
              )}
              <details className="more mt-3" open={focus !== null}>
                <summary>다룰 주제 {lv.topics.length}개</summary>
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {lv.topics.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </details>
              {lv.tools.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {lv.tools.map((t) => (
                    <Link key={t.to} to={t.to} className="btn btn-sm">
                      {t.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
