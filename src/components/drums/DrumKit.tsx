/**
 * 드럼 세트 그림
 *
 * 오른손잡이 드러머가 의자에 앉아 앞을 본 배치를 단순한 도형으로 그렸다. 그래서 하이햇이 왼쪽, 라이드와 플로어 탐이 오른쪽에 있다.
 * 영어 위키백과 Drum kit 문서는 하이햇이 오른손잡이 드러머의 왼쪽에, 라이드가 연주자의 오른쪽에 있다고 적는다.
 * 관객 쪽에서 본 그림으로 오해하지 않도록 아래에 드러머 의자와 왼쪽, 오른쪽 표시를 그린다. 부품을 누르면 onPick 으로 알려 준다.
 * hits 에 든 부품은 지금 치고 있는 부품이라 재생 색으로 칠한다. 리듬을 들으며 어느 부품을 치는지 한눈에 보게 하려는 것이다.
 * 실제 세트는 사람마다 배치와 탐 수가 다르다.
 */
import type { ReactNode } from 'react';
import type { DrumPart } from '@/content/rhythm-section';
import type { DrumPattern } from '@/engine/theory/riff';

type Id = DrumPart['id'];

import type { Limb, Strike } from '@/engine/theory/drumStrikes';
export type { Limb, Strike } from '@/engine/theory/drumStrikes';
export { stickingStrike } from '@/engine/theory/drumStrikes';

export const LIMB: Record<Limb, { name: string; color: string }> = {
  rh: { name: '오른손', color: 'var(--tag-sky-fg)' },
  lh: { name: '왼손', color: 'var(--tag-clay-fg)' },
  rf: { name: '오른발', color: 'var(--tag-sage-fg)' },
  lf: { name: '왼발', color: 'var(--tag-sand-fg)' },
};

/**
 * 리듬 표의 step 번째 칸을 칠 때 어느 손발로 어느 부품을 치는지.
 * 오른손은 하이햇, 왼손은 스네어, 오른발은 킥 페달을 맡는 오른손잡이 기본 자세다.
 * twoFeet 이면 더블 페달처럼 킥을 칠 때마다 오른발과 왼발을 번갈아 쓴다.
 */
export function grooveStrikes(p: DrumPattern, step: number | null, opt: { twoFeet?: boolean } = {}): Strike[] {
  if (step === null || step < 0) return [];
  const out: Strike[] = [];
  if (p.hat[step]) out.push({ id: 'hihat', limb: 'rh' });
  if (p.snare[step]) out.push({ id: 'snare', limb: 'lh' });
  if (p.kick[step]) {
    const nth = p.kick.slice(0, step).filter(Boolean).length;
    out.push({ id: 'kick-pedal', limb: opt.twoFeet && nth % 2 === 1 ? 'lf' : 'rf' });
  }
  return out;
}

/** 손발 색 설명 */
export function LimbLegend({ limbs = ['rh', 'lh', 'rf', 'lf'] }: { limbs?: Limb[] }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
      {limbs.map((l) => (
        <li key={l} className="inline-flex items-center gap-1">
          <span aria-hidden className="inline-block h-3 w-3 rounded-sm" style={{ background: LIMB[l].color }} />
          {LIMB[l].name}
        </li>
      ))}
    </ul>
  );
}

const NUM: Record<Id, number> = {
  crash: 1,
  hihat: 2,
  'hihat-pedal': 3,
  snare: 4,
  'tom-high': 5,
  'tom-mid': 6,
  kick: 7,
  'kick-pedal': 8,
  'tom-floor': 9,
  ride: 10,
};

export const DRUM_NUMBER = NUM;

/** 손발 표시를 띄울 자리 */
const NOTE_AT: Record<Id, [number, number]> = {
  snare: [175, 214],
  hihat: [92, 160],
  'hihat-pedal': [120, 334],
  'kick-pedal': [238, 338],
  kick: [300, 236],
  crash: [222, 46],
  ride: [470, 66],
  'tom-high': [263, 126],
  'tom-mid': [342, 120],
  'tom-floor': [470, 200],
};

interface Ctx {
  selected?: Id | null;
  onPick?: (id: Id) => void;
  names: Record<Id, string>;
  hits?: ReadonlySet<Id>;
  colors?: Partial<Record<Id, string>>;
}

function PartBox({ id, children, lx, ly, selected, onPick, names, hits, colors }: Ctx & { id: Id; children: ReactNode; lx: number; ly: number }) {
  const on = id === selected;
  const hit = (hits?.has(id) ?? false) || !!colors?.[id];
  const mark = colors?.[id] ?? (hit ? 'var(--playing)' : on ? 'var(--accent)' : null);
  const label = (
    <>
      {children}
      <circle cx={lx} cy={ly} r={11} fill={mark ?? 'var(--bg)'} stroke={mark ?? 'var(--fg-muted)'} strokeWidth={1.5} />
      <text x={lx} y={ly + 4} textAnchor="middle" fontSize={11} fontWeight={600} fill={mark ? 'var(--accent-fg)' : 'var(--fg)'}>
        {NUM[id]}
      </text>
    </>
  );
  if (!onPick) return <g aria-label={`${NUM[id]}번 ${names[id]}${hit ? ', 지금 치는 중' : ''}`}>{label}</g>;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${NUM[id]}번 ${names[id]}`}
      aria-pressed={on}
      onClick={() => onPick(id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPick(id);
        }
      }}
      className="cursor-pointer outline-none"
    >
      {label}
    </g>
  );
}

export function DrumKit({ selected = null, onPick, names, hits, strikes, label }: Ctx & { strikes?: Strike[]; label?: string }) {
  const colors: Partial<Record<Id, string>> = {};
  for (const st of strikes ?? []) {
    colors[st.id] = LIMB[st.limb].color;
    if (st.id === 'kick-pedal') colors.kick = LIMB[st.limb].color;
    if (st.id === 'hihat-pedal') colors.hihat ??= LIMB[st.limb].color;
  }
  const hitColor = (id: Id) => colors[id] ?? (hits?.has(id) ? 'var(--playing)' : null);
  const isHit = (id: Id) => hitColor(id) !== null;
  const stroke = (id: Id) => hitColor(id) ?? (id === selected ? 'var(--accent)' : 'var(--fg-muted)');
  const fill = (id: Id) => hitColor(id) ?? (id === selected ? 'var(--accent-soft)' : 'var(--bg-subtle)');
  const width = (id: Id) => (isHit(id) || id === selected ? 2.5 : 1.5);
  const paint = (id: Id) => ({ fill: fill(id), fillOpacity: isHit(id) ? 0.45 : 1, stroke: stroke(id), strokeWidth: width(id) });
  const stand = 'var(--border-strong)';

  const ctx = { selected, onPick, names, hits, colors };

  return (
    <svg viewBox="0 0 600 440" className="w-full" role="group" aria-label={label ?? '드럼 세트 그림'}>
      {/* 바닥 */}
      <line x1={20} x2={580} y1={372} y2={372} stroke="var(--border)" />

      {/* 드러머 의자와 방향 표시 */}
      <g aria-hidden>
        <line x1={300} x2={300} y1={414} y2={438} stroke={stand} strokeWidth={3} />
        <ellipse cx={300} cy={410} rx={46} ry={9} fill="var(--bg-subtle)" stroke="var(--fg-muted)" strokeWidth={1.5} />
        <text x={360} y={428} fontSize={13} fill="var(--fg-muted)">
          드러머 의자
        </text>
        <text x={24} y={428} fontSize={14} fontWeight={600} fill="var(--fg-muted)">
          ← 드러머의 왼쪽
        </text>
        <text x={576} y={404} textAnchor="end" fontSize={14} fontWeight={600} fill="var(--fg-muted)">
          드러머의 오른쪽 →
        </text>
      </g>

      {/* 1 크래시 심벌 */}
      <PartBox {...ctx} id="crash" lx={140} ly={40}>
        <line x1={222} x2={222} y1={78} y2={372} stroke={stand} strokeWidth={3} />
        <ellipse cx={222} cy={72} rx={78} ry={11} {...paint('crash')} />
        <ellipse cx={222} cy={70} rx={9} ry={4} fill={stroke('crash')} />
      </PartBox>

      {/* 10 라이드 심벌 */}
      <PartBox {...ctx} id="ride" lx={548} ly={62}>
        <line x1={470} x2={470} y1={102} y2={372} stroke={stand} strokeWidth={3} />
        <ellipse cx={470} cy={96} rx={92} ry={13} {...paint('ride')} />
        <ellipse cx={470} cy={93} rx={14} ry={6} fill={stroke('ride')} />
      </PartBox>

      {/* 2 하이햇과 3 하이햇 페달 */}
      <line x1={70} x2={70} y1={190} y2={352} stroke={stand} strokeWidth={3} />
      <PartBox {...ctx} id="hihat" lx={22} ly={160}>
        <ellipse cx={70} cy={182} rx={48} ry={7} {...paint('hihat')} />
        <ellipse cx={70} cy={192} rx={48} ry={7} {...paint('hihat')} />
      </PartBox>
      <PartBox {...ctx} id="hihat-pedal" lx={22} ly={350}>
        <polygon points="50,368 92,368 88,350 56,350" {...paint('hihat-pedal')} />
      </PartBox>

      {/* 7 베이스 드럼 */}
      <PartBox {...ctx} id="kick" lx={362} ly={250}>
        <circle cx={300} cy={282} r={86} {...paint('kick')} />
        <circle cx={300} cy={282} r={74} fill="none" stroke={stroke('kick')} strokeWidth={1} />
      </PartBox>

      {/* 8 킥 페달 */}
      <PartBox {...ctx} id="kick-pedal" lx={352} ly={384}>
        <line x1={300} x2={300} y1={318} y2={358} stroke={stroke('kick-pedal')} strokeWidth={3} />
        <circle cx={300} cy={318} r={7} {...paint('kick-pedal')} />
        <polygon points="280,372 320,372 316,356 284,356" {...paint('kick-pedal')} />
      </PartBox>

      {/* 5 하이 탐, 6 미드 탐 */}
      <PartBox {...ctx} id="tom-high" lx={232} ly={138}>
        <rect x={232} y={150} width={62} height={48} {...paint('tom-high')} />
        <ellipse cx={263} cy={150} rx={31} ry={7} {...paint('tom-high')} />
      </PartBox>
      <PartBox {...ctx} id="tom-mid" lx={378} ly={138}>
        <rect x={306} y={146} width={72} height={54} {...paint('tom-mid')} />
        <ellipse cx={342} cy={146} rx={36} ry={8} {...paint('tom-mid')} />
      </PartBox>

      {/* 4 스네어 드럼 */}
      <PartBox {...ctx} id="snare" lx={124} ly={222}>
        <line x1={175} x2={175} y1={268} y2={372} stroke={stand} strokeWidth={3} />
        <line x1={150} x2={200} y1={372} y2={372} stroke={stand} strokeWidth={3} />
        <rect x={137} y={238} width={76} height={28} {...paint('snare')} />
        <ellipse cx={175} cy={238} rx={38} ry={8} {...paint('snare')} />
      </PartBox>

      {/* 9 플로어 탐 */}
      <PartBox {...ctx} id="tom-floor" lx={548} ly={226}>
        <line x1={430} x2={422} y1={318} y2={372} stroke={stand} strokeWidth={3} />
        <line x1={510} x2={518} y1={318} y2={372} stroke={stand} strokeWidth={3} />
        <rect x={420} y={222} width={100} height={96} {...paint('tom-floor')} />
        <ellipse cx={470} cy={222} rx={50} ry={10} {...paint('tom-floor')} />
      </PartBox>
      {(strikes ?? []).map((st) => {
        const [x, y] = NOTE_AT[st.id];
        const text = st.accent ? `${LIMB[st.limb].name} 세게` : LIMB[st.limb].name;
        const w = st.accent ? 124 : 84;
        return (
          <g key={st.id}>
            <rect x={x - w / 2} y={y - 24} width={w} height={32} rx={16} fill={LIMB[st.limb].color} stroke="var(--bg)" strokeWidth={2} />
            <text x={x} y={y - 2} textAnchor="middle" fontSize={18} fontWeight={700} fill="var(--bg)">
              {text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
