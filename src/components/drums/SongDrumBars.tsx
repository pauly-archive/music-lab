/**
 * 곡 반주 드럼을 구간마다 표로 보여 준다.
 * 소리를 만드는 drumBar 와 같은 함수로 그리므로 들리는 것과 표가 어긋나지 않는다.
 * 줄은 부품, 칸은 8분음표 한 칸이고, 칸 색은 그 칸을 치는 손발이다.
 */
import { cn } from '@/components/ui';
import { LIMB, LimbLegend, type Limb } from '@/components/drums/DrumKit';
import { drumBar, drumBarKind, type DrumBarKind, type DrumFeel, type DrumHit, type Meter, type SongDrumPart } from '@/engine/theory/song';

const ROWS: { part: SongDrumPart; name: string }[] = [
  { part: 'crash', name: '크래시' },
  { part: 'hat', name: '하이햇' },
  { part: 'tom-high', name: '하이 탐' },
  { part: 'tom-mid', name: '미드 탐' },
  { part: 'snare', name: '스네어' },
  { part: 'tom-floor', name: '플로어 탐' },
  { part: 'kick', name: '킥' },
];

/** 오른손잡이 기본 자세. 필인의 탐은 오른손부터 번갈아 친다 */
function limbOf(h: DrumHit, fill: DrumHit[]): Limb {
  if (h.part === 'kick') return 'rf';
  if (h.part === 'snare') return 'lh';
  if (h.part.startsWith('tom')) return fill.indexOf(h) % 2 === 0 ? 'rh' : 'lh';
  return 'rh';
}

const KIND_NAME: Record<DrumBarKind, string> = { first: '첫 마디', normal: '보통 마디', fill: '마지막 마디' };

function countLabels(meter: Meter): string[] {
  return meter === '6/8' ? ['1', '2', '3', '4', '5', '6'] : ['1', '&', '2', '&', '3', '&', '4', '&'];
}

function BarGrid({ meter, feel, kind, active }: { meter: Meter; feel: DrumFeel; kind: DrumBarKind; active: boolean }) {
  const hits = drumBar(meter, feel, kind);
  const toms = hits.filter((h) => h.part.startsWith('tom'));
  const labels = countLabels(meter);
  const rows = ROWS.filter((r) => hits.some((h) => h.part === r.part));
  return (
    <div className={cn('rounded-md border p-2', active ? 'border-[var(--accent)]' : 'border-[var(--border)]')}>
      <p className="mb-1 text-xs font-medium">
        {KIND_NAME[kind]}
        {active ? <span className="faint"> 지금 치는 중</span> : null}
      </p>
      <table className="w-full table-fixed border-separate border-spacing-0.5 text-xs">
        <thead>
          <tr>
            <th className="w-16" />
            {labels.map((l, i) => (
              <th key={i} className="faint font-normal">
                {l}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.part}>
              <th className="pr-1 text-left font-normal whitespace-nowrap">{r.name}</th>
              {labels.map((_, pos) => {
                const inCell = hits.filter((h) => h.part === r.part && Math.floor(h.pos) === pos);
                return (
                  <td key={pos} className="h-5 p-0">
                    <div className="flex h-5 gap-px">
                      {inCell.length ? (
                        inCell.map((h, k) => (
                          <span
                            key={k}
                            className="h-full flex-1 rounded-sm"
                            style={{ background: LIMB[limbOf(h, toms)].color, opacity: h.velocity < 0.5 ? 0.55 : 1 }}
                          />
                        ))
                      ) : (
                        <span className="h-full flex-1 rounded-sm border border-[var(--border)]" />
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 구간 하나의 드럼. bars 는 구간 마디 수, activeBar 는 재생 중인 마디(없으면 null) */
export function SongDrumBars({ meter, feel, bars, activeBar }: { meter: Meter; feel: DrumFeel; bars: number; activeBar: number | null }) {
  const kinds = [...new Set(Array.from({ length: Math.max(1, bars) }, (_, b) => drumBarKind(b, bars)))];
  // 크래시가 없으면 첫 마디와 보통 마디가 같으므로 하나만 보인다
  const shown = feel === 'full' ? kinds : kinds.map((k) => (k === 'first' ? 'normal' : k)).filter((k, i, a) => a.indexOf(k) === i);
  const activeKind = activeBar === null ? null : drumBarKind(activeBar, bars);
  const isActive = (k: DrumBarKind) => activeKind !== null && (activeKind === k || (feel !== 'full' && activeKind === 'first' && k === 'normal'));
  const order = shown.includes('fill') ? `마지막 ${bars}번째 마디는 끝 박을 탐으로 채우고, 나머지 마디는 ` : '모든 마디를 ';
  return (
    <div className="mt-3">
      <p className="mb-1 text-xs">
        드럼: {feel === 'full' ? '첫 박에 크래시를 치고 ' : ''}
        {order}
        {feel === 'full' ? '킥을 하나 더 넣은 8비트로 칩니다.' : '기본 8비트로 칩니다.'}
      </p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((k) => (
          <BarGrid key={k} meter={meter} feel={feel} kind={k} active={isActive(k)} />
        ))}
      </div>
    </div>
  );
}

export function SongDrumLegend() {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
      <span>드럼 표의 색은 그 칸을 치는 손발이고, 흐린 칸은 약하게 칩니다.</span>
      <LimbLegend limbs={['rh', 'lh', 'rf']} />
    </div>
  );
}
