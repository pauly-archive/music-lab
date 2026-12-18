import { useMemo, useState } from 'react';
import { Note as TNote } from 'tonal';
import { Link, useSearchParams } from 'react-router-dom';
import { ChordTypePicker } from '@/components/music/ChordTypePicker';
import { RoleLegend, RootPicker, ToneList, ROLE_VAR } from '@/components/music';
import { Fretboard } from '@/components/guitar/Fretboard';
import { Piano, rangeFor, type KeyMark } from '@/components/piano/Piano';
import { Staff } from '@/components/sheet-music/Staff';
import { KV, More, Note as Callout, PageHeader, Section, Segmented, TextLink } from '@/components/ui';
import {
  TENSION_TOKENS,
  buildChord,
  chordSymbol,
  describeDiff,
  diffChords,
  fmtSuffix,
  isTertian,
  resolveFormula,
  stackStructure,
  toggleTension,
  type Chord,
  type ResolvedChordType,
} from '@/engine/theory/chords/build';
import { CHORD_TYPE_MAP, getChordType } from '@/engine/theory/chords/catalog';
import { parseChordSymbol } from '@/engine/theory/chords/parse';
import { VOICING_INFO, availableVoicings, inversionName, voiceChord, type VoicingId } from '@/engine/theory/chords/voicing';
import { PITCH_CLASSES, fmt, midiOf, spellChroma } from '@/engine/theory/notes';
import { fmtToken } from '@/engine/theory/intervals';
import { TUNING_MAP } from '@/engine/theory/guitar';
import type { Instrument, ScheduledEvent } from '@/engine/audio/engine';
import { simultaneous, usePlayer } from '@/hooks/useAudio';
import { useSettings } from '@/store/settings';
import { LESSON_MAP } from '@/content/lessons';
import { useProgress } from '@/store/progress';

const LADDERS: Record<string, { label: string; ids: string[] }> = {
  major: { label: '장화음 확장', ids: ['maj', 'maj7', 'maj9', 'maj11', 'maj9s11', 'maj13'] },
  dominant: { label: '도미넌트 확장', ids: ['maj', '7', '9', '11', '13', '7alt'] },
  minor: { label: '단화음 확장', ids: ['m', 'm7', 'm9', 'm11', 'm13'] },
};

function arpeggio(pitches: string[], gap = 0.16, instrument: Instrument = 'piano'): ScheduledEvent[] {
  return pitches.map((p, i) => ({
    time: i * gap,
    midis: [midiOf(p)],
    duration: (pitches.length - i) * gap + 1.1,
    instrument,
    index: i,
  }));
}

/** 기타 소리일 때는 낮은 음부터 조금씩 늦게 울려 줄을 긁는 느낌을 낸다 */
function chordEvents(pitches: (string | number)[], duration: number, instrument: Instrument): ScheduledEvent[] {
  if (instrument === 'piano') return simultaneous(pitches, duration);
  const midis = pitches.map((p) => (typeof p === 'number' ? p : midiOf(p))).sort((a, b) => a - b);
  return midis.map((m, i) => ({ time: i * 0.03, midis: [m], duration: duration - i * 0.03, instrument, index: 0 }));
}

/** 비교 듣기처럼 이미 만든 이벤트의 악기를 바꾼다 */
function withInstrument(events: ScheduledEvent[], instrument: Instrument): ScheduledEvent[] {
  if (instrument === 'piano') return events;
  return events.flatMap((e) => chordEvents(e.midis, e.duration, instrument).map((x) => ({ ...x, time: e.time + x.time, index: e.index })));
}


function marksFor(notes: { midi: number; role: string; pitch: string }[], addedPcs?: Set<string>): Map<number, KeyMark> {
  return new Map(
    notes.map((n) => {
      const pc = TNote.pitchClass(n.pitch);
      const role = addedPcs?.has(pc) ? 'added' : (n.role as KeyMark['role']);
      return [n.midi, { role, label: fmt(pc) }];
    }),
  );
}

export default function ChordExplorerPage() {
  const [params, setParams] = useSearchParams();
  const tuningId = useSettings((s) => s.tuning);
  const { toggleFavorite, favorites } = useProgress();
  const player = usePlayer();
  const [view, setView] = useState<'piano' | 'guitar' | 'both'>('piano');
  // 기타 지판만 볼 때는 기타 소리로 들려준다. 화음 구성음이 잘 들리도록 일그러짐 없는 어쿠스틱 기타를 쓴다
  const instrument: Instrument = view === 'guitar' ? 'guitar-acoustic' : 'piano';
  const [symbolInput, setSymbolInput] = useState('');
  const [inputError, setInputError] = useState('');

  const parsed = parseChordSymbol(params.get('c') ?? 'C') ?? parseChordSymbol('C')!;
  const f = params.get('f');
  const type: ResolvedChordType = f ? resolveFormula(f.split('.')) : parsed.type;
  const root = parsed.root;
  const chord = useMemo(() => buildChord(root, type), [root, type]);
  const voicings = availableVoicings(chord);
  const voicingId = (voicings.includes(params.get('v') as VoicingId) ? params.get('v') : 'stack') as VoicingId;
  const canInvert = ['stack', 'close', 'drop2'].includes(voicingId);
  const inversion = canInvert ? Math.min(Number(params.get('inv') ?? 0) || 0, chord.tones.length - 1) : 0;
  const bass = params.get('bass') ?? parsed.bass ?? '';
  const octave = Number(params.get('oct') ?? 0) || undefined;
  const voicing = useMemo(
    () => voiceChord(chord, voicingId, { inversion, bass: bass || undefined, octave }),
    [chord, voicingId, inversion, bass, octave],
  );
  const pitches = voicing.notes.map((n) => n.pitch);
  const range = rangeFor(voicing.notes.map((n) => n.midi), 2);
  const lowestPc = TNote.pitchClass(pitches[0] ?? root);
  const displayBass = bass || (lowestPc !== root ? lowestPc : '');
  const symbol = chordSymbol(chord, displayBass || undefined);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  };

  const setRoot = (pc: string) => update({ c: `${pc}${type.synthetic ? '' : type.suffix}`, f: type.synthetic ? f : null });
  const setType = (id: string) => update({ c: `${root}${CHORD_TYPE_MAP[id].suffix}`, f: null, inv: null, v: null });
  const onTension = (t: string) => {
    const nf = toggleTension(chord.type.formula, t);
    const r = resolveFormula(nf);
    if (r.synthetic) update({ c: root, f: nf.join('.'), inv: null });
    else update({ c: `${root}${r.suffix}`, f: null, inv: null });
  };

  const submitSymbol = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseChordSymbol(symbolInput);
    if (!p) {
      setInputError('코드 이름을 해석하지 못했습니다. 예: C, Am7, F#m7b5, Bbmaj9(#11), C/E');
      return;
    }
    setInputError('');
    update({ c: `${p.root}${p.type.synthetic ? '' : p.type.suffix}`, f: p.type.synthetic ? p.type.formula.join('.') : null, bass: p.bass ?? null, inv: null });
  };

  const favId = `${root}${type.suffix}`;
  const isFav = favorites.some((x) => x.kind === 'chord' && x.id === favId);

  const stack = stackStructure(chord);
  const triad = buildChord(root, getChordType(chord.tones.some((t) => t.token === 'b3') ? 'm' : 'maj')!);
  const urlCmp = params.get('cmp');
  const urlCmpId = urlCmp ? parseChordSymbol(urlCmp)?.type.id : undefined;
  const compareIds = [
    ...new Set([...(urlCmpId ? [urlCmpId] : []), ...(type.related ?? []), triad.type.id].filter((id) => id !== type.id && CHORD_TYPE_MAP[id])),
  ];
  const [compareId, setCompareId] = useState<string>(urlCmpId ?? '');
  const cmpId = compareIds.includes(compareId) ? compareId : compareIds[0];
  const cmp = cmpId ? buildChord(root, CHORD_TYPE_MAP[cmpId]) : null;

  const tuning = TUNING_MAP[tuningId] ?? TUNING_MAP.standard;
  const fretMarks = new Map<number, KeyMark>(
    chord.tones.map((t) => [((t.midi % 12) + 12) % 12, { role: t.role, label: fmt(t.pc) }]),
  );

  return (
    <div>
      <PageHeader
        title="코드 탐색기"
        desc="근음과 코드 종류를 고르면 구성음, 공식, 원리를 보여 줍니다. 텐션을 더하거나 빼고 보이싱을 바꿔 소리를 비교해 보세요."
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-4">
          <form onSubmit={submitSymbol} className="flex gap-2">
            <label className="sr-only" htmlFor="chord-input">
              코드 이름 입력
            </label>
            <input
              id="chord-input"
              className="input flex-1"
              placeholder="코드 이름 입력 (예: Cmaj7, F#m7b5, C/E)"
              value={symbolInput}
              onChange={(e) => setSymbolInput(e.target.value)}
            />
            <button className="btn" type="submit">
              보기
            </button>
          </form>
          {inputError ? <p className="text-sm text-[var(--role-root)]">{inputError}</p> : null}
          <RootPicker value={root} onChange={setRoot} />
        </div>
        <div className="space-y-4">
          <ChordTypePicker value={type.id} onChange={setType} />
          <div>
            <span className="label">텐션 추가, 제거</span>
            <div className="flex flex-wrap gap-1">
              {TENSION_TOKENS.map((t) => (
                <button key={t} type="button" className="chip" aria-pressed={chord.type.formula.includes(t)} onClick={() => onTension(t)}>
                  {fmtToken(t)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <section className="mt-6 border-t border-[var(--border)] pt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-2xl font-semibold">{symbol}</h2>
            <p className="muted text-sm">
              {fmt(root)} {type.nameEn}, {type.nameKo}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            aria-pressed={isFav}
            onClick={() =>
              toggleFavorite({ kind: 'chord', id: favId, label: chordSymbol(chord), path: `/explore/chords?c=${encodeURIComponent(favId)}` })
            }
          >
            {isFav ? '즐겨찾기 해제' : '즐겨찾기'}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button className="btn btn-primary" onClick={() => player.run(chordEvents(pitches, 2.2, instrument))}>
            화음 듣기
          </button>
          <button className="btn" onClick={() => player.run(arpeggio(pitches, 0.16, instrument))}>
            아르페지오
          </button>
          {player.playing ? (
            <button className="btn" onClick={player.stop}>
              정지
            </button>
          ) : null}
          <span className="ml-auto">
            <Segmented
              size="sm"
              value={view}
              onChange={setView}
              options={[
                { value: 'piano', label: '피아노' },
                { value: 'guitar', label: '기타 지판' },
                { value: 'both', label: '둘 다' },
              ]}
            />
          </span>
        </div>

        <div className="mt-3 space-y-3">
          {view !== 'guitar' ? <Piano from={range.from} to={range.to} marks={marksFor(voicing.notes)} /> : null}
          {view !== 'piano' ? (
            <div>
              <Fretboard tuning={tuning} marks={fretMarks} spellings={chord.tones.map((t) => t.pc)} frets={12} />
              <p className="faint mt-1 text-xs">
                {tuning.name} 튜닝의 지판에서 구성음이 나오는 모든 위치입니다. 튜닝은{' '}
                <TextLink to="/metal/guitar?tab=fretboard">기타 지판</TextLink> 에서 바꿀 수 있습니다.
              </p>
            </div>
          ) : null}
          <RoleLegend roles={['root', 'third', 'fifth', 'seventh', 'tension', ...(displayBass ? (['bass'] as const) : [])]} />
          <Staff notes={pitches} mode="chord" colors={voicing.notes.map((n) => ROLE_VAR[n.role])} label={`${symbol} 악보`} />
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <span className="label">보이싱</span>
            <Segmented
              size="sm"
              value={voicingId}
              onChange={(v) => update({ v: v === 'stack' ? null : v, inv: null })}
              options={voicings.map((v) => ({ value: v, label: VOICING_INFO[v].name }))}
            />
            <p className="faint mt-1 text-xs">{VOICING_INFO[voicingId].desc}</p>
            {voicing.omitted.length ? (
              <p className="faint mt-1 text-xs">생략한 음: {voicing.omitted.map((t) => `${fmtToken(t)}음`).join(', ')}</p>
            ) : null}
          </div>
          <div className="space-y-3">
            {canInvert ? (
              <div>
                <span className="label">전위</span>
                <Segmented
                  size="sm"
                  value={inversion}
                  onChange={(n) => update({ inv: n ? String(n) : null })}
                  options={chord.tones.slice(0, Math.min(4, chord.tones.length)).map((_, i) => ({
                    value: i,
                    label: i === 0 ? '기본형' : `${i}전위`,
                    title: inversionName(i),
                  }))}
                />
              </div>
            ) : null}
            <div className="flex flex-wrap gap-4">
              <label className="text-sm">
                <span className="label">베이스 음 (슬래시 코드)</span>
                <select className="select" value={bass} onChange={(e) => update({ bass: e.target.value || null })}>
                  <option value="">지정 안 함</option>
                  {PITCH_CLASSES.map((pc) => {
                    const name = chord.tones.find((t) => (t.midi % 12 + 12) % 12 === pc.chroma)?.pc ?? spellChroma(pc.chroma);
                    return (
                      <option key={pc.chroma} value={name}>
                        {fmt(name)}
                      </option>
                    );
                  })}
                </select>
              </label>
              <label className="text-sm">
                <span className="label">옥타브</span>
                <select className="select" value={octave ?? ''} onChange={(e) => update({ oct: e.target.value || null })}>
                  <option value="">자동</option>
                  {[2, 3, 4, 5].map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {displayBass ? (
              <p className="faint text-xs">
                {chord.tones.some((t) => t.pc === displayBass)
                  ? `${fmt(displayBass)} 는 코드 구성음이므로 ${symbol} 은 전위형입니다.`
                  : `${fmt(displayBass)} 는 코드 구성음이 아닙니다. 코드 위에 다른 베이스를 얹은 슬래시 코드입니다.`}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <Section title="구성음">
        <ToneList
          items={chord.tones.map((t) => ({ name: t.pitch, role: t.role, sub: fmtToken(t.token) }))}
          onPlay={(n) => player.run(chordEvents([n], 1.2, instrument))}
        />
        <div className="mt-3">
          <KV
            rows={[
              ['구성음', chord.tones.map((t) => fmt(t.pc)).join(', ')],
              ['구성 공식', chord.tones.map((t) => fmtToken(t.token)).join(', ')],
              ['반음 간격', chord.tones.map((t) => t.semitones).join(', ')],
              ['분류', `${type.nameKo}, 난이도 ${['초급', '중급', '고급'][type.level - 1]}`],
            ]}
          />
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="table-ml">
            <thead>
              <tr>
                <th>도수</th>
                <th>음</th>
                <th>근음에서 반음</th>
                <th>역할</th>
              </tr>
            </thead>
            <tbody>
              {chord.tones.map((t) => (
                <tr key={t.token}>
                  <td className="whitespace-nowrap">{fmtToken(t.token)}</td>
                  <td className="whitespace-nowrap font-medium">{fmt(t.pc)}</td>
                  <td>{t.semitones}</td>
                  <td>
                    <span className="font-medium">{t.roleName}</span> <span className="muted">{t.roleText}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="만들어지는 원리">
        <p className="text-sm">
          {isTertian(chord)
            ? '근음 위에 3도 음정을 차례로 쌓아 만든 화음입니다.'
            : '순수하게 3도만 쌓은 화음은 아닙니다. 3도 자리를 다른 음정으로 바꾸거나(sus), 음을 생략하거나 더한 형태입니다.'}
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-x-1 gap-y-1 text-sm">
          <span className="font-medium">{fmt(chord.tones[0].pc)}</span>
          {stack.map((s, i) => (
            <span key={i} className="inline-flex items-center gap-1">
              <span className="faint text-xs">({s.nameKo})</span>
              <span className="font-medium">{fmt(TNote.pitchClass(s.to))}</span>
            </span>
          ))}
        </p>
        <p className="mt-2 text-sm">{type.summary}</p>
        {type.practical ? (
          <Callout tone="warn">
            <strong>이론과 실제 연주의 차이</strong> {type.practical.reason}
          </Callout>
        ) : null}
        {type.usage ? (
          <p className="mt-2 text-sm">
            <span className="muted">쓰임:</span> {type.usage}
          </p>
        ) : null}
        <p className="faint mt-2 text-xs">소리의 인상은 문맥과 듣는 사람에 따라 다르게 느껴질 수 있습니다.</p>
      </Section>

      {cmp ? (
        <Section title="다른 코드와 비교">
          <Segmented
            size="sm"
            value={cmpId}
            onChange={setCompareId}
            options={compareIds.map((id) => ({ value: id, label: chordSymbol(buildChord(root, CHORD_TYPE_MAP[id])) }))}
          />
          <CompareView a={cmp} b={chord} onPlay={(p) => player.run(withInstrument(p, instrument))} />
        </Section>
      ) : null}

      <Ladder root={root} />

      <Section title="더 알아보기">
        <ul className="space-y-1 text-sm">
          {(type.lessons ?? []).map((l) => (
            <li key={l}>
              <TextLink to={`/learn/${l}`}>관련 학습: {LESSON_MAP[l]?.title ?? l}</TextLink>
            </li>
          ))}
          <li>
            <TextLink to={`/explore/chord-finder?n=${chord.tones.map((t) => encodeURIComponent(t.pc)).join(',')}`}>
              같은 구성음의 다른 해석 보기 (코드 역검색)
            </TextLink>
          </li>
          <li>
            <TextLink to="/library/chords">코드 사전 전체</TextLink>
          </li>
        </ul>
      </Section>
    </div>
  );
}

function CompareView({ a, b, onPlay }: { a: Chord; b: Chord; onPlay: (e: ScheduledEvent[]) => void }) {
  const d = diffChords(a, b);
  const lines = describeDiff(a, b);
  const changedPcs = new Set([...d.added.map((t) => t.pc), ...d.changed.map((c) => c.to.pc)]);
  const pa = a.tones.map((t) => t.pitch);
  const pb = b.tones.map((t) => t.pitch);
  const both = [...a.tones, ...b.tones].map((t) => t.midi);
  const r = rangeFor(both, 2);
  return (
    <div className="mt-3 grid gap-4 md:grid-cols-2">
      <div>
        <p className="text-sm font-medium">
          {chordSymbol(a)} → {chordSymbol(b)}
        </p>
        <ul className="mt-1 space-y-0.5 text-sm">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <p className="faint mt-1 text-xs">공통음: {d.common.map((t) => fmt(t.pc)).join(', ') || '없음'}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button className="btn btn-sm" onClick={() => onPlay(simultaneous(pa, 1.6))}>
            {chordSymbol(a)} 듣기
          </button>
          <button className="btn btn-sm" onClick={() => onPlay(simultaneous(pb, 1.6))}>
            {chordSymbol(b)} 듣기
          </button>
          <button
            className="btn btn-sm"
            onClick={() =>
              onPlay([
                { time: 0, midis: pa.map(midiOf), duration: 1.3, index: 0 },
                { time: 1.5, midis: pb.map(midiOf), duration: 1.6, index: 1 },
              ])
            }
          >
            이어서 비교
          </button>
        </div>
      </div>
      <Piano
        from={r.from}
        to={r.to}
        marks={new Map(b.tones.map((t) => [t.midi, { role: changedPcs.has(t.pc) ? 'added' : t.role, label: fmt(t.pc) } as KeyMark]))}
        height={100}
      />
    </div>
  );
}

function Ladder({ root }: { root: string }) {
  const [ladder, setLadder] = useState<keyof typeof LADDERS>('major');
  const [step, setStep] = useState(0);
  const player = usePlayer();
  const ids = LADDERS[ladder].ids;
  const s = Math.min(step, ids.length - 1);
  const chords = ids.map((id) => buildChord(root, CHORD_TYPE_MAP[id]));
  const cur = chords[s];
  const prev = s > 0 ? chords[s - 1] : null;
  const d = prev ? diffChords(prev, cur) : null;
  const newPcs = new Set(d ? [...d.added.map((t) => t.pc), ...d.changed.map((c) => c.to.pc)] : []);
  const r = rangeFor(chords[chords.length - 1].tones.map((t) => t.midi), 2);
  const marks = new Map(cur.tones.map((t) => [t.midi, { role: newPcs.has(t.pc) ? 'added' : t.role, label: fmt(t.pc) } as KeyMark]));

  return (
    <Section title="단계별 확장">
      <p className="muted mb-2 text-sm">3도를 하나씩 더 쌓으며 소리가 어떻게 바뀌는지 들어 보세요. 새로 더해지거나 바뀐 음은 노란색입니다.</p>
      <Segmented
        size="sm"
        value={ladder}
        onChange={(v) => {
          setLadder(v);
          setStep(0);
        }}
        options={Object.entries(LADDERS).map(([k, v]) => ({ value: k as keyof typeof LADDERS, label: v.label }))}
      />
      <ol className="mt-3 flex flex-wrap gap-1">
        {chords.map((c, i) => (
          <li key={c.symbol}>
            <button type="button" className="chip" aria-pressed={i === s} onClick={() => setStep(i)}>
              {chordSymbol(c)}
            </button>
          </li>
        ))}
      </ol>
      <div className="mt-3">
        <Piano from={r.from} to={r.to} marks={marks} height={110} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button className="btn btn-sm btn-primary" onClick={() => player.run(simultaneous(cur.tones.map((t) => t.pitch), 2))}>
          {chordSymbol(cur)} 듣기
        </button>
        {prev ? (
          <button
            className="btn btn-sm"
            onClick={() =>
              player.run([
                { time: 0, midis: prev.tones.map((t) => t.midi), duration: 1.4, index: 0 },
                { time: 1.6, midis: cur.tones.map((t) => t.midi), duration: 1.8, index: 1 },
              ])
            }
          >
            이전 단계와 비교
          </button>
        ) : null}
        <button className="btn btn-sm" disabled={s === 0} onClick={() => setStep(s - 1)}>
          이전
        </button>
        <button className="btn btn-sm" disabled={s === ids.length - 1} onClick={() => setStep(s + 1)}>
          다음
        </button>
        <Link className="link text-sm" to={`/explore/chords?c=${encodeURIComponent(cur.symbol)}`}>
          이 코드 자세히
        </Link>
      </div>
      <p className="mt-2 text-sm">
        {fmt(root)}
        {fmtSuffix(cur.type.suffix)}: {cur.tones.map((t) => fmt(t.pc)).join(', ')}
      </p>
      {prev ? (
        <ul className="muted mt-1 text-sm">
          {describeDiff(prev, cur).map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : null}
      {cur.type.practical ? <More summary="실제 연주에서는">{cur.type.practical.reason}</More> : null}
    </Section>
  );
}
