import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Rich } from '@/components/content/Rich';
import { PageHeader, Segmented } from '@/components/ui';
import { TERMS, TERM_CATEGORY_LABEL, TERM_MAP, type Term, type TermCategory } from '@/content/dictionary';
import { LESSON_MAP } from '@/content/lessons';
import { useProgress } from '@/store/progress';

const CATS = Object.keys(TERM_CATEGORY_LABEL) as TermCategory[];

function matches(t: Term, q: string) {
  if (!q) return true;
  const s = q.toLowerCase();
  return t.ko.toLowerCase().includes(s) || t.en.toLowerCase().includes(s) || t.short.toLowerCase().includes(s);
}

export default function DictionaryPage() {
  const { termId } = useParams();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<TermCategory | 'all'>('all');
  const term = termId ? TERM_MAP[termId] : undefined;
  const list = TERMS.filter((t) => (cat === 'all' || t.category === cat) && matches(t, q.trim()));

  return (
    <div>
      <PageHeader title="음악 사전" desc={`용어 ${TERMS.length}개를 담았고, 용어마다 관련 레슨과 확인할 수 있는 도구를 연결했습니다.`} />
      {termId && !term ? <p className="muted mb-4 text-sm">"{termId}" 용어를 찾을 수 없습니다.</p> : null}
      {term ? <TermDetail term={term} /> : null}
      <div className="flex flex-wrap items-center gap-2">
        <input className="input w-56" placeholder="검색 (한국어, 영어)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="용어 검색" />
        <Segmented
          size="sm"
          value={cat}
          onChange={setCat}
          options={[{ value: 'all' as const, label: '전체' }, ...CATS.map((c) => ({ value: c, label: TERM_CATEGORY_LABEL[c] }))]}
          label="분류"
        />
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="table-ml">
          <thead>
            <tr>
              <th>용어</th>
              <th>영어</th>
              <th>뜻</th>
            </tr>
          </thead>
          <tbody>
            {list.map((t) => (
              <tr key={t.id} aria-current={t.id === termId ? 'true' : undefined}>
                <td className="whitespace-nowrap">
                  <Link to={`/library/dictionary/${t.id}`} className="link">
                    {t.ko}
                  </Link>
                </td>
                <td className="muted whitespace-nowrap">{t.en}</td>
                <td>{t.short}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 ? <p className="faint mt-3 text-sm">검색 결과가 없습니다.</p> : null}
      </div>
    </div>
  );
}

function TermDetail({ term }: { term: Term }) {
  const { favorites, toggleFavorite } = useProgress();
  const fav = favorites.some((f) => f.kind === 'term' && f.id === term.id);
  return (
    <section className="panel mb-6 p-4" aria-label={`${term.ko} 설명`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="h2">
          {term.ko} <span className="muted text-sm font-normal">{term.en}</span>
        </h2>
        <button className="btn btn-sm" aria-pressed={fav} onClick={() => toggleFavorite({ kind: 'term', id: term.id, label: term.ko, path: `/library/dictionary/${term.id}` })}>
          {fav ? '즐겨찾기 해제' : '즐겨찾기'}
        </button>
      </div>
      <p className="faint text-xs">{TERM_CATEGORY_LABEL[term.category]}</p>
      <p className="mt-2">{term.short}</p>
      {term.body ? (
        <p className="mt-2 text-sm leading-6">
          <Rich text={term.body} />
        </p>
      ) : null}
      {term.usage ? <p className="muted mt-2 text-sm">용어 차이: {term.usage}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {term.tool ? (
          <Link to={term.tool.to} className="btn btn-sm btn-primary">
            {term.tool.label}
          </Link>
        ) : null}
        {(term.lessons ?? [])
          .filter((id) => LESSON_MAP[id])
          .map((id) => (
            <Link key={id} to={`/learn/${id}`} className="btn btn-sm">
              레슨: {LESSON_MAP[id].title}
            </Link>
          ))}
      </div>
      {term.related?.length ? (
        <p className="mt-3 text-sm">
          <span className="muted">관련 용어 </span>
          {term.related
            .filter((r) => TERM_MAP[r])
            .map((r, i) => (
              <span key={r}>
                {i > 0 ? ', ' : ''}
                <Link to={`/library/dictionary/${r}`} className="link">
                  {TERM_MAP[r].ko}
                </Link>
              </span>
            ))}
        </p>
      ) : null}
    </section>
  );
}
