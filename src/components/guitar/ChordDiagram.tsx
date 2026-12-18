/**
 * 코드 다이어그램 (운지표)
 * frets: 낮은 줄(6번)부터 높은 줄 순서. -1 = 치지 않음(x), 0 = 개방(o)
 */
import { midiOf } from '@/engine/theory/notes';
import { TUNING_MAP } from '@/engine/theory/guitar';
import { audio } from '@/engine/audio/engine';

export interface ChordShape {
  name: string;
  frets: number[];
  fingers?: (number | null)[];
}

export const OPEN_CHORDS: ChordShape[] = [
  { name: 'C', frets: [-1, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] },
  { name: 'G', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3] },
  { name: 'D', frets: [-1, -1, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2] },
  { name: 'Em', frets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null] },
  { name: 'Am', frets: [-1, 0, 2, 2, 1, 0], fingers: [null, null, 2, 3, 1, null] },
  { name: 'E', frets: [0, 2, 2, 1, 0, 0], fingers: [null, 2, 3, 1, null, null] },
  { name: 'E5', frets: [0, 2, -1, -1, -1, -1], fingers: [null, 1, null, null, null, null] },
  { name: 'A5', frets: [-1, 0, 2, -1, -1, -1], fingers: [null, null, 1, null, null, null] },
];

export function shapeMidis(shape: ChordShape, tuningId = 'standard'): number[] {
  const t = TUNING_MAP[tuningId] ?? TUNING_MAP.standard;
  return shape.frets.flatMap((f, s) => (f < 0 ? [] : [midiOf(t.strings[s]) + f]));
}

export function ChordDiagram({ shape }: { shape: ChordShape }) {
  const W = 92;
  const H = 112;
  const left = 14;
  const top = 22;
  const sg = 13;
  const fg = 18;
  const maxFret = Math.max(4, ...shape.frets);
  const strum = () =>
    void audio.unlock().then((ok) => {
      if (!ok) return;
      shapeMidis(shape).forEach((m, i) => audio.play([m], { at: i * 0.03, duration: 1.6, instrument: 'guitar-acoustic' }));
    });
  return (
    <button type="button" onClick={strum} className="rounded border border-[var(--border)] p-1 text-center hover:border-[var(--border-strong)]" title="눌러서 듣기">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-label={`${shape.name} 코드 운지`}>
        <text x={W / 2} y={11} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--fg)">
          {shape.name}
        </text>
        <line x1={left} x2={left + sg * 5} y1={top} y2={top} stroke="var(--fg)" strokeWidth={3} />
        {Array.from({ length: maxFret }, (_, i) => (
          <line key={i} x1={left} x2={left + sg * 5} y1={top + (i + 1) * fg} y2={top + (i + 1) * fg} stroke="var(--border-strong)" />
        ))}
        {shape.frets.map((f, s) => {
          const x = left + s * sg;
          return (
            <g key={s}>
              <line x1={x} x2={x} y1={top} y2={top + maxFret * fg} stroke="var(--fg-faint)" />
              {f < 0 ? (
                <text x={x} y={top - 4} textAnchor="middle" fontSize={9} fill="var(--fg-muted)">
                  x
                </text>
              ) : f === 0 ? (
                <circle cx={x} cy={top - 7} r={3} fill="none" stroke="var(--fg-muted)" />
              ) : (
                <g>
                  <circle cx={x} cy={top + (f - 0.5) * fg} r={5.5} fill="var(--accent)" />
                  {shape.fingers?.[s] ? (
                    <text x={x} y={top + (f - 0.5) * fg + 3} textAnchor="middle" fontSize={8} fill="#fff">
                      {shape.fingers[s]}
                    </text>
                  ) : null}
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </button>
  );
}
