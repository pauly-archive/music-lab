import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Piano, rangeFor, type KeyMark, type MarkRole } from '@/components/piano/Piano';
import { More, Note } from '@/components/ui';
import { Rich } from './Rich';
import type { Block } from '@/content/types';
import { buildChord, chordSymbol } from '@/engine/theory/chords/build';
import { parseChordSymbol } from '@/engine/theory/chords/parse';
import { voiceChord, type VoicingId, VOICING_INFO } from '@/engine/theory/chords/voicing';
import { analyzeInterval } from '@/engine/theory/intervals';
import { fmt, midiOf } from '@/engine/theory/notes';
import { ascending, buildScale } from '@/engine/theory/scales/build';
import { SCALE_TYPE_MAP } from '@/engine/theory/scales/catalog';
import { sequential, simultaneous, usePlayer } from '@/hooks/useAudio';
import { useSettings } from '@/store/settings';

/** 레슨 본문 블록 목록 */
export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="prose-ml">
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </div>
  );
}

function BlockView({ block: b }: { block: Block }) {
  switch (b.type) {
    case 'p':
      return (
        <p>
          <Rich text={b.text} />
        </p>
      );
    case 'h':
      return <h3 className="h3 mt-6">{b.text}</h3>;
    case 'list': {
      const Tag = b.ordered ? 'ol' : 'ul';
      return (
        <Tag className={b.ordered ? 'list-decimal pl-5' : 'list-disc pl-5'}>
          {b.items.map((it, i) => (
            <li key={i}>
              <Rich text={it} />
            </li>
          ))}
        </Tag>
      );
    }
    case 'note':
      return (
        <Note tone={b.tone}>
          <Rich text={b.text} />
        </Note>
      );
    case 'table':
      return (
        <div className="my-3 overflow-x-auto">
          <table className="table-ml">
            {b.caption ? <caption className="faint mb-1 text-left text-xs">{b.caption}</caption> : null}
            <thead>
              <tr>
                {b.head.map((h, i) => (
                  <th key={i}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j}>
                      <Rich text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'chord':
      return <ChordBlock symbol={b.symbol} caption={b.caption} voicing={b.voicing as VoicingId | undefined} />;
    case 'chords':
      return <ChordsBlock symbols={b.symbols} caption={b.caption} />;
    case 'interval':
      return <IntervalBlock from={b.from} to={b.to} caption={b.caption} />;
    case 'scale':
      return <ScaleBlock root={b.root} scale={b.scale} caption={b.caption} />;
    case 'voicings':
      return <VoicingsBlock items={b.items} caption={b.caption} />;
    case 'notes':
      return <NotesBlock notes={b.notes} caption={b.caption} together={b.together} />;
    case 'more':
      return (
        <More summary={b.summary}>
          <Blocks blocks={b.blocks} />
        </More>
      );
    case 'tools':
      return (
        <div className="my-3 flex flex-wrap gap-2">
          {b.links.map((l) => (
            <Link key={l.to} to={l.to} className="btn btn-sm">
              {l.label}
            </Link>
          ))}
        </div>
      );
  }
}

function Figure({ children, caption }: { children: React.ReactNode; caption?: string }) {
  return (
    <figure className="panel-subtle my-3 p-3">
      {children}
      {caption ? <figcaption className="muted mt-2 text-xs">{caption}</figcaption> : null}
    </figure>
  );
}

function MiniPiano({ midis, marks }: { midis: number[]; marks: Map<number, KeyMark> }) {
  const labels = useSettings((s) => s.noteLabels);
  const r = rangeFor(midis, 2);
  return (
    <div className="mt-2 overflow-x-auto">
      <Piano from={r.from} to={r.to} marks={marks} labels={labels} height={96} />
    </div>
  );
}

function ChordBlock({ symbol, caption, voicing = 'stack' }: { symbol: string; caption?: string; voicing?: VoicingId }) {
  const player = usePlayer();
  const parsed = parseChordSymbol(symbol);
  if (!parsed) return <p className="faint text-sm">코드를 읽을 수 없습니다: {symbol}</p>;
  const chord = buildChord(parsed.root, parsed.type);
  const v = voiceChord(chord, voicing, { bass: parsed.bass });
  const pitches = v.notes.map((n) => n.pitch);
  const marks = new Map<number, KeyMark>(v.notes.map((n) => [n.midi, { role: (n.role ?? 'other') as MarkRole, label: fmt(n.pitch.replace(/\d+$/, '')) }]));
  const name = chordSymbol(chord, parsed.bass);
  return (
    <Figure caption={caption}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Link to={`/explore/chords?c=${encodeURIComponent(symbol)}${voicing !== 'stack' ? `&v=${voicing}` : ''}`} className="link font-medium">
          {fmt(name)}
        </Link>
        <span className="muted text-sm">{chord.tones.map((t) => fmt(t.pc)).join(' ')}</span>
        {voicing !== 'stack' ? <span className="faint text-xs">{VOICING_INFO[voicing].name}: {pitches.map(fmt).join(' ')}</span> : null}
        <span className="ml-auto flex gap-1">
          <button className="btn btn-sm" onClick={() => player.run(simultaneous(pitches, 1.8))}>
            화음
          </button>
          <button className="btn btn-sm" onClick={() => player.run(sequential(pitches, 0.32, 0.9))}>
            분산
          </button>
        </span>
      </div>
      <MiniPiano midis={v.notes.map((n) => n.midi)} marks={marks} />
    </Figure>
  );
}

function ChordsBlock({ symbols, caption }: { symbols: string[]; caption?: string }) {
  const player = usePlayer();
  const [sel, setSel] = useState(0);
  const chords = symbols
    .map((s) => {
      const p = parseChordSymbol(s);
      if (!p) return null;
      const chord = buildChord(p.root, p.type);
      const v = voiceChord(chord, 'stack', { bass: p.bass, octave: chord.tones.length >= 5 ? 3 : 4 });
      return { s, chord, notes: v.notes, name: chordSymbol(chord, p.bass) };
    })
    .filter((x) => x !== null);
  if (!chords.length) return null;
  const cur = chords[Math.min(sel, chords.length - 1)];
  const prev = sel > 0 ? chords[sel - 1] : null;
  const prevPcs = new Set(prev?.chord.tones.map((t) => t.pc) ?? []);
  const marks = new Map<number, KeyMark>(
    cur.notes.map((n) => {
      const pc = n.pitch.replace(/\d+$/, '');
      const added = prev && !prevPcs.has(pc);
      return [n.midi, { role: (added ? 'added' : (n.role ?? 'other')) as MarkRole, label: fmt(pc) }];
    }),
  );
  const playAll = () => {
    const ev = chords.map((c, i) => ({ time: i * 1.1, midis: c.notes.map((n) => n.midi), duration: 1.0, instrument: 'piano' as const, index: i }));
    player.run(ev);
  };
  const active = player.playing && player.step !== null ? player.step : sel;
  return (
    <Figure caption={caption}>
      <div className="flex flex-wrap items-center gap-1">
        {chords.map((c, i) => (
          <button
            key={c.s + i}
            className="chip"
            aria-pressed={i === active}
            onClick={() => {
              setSel(i);
              // 누른 코드가 재생되는 동안에도 그 버튼이 눌린 상태로 보이도록 순서를 넘긴다
              player.run(simultaneous(c.notes.map((n) => n.midi), 1.6).map((e) => ({ ...e, index: i })));
            }}
          >
            {fmt(c.name)}
          </button>
        ))}
        <span className="ml-auto flex gap-1">
          <button className="btn btn-sm" onClick={playAll}>
            차례로 듣기
          </button>
          {player.playing ? (
            <button className="btn btn-sm" onClick={player.stop}>
              정지
            </button>
          ) : null}
        </span>
      </div>
      <p className="muted mt-2 text-sm">
        {fmt(cur.name)}: {cur.chord.tones.map((t) => fmt(t.pc)).join(' ')}
        {prev ? <span className="faint"> (앞 코드에 없던 음은 노란색)</span> : null}
      </p>
      <MiniPiano midis={cur.notes.map((n) => n.midi)} marks={marks} />
    </Figure>
  );
}

function IntervalBlock({ from, to, caption }: { from: string; to: string; caption?: string }) {
  const player = usePlayer();
  const a = analyzeInterval(from, to);
  const ma = midiOf(from);
  const mb = midiOf(to);
  const marks = new Map<number, KeyMark>([
    [ma, { role: 'root', label: fmt(from.replace(/\d+$/, '')) }],
    [mb, { role: 'third', label: fmt(to.replace(/\d+$/, '')) }],
  ]);
  return (
    <Figure caption={caption}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Link to={`/explore/intervals?a=${encodeURIComponent(from)}&b=${encodeURIComponent(to)}`} className="link font-medium">
          {fmt(from)} - {fmt(to)}
        </Link>
        <span className="text-sm">
          {a.nameKo} <span className="muted">({a.short}, 반음 {a.semitones}개)</span>
        </span>
        <span className="ml-auto flex gap-1">
          <button className="btn btn-sm" onClick={() => player.run(sequential([from, to], 0.6, 0.8))}>
            차례로
          </button>
          <button className="btn btn-sm" onClick={() => player.run(simultaneous([from, to], 1.6))}>
            동시에
          </button>
        </span>
      </div>
      <MiniPiano midis={[ma, mb]} marks={marks} />
    </Figure>
  );
}

function ScaleBlock({ root, scale, caption }: { root: string; scale: string; caption?: string }) {
  const player = usePlayer();
  const type = SCALE_TYPE_MAP[scale];
  if (!type) return null;
  const s = buildScale(root, scale);
  const notes = ascending(s);
  const midis = notes.map(midiOf);
  const activeIdx = player.playing ? player.step : null;
  const marks = new Map<number, KeyMark>(
    notes.map((p, i) => [midis[i], { role: (i === 0 || i === notes.length - 1 ? 'root' : 'selected') as MarkRole, label: fmt(p.replace(/\d+$/, '')) }]),
  );
  return (
    <Figure caption={caption}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Link to={`/explore/scales?root=${encodeURIComponent(root)}&type=${scale}`} className="link font-medium">
          {fmt(root)} {type.nameKo}
        </Link>
        <span className="muted text-sm">
          {s.notes.map((n, i) => (
            <span key={i} className={activeIdx === i ? 'font-semibold text-[var(--fg)]' : undefined}>
              {fmt(n.pc)}
              {i < s.notes.length - 1 ? ' ' : ''}
            </span>
          ))}
        </span>
        <span className="ml-auto flex gap-1">
          <button className="btn btn-sm" onClick={() => player.run(sequential(notes, 0.32, 0.45))}>
            듣기
          </button>
        </span>
      </div>
      <MiniPiano midis={midis} marks={marks} />
    </Figure>
  );
}

/** 정해 둔 보이싱을 차례로 비교합니다. 앞 보이싱에 없던 높이의 음을 노란색으로 표시합니다 */
function VoicingsBlock({ items, caption }: { items: { label: string; notes: string[] }[]; caption?: string }) {
  const player = usePlayer();
  const [sel, setSel] = useState(0);
  if (!items.length) return null;
  const list = items.map((it) => ({ ...it, midis: it.notes.map(midiOf) }));
  const cur = list[Math.min(sel, list.length - 1)];
  const prev = sel > 0 ? list[sel - 1] : null;
  const prevMidis = new Set(prev?.midis ?? []);
  const marks = new Map<number, KeyMark>(
    cur.notes.map((p, i) => [cur.midis[i], { role: (prev && !prevMidis.has(cur.midis[i]) ? 'added' : 'selected') as MarkRole, label: fmt(p.replace(/\d+$/, '')) }]),
  );
  const playAll = () => player.run(list.map((v, i) => ({ time: i * 1.3, midis: v.midis, duration: 1.2, instrument: 'piano' as const, index: i })));
  const active = player.playing && player.step !== null ? player.step : sel;
  return (
    <Figure caption={caption}>
      <div className="flex flex-wrap items-center gap-1">
        {list.map((v, i) => (
          <button
            key={v.label + i}
            className="chip"
            aria-pressed={i === active}
            onClick={() => {
              setSel(i);
              player.run(simultaneous(v.notes, 1.6).map((e) => ({ ...e, index: i })));
            }}
          >
            {fmt(v.label)}
          </button>
        ))}
        <span className="ml-auto flex gap-1">
          <button className="btn btn-sm" onClick={playAll}>
            차례로 듣기
          </button>
          {player.playing ? (
            <button className="btn btn-sm" onClick={player.stop}>
              정지
            </button>
          ) : null}
        </span>
      </div>
      <p className="muted mt-2 text-sm">
        {fmt(cur.label)}: {cur.notes.map(fmt).join(' ')}
        {prev ? <span className="faint"> (앞 보이싱에 없던 음은 노란색)</span> : null}
      </p>
      <MiniPiano midis={cur.midis} marks={marks} />
    </Figure>
  );
}

function NotesBlock({ notes, caption, together }: { notes: string[]; caption?: string; together?: boolean }) {
  const player = usePlayer();
  const midis = notes.map(midiOf);
  const marks = new Map<number, KeyMark>(notes.map((p, i) => [midis[i], { role: 'selected' as MarkRole, label: fmt(p.replace(/\d+$/, '')) }]));
  return (
    <Figure caption={caption}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-sm">{notes.map(fmt).join(', ')}</span>
        <span className="ml-auto flex gap-1">
          <button className="btn btn-sm" onClick={() => player.run(sequential(notes, 0.5, 0.7))}>
            차례로
          </button>
          {together ? (
            <button className="btn btn-sm" onClick={() => player.run(simultaneous(notes, 1.6))}>
              동시에
            </button>
          ) : null}
        </span>
      </div>
      <MiniPiano midis={midis} marks={marks} />
    </Figure>
  );
}
