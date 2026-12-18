import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { KV, More, Note, PageHeader, Section, Segmented } from '@/components/ui';
import { ARTISTS, ARTIST_KIND_LABEL, ARTIST_MAP, listenLinks } from '@/content/metal/artists';
import { GENRES } from '@/content/metal/genres';
import type { Artist, ArtistKind } from '@/content/metal/types';
import { ArtistLinks, BackLink, GenreLinks, Sources, TechniqueLinks } from './common';

const KINDS: ArtistKind[] = ['band', 'guitarist', 'indie'];

export default function ArtistsPage() {
  const { artistId } = useParams();
  const artist = artistId ? ARTIST_MAP[artistId] : undefined;
  if (artistId && !artist)
    return (
      <div>
        <PageHeader title="아티스트를 찾을 수 없습니다" />
        <BackLink to="/metal/artists" label="아티스트 목록" />
      </div>
    );
  return artist ? <ArtistDetail a={artist} /> : <ArtistList />;
}

function ArtistList() {
  const [kind, setKind] = useState<ArtistKind | 'all'>('all');
  const [genre, setGenre] = useState('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'year' | 'name'>('year');
  const query = q.trim().toLowerCase();
  const list = ARTISTS.filter(
    (a) =>
      (kind === 'all' || a.kind === kind) &&
      (!genre || a.genres.includes(genre)) &&
      (!query || a.name.toLowerCase().includes(query) || a.nameKo.includes(query)),
  ).sort((x, y) => (sort === 'year' ? x.start - y.start : x.name.localeCompare(y.name)));
  const usedGenres = GENRES.filter((g) => ARTISTS.some((a) => a.genres.includes(g.id)));

  return (
    <div>
      <PageHeader title="밴드와 아티스트" desc="결성 연도, 국가, 장르, 대표작을 확인된 출처와 함께 정리했습니다." />
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <Segmented
          label="분류"
          value={kind}
          onChange={setKind}
          options={[{ value: 'all', label: '전체' }, ...KINDS.map((k) => ({ value: k, label: ARTIST_KIND_LABEL[k] }))]}
        />
        <select className="select" value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="장르">
          <option value="">모든 장르</option>
          {usedGenres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.nameKo}
            </option>
          ))}
        </select>
        <input className="input w-40" placeholder="이름 검색" value={q} onChange={(e) => setQ(e.target.value)} aria-label="이름 검색" />
        <Segmented
          size="sm"
          label="정렬"
          value={sort}
          onChange={setSort}
          options={[
            { value: 'year', label: '연도순' },
            { value: 'name', label: '이름순' },
          ]}
        />
      </div>
      {KINDS.filter((k) => kind === 'all' || k === kind).map((k) => {
        const rows = list.filter((a) => a.kind === k);
        if (!rows.length) return null;
        return (
          <Section key={k} title={ARTIST_KIND_LABEL[k]}>
            <table className="table-ml w-full text-sm">
              <thead>
                <tr>
                  <th className="text-left">이름</th>
                  <th className="text-left">국가</th>
                  <th className="text-left">{k === 'guitarist' ? '출생' : '결성'}</th>
                  <th className="hidden text-left md:table-cell">장르</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <Link to={`/metal/artists/${a.id}`} className="link font-medium">
                        {a.name}
                      </Link>
                      <span className="faint ml-2 text-xs">{a.nameKo}</span>
                    </td>
                    <td className="muted">{a.country}</td>
                    <td className="muted">{a.start}</td>
                    <td className="muted hidden md:table-cell">
                      <GenreLinks ids={a.genres.slice(0, 2)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>
        );
      })}
      {!list.length ? <p className="muted">조건에 맞는 아티스트가 없습니다.</p> : null}
      <Note>
        사실 정보는 Wikidata, 위키백과, 공식 사이트에서 확인한 것만 적었습니다. 확인하지 못한 항목은 비워 두었습니다. 음원, 가사, 악보는 싣지 않고 공식
        스트리밍 서비스로 연결합니다.
      </Note>
    </div>
  );
}

function ArtistDetail({ a }: { a: Artist }) {
  return (
    <div>
      <BackLink to="/metal/artists" label="아티스트 목록" />
      <PageHeader title={a.name} desc={`${a.nameKo}, ${ARTIST_KIND_LABEL[a.kind]}`} />
      <p className="max-w-3xl leading-7">{a.summary}</p>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div>
          <Section title="특징">
            <ul className="list-disc space-y-1 pl-5">
              {a.traits.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </Section>
          {a.members?.length ? (
            <Section title="멤버">
              <table className="table-ml w-full text-sm">
                <tbody>
                  {a.members.map((m) => (
                    <tr key={m.name}>
                      <td className="font-medium whitespace-nowrap">{m.name}</td>
                      <td className="muted">{m.role}</td>
                      <td className="faint text-xs">{m.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {a.membersNote ? <p className="faint mt-1 text-xs">{a.membersNote}</p> : null}
            </Section>
          ) : a.membersNote ? (
            <Section title="멤버">
              <p className="muted text-sm">{a.membersNote}</p>
            </Section>
          ) : null}
          <Section title="대표 앨범">
            <ul className="space-y-0.5 text-sm">
              {a.albums.map((al) => (
                <li key={al.title}>
                  <span className="faint mr-2 tabular-nums">{al.year}</span>
                  {al.title}
                </li>
              ))}
            </ul>
            <p className="faint mt-1 text-xs">전체 음반 목록이 아니라 일부입니다.</p>
          </Section>
          <Section title="대표곡">
            {a.songs?.length ? (
              <p className="text-sm">{a.songs.join(', ')}</p>
            ) : (
              <p className="faint text-sm">대표곡으로 확인된 자료가 부족해 비워 두었습니다.</p>
            )}
          </Section>
          {a.influence ? (
            <Section title="영향">
              <p className="text-sm leading-6">{a.influence}</p>
            </Section>
          ) : null}
        </div>
        <aside className="text-sm">
          <KV
            rows={[
              ['국가', a.country],
              ...(a.origin ? [['지역', a.origin] as [string, string]] : []),
              [a.kind === 'guitarist' ? '출생' : '결성', a.startLabel],
              ...(a.end ? [['활동 종료', a.end] as [string, string]] : []),
              ['장르', <GenreLinks key="g" ids={a.genres} />],
              ['연주 기법', <TechniqueLinks key="t" ids={a.techniques ?? []} />],
              ['관련 아티스트', <ArtistLinks key="r" ids={a.related ?? []} />],
            ]}
          />
          <h2 className="h2 mt-5 mb-1">공식 사이트</h2>
          {a.site ? (
            <a href={a.site} target="_blank" rel="noreferrer noopener" className="link break-all">
              {a.site.replace(/^https?:\/\//, '')}
            </a>
          ) : (
            <p className="faint">확인된 공식 사이트 없음</p>
          )}
          {a.siteNote ? <p className="faint mt-1 text-xs">{a.siteNote}</p> : null}
          <h2 className="h2 mt-5 mb-1">듣기</h2>
          <p className="flex flex-wrap gap-x-3">
            {listenLinks(a).map((l) => (
              <a key={l.label} href={l.url} target="_blank" rel="noreferrer noopener" className="link">
                {l.label}
              </a>
            ))}
          </p>
          <p className="faint mt-1 text-xs">각 서비스의 검색 결과로 연결됩니다.</p>
        </aside>
      </div>
      {a.techniques?.length ? (
        <More summary="연주 기법 연결에 대해">
          <p>연주 기법은 출처 본문에서 이 아티스트(또는 소속 기타리스트)의 연주 방식으로 언급된 것만 연결했습니다. 연습 타브는 실제 곡이 아닌 직접 만든 패턴입니다.</p>
        </More>
      ) : null}
      <Sources items={a.sources} note="2026-12-17에 확인했습니다. 멤버와 활동 정보는 바뀔 수 있으니 공식 사이트를 함께 확인하세요." />
    </div>
  );
}
