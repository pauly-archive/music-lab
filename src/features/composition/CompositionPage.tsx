import { owner, readRecord, writeRecord } from '@/store/recordScope';
/**
 * 작곡 실험실
 * 마디마다 코드를 고르고, 피아노 롤에 멜로디를 찍고, 반주 패턴을 골라 함께 들어 본다.
 * 작업은 이 브라우저에 저장하고 JSON 이나 MIDI 파일로 내보낼 수 있다.
 */
import { BpmInput } from '@/components/BpmInput';
import { useEffect, useState } from 'react';
import { More, Note, PageHeader, Section, Segmented, cn } from '@/components/ui';
import { fmtSymbol } from '@/engine/theory/chords/build';
import { parseChordSymbol } from '@/engine/theory/chords/parse';
import {
  ACCOMP_LABEL,
  EXAMPLE,
  ROLL_HIGH,
  ROLL_LOW,
  ROMAN_CHOICES,
  STEPS_PER_BAR,
  chordOfBar,
  compositionEvents,
  inScale,
  isChordTone,
  isComposition,
  noteLabel,
  noteMidi,
  placeNote,
  removeNote,
  resizeBars,
  toMidiFile,
  type Accomp,
  type Composition,
} from '@/engine/theory/composition';
import { playNotes, usePlayer } from '@/hooks/useAudio';

const KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const STORE = 'compositions';
const CURRENT = 'composition-current';

const LENGTHS = [
  { value: 1, label: '8분' },
  { value: 2, label: '4분' },
  { value: 3, label: '점4분' },
  { value: 4, label: '2분' },
  { value: 8, label: '온음표' },
];

interface Saved {
  id: string;
  savedAt: string;
  data: Composition;
}

function loadSaved(): Saved[] {
  try {
    const raw = JSON.parse(readRecord(STORE) ?? '[]') as Saved[];
    return Array.isArray(raw) ? raw.filter((s) => isComposition(s.data)) : [];
  } catch {
    return [];
  }
}

function loadCurrent(): Composition {
  try {
    const raw = JSON.parse(readRecord(CURRENT) ?? 'null');
    return isComposition(raw) ? raw : EXAMPLE;
  } catch {
    return EXAMPLE;
  }
}

const show = (symbol: string) => {
  const p = parseChordSymbol(symbol);
  return p ? fmtSymbol(p.root, p.type.suffix, p.bass) : symbol;
};

function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function CompositionPage() {
  const player = usePlayer();
  const [scope] = useState(owner);
  const [c, setC] = useState<Composition>(loadCurrent);
  const [len, setLen] = useState(2);
  const [saved, setSaved] = useState<Saved[]>(loadSaved);
  const [msg, setMsg] = useState('');

  // 고치는 대로 지금 작업을 브라우저에 남겨 둔다
  useEffect(() => {
    if (readRecord(CURRENT, scope) !== null || c !== EXAMPLE) writeRecord(CURRENT, JSON.stringify(c), scope);
  }, [c, scope]);

  const update = (patch: Partial<Composition>) => {
    player.stop();
    setC((x) => ({ ...x, ...patch }));
  };
  const total = c.bars * STEPS_PER_BAR;
  const rows = Array.from({ length: ROLL_HIGH - ROLL_LOW + 1 }, (_, i) => ROLL_HIGH - i);
  const activeStep = player.playing ? player.step : null;

  const play = (loop: boolean) => {
    const { events, length } = compositionEvents(c);
    if (loop) void player.loop(events, length);
    else void player.run(events);
  };

  const clickCell = (step: number, off: number) => {
    setC((x) => ({ ...x, melody: placeNote(x.melody, { step, len, off }, total) }));
    void playNotes([noteMidi(c, off)], 0.5, 'piano');
  };

  const save = () => {
    const entry: Saved = { id: String(Date.now()), savedAt: new Date().toISOString(), data: c };
    const next = [entry, ...saved.filter((s) => s.data.title !== c.title)].slice(0, 20);
    writeRecord(STORE, JSON.stringify(next), scope);
    setSaved(next);
    setMsg(`"${c.title}"을 이 브라우저에 저장했습니다.`);
  };

  const importJson = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      if (!isComposition(data)) throw new Error('bad');
      update(data);
      setMsg('파일을 불러왔습니다.');
    } catch {
      setMsg('작곡 실험실에서 내보낸 JSON 파일이 아니라서 불러오지 못했습니다.');
    }
  };

  const chordTones = c.melody.filter((n) => isChordTone(c, n)).length;

  return (
    <div>
      <PageHeader title="작곡 실험실" desc="마디마다 코드를 고르고 그 위에 멜로디를 찍어 봅니다. 반주 패턴을 붙여 바로 들어 보고, 조를 바꾸거나 MIDI 파일로 내보낼 수 있습니다." />

      <Section title="곡 설정">
        <div className="flex flex-wrap items-end gap-3">
          <label>
            <span className="label">제목</span>
            <input className="input w-40" value={c.title} maxLength={40} onChange={(e) => setC({ ...c, title: e.target.value })} />
          </label>
          <label>
            <span className="label">조</span>
            <select className="input" value={c.key} onChange={(e) => update({ key: e.target.value })}>
              {KEYS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          <Segmented
            label="장조와 단조"
            value={c.mode}
            onChange={(mode) => update({ mode, chords: c.chords.map((r) => (ROMAN_CHOICES[mode].includes(r) ? r : mode === 'major' ? 'I' : 'i')) })}
            options={[
              { value: 'major', label: '장조' },
              { value: 'minor', label: '단조' },
            ]}
          />
          <div>
            <span className="label">빠르기 (BPM)</span>
            <BpmInput value={c.bpm} onChange={(v) => update({ bpm: v })} min={40} max={200} />
          </div>
          <label>
            <span className="label">마디 수</span>
            <select className="input" value={c.bars} onChange={(e) => (player.stop(), setC(resizeBars(c, Number(e.target.value))))}>
              {[2, 4, 8].map((n) => (
                <option key={n} value={n}>
                  {n}마디
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">반주</span>
            <select className="input" value={c.accomp} onChange={(e) => update({ accomp: e.target.value as Accomp })}>
              {(Object.keys(ACCOMP_LABEL) as Accomp[]).map((a) => (
                <option key={a} value={a}>
                  {ACCOMP_LABEL[a]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="muted mt-2 text-sm">멜로디는 으뜸음에서 떨어진 거리로 저장합니다. 그래서 조를 바꾸면 멜로디와 코드가 함께 옮겨집니다. 4/4박자이고 한 칸은 8분음표입니다.</p>
      </Section>

      <Section title="코드 진행">
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(c.bars, 8)}, minmax(0, 1fr))` }}>
          {c.chords.map((r, bar) => {
            const ch = chordOfBar(c, bar);
            return (
              <div key={bar} className="panel p-2">
                <div className="faint text-xs">{bar + 1}마디</div>
                <select
                  className="input mt-1 w-full"
                  aria-label={`${bar + 1}마디 코드`}
                  value={r}
                  onChange={(e) => {
                    const chords = [...c.chords];
                    chords[bar] = e.target.value;
                    update({ chords });
                  }}
                >
                  {ROMAN_CHOICES[c.mode].map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                </select>
                <div className="mt-1 font-medium">{ch ? show(ch.symbol) : ''}</div>
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="멜로디">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Segmented label="음 길이" value={len} onChange={setLen} options={LENGTHS} />
          <span className="grow" />
          <button type="button" className="btn btn-primary" onClick={() => play(false)}>
            재생
          </button>
          <button type="button" className="btn" onClick={() => play(true)}>
            반복
          </button>
          <button type="button" className="btn" onClick={() => player.stop()} disabled={!player.playing}>
            정지
          </button>
          {player.loading ? <span className="faint text-sm">악기 소리 불러오는 중</span> : null}
        </div>
        <p className="muted mb-2 text-sm">
          빈 칸을 누르면 고른 길이의 음이 들어가고, 음을 누르면 지워집니다. 멜로디는 한 번에 한 음만 나오므로 겹치는 음은 새 음으로 바뀝니다. 색이 진한 음은 그 마디 코드의 구성음이고, 테두리만 있는 음은 코드 밖의 음입니다.
        </p>
        <p className="faint mb-1 text-xs sm:hidden">휴대폰에서는 격자를 옆으로 밀어 뒤의 마디를 봅니다.</p>
        <div className="overflow-x-auto">
          <div
            className="relative grid select-none"
            style={{ gridTemplateColumns: `3.2rem repeat(${total}, minmax(1.5rem, 1fr))`, gridTemplateRows: `repeat(${rows.length}, 1.5rem)`, minWidth: `${3.2 + total * 1.5}rem` }}
          >
            {rows.map((off, r) => (
              <RollRow key={off} off={off} row={r} c={c} total={total} activeStep={activeStep} onCell={clickCell} />
            ))}
            {c.melody.map((n) => {
              const tone = isChordTone(c, n);
              const r = ROLL_HIGH - n.off;
              if (r < 0 || r >= rows.length) return null;
              const on = activeStep !== null && activeStep >= n.step && activeStep < n.step + n.len;
              return (
                <button
                  key={`${n.step}:${n.off}`}
                  type="button"
                  title={`${noteLabel(c, n.off)}, ${tone ? '코드 구성음' : '코드 밖의 음'}. 누르면 지웁니다.`}
                  onClick={() => setC((x) => ({ ...x, melody: removeNote(x.melody, n.step, n.off) }))}
                  className={cn('z-10 m-px rounded-sm border text-left text-[10px] leading-none', tone ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]' : 'border-[var(--accent)] bg-[var(--bg)]', on && 'ring-2 ring-[var(--playing)]')}
                  style={{ gridRow: r + 1, gridColumn: `${n.step + 2} / span ${n.len}` }}
                >
                  <span className="px-0.5">{noteLabel(c, n.off).replace(/\d+$/, '')}</span>
                </button>
              );
            })}
          </div>
        </div>
        <p className="faint mt-2 text-xs">
          음 {c.melody.length}개 중 {chordTones}개가 코드 구성음입니다. 강박에 구성음을 두고 약박에 지나가는 음을 두면 멜로디가 코드와 잘 어울립니다.
        </p>
      </Section>

      <Section title="저장과 내보내기">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-primary" onClick={save}>
            저장
          </button>
          <button type="button" className="btn" onClick={() => download(`${c.title || 'music-lab'}.mid`, toMidiFile(c).buffer as ArrayBuffer, 'audio/midi')}>
            MIDI 내보내기
          </button>
          <button type="button" className="btn" onClick={() => download(`${c.title || 'music-lab'}.json`, JSON.stringify(c, null, 2), 'application/json')}>
            JSON 내보내기
          </button>
          <label className="btn">
            JSON 불러오기
            <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && void importJson(e.target.files[0])} />
          </label>
          <button type="button" className="btn btn-ghost" onClick={() => update({ melody: [] })}>
            멜로디 지우기
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => update(EXAMPLE)}>
            예시로 되돌리기
          </button>
        </div>
        {msg ? <p className="mt-2 text-sm">{msg}</p> : null}
        {saved.length ? (
          <ul className="mt-3 divide-y divide-[var(--border)] text-sm">
            {saved.map((s) => (
              <li key={s.id} className="flex items-center gap-2 py-1.5">
                <span className="font-medium">{s.data.title || '제목 없음'}</span>
                <span className="faint text-xs">
                  {s.data.key} {s.data.mode === 'major' ? '장조' : '단조'}, {s.data.bars}마디, {new Date(s.savedAt).toLocaleString('ko-KR')}
                </span>
                <span className="grow" />
                <button type="button" className="btn btn-sm" onClick={() => (update(s.data), setMsg(`"${s.data.title}"을 불러왔습니다.`))}>
                  불러오기
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => {
                    const next = saved.filter((x) => x.id !== s.id);
                    writeRecord(STORE, JSON.stringify(next), scope);
                    setSaved(next);
                  }}
                >
                  삭제
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="faint mt-3 text-sm">저장한 작업이 아직 없습니다.</p>
        )}
        <Note>저장한 작업은 공통 서버 계정으로 로그인하면 다른 기기와 자동으로 맞추고, 로그인하지 않으면 이 브라우저에만 남습니다. 로그인 없이 다른 기기로 옮기려면 JSON 파일로 내보낸 뒤 그 기기에서 불러오세요. MIDI 파일은 멜로디, 코드, 베이스를 각각 다른 트랙에 담아 다른 음악 프로그램에서 열 수 있습니다.</Note>
      </Section>

      <More summary="멜로디를 만들 때 도움이 되는 방법">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>마디 첫 박에는 그 마디 코드의 구성음을 두면 안정적으로 들립니다.</li>
          <li>구성음 사이를 음계 음으로 한 칸씩 이으면 지나가는 음이 되어 자연스럽게 움직입니다.</li>
          <li>같은 리듬을 두 번 쓰고 음높이만 바꾸면 듣는 사람이 따라오기 쉬운 멜로디가 됩니다.</li>
          <li>마지막 마디는 으뜸음이나 으뜸화음의 구성음으로 끝내면 끝난 느낌이 납니다.</li>
        </ul>
      </More>
    </div>
  );
}

function RollRow({ off, row, c, total, activeStep, onCell }: { off: number; row: number; c: Composition; total: number; activeStep: number | null; onCell: (step: number, off: number) => void }) {
  const scale = inScale(c.mode, off);
  const tonic = ((off % 12) + 12) % 12 === 0;
  // 음이 놓인 칸은 그 음 단추가 덮으므로 누를 수 없는 칸으로 두고 음 단추로 지웁니다.
  const covered = new Set<number>();
  for (const n of c.melody) if (n.off === off) for (let k = n.step; k < n.step + n.len; k++) covered.add(k);
  const cellClass = (s: number) =>
    cn(
      'border-b border-[var(--border)]',
      s % STEPS_PER_BAR === 0 ? 'border-l-2 border-l-[var(--border-strong)]' : s % 2 === 0 ? 'border-l border-l-[var(--border)]' : '',
      scale ? 'bg-[var(--bg-subtle)]' : '',
      activeStep === s && 'bg-[var(--accent-soft)]',
    );
  return (
    <>
      <div className={cn('sticky left-0 z-20 border-b border-[var(--border)] bg-[var(--canvas)] pr-1 text-right text-[10px] leading-6', tonic ? 'font-semibold' : scale ? '' : 'faint')} style={{ gridRow: row + 1, gridColumn: 1 }}>
        {noteLabel(c, off)}
      </div>
      {Array.from({ length: total }, (_, s) =>
        covered.has(s) ? (
          <div key={s} aria-hidden className={cellClass(s)} style={{ gridRow: row + 1, gridColumn: s + 2 }} />
        ) : (
          <button
            key={s}
            type="button"
            aria-label={`${Math.floor(s / STEPS_PER_BAR) + 1}마디 ${(s % STEPS_PER_BAR) + 1}번째 칸 ${noteLabel(c, off)}`}
            onClick={() => onCell(s, off)}
            className={cellClass(s)}
            style={{ gridRow: row + 1, gridColumn: s + 2 }}
          />
        ),
      )}
    </>
  );
}
