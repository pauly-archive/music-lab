import { useState } from 'react';
import { Link } from 'react-router-dom';
import { More, Note, PageHeader, Section, Tabs } from '@/components/ui';
import { GEAR, SIGNATURE_EXAMPLE } from '@/content/metal/gear';
import { ARTIST_MAP } from '@/content/metal/artists';
import { Sources } from '@/features/metal/common';

export default function GearPage() {
  const [tab, setTab] = useState(GEAR[0].id);
  const group = GEAR.find((g) => g.id === tab) ?? GEAR[0];
  const vai = ARTIST_MAP[SIGNATURE_EXAMPLE.artist];
  return (
    <div>
      <PageHeader title="기타 장비" desc="기타, 픽업, 브리지, 앰프, 이펙트와 셋업 용어를 정리했습니다." />
      <Tabs value={tab} onChange={setTab} tabs={GEAR.map((g) => ({ value: g.id, label: g.title }))} />
      <p className="muted mb-3 text-sm">{group.intro}</p>
      <dl className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {group.items.map((it) => (
          <div key={it.id} className="grid gap-1 py-3 md:grid-cols-[14rem_1fr]">
            <dt>
              <span className="font-medium">{it.nameKo}</span>
              <span className="faint block text-xs">{it.name}</span>
            </dt>
            <dd className="text-sm leading-6">
              {it.summary}
              {it.details?.length ? (
                <ul className="muted mt-1 list-disc pl-5">
                  {it.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              ) : null}
              {it.usage ? <p className="muted mt-1">{it.usage}</p> : null}
              {it.sources?.length ? (
                <p className="faint mt-1 text-xs">
                  출처:{' '}
                  {it.sources.map((s, i) => (
                    <span key={s.url}>
                      {i ? ', ' : ''}
                      <a href={s.url} className="link" target="_blank" rel="noreferrer noopener">
                        {s.label}
                      </a>
                    </span>
                  ))}
                </p>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>

      <Section title="시그니처 모델 예: Steve Vai와 Ibanez">
        <p className="text-sm leading-6">
          <Link to={`/metal/artists/${vai.id}`} className="link">
            {vai.name}
          </Link>
          의 시그니처 기타는 Ibanez가 만듭니다. 아래 모델명은 제조사 공식 아티스트 페이지에 표시된 목록입니다.
        </p>
        <table className="table-ml mt-2 w-full text-sm">
          <thead>
            <tr>
              <th className="text-left">라인</th>
              <th className="text-left">공식 페이지의 모델명</th>
              <th className="hidden text-left md:table-cell">설명</th>
            </tr>
          </thead>
          <tbody>
            {SIGNATURE_EXAMPLE.lines.map((l) => (
              <tr key={l.line}>
                <td className="font-medium whitespace-nowrap">{l.line}</td>
                <td className="tabular-nums">{l.models.join(', ')}</td>
                <td className="muted hidden md:table-cell">{l.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-sm">
          <a href={SIGNATURE_EXAMPLE.page} className="link" target="_blank" rel="noreferrer noopener">
            Ibanez 공식 사이트에서 사진과 사양 보기
          </a>
        </p>
        <More summary="시그니처 모델을 볼 때 알아 둘 점">
          <ul className="list-disc space-y-1 pl-5">
            <li>같은 시그니처 이름 아래에도 고가 모델과 보급형 모델이 함께 있고, 생산 국가와 사양이 다를 수 있습니다.</li>
            <li>모델 목록은 시기와 국가별 공식 사이트에 따라 바뀝니다. 구매나 비교 전에는 제조사 페이지를 직접 확인하세요.</li>
            <li>제품 사진은 권리 관계를 확인하기 어려워 싣지 않고 공식 페이지로 연결했습니다.</li>
          </ul>
        </More>
        <Sources items={SIGNATURE_EXAMPLE.sources} note="2026-12-17에 확인했습니다." />
      </Section>

      <Note>
        장비 설명은 일반적인 경향입니다. 같은 종류라도 제품과 설정에 따라 소리가 크게 다르고, 특정 장르에 특정 장비가 정해져 있지는 않습니다.
      </Note>
    </div>
  );
}
