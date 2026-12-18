import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { KV, More, Note, PageHeader, Section, Segmented } from '@/components/ui';
import { GENRES, GENRE_MAP, influencedBy } from '@/content/metal/genres';
import type { Genre } from '@/content/metal/types';
import { ArtistLinks, BackLink, GenreLinks, Sources, TechniqueLinks } from './common';

export default function GenresPage() {
  const { genreId } = useParams();
  const genre = genreId ? GENRE_MAP[genreId] : undefined;
  if (genreId && !genre)
    return (
      <div>
        <PageHeader title="장르를 찾을 수 없습니다" />
        <BackLink to="/metal/genres" label="장르 목록" />
      </div>
    );
  return genre ? <GenreDetail g={genre} /> : <GenreList />;
}

function GenreList() {
  const [group, setGroup] = useState<'all' | 'metal' | 'rock'>('all');
  const [view, setView] = useState<'list' | 'relation'>('list');
  const list = GENRES.filter((g) => group === 'all' || g.group === group);
  return (
    <div>
      <PageHeader title="메탈 장르" desc="장르 이름을 누르면 정의, 특징, 연주 기법, 대표 밴드를 볼 수 있습니다." />
      <div className="mb-3 flex flex-wrap gap-3">
        <Segmented
          label="분류"
          value={group}
          onChange={setGroup}
          options={[
            { value: 'all', label: '전체' },
            { value: 'metal', label: '메탈' },
            { value: 'rock', label: '관련 록 장르' },
          ]}
        />
        <Segmented
          label="보기"
          value={view}
          onChange={setView}
          options={[
            { value: 'list', label: '목록' },
            { value: 'relation', label: '영향 관계' },
          ]}
        />
      </div>
      {view === 'list' ? (
        <table className="table-ml w-full text-sm">
          <thead>
            <tr>
              <th className="text-left">장르</th>
              <th className="text-left">시기</th>
              <th className="hidden text-left md:table-cell">정의</th>
            </tr>
          </thead>
          <tbody>
            {list.map((g) => (
              <tr key={g.id}>
                <td className="whitespace-nowrap">
                  <Link to={`/metal/genres/${g.id}`} className="link font-medium">
                    {g.nameKo}
                  </Link>
                  <div className="faint text-xs">{g.name}</div>
                </td>
                <td className="muted whitespace-nowrap">{g.period}</td>
                <td className="muted hidden md:table-cell">{g.definition}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <RelationView list={list} />
      )}
      <Note>
        장르의 경계는 자료와 사람마다 다르고, 한 밴드가 여러 장르에 걸치는 경우가 많습니다. 여기 정리한 정의는 출처의 설명을 요약한 것입니다.
      </Note>
    </div>
  );
}

/** 영향 관계: 출처에서 언급된 '영향을 준 장르'를 단순히 나열한다. 확정된 계보도가 아니다. */
function RelationView({ list }: { list: Genre[] }) {
  return (
    <div>
      <p className="muted mb-2 text-sm">
        왼쪽은 각 장르의 출처에서 영향을 준 것으로 언급된 장르입니다. 한 방향의 계보도가 아니라 여러 갈래가 얽힌 관계로 읽어야 합니다.
      </p>
      <table className="table-ml w-full text-sm">
        <thead>
          <tr>
            <th className="text-left">영향을 준 장르</th>
            <th className="text-left" aria-label="방향" />
            <th className="text-left">장르</th>
            <th className="hidden text-left sm:table-cell">이어진 장르</th>
          </tr>
        </thead>
        <tbody>
          {list.map((g) => (
            <tr key={g.id}>
              <td>
                <GenreLinks ids={g.influences} />
              </td>
              <td className="faint">→</td>
              <td className="font-medium whitespace-nowrap">
                <Link to={`/metal/genres/${g.id}`} className="link">
                  {g.nameKo}
                </Link>
              </td>
              <td className="hidden sm:table-cell">
                <GenreLinks ids={influencedBy(g.id).map((x) => x.id)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GenreDetail({ g }: { g: Genre }) {
  const next = influencedBy(g.id);
  return (
    <div>
      <BackLink to="/metal/genres" label="장르 목록" />
      <PageHeader title={g.nameKo} desc={g.name} />
      <p className="max-w-3xl leading-7">{g.definition}</p>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div>
          <Section title="특징">
            <ul className="list-disc space-y-1 pl-5">
              {g.traits.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </Section>
          <Section title="리듬과 음계">
            <KV
              rows={[
                ['리듬', g.rhythm],
                ['음계', g.scales],
                ['연주 기법', <TechniqueLinks key="t" ids={g.techniques} />],
              ]}
            />
            <p className="faint mt-2 text-xs">음계와 기법은 이 장르에서 자주 쓰인다는 뜻이며, 이 장르에만 쓰이는 것은 아닙니다.</p>
          </Section>
          <Section title="다른 장르와의 차이">
            <p>{g.differences}</p>
          </Section>
          <More summary="배경과 전개">
            <p>{g.background}</p>
            <p className="mt-2">{g.development}</p>
          </More>
        </div>
        <aside className="text-sm">
          <KV
            rows={[
              ['시기', g.period],
              ['지역', g.region],
              ['영향을 준 장르', <GenreLinks key="i" ids={g.influences} />],
              ['이어진 장르', <GenreLinks key="n" ids={next.map((x) => x.id)} />],
            ]}
          />
          <h2 className="h2 mt-5 mb-1">대표 밴드</h2>
          <p>
            <ArtistLinks ids={g.artists} />
          </p>
          {g.otherBands.length ? <p className="muted mt-1">그 밖에 출처에서 언급된 밴드: {g.otherBands.join(', ')}</p> : null}
          <h2 className="h2 mt-5 mb-1">추천 앨범</h2>
          {g.albums.length ? (
            <ul className="space-y-1">
              {g.albums.map((a) => (
                <li key={a.title}>
                  {a.artist}, <i>{a.title}</i>
                  {a.year ? ` (${a.year})` : ''}
                </li>
              ))}
            </ul>
          ) : (
            <p className="faint">출처에서 대표작으로 언급된 앨범을 확인하지 못해 비워 두었습니다.</p>
          )}
          <p className="faint mt-2 text-xs">대표 밴드 페이지의 공식 스트리밍 링크로 들을 수 있습니다.</p>
        </aside>
      </div>
      <Sources items={g.sources} note="정의와 배경은 출처 도입부를 요약했고, 2026-12-17에 확인했습니다." />
    </div>
  );
}
