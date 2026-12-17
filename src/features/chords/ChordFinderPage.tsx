import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Note as TNote } from 'tonal';
import { Piano, type KeyMark } from '@/components/piano/Piano';
import { Note as Callout, PageHeader, Section } from '@/components/ui';
import { explainCandidate, findChords } from '@/engine/theory/chords/finder';
import { fmt, midiOf, midiToName, normalizeInput } from '@/engine/theory/notes';
import { fmtToken } from '@/engine/theory/intervals';
import { simultaneous, usePlayer } from '@/hooks/useAudio';
import { useSettings } from '@/store/settings';

const EXAMPLES: { label: string; notes: string[] }[] = [
  { label: 'C E G', notes: ['C4', 'E4', 'G4'] },
  { label: 'C E G B', notes: ['C4', 'E4', 'G4', 'B4'] },
  { label: 'C E G Bb', notes: ['C4', 'E4', 'G4', 'Bb4'] },
  { label: 'C E G B D', notes: ['C4', 'E4', 'G4', 'B4', 'D5'] },
  { label: 'A C E G', notes: ['A3', 'C4', 'E4', 'G4'] },
  { label: 'E B (파워코드)', notes: ['E3', 'B3'] },
  { label: 'C Eb Gb A', notes: ['C4', 'Eb4', 'Gb4', 'A4'] },
];

function toPitched(list: string[]): string[] {
  let oct = 4;
  let last = -1;
  return list
    .map((raw) => normalizeInput(raw))
    .filter((n) => !TNote.get(n).empty)
    .map((n) => {
      const nn = TNote.get(n);
      if (nn.oct !== undefined) {
        last = nn.midi ?? last;
        return n;
      }
      let p = `${nn.pc}${oct}`;
      while ((TNote.midi(p) ?? 0) <= last) p = `${nn.pc}${++oct}`;
      last = TNote.midi(p) ?? last;
      return p;
    });
}

export default function ChordFinderPage() {
  const [params, setParams] = useSearchParams();
  const pref = useSettings((s) => s.accidental);
  const [useBass, setUseBass] = useState(true);
  const [text, setText] = useState('');
  const player = usePlayer();
  const notes = useMemo(() => toPitched((params.get('n') ?? '').split(',').filter(Boolean)), [params]);
  const sorted = [...notes].sort((a, b) => midiOf(a) - midiOf(b));
  const setNotes = (list: string[]) => setParams(list.length ? { n: list.join(',') } : {}, { replace: true });

  const toggle = (midi: number) => {
    const exists = notes.find((n) => midiOf(n) === midi);
    if (exists) setNotes(notes.filter((n) => n !== exists));
    else setNotes([...notes, midiToName(midi, pref)].sort((a, b) => midiOf(a) - midiOf(b)));
  };

  const results = sorted.length >= 2 ? findChords({ notes: sorted, bass: useBass ? sorted[0] : undefined }, 12) : [];
  const marks = new Map<number, KeyMark>(sorted.map((n, i) => [midiOf(n), { role: i === 0 && useBass ? 'bass' : 'selected', label: fmt(TNote.pitchClass(n)) }]));

  return (
    <div>
      <PageHeader title="코드 역검색" desc="건반을 눌러 음을 고르면 가능한 코드 이름을 찾습니다. 다시 누르면 선택이 해제됩니다." />

      <div className="mb-3 flex flex-wrap gap-1">
        {EXAMPLES.map((e) => (
          <button key={e.label} type="button" className="chip" onClick={() => setNotes(e.notes)}>
            {e.label}
          </button>
        ))}
      </div>

      <Piano from={48} to={83} marks={marks} onKeyDown={toggle} ariaLabel="음 선택용 피아노" />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const list = text.split(/[\s,]+/).filter(Boolean);
            setNotes(toPitched(list));
          }}
        >
          <input className="input w-56" placeholder="음 입력 (예: C E G Bb)" value={text} onChange={(e) => setText(e.target.value)} aria-label="음 직접 입력" />
          <button className="btn" type="submit">
            적용
          </button>
        </form>
        <button className="btn" disabled={!notes.length} onClick={() => player.run(simultaneous(sorted, 1.8))}>
          듣기
        </button>
        <button className="btn" disabled={!notes.length} onClick={() => setNotes([])}>
          지우기
        </button>
        <label className="flex items-center gap-1 text-sm">
          <input type="checkbox" checked={useBass} onChange={(e) => setUseBass(e.target.checked)} />
          가장 낮은 음을 베이스로 보기
        </label>
      </div>

      <Section title={sorted.length ? `선택한 음: ${sorted.map((n) => fmt(TNote.pitchClass(n))).join(', ')}` : '음을 2개 이상 선택하세요'}>
        {sorted.length >= 2 && results.length === 0 ? (
          <p className="text-sm">카탈로그에서 일치하는 코드를 찾지 못했습니다. 음을 하나 빼거나 바꿔 보세요.</p>
        ) : null}
        <ol className="divide-y divide-[var(--border)]">
          {results.map((c, i) => (
            <li key={c.symbol} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p>
                  <span className="text-lg font-semibold">{c.symbol}</span>{' '}
                  <span className="muted text-sm">{c.chord.type.nameKo}</span>
                  {i === 0 ? <span className="faint text-xs"> 가장 가능성 높은 해석</span> : null}
                </p>
                <p className="muted text-sm">
                  구성음 {c.notes.map(fmt).join(', ')}, 공식 {c.chord.tones.map((t) => fmtToken(t.token)).join(', ')}
                </p>
                <p className="faint text-xs">{explainCandidate(c)}</p>
              </div>
              <div className="flex gap-1">
                <button className="btn btn-sm" onClick={() => player.run(simultaneous(c.chord.tones.map((t) => t.pitch), 1.6))}>
                  듣기
                </button>
                <Link
                  className="btn btn-sm"
                  to={`/explore/chords?c=${encodeURIComponent(c.chord.symbol)}${c.bass ? `&bass=${encodeURIComponent(c.bass)}` : ''}`}
                >
                  자세히
                </Link>
              </div>
            </li>
          ))}
        </ol>
        {results.length > 1 ? (
          <Callout>
            같은 음 묶음이라도 어떤 음을 근음으로 보느냐에 따라 이름이 여러 개 나옵니다. 실제 곡에서는 베이스 음, 조성, 앞뒤 코드 진행을 보고
            하나로 결정합니다. 예를 들어 A, C, E, G 는 베이스가 A 면 Am7, C 면 C6 로 읽는 경우가 많습니다.
          </Callout>
        ) : null}
      </Section>
    </div>
  );
}
