/**
 * 가상 피아노 (SVG)
 * - 마우스, 터치(멀티터치), 펜 입력을 Pointer Events 로 처리
 * - 누른 채로 옆 건반으로 미끄러지면 글리산도처럼 음이 바뀐다
 * - marks: 학습용 표시 (근음, 3도 등 역할 색과 라벨)
 * - 재생 중인 음은 오디오 엔진에서 받아 건반 면을 강조한다
 */
import { useMemo, useRef } from 'react';
import { audio } from '@/engine/audio/engine';
import { useActiveNotes } from '@/hooks/useAudio';
import { isBlackMidi, midiToName, noteLabel, type LabelMode } from '@/engine/theory/notes';

export type MarkRole = 'root' | 'third' | 'fifth' | 'seventh' | 'tension' | 'other' | 'bass' | 'added' | 'selected';

export interface KeyMark {
  role: MarkRole;
  label?: string;
}

interface PianoProps {
  from: number;
  to: number;
  marks?: Map<number, KeyMark>;
  /** 옥타브와 무관하게 표시 (음계 표시용). key = chroma 0~11 */
  pcMarks?: Map<number, KeyMark>;
  labels?: LabelMode;
  keyHints?: Map<number, string>;
  /** false 면 소리를 내지 않는다 */
  playable?: boolean;
  onKeyDown?: (midi: number) => void;
  onKeyUp?: (midi: number) => void;
  height?: number;
  minWhiteWidth?: number;
  ariaLabel?: string;
}

const W = 24;
const BW = 14;

const ROLE_CLASS: Record<MarkRole, string> = {
  root: 'role-root',
  third: 'role-third',
  fifth: 'role-fifth',
  seventh: 'role-seventh',
  tension: 'role-tension',
  other: 'role-other',
  bass: 'role-other',
  added: 'role-added',
  selected: 'role-other',
};

export function Piano({
  from,
  to,
  marks,
  pcMarks,
  labels = 'none',
  keyHints,
  playable = true,
  onKeyDown,
  onKeyUp,
  height = 120,
  minWhiteWidth = 12,
  ariaLabel = '피아노 건반',
}: PianoProps) {
  const active = useActiveNotes();
  const pointers = useRef(new Map<number, number>());
  const svgRef = useRef<SVGSVGElement>(null);

  const { whites, blacks, width } = useMemo(() => {
    const whites: { midi: number; x: number }[] = [];
    const blacks: { midi: number; x: number }[] = [];
    let x = 0;
    for (let m = from; m <= to; m++) {
      if (isBlackMidi(m)) blacks.push({ midi: m, x: x - BW / 2 });
      else {
        whites.push({ midi: m, x });
        x += W;
      }
    }
    return { whites, blacks, width: x };
  }, [from, to]);

  const H = height;
  const BH = H * 0.62;

  const press = (pointerId: number, midi: number) => {
    const prev = pointers.current.get(pointerId);
    if (prev === midi) return;
    if (prev !== undefined) release(pointerId);
    pointers.current.set(pointerId, midi);
    if (playable) audio.noteOn(`ptr-${pointerId}`, midi);
    onKeyDown?.(midi);
  };

  const release = (pointerId: number) => {
    const prev = pointers.current.get(pointerId);
    if (prev === undefined) return;
    pointers.current.delete(pointerId);
    if (playable) audio.noteOff(`ptr-${pointerId}`);
    onKeyUp?.(prev);
  };

  const midiAt = (clientX: number, clientY: number): number | null => {
    const el = document.elementFromPoint(clientX, clientY) as Element | null;
    const key = el?.closest('[data-midi]');
    if (!key || !svgRef.current?.contains(key)) return null;
    return Number(key.getAttribute('data-midi'));
  };

  const markFor = (midi: number): KeyMark | undefined => marks?.get(midi) ?? pcMarks?.get(((midi % 12) + 12) % 12);

  const renderMark = (midi: number, cx: number, cy: number, r: number) => {
    const mk = markFor(midi);
    if (!mk) return null;
    return (
      <g className={ROLE_CLASS[mk.role]} pointerEvents="none">
        <circle cx={cx} cy={cy} r={r} fill="var(--role)" stroke={mk.role === 'bass' ? 'var(--fg)' : 'none'} strokeWidth={1.5} />
        {mk.label ? (
          <text x={cx} y={cy + 3.5} textAnchor="middle" fontSize={mk.label.length > 2 ? 8 : 10} fontWeight={600} fill="#fff">
            {mk.label}
          </text>
        ) : null}
      </g>
    );
  };

  return (
    <div className="overflow-x-auto overscroll-x-contain" style={{ touchAction: 'pan-x' }}>
      <svg
        ref={svgRef}
        role="group"
        aria-label={ariaLabel}
        viewBox={`0 0 ${width} ${H}`}
        width="100%"
        style={{ minWidth: (width / W) * minWhiteWidth, maxHeight: H * 1.8, touchAction: 'none', display: 'block' }}
        onPointerDown={(e) => {
          const m = midiAt(e.clientX, e.clientY);
          if (m === null) return;
          (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
          e.preventDefault();
          press(e.pointerId, m);
        }}
        onPointerMove={(e) => {
          if (!pointers.current.has(e.pointerId)) return;
          const m = midiAt(e.clientX, e.clientY);
          if (m !== null) press(e.pointerId, m);
        }}
        onPointerUp={(e) => release(e.pointerId)}
        onPointerCancel={(e) => release(e.pointerId)}
        onLostPointerCapture={(e) => release(e.pointerId)}
        onContextMenu={(e) => e.preventDefault()}
      >
        {whites.map(({ midi, x }) => {
          const on = active.has(midi);
          const mk = markFor(midi);
          const name = midiToName(midi);
          const showLabel = labels !== 'none' && !mk;
          return (
            <g key={midi}>
              <rect
                data-midi={midi}
                x={x + 0.5}
                y={0.5}
                width={W - 1}
                height={H - 1}
                rx={2}
                fill={on ? 'var(--playing)' : 'var(--key-white)'}
                stroke="var(--key-border)"
                strokeWidth={1}
              >
                <title>{name}</title>
              </rect>
              {renderMark(midi, x + W / 2, H - 16, 9)}
              {showLabel ? (
                <text x={x + W / 2} y={H - 8} textAnchor="middle" fontSize={9} fill="#52525b" pointerEvents="none">
                  {noteLabel(name, labels)}
                </text>
              ) : !mk && midi % 12 === 0 ? (
                <text x={x + W / 2} y={H - 8} textAnchor="middle" fontSize={8} fill="#71717a" pointerEvents="none">
                  {name}
                </text>
              ) : null}
              {keyHints?.get(midi) ? (
                <text x={x + W / 2} y={BH + 16} textAnchor="middle" fontSize={8} fill="#a1a1aa" pointerEvents="none">
                  {keyHints.get(midi)}
                </text>
              ) : null}
            </g>
          );
        })}
        {blacks.map(({ midi, x }) => {
          const on = active.has(midi);
          return (
            <g key={midi}>
              <rect
                data-midi={midi}
                x={x}
                y={0.5}
                width={BW}
                height={BH}
                rx={1.5}
                fill={on ? 'var(--playing-dark-key)' : 'var(--key-black)'}
                stroke="var(--key-border)"
                strokeWidth={0.5}
              >
                <title>{midiToName(midi)}</title>
              </rect>
              {renderMark(midi, x + BW / 2, BH - 12, 6.5)}
              {keyHints?.get(midi) ? (
                <text x={x + BW / 2} y={14} textAnchor="middle" fontSize={7} fill="#d4d4d8" pointerEvents="none">
                  {keyHints.get(midi)}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** 표시할 음들이 모두 들어가도록 C 에서 시작해 B 로 끝나는 범위를 계산 */
export function rangeFor(midis: number[], minOctaves = 2): { from: number; to: number } {
  if (midis.length === 0) return { from: 48, to: 71 + (minOctaves - 2) * 12 };
  let lo = Math.min(...midis);
  let hi = Math.max(...midis);
  let from = lo - (((lo % 12) + 12) % 12);
  let to = hi + (11 - (((hi % 12) + 12) % 12));
  while ((to - from + 1) / 12 < minOctaves) {
    if (from > 36) from -= 12;
    else to += 12;
  }
  lo = from;
  hi = to;
  return { from: lo, to: hi };
}
