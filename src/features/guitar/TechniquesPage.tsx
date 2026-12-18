import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { TabView } from '@/components/guitar/TabView';
import { KV, More, Note, PageHeader, Section, Segmented, Tag, TagList, type TagTone } from '@/components/ui';
import { TECHNIQUES, TECHNIQUE_MAP } from '@/content/metal/techniques';
import type { Technique, TechniqueLevel } from '@/content/metal/types';
import { ArtistLinks, BackLink, GenreLinks, TechniqueLinks } from '@/features/metal/common';

const LEVEL_LABEL: Record<TechniqueLevel, string> = { basic: '기본', advanced: '고급' };
const LEVEL_TONE: Record<TechniqueLevel, TagTone> = { basic: 'sage', advanced: 'clay' };

export default function TechniquesPage() {
  const { techId } = useParams();
  const tech = techId ? TECHNIQUE_MAP[techId] : undefined;
  if (techId && !tech)
    return (
      <div>
        <PageHeader title="기법을 찾을 수 없습니다" />
        <BackLink to="/metal/techniques" label="연주 기법 목록" />
      </div>
    );
  return tech ? <TechniqueDetail t={tech} /> : <TechniqueList />;
}

function TechniqueList() {
  const [level, setLevel] = useState<TechniqueLevel | 'all'>('all');
  const levels: TechniqueLevel[] = ['basic', 'advanced'];
  return (
    <div>
      <PageHeader title="기타 연주 기법" desc="기법마다 직접 만든 연습 타브를 재생하고 지판에서 위치를 볼 수 있습니다." />
      <div className="mb-3">
        <Segmented
          label="난이도"
          value={level}
          onChange={setLevel}
          options={[
            { value: 'all', label: '전체' },
            { value: 'basic', label: '기본' },
            { value: 'advanced', label: '고급' },
          ]}
        />
      </div>
      {levels
        .filter((l) => level === 'all' || l === level)
        .map((l) => (
          <Section key={l} title={LEVEL_LABEL[l]}>
            <table className="table-ml w-full text-sm">
              <tbody>
                {TECHNIQUES.filter((t) => t.level === l).map((t) => (
                  <tr key={t.id}>
                    <td className="w-48 whitespace-nowrap">
                      <Link to={`/metal/techniques/${t.id}`} className="link font-medium">
                        {t.nameKo}
                      </Link>
                      <div className="faint text-xs">{t.name}</div>
                    </td>
                    <td className="muted">{t.definition}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>
        ))}
      <Note>
        모든 타브는 이 사이트에서 연습용으로 만든 짧은 패턴이며 실제 곡을 옮긴 것이 아닙니다. 장르와 연주자는 그 기법이 자주 쓰이거나 출처에서 언급된 예일 뿐, 그
        장르나 사람만의 기법이라는 뜻은 아닙니다.
      </Note>
    </div>
  );
}

function TechniqueDetail({ t }: { t: Technique }) {
  const idx = TECHNIQUES.findIndex((x) => x.id === t.id);
  const prev = TECHNIQUES[idx - 1];
  const next = TECHNIQUES[idx + 1];
  return (
    <div>
      <BackLink to="/metal/techniques" label="연주 기법 목록" />
      <h1 className="page-title">{t.nameKo}</h1>
      <div className="mt-2 mb-4">
        <TagList>
          <Tag tone="stone">{t.name}</Tag>
          <Tag tone={LEVEL_TONE[t.level]}>{LEVEL_LABEL[t.level]}</Tag>
        </TagList>
      </div>
      <p className="max-w-3xl leading-7">
        {t.definition} {t.purpose}
      </p>

      {t.tab ? (
        <Section title={`연습 패턴: ${t.tab.title}`}>
          <TabView phrase={t.tab} />
        </Section>
      ) : null}

      <div className="mt-2 grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div>
          <Section title="방법">
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {t.how.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ol>
          </Section>
          <More summary="소리, 흔한 실수, 단계별 연습">
            <p className="font-medium">소리</p>
            <p>{t.sound}</p>
            <p className="mt-2 font-medium">흔한 실수</p>
            <ul className="list-disc pl-5">
              {t.mistakes.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            <p className="mt-2 font-medium">단계별 연습</p>
            <ol className="list-decimal pl-5">
              {t.practice.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ol>
            <p className="faint mt-2 text-xs">
              <Link to="/lab/metronome" className="link">
                메트로놈
              </Link>
              을 켜고 느린 속도에서 시작하세요.
            </p>
          </More>
        </div>
        <aside className="text-sm">
          <KV
            rows={[
              ['자주 쓰는 장르', <GenreLinks key="g" ids={t.genres} />],
              ['연주자 예', <ArtistLinks key="a" ids={t.players} />],
              ['관련 기법', <TechniqueLinks key="r" ids={t.related ?? []} />],
            ]}
          />
          {t.players.length ? <p className="faint mt-2 text-xs">연주자는 위키백과 본문에서 이 기법을 쓴다고 언급된 경우만 연결했습니다.</p> : null}
        </aside>
      </div>

      <nav className="mt-8 flex justify-between border-t border-[var(--border)] pt-3 text-sm">
        {prev ? (
          <Link to={`/metal/techniques/${prev.id}`} className="link">
            ← {prev.nameKo}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={`/metal/techniques/${next.id}`} className="link">
            {next.nameKo} →
          </Link>
        ) : null}
      </nav>
    </div>
  );
}
