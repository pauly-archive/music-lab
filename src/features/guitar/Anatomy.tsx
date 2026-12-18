/**
 * 일렉트릭 기타 구조도 (직접 그린 단순화 그림. 특정 브랜드나 모델을 본뜨지 않았다)
 * 부품 이름을 누르면 그림에서 해당 부분이 강조된다.
 */
import { useState } from 'react';
import { cn } from '@/components/ui';

type Part = 'head' | 'pegs' | 'nut' | 'neck' | 'fretboard' | 'frets' | 'body' | 'pickups' | 'bridge' | 'volume' | 'tone' | 'selector' | 'jack';

const PARTS: { id: Part; name: string; en: string; desc: string }[] = [
  { id: 'head', name: '헤드', en: 'Headstock', desc: '넥 끝부분으로, 줄감개가 달려 있습니다.' },
  { id: 'pegs', name: '줄감개 (페그)', en: 'Tuning pegs', desc: '줄을 감아 장력을 바꾸고 음높이를 맞춥니다.' },
  { id: 'nut', name: '너트', en: 'Nut', desc: '헤드와 지판 사이에서 줄의 간격과 높이를 잡는 부품입니다. 개방현 길이의 시작점입니다.' },
  { id: 'neck', name: '넥', en: 'Neck', desc: '손으로 잡는 긴 부분입니다. 안에 휨을 조절하는 트러스 로드가 들어 있습니다.' },
  { id: 'fretboard', name: '지판', en: 'Fretboard', desc: '넥 앞면입니다. 손가락으로 줄을 눌러 음높이를 바꿉니다.' },
  { id: 'frets', name: '프렛', en: 'Frets', desc: '지판에 박힌 금속 막대입니다. 한 칸이 반음입니다.' },
  { id: 'body', name: '바디', en: 'Body', desc: '기타의 몸통입니다. 픽업, 브리지, 조절 장치가 달립니다.' },
  { id: 'pickups', name: '픽업', en: 'Pickups', desc: '줄의 진동을 전기 신호로 바꿉니다. 넥 쪽은 부드럽고 브리지 쪽은 밝습니다.' },
  { id: 'bridge', name: '브리지', en: 'Bridge', desc: '줄을 바디에 고정하고 줄 길이의 끝을 정합니다. 인토네이션과 줄 높이를 여기서 조절합니다.' },
  { id: 'volume', name: '볼륨', en: 'Volume', desc: '출력 크기를 조절합니다. 줄이면 왜곡도 함께 줄어드는 경우가 많습니다.' },
  { id: 'tone', name: '톤', en: 'Tone', desc: '고음을 깎아 소리를 어둡게 합니다.' },
  { id: 'selector', name: '셀렉터', en: 'Pickup selector', desc: '어떤 픽업을 쓸지 고르는 스위치입니다.' },
  { id: 'jack', name: '출력 잭', en: 'Output jack', desc: '케이블을 꽂아 앰프나 이펙트로 신호를 보냅니다.' },
];

const FRET_X = Array.from({ length: 21 }, (_, i) => 112 + 640 * (1 - Math.pow(2, -(i + 1) / 12)) * 0.78);

export function Anatomy() {
  const [sel, setSel] = useState<Part>('pickups');
  const hl = (p: Part) => (sel === p ? 'var(--accent)' : undefined);
  const part = PARTS.find((p) => p.id === sel)!;
  const strings = Array.from({ length: 6 }, (_, i) => 117 + i * 5.2);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_16rem]">
      <div>
        <svg viewBox="0 0 760 250" width="100%" role="img" aria-label={`기타 구조도, 선택: ${part.name}`} style={{ maxWidth: 760 }}>
          <g onClick={() => setSel('body')} style={{ cursor: 'pointer' }}>
            <path
              d="M 438 108 C 446 58 520 38 560 78 C 600 46 700 40 735 98 C 756 128 756 152 735 172 C 700 232 600 222 560 186 C 520 226 446 206 438 160 Z"
              fill="var(--bg-subtle)"
              stroke={hl('body') ?? 'var(--border-strong)'}
              strokeWidth={sel === 'body' ? 3 : 1.5}
            />
          </g>
          <g onClick={() => setSel('head')} style={{ cursor: 'pointer' }}>
            <path d="M 12 100 L 104 108 L 110 152 L 12 162 Q 4 131 12 100 Z" fill="var(--bg-subtle)" stroke={hl('head') ?? 'var(--border-strong)'} strokeWidth={sel === 'head' ? 3 : 1.5} />
          </g>
          <g onClick={() => setSel('pegs')} style={{ cursor: 'pointer' }}>
            {[30, 56, 82].map((x) => (
              <g key={x}>
                <circle cx={x} cy={96} r={6} fill={hl('pegs') ?? 'var(--fg-faint)'} />
                <circle cx={x} cy={166} r={6} fill={hl('pegs') ?? 'var(--fg-faint)'} />
              </g>
            ))}
          </g>
          <g onClick={() => setSel('neck')} style={{ cursor: 'pointer' }}>
            <rect x={110} y={110} width={340} height={40} fill="var(--bg-subtle)" stroke={hl('neck') ?? 'var(--border-strong)'} strokeWidth={sel === 'neck' ? 3 : 1} />
          </g>
          <g onClick={() => setSel('fretboard')} style={{ cursor: 'pointer' }}>
            <rect x={112} y={113} width={336} height={34} fill={sel === 'fretboard' ? 'var(--accent)' : 'var(--border)'} opacity={sel === 'fretboard' ? 0.35 : 1} />
          </g>
          <g onClick={() => setSel('frets')} style={{ cursor: 'pointer' }}>
            {FRET_X.map((x, i) => (
              <line key={i} x1={x} x2={x} y1={113} y2={147} stroke={hl('frets') ?? 'var(--fg-faint)'} strokeWidth={sel === 'frets' ? 2 : 1} />
            ))}
          </g>
          <g onClick={() => setSel('nut')} style={{ cursor: 'pointer' }}>
            <rect x={108} y={110} width={5} height={40} fill={hl('nut') ?? 'var(--fg-muted)'} />
          </g>
          <g onClick={() => setSel('pickups')} style={{ cursor: 'pointer' }}>
            {[560, 612].map((x) => (
              <rect key={x} x={x} y={108} width={22} height={44} rx={3} fill={hl('pickups') ?? 'var(--fg-muted)'} />
            ))}
          </g>
          <g onClick={() => setSel('bridge')} style={{ cursor: 'pointer' }}>
            <rect x={668} y={106} width={18} height={48} rx={2} fill={hl('bridge') ?? 'var(--fg-muted)'} />
          </g>
          {strings.map((y, i) => (
            <line key={i} x1={i < 3 ? 30 + i * 26 : 30 + (i - 3) * 26} x2={676} y1={y} y2={y} stroke="var(--fg-faint)" strokeWidth={0.6 + (5 - i) * 0.15} pointerEvents="none" />
          ))}
          <g onClick={() => setSel('volume')} style={{ cursor: 'pointer' }}>
            <circle cx={690} cy={190} r={9} fill={hl('volume') ?? 'var(--fg-muted)'} />
          </g>
          <g onClick={() => setSel('tone')} style={{ cursor: 'pointer' }}>
            <circle cx={716} cy={174} r={9} fill={hl('tone') ?? 'var(--fg-muted)'} />
          </g>
          <g onClick={() => setSel('selector')} style={{ cursor: 'pointer' }}>
            <rect x={640} y={70} width={8} height={20} rx={3} transform="rotate(30 644 80)" fill={hl('selector') ?? 'var(--fg-muted)'} />
          </g>
          <g onClick={() => setSel('jack')} style={{ cursor: 'pointer' }}>
            <circle cx={742} cy={150} r={7} fill="none" stroke={hl('jack') ?? 'var(--fg-muted)'} strokeWidth={3} />
          </g>
        </svg>
        <p className="faint text-xs">직접 그린 단순화 그림입니다. 실제 기타는 모델마다 모양과 부품 배치가 다릅니다.</p>
      </div>
      <div>
        <ul className="flex flex-wrap gap-1">
          {PARTS.map((p) => (
            <li key={p.id}>
              <button type="button" className={cn('chip')} aria-pressed={p.id === sel} onClick={() => setSel(p.id)}>
                {p.name}
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 text-sm">
          <p className="font-medium">
            {part.name} <span className="faint font-normal">{part.en}</span>
          </p>
          <p className="muted mt-1 leading-6">{part.desc}</p>
        </div>
      </div>
    </div>
  );
}
