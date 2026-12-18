/**
 * 드럼 세트 그림
 *
 * 오른손잡이 드러머가 의자에 앉아 앞을 본 배치를 단순한 도형으로 그렸다. 부품을 누르면 onPick 으로 알려 준다.
 * hits 에 든 부품은 지금 치고 있는 부품이라 재생 색으로 칠한다. 리듬을 들으며 어느 부품을 치는지 한눈에 보게 하려는 것이다.
 * 실제 세트는 사람마다 배치와 탐 수가 다르다.
 */
import type { ReactNode } from 'react';
import type { DrumPart } from '@/content/rhythm-section';

type Id = DrumPart['id'];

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

/** 손 표시를 띄울 자리 */
const NOTE_AT: Partial<Record<Id, [number, number]>> = { snare: [175, 214] };

interface Ctx {
  selected?: Id | null;
  onPick?: (id: Id) => void;
  names: Record<Id, string>;
  hits?: ReadonlySet<Id>;
}

function PartBox({ id, children, lx, ly, selected, onPick, names, hits }: Ctx & { id: Id; children: ReactNode; lx: number; ly: number }) {
  const on = id === selected;
  const hit = hits?.has(id) ?? false;
  const mark = hit ? 'var(--playing)' : on ? 'var(--accent)' : null;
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

export function DrumKit({ selected = null, onPick, names, hits, note, label }: Ctx & { note?: { id: Id; text: string } | null; label?: string }) {
  const isHit = (id: Id) => hits?.has(id) ?? false;
  const stroke = (id: Id) => (isHit(id) ? 'var(--playing)' : id === selected ? 'var(--accent)' : 'var(--fg-muted)');
  const fill = (id: Id) => (isHit(id) ? 'var(--playing)' : id === selected ? 'var(--accent-soft)' : 'var(--bg-subtle)');
  const width = (id: Id) => (isHit(id) || id === selected ? 2.5 : 1.5);
  const paint = (id: Id) => ({ fill: fill(id), fillOpacity: isHit(id) ? 0.55 : 1, stroke: stroke(id), strokeWidth: width(id) });
  const stand = 'var(--border-strong)';

  const ctx = { selected, onPick, names, hits };
  const noteAt = note ? NOTE_AT[note.id] : undefined;

  return (
    <svg viewBox="0 0 600 400" className="w-full" role="group" aria-label={label ?? '드럼 세트 그림'}>
      {/* 바닥 */}
      <line x1={20} x2={580} y1={372} y2={372} stroke="var(--border)" />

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
      {noteAt && note ? (
        <g aria-live="polite">
          <rect x={noteAt[0] - 34} y={noteAt[1] - 16} width={68} height={24} rx={12} fill="var(--playing)" />
          <text x={noteAt[0]} y={noteAt[1]} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--accent-fg)">
            {note.text}
          </text>
        </g>
      ) : null}
    </svg>
  );
}
