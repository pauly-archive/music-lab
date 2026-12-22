/**
 * 곡 반주 드럼을 구간마다 표로 보여 준다.
 * 소리를 만드는 grooveDrumBar 와 같은 함수로 그리므로 들리는 것과 표가 어긋나지 않는다.
 * 줄은 부품, 칸은 리듬에 맞춘 박의 세분이고, 칸 색은 그 칸을 치는 손발이다.
 */
import { cn } from '@/components/ui';
import { LIMB, LimbLegend, type Limb } from '@/components/drums/DrumKit';
import { drumBarKind, meterSub, chordBeats, type DrumBarKind, type DrumHit, type Meter, type SongDrumPart } from '@/engine/theory/song';

import { grooveDrumBar, patternFor, type GrooveName } from '@/engine/theory/songGroove';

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

function BarGrid({ meter, groove, kind, bar, active }: { meter: Meter; groove: GrooveName; kind: DrumBarKind; bar: number; active: boolean }) {
  const hits = grooveDrumBar(meter, groove, kind, bar);
  const toms = hits.filter((h) => h.part.startsWith('tom'));
  const sub = meterSub(meter);
  const division = meter === '6/8' ? 3 : groove === 'jazz' ? 6 : 4;
  const labels = Array.from({length:chordBeats(meter)*division}, (_,i)=>meter === '6/8' ? String(i+1) : i%division===0 ? String(i/division+1) : '');
  const rows = ROWS.filter((r) => hits.some((h) => h.part === r.part));
  return (
    <div className={cn('rounded-md border p-2', active ? 'border-[var(--accent)]' : 'border-[var(--border)]')}>
      <p className="mb-1 text-xs font-medium">
        {kind === 'normal' ? (bar % 2 === 0 ? '기본 마디' : '변화 마디') : KIND_NAME[kind]}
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
                const inCell = hits.filter((h) => h.part === r.part && Math.round(h.pos / sub * division) === pos);
                return (
                  <td key={pos} className="h-5 p-0">
                    <div className="flex h-5 gap-px">
                      {inCell.length ? (
                        inCell.map((h, k) => (
                          <span
                            key={k}
                            className="h-full flex-1 rounded-sm"
                            title={`${r.name}: ${(1 + h.pos / sub).toFixed(2)}박`}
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
export function SongDrumBars({ meter, groove, bars, activeBar }: { meter: Meter; groove: GrooveName; bars: number; activeBar: number | null }) {
  const pattern = patternFor(groove, meter);
  const kindFor = (b: number) => pattern.fill ? drumBarKind(b, bars) : 'normal' as const;
  const keyFor = (b: number) => { const k = kindFor(b); return k === 'normal' ? k + b % 2 : k; };
  const shown = [...new Map(Array.from({ length: Math.max(1, bars) }, (_, b) => [keyFor(b), b] as const)).entries()];
  const activeKind = activeBar === null ? null : keyFor(activeBar);
  return (
    <div className="mt-3 overflow-x-auto">
      <p className="mb-1 text-xs">드럼: {pattern.label}{pattern.fill && bars >= 4 ? ', 마지막 마디에 필인을 칩니다.' : ''}</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(([k,bar]) => (
          <BarGrid key={k} meter={meter} groove={groove} kind={kindFor(bar)} bar={bar} active={activeKind === k} />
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
