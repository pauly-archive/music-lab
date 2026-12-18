import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { NAV } from '@/app/nav';
import { parseChordSymbol } from '@/engine/theory/chords/parse';
import { useProgress } from '@/store/progress';
import { LESSONS } from '@/content/lessons';

const START_QUESTIONS: { q: string; lesson: string }[] = [
  { q: 'C 코드는 왜 도, 미, 솔일까요?', lesson: 'l4-triads' },
  { q: '장3도와 단3도는 무엇이 다를까요?', lesson: 'l2-major-minor-third' },
  { q: '도, 미, 솔, 시는 왜 C 계열 코드일까요?', lesson: 'l5-sevenths' },
  { q: '코드 이름의 7, 9, 11, 13은 무슨 뜻일까요?', lesson: 'l6-extensions' },
  { q: '왜 파 대신 파#을 쓸까요?', lesson: 'l7-sharp11' },
  { q: '화성학은 무엇을 공부하는 분야일까요?', lesson: 'l8-what-is-harmony' },
  { q: '코드와 코드 사이에는 어떤 관계가 있을까요?', lesson: 'l8-functions' },
];

export default function HomePage() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const completed = useProgress((s) => s.completed);
  const done = LESSONS.filter((l) => completed[l.id]).length;
  const next = LESSONS.find((l) => !completed[l.id]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = q.trim();
    if (!text) return;
    if (parseChordSymbol(text)) nav(`/explore/chords?c=${encodeURIComponent(text)}`);
    else nav(`/library/dictionary?q=${encodeURIComponent(text)}`);
  };

  return (
    <div className="space-y-10">
      <section>
        <h1 className="page-title">Music Lab</h1>
        <p className="page-desc">음악 이론을 읽고, 건반과 악보로 확인하고, 직접 소리를 들으며 공부하는 개인 실험실입니다.</p>
        <form onSubmit={submit} className="mt-4 flex max-w-xl gap-2">
          <label htmlFor="home-search" className="sr-only">
            코드 또는 용어 검색
          </label>
          <input
            id="home-search"
            className="input flex-1"
            placeholder="코드나 용어 입력 (예: Cmaj9(#11), 텐션, 증4도)"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button className="btn btn-primary" type="submit">
            찾기
          </button>
        </form>
      </section>

      <section>
        <h2 className="h2">질문에서 시작하기</h2>
        <ul className="mt-2 divide-y divide-[var(--border)] border-y border-[var(--border)]">
          {START_QUESTIONS.map((s) => (
            <li key={s.lesson}>
              <Link to={`/learn/${s.lesson}`} className="flex items-center justify-between py-2.5 text-sm hover:text-[var(--accent)]">
                <span>{s.q}</span>
                <span className="faint text-xs">{completed[s.lesson] ? '완료' : ''}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="faint mt-2 text-sm">
          학습 진도 {done} / {LESSONS.length}
          {next ? (
            <>
              {' '}
              다음 학습:{' '}
              <Link to={`/learn/${next.id}`} className="link">
                {next.title}
              </Link>
            </>
          ) : null}
        </p>
      </section>

      <section>
        <h2 className="h2">도구</h2>
        <div className="mt-3 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {NAV.filter((g) => g.id !== 'my').map((g) => (
            <div key={g.id}>
              <h3 className="faint mb-1 text-xs font-medium">{g.label}</h3>
              <ul className="space-y-0.5 text-sm">
                {g.items.map((i) => (
                  <li key={i.path}>
                    <Link to={i.path} className={i.status === 'planned' ? 'faint' : 'hover:text-[var(--accent)]'}>
                      {i.label}
                      {i.status === 'planned' ? ' (예정)' : ''}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
