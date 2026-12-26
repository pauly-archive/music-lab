/**
 * 연습 기록 화면의 작은 차트
 *
 * 막대는 강조색 하나로 그리고 24px 보다 굵게 그리지 않습니다. 끝은 4px 둥글게, 바닥은 반듯하게 두고 막대 사이는 2px 띄웁니다.
 * 마우스를 올리거나 화살표 키로 막대를 옮기면 값이 보이고 화면 읽기 프로그램에도 읽힙니다. 모든 값은 표로 보기에도 있습니다.
 */
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/components/ui';

export function StatTile({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="panel p-3">
      <p className="muted text-xs">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {sub ? <p className="muted mt-1 text-xs">{sub}</p> : null}
    </div>
  );
}

/** 가장 큰 값보다 크거나 같은 깔끔한 눈금 끝값 */
export function niceMax(max: number): number {
  if (!(max > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(max));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= max) return m * p;
  return 10 * p;
}

export interface ColumnItem {
  key: string;
  /** 툴팁과 표에 쓰는 이름 */
  label: string;
  /** 가로축 아래에 쓰는 짧은 이름 */
  short: string;
  value: number;
  /** 툴팁에서 값 아래에 덧붙이는 설명 */
  detail?: string;
  /** 표로 보기의 칸. 첫 칸은 줄 이름입니다 */
  cells: ReactNode[];
}

/** 화살표 키로 고른 항목을 옮깁니다. 바뀌지 않으면 undefined */
function step(key: string, active: number | null, n: number): number | null | undefined {
  if (!n) return undefined;
  if (key === 'ArrowRight') return active === null ? 0 : Math.min(n - 1, active + 1);
  if (key === 'ArrowLeft') return active === null ? n - 1 : Math.max(0, active - 1);
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  if (key === 'Escape') return null;
  return undefined;
}

function TableView({ columns, rows, caption }: { columns: string[]; rows: { key: string; cells: ReactNode[] }[]; caption: string }) {
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-sm">표로 보기</summary>
      <table className="table-ml mt-2">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={c} scope="col" className={i ? 'text-right' : undefined}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              {r.cells.map((c, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="border-[var(--border)] font-normal text-[var(--fg)]">
                    {c}
                  </th>
                ) : (
                  <td key={i} className="text-right tabular-nums">
                    {c}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

const shift = (i: number, n: number) => (i < n * 0.2 ? '0%' : i > n * 0.8 ? '-100%' : '-50%');

export function ColumnChart({
  label,
  items,
  format,
  tick,
  columns,
  height = 160,
}: {
  label: string;
  items: ColumnItem[];
  /** 툴팁과 읽어 주는 값 */
  format: (v: number) => string;
  /** 세로축 눈금 */
  tick: (v: number) => string;
  columns: string[];
  height?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const n = items.length;
  const top = niceMax(Math.max(0, ...items.map((i) => i.value)));
  const ticks = [0, top / 2, top];
  const cur = active !== null && active < n ? items[active] : null;
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = step(e.key, active, n);
    if (next === undefined) return;
    e.preventDefault();
    setActive(next);
  };
  return (
    <figure className="m-0">
      <div className="flex gap-2">
        <div aria-hidden className="muted relative w-12 shrink-0 text-right text-xs tabular-nums" style={{ height }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 translate-y-1/2 whitespace-nowrap" style={{ bottom: `${(t / top) * 100}%` }}>
              {tick(t)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div
            role="group"
            tabIndex={0}
            aria-label={`${label}. 왼쪽과 오른쪽 화살표 키로 막대를 옮기며 값을 읽습니다.`}
            className="relative"
            style={{ height }}
            onKeyDown={onKey}
            onBlur={() => setActive(null)}
            onPointerLeave={() => setActive(null)}
          >
            {ticks.map((t) => (
              <div key={t} aria-hidden className={cn('absolute inset-x-0 h-px', t === 0 ? 'bg-[var(--border-strong)]' : 'bg-[var(--border)]')} style={{ bottom: `${(t / top) * 100}%` }} />
            ))}
            <div aria-hidden className="absolute inset-0 flex items-end gap-[2px]">
              {items.map((it, i) => (
                <div key={it.key} className="flex h-full min-w-0 flex-1 items-end justify-center" onPointerEnter={() => setActive(i)}>
                  <div
                    className={cn('w-full max-w-6 rounded-t-[4px] bg-[var(--accent)]', cur && active !== i && 'opacity-40')}
                    style={{ height: it.value > 0 ? `max(2px, ${(it.value / top) * 100}%)` : 0 }}
                  />
                </div>
              ))}
            </div>
            {cur && active !== null ? (
              <div
                aria-hidden
                className="pointer-events-none absolute z-10 min-w-max rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs"
                style={{ left: `${((active + 0.5) / n) * 100}%`, bottom: `calc(${Math.min(100, (cur.value / top) * 100)}% + 6px)`, transform: `translateX(${shift(active, n)})` }}
              >
                <p className="text-sm font-semibold text-[var(--fg)]">{format(cur.value)}</p>
                <p className="muted">{cur.label}</p>
                {cur.detail ? <p className="muted">{cur.detail}</p> : null}
              </div>
            ) : null}
          </div>
          <div aria-hidden className="muted mt-1 flex justify-between text-xs">
            <span>{items[0]?.short}</span>
            <span>{n > 2 ? items[Math.floor((n - 1) / 2)]?.short : null}</span>
            <span>{n > 1 ? items[n - 1]?.short : null}</span>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {cur ? `${cur.label} ${format(cur.value)}${cur.detail ? `, ${cur.detail}` : ''}` : ''}
      </p>
      <TableView columns={columns} rows={items} caption={label} />
    </figure>
  );
}
