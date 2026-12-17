import { useState } from 'react';
import { Note, PageHeader, Segmented, cn } from '@/components/ui';
import { ERAS } from '@/content/metal/history';
import { GENRES } from '@/content/metal/genres';
import { ArtistLinks, GenreLinks, Sources } from './common';

export default function HistoryPage() {
  const [view, setView] = useState<'timeline' | 'flow'>('timeline');
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div>
      <PageHeader title="음악 역사" desc="블루스에서 현대 메탈까지의 흐름을 시기별로 정리했습니다." />
      <div className="mb-4">
        <Segmented
          label="보기"
          value={view}
          onChange={setView}
          options={[
            { value: 'timeline', label: '시기별' },
            { value: 'flow', label: '흐름' },
          ]}
        />
      </div>

      {view === 'timeline' ? (
        <ol className="relative border-l border-[var(--border-strong)]">
          {ERAS.map((e) => (
            <li key={e.id} className="mb-6 ml-4">
              <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-[var(--accent)]" aria-hidden />
              <p className="faint text-xs">{e.period}</p>
              <h2 className="h2">{e.title}</h2>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
                {e.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <p className="mt-1 text-sm">
                <span className="muted">장르: </span>
                <GenreLinks ids={e.genres} />
              </p>
              {e.artists.length ? (
                <p className="text-sm">
                  <span className="muted">아티스트: </span>
                  <ArtistLinks ids={e.artists} />
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      ) : (
        <div>
          <div className="flex flex-wrap items-center gap-1 text-sm">
            {ERAS.map((e, i) => (
              <span key={e.id} className="flex items-center gap-1">
                {i ? <span className="faint">→</span> : null}
                <button type="button" className="chip" aria-pressed={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>
                  {e.title}
                </button>
              </span>
            ))}
          </div>
          {open ? (
            <div className="mt-3 border-l-2 border-[var(--accent)] pl-3 text-sm">
              {ERAS.filter((e) => e.id === open).map((e) => (
                <div key={e.id}>
                  <p className="faint text-xs">{e.period}</p>
                  <ul className="list-disc pl-5">
                    {e.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                  <p className="mt-1">
                    <GenreLinks ids={e.genres} />
                  </p>
                </div>
              ))}
            </div>
          ) : null}
          <h2 className="h2 mt-6 mb-2">장르별 시작 시기</h2>
          <ul className="space-y-1 text-sm">
            {GENRES.map((g) => (
              <li key={g.id} className={cn('grid grid-cols-[10rem_1fr] gap-2')}>
                <span className="muted">{g.period}</span>
                <GenreLinks ids={[g.id]} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <Note>
        시기 구분과 화살표는 이해를 돕기 위해 단순화한 것입니다. 실제로는 여러 장르가 같은 시기에 서로 영향을 주고받았고, 하나의 계보로 정리되지 않습니다.
      </Note>
      <Sources
        items={[
          { label: 'Wikipedia: Heavy metal music', url: 'https://en.wikipedia.org/wiki/Heavy_metal_music' },
          { label: 'Wikipedia: Hard rock', url: 'https://en.wikipedia.org/wiki/Hard_rock' },
          { label: 'Wikipedia: New wave of British heavy metal', url: 'https://en.wikipedia.org/wiki/New_wave_of_British_heavy_metal' },
          { label: 'Wikipedia: Thrash metal', url: 'https://en.wikipedia.org/wiki/Thrash_metal' },
        ]}
        note="각 장르, 아티스트 페이지에 개별 출처가 있습니다."
      />
    </div>
  );
}
