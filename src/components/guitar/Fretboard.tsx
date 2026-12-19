/**
 * 기타 지판 (SVG)
 * - 위쪽이 가장 높은 줄(1번 줄), 아래쪽이 가장 낮은 줄. 타브 악보와 같은 방향
 * - marks: 음이름(피치 클래스) 기준 표시. 코드/음계 구성음을 모든 위치에 표시
 * - posMarks: 특정 위치 표시 (파워코드 모양, 리프에서 연주 중인 프렛)
 * - 위치를 누르면 그 음을 재생하고 onSelect 로 알린다
 */
import { useMemo } from 'react';
import type { Instrument } from '@/engine/audio/engine';
import { playNotes, useActiveNotes } from '@/hooks/useAudio';
import { FRET_MARKERS, noteAt, stringNumber, type FretPosition, type Tuning } from '@/engine/theory/guitar';
import { fmt, noteLabel, pcOf, type LabelMode } from '@/engine/theory/notes';
import type { KeyMark, MarkRole } from '@/components/piano/Piano';

interface FretboardProps {
  tuning: Tuning;
  frets?: number;
  marks?: Map<number, KeyMark>;
  posMarks?: Map<string, KeyMark>;
  spellings?: string[];
  showAll?: boolean;
  labels?: LabelMode;
  onSelect?: (pos: FretPosition) => void;
  playable?: boolean;
  /** 지판을 눌렀을 때 낼 소리. 기본은 설정에서 고른 기타 소리다 */
  instrument?: Instrument;
  ariaLabel?: string;
}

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

const OPEN_W = 40;
const FW = 46;
const SG = 22;
const PAD_T = 14;

export const posKey = (string: number, fret: number) => `${string}:${fret}`;

export function Fretboard({
  tuning,
  frets = 15,
  marks,
  posMarks,
  spellings = [],
  showAll = false,
  labels = 'letter',
  onSelect,
  playable = true,
  instrument = 'guitar',
  ariaLabel = '기타 지판',
}: FretboardProps) {
  const active = useActiveNotes();
  const n = tuning.strings.length;
  const width = OPEN_W + frets * FW + 8;
  const height = PAD_T + (n - 1) * SG + 34;
  const cells = useMemo(() => {
    const out: (FretPosition & { row: number; x: number; y: number })[] = [];
    for (let s = 0; s < n; s++) {
      const row = n - 1 - s;
      for (let f = 0; f <= frets; f++) {
        const p = noteAt(tuning, s, f, spellings);
        const x = f === 0 ? OPEN_W / 2 : OPEN_W + (f - 0.5) * FW;
        out.push({ ...p, row, x, y: PAD_T + row * SG });
      }
    }
    return out;
  }, [tuning, frets, n, spellings]);

  const label = (name: string) => (labels === 'none' ? '' : noteLabel(pcOf(name), labels === 'both' ? 'letter' : labels));

  return (
    <div className="overflow-x-auto overscroll-x-contain">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        role="group"
        aria-label={`${ariaLabel} (${tuning.name})`}
        style={{ display: 'block' }}
      >
        {/* 지판 */}
        <rect x={OPEN_W} y={PAD_T - 8} width={frets * FW} height={(n - 1) * SG + 16} fill="var(--bg-subtle)" />
        {FRET_MARKERS.filter((f) => f <= frets).map((f) => {
          const x = OPEN_W + (f - 0.5) * FW;
          const mid = PAD_T + ((n - 1) * SG) / 2;
          return f % 12 === 0 ? (
            <g key={f} fill="var(--border-strong)">
              <circle cx={x} cy={mid - SG} r={4} />
              <circle cx={x} cy={mid + SG} r={4} />
            </g>
          ) : (
            <circle key={f} cx={x} cy={mid} r={4} fill="var(--border-strong)" />
          );
        })}
        {/* 프렛 */}
        {Array.from({ length: frets + 1 }, (_, f) => (
          <line
            key={f}
            x1={OPEN_W + f * FW}
            x2={OPEN_W + f * FW}
            y1={PAD_T - 8}
            y2={PAD_T + (n - 1) * SG + 8}
            stroke={f === 0 ? 'var(--fg-muted)' : 'var(--border-strong)'}
            strokeWidth={f === 0 ? 4 : 1.5}
          />
        ))}
        {/* 줄 */}
        {tuning.strings.map((open, s) => {
          const row = n - 1 - s;
          const y = PAD_T + row * SG;
          return (
            <g key={s}>
              <line x1={OPEN_W} x2={width - 8} y1={y} y2={y} stroke="var(--fg-faint)" strokeWidth={0.8 + s * 0.28} />
              <text x={2} y={y + 3.5} fontSize={9} fill="var(--fg-faint)">
                {stringNumber(tuning, s)}
              </text>
              <title>{`${stringNumber(tuning, s)}번 줄 ${fmt(open)}`}</title>
            </g>
          );
        })}
        {/* 프렛 번호 */}
        {Array.from({ length: frets }, (_, i) => i + 1).map((f) => (
          <text
            key={f}
            x={OPEN_W + (f - 0.5) * FW}
            y={height - 6}
            textAnchor="middle"
            fontSize={10}
            fill={FRET_MARKERS.includes(f) ? 'var(--fg-muted)' : 'var(--fg-faint)'}
          >
            {f}
          </text>
        ))}
        <text x={OPEN_W / 2} y={height - 6} textAnchor="middle" fontSize={9} fill="var(--fg-faint)">
          개방
        </text>
        {/* 음 */}
        {cells.map((c) => {
          const chroma = ((c.midi % 12) + 12) % 12;
          const mk = posMarks?.get(posKey(c.string, c.fret)) ?? (posMarks ? undefined : marks?.get(chroma));
          const pcMarked = posMarks ? marks?.get(chroma) : undefined;
          const on = active.has(c.midi);
          const handle = () => {
            if (playable) void playNotes([c.midi], 1.4, instrument);
            onSelect?.(c);
          };
          return (
            <g key={`${c.string}-${c.fret}`} onClick={handle} style={{ cursor: 'pointer' }}>
              <rect x={c.x - FW / 2 + (c.fret === 0 ? FW / 2 - OPEN_W / 2 : 0)} y={c.y - SG / 2} width={c.fret === 0 ? OPEN_W : FW} height={SG} fill="transparent">
                <title>{`${stringNumber(tuning, c.string)}번 줄 ${c.fret}프렛: ${fmt(c.name)}`}</title>
              </rect>
              {mk ? (
                <g className={ROLE_CLASS[mk.role]} pointerEvents="none">
                  <circle cx={c.x} cy={c.y} r={9} fill="var(--role)" stroke={on ? 'var(--fg)' : 'none'} strokeWidth={2} />
                  <text x={c.x} y={c.y + 3.5} textAnchor="middle" fontSize={(mk.label ?? '').length > 2 ? 7.5 : 9} fontWeight={600} fill="#fff">
                    {mk.label ?? label(c.name)}
                  </text>
                </g>
              ) : pcMarked ? (
                <g className={ROLE_CLASS[pcMarked.role]} pointerEvents="none" opacity={0.35}>
                  <circle cx={c.x} cy={c.y} r={7} fill="var(--role)" />
                </g>
              ) : on ? (
                <circle cx={c.x} cy={c.y} r={8} fill="var(--playing)" pointerEvents="none" />
              ) : showAll ? (
                <text x={c.x} y={c.y + 3} textAnchor="middle" fontSize={8.5} fill="var(--fg-faint)" pointerEvents="none">
                  {label(c.name)}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
