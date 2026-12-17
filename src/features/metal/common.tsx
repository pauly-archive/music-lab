import { Link } from 'react-router-dom';
import type { Source } from '@/content/metal/types';
import { ARTIST_MAP } from '@/content/metal/artists';
import { GENRE_MAP } from '@/content/metal/genres';
import { TECHNIQUE_MAP } from '@/content/metal/techniques';

export function Sources({ items, note }: { items: Source[]; note?: string }) {
  return (
    <div className="faint mt-4 text-xs leading-5">
      <span>출처: </span>
      {items.map((s, i) => (
        <span key={s.url}>
          {i ? ', ' : ''}
          <a href={s.url} target="_blank" rel="noreferrer noopener" className="link">
            {s.label}
          </a>
        </span>
      ))}
      {note ? <p>{note}</p> : null}
    </div>
  );
}

/** id 목록을 링크로. 없는 id 는 건너뛴다. */
export function GenreLinks({ ids }: { ids: string[] }) {
  const list = ids.map((id) => GENRE_MAP[id]).filter(Boolean);
  if (!list.length) return <span className="faint">없음</span>;
  return (
    <>
      {list.map((g, i) => (
        <span key={g.id}>
          {i ? ', ' : ''}
          <Link className="link" to={`/metal/genres/${g.id}`}>
            {g.nameKo}
          </Link>
        </span>
      ))}
    </>
  );
}

export function ArtistLinks({ ids }: { ids: string[] }) {
  const list = ids.map((id) => ARTIST_MAP[id]).filter(Boolean);
  if (!list.length) return <span className="faint">없음</span>;
  return (
    <>
      {list.map((a, i) => (
        <span key={a.id}>
          {i ? ', ' : ''}
          <Link className="link" to={`/metal/artists/${a.id}`}>
            {a.name}
          </Link>
        </span>
      ))}
    </>
  );
}

export function TechniqueLinks({ ids }: { ids: string[] }) {
  const list = ids.map((id) => TECHNIQUE_MAP[id]).filter(Boolean);
  if (!list.length) return <span className="faint">없음</span>;
  return (
    <>
      {list.map((t, i) => (
        <span key={t.id}>
          {i ? ', ' : ''}
          <Link className="link" to={`/metal/techniques/${t.id}`}>
            {t.nameKo}
          </Link>
        </span>
      ))}
    </>
  );
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="link text-sm">
      ← {label}
    </Link>
  );
}
