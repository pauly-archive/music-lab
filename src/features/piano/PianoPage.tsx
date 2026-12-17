import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Piano } from '@/components/piano/Piano';
import { Field, PageHeader, Segmented } from '@/components/ui';
import { audio } from '@/engine/audio/engine';
import { useActiveNotes } from '@/hooks/useAudio';
import { useSettings } from '@/store/settings';
import { freqOfMidi, fmt, midiToName, solfegeOf, type LabelMode } from '@/engine/theory/notes';
import { analyzeInterval } from '@/engine/theory/intervals';
import { findChords } from '@/engine/theory/chords/finder';

/** PC 키보드 배치: 아랫줄 흰건반, 윗줄 검은건반 */
const KEYMAP: [string, number][] = [
  ['a', 0],
  ['w', 1],
  ['s', 2],
  ['e', 3],
  ['d', 4],
  ['f', 5],
  ['t', 6],
  ['g', 7],
  ['y', 8],
  ['h', 9],
  ['u', 10],
  ['j', 11],
  ['k', 12],
  ['o', 13],
  ['l', 14],
  ['p', 15],
  [';', 16],
  ["'", 17],
];

function useIsNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 640px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
}

export default function PianoPage() {
  const narrow = useIsNarrow();
  const { noteLabels, volume, accidental, showFrequency, showKeyHints, set } = useSettings();
  const [octave, setOctave] = useState(3);
  const [count, setCount] = useState(narrow ? 2 : 3);
  const [last, setLast] = useState<number | null>(null);
  const active = useActiveNotes();
  const held = useRef(new Set<string>());

  const from = octave * 12 + 12;
  const to = from + count * 12;
  const base = count >= 2 ? from + 12 : from;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'z') {
        setOctave((o) => Math.max(1, o - 1));
        return;
      }
      if (k === 'x') {
        setOctave((o) => Math.min(6, o + 1));
        return;
      }
      const hit = KEYMAP.find(([key]) => key === k);
      if (!hit || e.repeat) return;
      e.preventDefault();
      const midi = base + hit[1];
      held.current.add(k);
      audio.noteOn(`kb-${k}`, midi);
      setLast(midi);
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (held.current.has(k)) {
        held.current.delete(k);
        audio.noteOff(`kb-${k}`);
      }
    };
    const blur = () => {
      for (const k of held.current) audio.noteOff(`kb-${k}`);
      held.current.clear();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      blur();
    };
  }, [base]);

  const hints = useMemo(() => {
    if (!showKeyHints || narrow) return undefined;
    return new Map(KEYMAP.map(([k, off]) => [base + off, k.toUpperCase()]));
  }, [base, showKeyHints, narrow]);

  const sounding = [...active].sort((a, b) => a - b);
  const names = sounding.map((m) => midiToName(m, accidental));
  const chord = sounding.length >= 2 ? findChords({ notes: names, bass: names[0] }, 1)[0] : undefined;
  const ivl = sounding.length === 2 ? analyzeInterval(names[0], names[1]) : null;
  const lastName = last !== null ? midiToName(last, accidental) : null;

  return (
    <div>
      <PageHeader
        title="피아노"
        desc="마우스, 터치, PC 키보드로 연주할 수 있습니다. 여러 음을 함께 누르면 음정과 코드 이름을 알려 줍니다."
      />

      <div className="mb-3 flex flex-wrap items-end gap-x-6 gap-y-3">
        <Field label="시작 옥타브">
          <Segmented
            value={octave}
            onChange={setOctave}
            options={[1, 2, 3, 4, 5].map((o) => ({ value: o, label: `C${o}` }))}
          />
        </Field>
        <Field label="건반 범위">
          <Segmented value={count} onChange={setCount} options={[1, 2, 3, 4].map((c) => ({ value: c, label: `${c}옥타브` }))} />
        </Field>
        <Field label="건반 표시">
          <Segmented<LabelMode>
            value={noteLabels}
            onChange={(v) => set('noteLabels', v)}
            options={[
              { value: 'none', label: '없음' },
              { value: 'letter', label: '음이름' },
              { value: 'solfege', label: '계이름' },
              { value: 'both', label: '둘 다' },
            ]}
          />
        </Field>
        <Field label={`음량 ${Math.round(volume * 100)}`}>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => set('volume', Number(e.target.value))}
            className="w-32 accent-[var(--accent)]"
            aria-label="음량"
          />
        </Field>
      </div>

      <Piano
        from={from}
        to={to}
        labels={noteLabels}
        keyHints={hints}
        height={150}
        onKeyDown={(m) => setLast(m)}
        ariaLabel="연주용 피아노 건반"
      />

      <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
        <div className="panel-subtle p-3">
          <p className="faint text-xs">마지막으로 누른 음</p>
          {lastName && last !== null ? (
            <p className="mt-1">
              <span className="text-lg font-semibold">{fmt(lastName)}</span>{' '}
              <span className="muted">{solfegeOf(lastName)}</span>
              {showFrequency ? (
                <span className="muted">
                  {' '}
                  {freqOfMidi(last).toFixed(2)} Hz, MIDI {last}
                </span>
              ) : null}
            </p>
          ) : (
            <p className="faint mt-1">건반을 눌러 보세요.</p>
          )}
        </div>
        <div className="panel-subtle p-3">
          <p className="faint text-xs">지금 울리는 음</p>
          {sounding.length ? (
            <p className="mt-1">
              {names.map(fmt).join(', ')}
              {ivl ? (
                <>
                  {' '}
                  <span className="muted">음정:</span>{' '}
                  <Link className="link" to={`/explore/intervals?a=${encodeURIComponent(names[0])}&b=${encodeURIComponent(names[1])}`}>
                    {ivl.nameKo}
                  </Link>
                </>
              ) : null}
              {chord && sounding.length >= 3 ? (
                <>
                  {' '}
                  <span className="muted">코드:</span>{' '}
                  <Link className="link" to={`/explore/chords?c=${encodeURIComponent(chord.symbol.replace(/♯/g, '#').replace(/♭/g, 'b'))}`}>
                    {chord.symbol}
                  </Link>
                </>
              ) : null}
            </p>
          ) : (
            <p className="faint mt-1">여러 건반을 함께 누르면 음정이나 코드를 분석합니다.</p>
          )}
        </div>
      </div>

      <div className="faint mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        <span>PC 키보드: A S D F G H J K L 흰건반, W E T Y U O P 검은건반, Z X 옥타브 이동</span>
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={showKeyHints} onChange={(e) => set('showKeyHints', e.target.checked)} />
          건반에 키 표시
        </label>
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={showFrequency} onChange={(e) => set('showFrequency', e.target.checked)} />
          주파수 표시
        </label>
        <span>아이폰은 무음 모드에서 소리가 나지 않을 수 있습니다.</span>
      </div>
    </div>
  );
}
