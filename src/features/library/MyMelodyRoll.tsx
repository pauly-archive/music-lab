/**
 * 전곡 모드 파트 하나의 내 멜로디 입력 격자
 * 작곡 실험실의 피아노 롤과 같은 방식으로, 빈 칸을 누르면 음이 들어가고 음을 누르면 지워진다.
 */
import { useState } from 'react';
import { Segmented, cn } from '@/components/ui';
import { inScale, noteLabel, noteMidi, placeNote, removeNote, ROLL_HIGH, ROLL_LOW, type MelodyNote } from '@/engine/theory/composition';
import type { KeyMode } from '@/engine/theory/progression';
import { playNotes } from '@/hooks/useAudio';

interface Props {
  songKey: string;
  mode: KeyMode;
  /** 파트 전체 칸 수 */
  steps: number;
  /** 한 마디의 칸 수 */
  barSteps: number;
  /** 한 박의 칸 수 */
  beatSteps: number;
  notes: MelodyNote[];
  activeStep: number | null;
  onChange: (notes: MelodyNote[]) => void;
}

export function MyMelodyRoll({ songKey, mode, steps, barSteps, beatSteps, notes, activeStep, onChange }: Props) {
  const [len, setLen] = useState(beatSteps);
  const c = { key: songKey };
  const rows = Array.from({ length: ROLL_HIGH - ROLL_LOW + 1 }, (_, i) => ROLL_HIGH - i);
  const lengths =
    beatSteps === 3
      ? [
          { value: 1, label: '8분' },
          { value: 2, label: '4분' },
          { value: 3, label: '점4분' },
          { value: 6, label: '한 마디' },
        ]
      : [
          { value: 1, label: '8분' },
          { value: 2, label: '4분' },
          { value: 3, label: '점4분' },
          { value: 4, label: '2분' },
        ];

  const put = (step: number, off: number) => {
    onChange(placeNote(notes, { step, len, off }, steps));
    void playNotes([noteMidi(c, off)], 0.5, 'piano');
  };

  return (
    <div className="mt-2">
      <Segmented label="음 길이" value={len} onChange={setLen} options={lengths} />
      <div className="mt-2 overflow-x-auto">
        <div
          className="relative grid select-none"
          style={{ gridTemplateColumns: `3.2rem repeat(${steps}, minmax(1.3rem, 1fr))`, gridTemplateRows: `repeat(${rows.length}, 1.15rem)`, minWidth: `${3.2 + steps * 1.3}rem` }}
        >
          {rows.map((off, r) => {
            const scale = inScale(mode, off);
            const tonic = ((off % 12) + 12) % 12 === 0;
            return [
              <div
                key={`l${off}`}
                className={cn('sticky left-0 z-20 border-b border-[var(--border)] bg-[var(--canvas)] pr-1 text-right text-[10px] leading-[1.15rem]', tonic ? 'font-semibold' : scale ? '' : 'faint')}
                style={{ gridRow: r + 1, gridColumn: 1 }}
              >
                {noteLabel(c, off)}
              </div>,
              ...Array.from({ length: steps }, (_, s) => (
                <button
                  key={`${off}:${s}`}
                  type="button"
                  aria-label={`${Math.floor(s / barSteps) + 1}마디 ${(s % barSteps) + 1}번째 칸 ${noteLabel(c, off)}`}
                  onClick={() => put(s, off)}
                  className={cn(
                    'border-b border-[var(--border)]',
                    s % barSteps === 0 ? 'border-l-2 border-l-[var(--border-strong)]' : s % beatSteps === 0 ? 'border-l border-l-[var(--border)]' : '',
                    scale ? 'bg-[var(--bg-subtle)]' : '',
                    activeStep === s && 'bg-[var(--accent-soft)]',
                  )}
                  style={{ gridRow: r + 1, gridColumn: s + 2 }}
                />
              )),
            ];
          })}
          {notes.map((n) => {
            const r = ROLL_HIGH - n.off;
            if (r < 0 || r >= rows.length || n.step >= steps) return null;
            return (
              <button
                key={`${n.step}:${n.off}`}
                type="button"
                title={`${noteLabel(c, n.off)}. 누르면 지웁니다.`}
                onClick={() => onChange(removeNote(notes, n.step, n.off))}
                className="z-10 m-px rounded-sm border border-[var(--accent)] bg-[var(--accent)] text-left text-[10px] leading-none text-[var(--accent-fg)]"
                style={{ gridRow: r + 1, gridColumn: `${n.step + 2} / span ${Math.min(n.len, steps - n.step)}` }}
              >
                <span className="px-0.5">{noteLabel(c, n.off).replace(/\d+$/, '')}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
