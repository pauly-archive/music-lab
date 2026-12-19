/**
 * 기타 지판과 피아노를 함께 보여 주고 선택을 동기화한다.
 * - 지판 위치를 누르면 같은 음높이(MIDI)의 피아노 건반이 표시된다
 * - 피아노 건반을 누르면 그 음을 낼 수 있는 지판 위치가 모두 표시된다
 * 음 계산은 이론 엔진(guitar.ts, notes.ts)을 그대로 쓴다.
 */
import { useState } from 'react';
import { Fretboard, posKey } from './Fretboard';
import { Piano, rangeFor, type KeyMark } from '@/components/piano/Piano';
import { midiOf, midiToName, fmt, solfegeOf } from '@/engine/theory/notes';
import { positionsOfMidi, stringNumber, type Tuning } from '@/engine/theory/guitar';
import type { LabelMode } from '@/engine/theory/notes';

interface Props {
  tuning: Tuning;
  frets?: number;
  /** 피치 클래스(0~11) 기준 표시: 음계, 코드 구성음 */
  marks?: Map<number, KeyMark>;
  spellings?: string[];
  showAll?: boolean;
  labels?: LabelMode;
}

export function GuitarPianoSync({ tuning, frets = 15, marks, spellings = [], showAll = false, labels = 'letter' }: Props) {
  const [sel, setSel] = useState<{ midi: number; from: 'guitar' | 'piano'; string?: number; fret?: number } | null>(null);
  const opens = tuning.strings.map(midiOf);
  const range = rangeFor([Math.min(...opens), Math.max(...opens) + frets], 3);

  const selName = sel ? (spellings.length ? spellName(sel.midi, spellings) : midiToName(sel.midi)) : '';
  const positions = sel ? positionsOfMidi(tuning, sel.midi, frets) : [];
  const posMarks = sel
    ? new Map<string, KeyMark>(positions.map((p) => [posKey(p.string, p.fret), { role: 'added', label: fmt(selName.replace(/-?\d+$/, '')) }]))
    : undefined;
  const pianoMarks = sel ? new Map<number, KeyMark>([[sel.midi, { role: 'added', label: fmt(selName.replace(/-?\d+$/, '')) }]]) : undefined;

  return (
    <div>
      <Fretboard
        tuning={tuning}
        frets={frets}
        marks={marks}
        posMarks={posMarks}
        spellings={spellings}
        showAll={showAll}
        labels={labels}
        onSelect={(p) => setSel({ midi: p.midi, from: 'guitar', string: p.string, fret: p.fret })}
      />
      <p className="muted my-2 min-h-6 text-sm" aria-live="polite">
        {sel ? (
          <>
            선택한 음은 <b className="text-[var(--fg)]">{fmt(selName)}</b>({solfegeOf(selName)}, MIDI {sel.midi})입니다.
            {sel.from === 'guitar' && sel.string !== undefined ? ` 지판에서는 ${stringNumber(tuning, sel.string)}번 줄 ${sel.fret}프렛입니다.` : ''}
            {' '}같은 음높이를 낼 수 있는 위치 {positions.length}곳을 노란색으로 표시했습니다.
          </>
        ) : (
          '지판이나 건반을 누르면 같은 음높이의 위치가 양쪽에 표시됩니다. 지판은 기타 소리, 건반은 피아노 소리로 울립니다.'
        )}
      </p>
      <Piano
        from={range.from}
        to={range.to}
        pcMarks={marks}
        marks={pianoMarks}
        height={96}
        onKeyDown={(m) => setSel({ midi: m, from: 'piano' })}
        ariaLabel="기타 음역 피아노"
      />
      {sel ? (
        <button type="button" className="btn btn-sm btn-ghost mt-2" onClick={() => setSel(null)}>
          선택 해제
        </button>
      ) : null}
    </div>
  );
}

function spellName(midi: number, spellings: string[]): string {
  const chroma = ((midi % 12) + 12) % 12;
  const match = spellings.find((s) => ((midiOf(`${s.replace(/-?\d+$/, '')}4`) % 12) + 12) % 12 === chroma);
  return match ? `${match.replace(/-?\d+$/, '')}${Math.floor(midi / 12) - 1}` : midiToName(midi);
}
