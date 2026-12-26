import { useState } from 'react';
import { BpmInput } from '@/components/BpmInput';
import { Link, useSearchParams } from 'react-router-dom';
import { Piano, type KeyMark, type MarkRole } from '@/components/piano/Piano';
import { RootPicker } from '@/components/music';
import { Field, More, Note, PageHeader, Segmented, Tabs, cn } from '@/components/ui';
import type { ScheduledEvent } from '@/engine/audio/engine';
import { buildChord, chordSymbol } from '@/engine/theory/chords/build';
import { parseChordSymbol } from '@/engine/theory/chords/parse';
import { fmt, koreanKeyName } from '@/engine/theory/notes';
import {
  analyzeChordInKey,
  bassMidi,
  PROGRESSION_PRESETS,
  presetSymbols,
  romanToSymbol,
  transposeSymbol,
  voiceLead,
  type ChordAnalysis,
  type KeyMode,
} from '@/engine/theory/progression';
import { usePlayer } from '@/hooks/useAudio';
import { useProgress } from '@/store/progress';
import { useSettings } from '@/store/settings';

interface Step {
  id: string;
  symbol: string;
  beats: number;
}

type Style = 'block' | 'arp' | 'beat' | 'waltz';

export interface ProgressionData {
  tonic: string;
  mode: KeyMode;
  bpm: number;
  meter: number;
  style: Style;
  steps: { symbol: string; beats: number }[];
}

const STYLE_LABEL: Record<Style, string> = {
  block: '블록 코드',
  arp: '분산화음',
  beat: '4비트 반주',
  waltz: '왈츠 (3박)',
};

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const toSteps = (symbols: string[], beats: number): Step[] => symbols.map((symbol) => ({ id: uid(), symbol, beats }));

const PALETTE: Record<KeyMode, { diatonic3: string[]; diatonic4: string[]; secondary: string[]; borrowed: string[] }> = {
  major: {
    diatonic3: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'],
    diatonic4: ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viiø7'],
    secondary: ['V7/ii', 'V7/iii', 'V7/IV', 'V7/V', 'V7/vi'],
    borrowed: ['iv', 'bVI', 'bVII', 'bIII', 'iiø7', 'iv7'],
  },
  minor: {
    diatonic3: ['i', 'ii°', 'bIII', 'iv', 'v', 'bVI', 'bVII'],
    diatonic4: ['i7', 'iiø7', 'bIIImaj7', 'iv7', 'V7', 'bVImaj7', 'bVII7'],
    secondary: ['V7/iv', 'V7/bVI', 'V7/bIII', 'V7/bVII', 'vii°7'],
    borrowed: ['I', 'IV', 'ii', 'V', 'bII'],
  },
};

export default function ProgressionLabPage() {
  const labels = useSettings((s) => s.noteLabels);
  const { progressions, saveProgression } = useProgress();
  const player = usePlayer();
  const [params] = useSearchParams();
  // 내 학습에서 '열기'로 들어오면 저장한 진행을 처음 상태로 쓴다
  const [initial] = useState<ProgressionData | null>(() => {
    const id = params.get('load');
    const saved = id ? useProgress.getState().progressions.find((x) => x.id === id) : undefined;
    if (saved) return saved.data as ProgressionData;
    // 곡 분석 등 다른 화면에서 ?chords=F,Am,Bb&key=F&mode=major&bpm=80&beats=4 로 진행을 넘길 수 있다
    const chords = (params.get('chords') ?? '').split(',').map((x) => x.trim()).filter((x) => parseChordSymbol(x));
    if (!chords.length) return null;
    const key = params.get('key') ?? 'C';
    const beats = Number(params.get('beats')) || 4;
    return {
      tonic: parseChordSymbol(key)?.root ?? 'C',
      mode: params.get('mode') === 'minor' ? 'minor' : 'major',
      bpm: Math.max(40, Math.min(240, Number(params.get('bpm')) || 90)),
      meter: 4,
      style: 'block',
      steps: chords.slice(0, 32).map((symbol) => ({ symbol, beats })),
    } as ProgressionData;
  });
  const [tonic, setTonic] = useState(initial?.tonic ?? 'C');
  const [mode, setMode] = useState<KeyMode>(initial?.mode ?? 'major');
  const [bpm, setBpm] = useState(initial?.bpm ?? 90);
  const [meter, setMeter] = useState(initial?.meter ?? 4);
  const [style, setStyle] = useState<Style>(initial?.style ?? 'block');
  const [click, setClick] = useState(false);
  const [lead, setLead] = useState(true);
  const [steps, setSteps] = useState<Step[]>(() =>
    initial ? initial.steps.map((x) => ({ id: uid(), symbol: x.symbol, beats: x.beats })) : toSteps(presetSymbols(PROGRESSION_PRESETS[0], 'C'), 4),
  );
  const [sel, setSel] = useState<string | null>(null);
  const [palette, setPalette] = useState<'d3' | 'd4' | 'sec' | 'bor' | 'text'>('d3');
  const [text, setText] = useState('');
  const [textErr, setTextErr] = useState('');
  const [presetId, setPresetId] = useState(PROGRESSION_PRESETS[0].id);
  const [transposeTo, setTransposeTo] = useState('G');
  const [saveName, setSaveName] = useState('');
  const [loadId, setLoadId] = useState('');
  const [message, setMessage] = useState('');

  const analyses: (ChordAnalysis | null)[] = steps.map((s) => analyzeChordInKey(s.symbol, tonic, mode));
  const voicings = (() => {
    const out: { upper: number[]; bass: number }[] = [];
    let prev: number[] | null = null;
    for (const a of analyses) {
      if (!a) {
        out.push({ upper: [], bass: 48 });
        continue;
      }
      const upper: number[] = lead ? voiceLead(a.chord, prev) : a.chord.tones.slice(0, 4).map((t) => t.midi);
      out.push({ upper, bass: bassMidi(a.chord, a.bass) });
      prev = upper;
    }
    return out;
  })();

  const playingIdx = player.playing ? player.step : null;
  const selIdx = steps.findIndex((s) => s.id === sel);
  const showIdx = playingIdx ?? (selIdx >= 0 ? selIdx : 0);
  const showA = analyses[showIdx];
  const showV = voicings[showIdx];

  const marks = new Map<number, KeyMark>();
  if (showA && showV) {
    for (const m of showV.upper) {
      const tone = showA.chord.tones.find((t) => (t.midi - m) % 12 === 0);
      marks.set(m, { role: (tone?.role ?? 'other') as MarkRole, label: tone ? fmt(tone.pc) : undefined });
    }
    const bassPc = showA.bass ?? showA.chord.root;
    const bassTone = showA.chord.tones.find((t) => t.pc === bassPc);
    marks.set(showV.bass, { role: (bassTone?.role ?? 'other') as MarkRole, label: fmt(bassPc) });
  }

  const buildEvents = (): { events: ScheduledEvent[]; length: number } => {
    const spb = 60 / bpm;
    const events: ScheduledEvent[] = [];
    let beat = 0;
    steps.forEach((s, i) => {
      const v = voicings[i];
      if (!v || !v.upper.length) {
        beat += s.beats;
        return;
      }
      const t0 = beat * spb;
      const dur = s.beats * spb;
      if (style === 'block') {
        events.push({ time: t0, midis: [v.bass, ...v.upper], duration: dur * 0.95, instrument: 'piano', index: i });
      } else if (style === 'arp') {
        const seq = [v.bass, ...v.upper, ...v.upper.slice(1, -1).reverse()];
        for (let k = 0; k < s.beats * 2; k++) {
          events.push({ time: t0 + (k * spb) / 2, midis: [seq[k % seq.length]], duration: spb * 0.9, instrument: 'piano', index: i, velocity: k === 0 ? 0.9 : 0.65 });
        }
      } else {
        const group = style === 'waltz' ? 3 : 2;
        for (let k = 0; k < s.beats; k++) {
          const tk = t0 + k * spb;
          const fifth = v.bass + 7 <= 55 ? v.bass + 7 : v.bass - 5;
          if (k % group === 0) events.push({ time: tk, midis: [k === 0 ? v.bass : fifth], duration: spb * 0.95, instrument: 'piano', index: i, velocity: 0.85 });
          if (style === 'beat' || k % group !== 0) events.push({ time: tk, midis: v.upper, duration: spb * 0.55, instrument: 'piano', index: i, velocity: 0.55 });
        }
      }
      if (click) {
        for (let k = 0; k < s.beats; k++) {
          const accent = (beat + k) % meter === 0;
          events.push({ time: t0 + k * spb, midis: [accent ? 84 : 79], duration: 0.05, instrument: accent ? 'click-accent' : 'click', index: i });
        }
      }
      beat += s.beats;
    });
    return { events, length: beat * spb };
  };

  const play = () => {
    const { events } = buildEvents();
    if (events.length) player.run(events);
  };
  const loop = () => {
    const { events, length } = buildEvents();
    if (events.length) player.loop(events, length);
  };

  const insert = (symbol: string) => {
    const step = { id: uid(), symbol, beats: meter };
    setSteps((prev) => {
      const i = prev.findIndex((s) => s.id === sel);
      if (i < 0) return [...prev, step];
      return [...prev.slice(0, i + 1), step, ...prev.slice(i + 1)];
    });
    setSel(step.id);
  };
  const addRoman = (r: string) => {
    const s = romanToSymbol(r, tonic);
    if (s) insert(s);
  };
  const addText = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseChordSymbol(text);
    if (!p) {
      setTextErr('코드를 읽을 수 없습니다. 예: Am7, F#m7b5, C/E');
      return;
    }
    setTextErr('');
    insert(`${p.root}${p.type.suffix}${p.bass ? `/${p.bass}` : ''}`);
    setText('');
  };
  const update = (id: string, patch: Partial<Step>) => setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const move = (id: string, d: -1 | 1) =>
    setSteps((prev) => {
      const i = prev.findIndex((s) => s.id === id);
      const j = i + d;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const remove = (id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id));
    setSel(null);
  };

  const loadPreset = () => {
    const p = PROGRESSION_PRESETS.find((x) => x.id === presetId)!;
    const t = p.mode === mode ? tonic : p.mode === 'major' ? 'C' : 'A';
    player.stop();
    setMode(p.mode);
    setTonic(t);
    setSteps(toSteps(presetSymbols(p, t), meter));
    setSel(null);
  };
  const transpose = () => {
    player.stop();
    setSteps((prev) => prev.map((s) => ({ ...s, symbol: transposeSymbol(s.symbol, tonic, transposeTo) })));
    setTonic(transposeTo);
  };
  const save = () => {
    const name = saveName.trim() || `${koreanKeyName(tonic, mode)} ${steps.map((s) => s.symbol).join(' ')}`.slice(0, 60);
    const data: ProgressionData = { tonic, mode, bpm, meter, style, steps: steps.map(({ symbol, beats }) => ({ symbol, beats })) };
    saveProgression({ id: uid(), name, data });
    setSaveName('');
    setMessage(`"${name}" 저장됨`);
  };
  const load = () => {
    const p = progressions.find((x) => x.id === loadId);
    if (!p) return;
    const d = p.data as ProgressionData;
    player.stop();
    setTonic(d.tonic);
    setMode(d.mode);
    setBpm(d.bpm);
    setMeter(d.meter);
    setStyle(d.style);
    setSteps(d.steps.map((s) => ({ id: uid(), symbol: s.symbol, beats: s.beats })));
    setSel(null);
    setMessage(`"${p.name}" 불러옴`);
  };

  const pal = PALETTE[mode];
  const totalBeats = steps.reduce((a, s) => a + s.beats, 0);

  return (
    <div>
      <PageHeader title="코드 진행 실험실" desc="코드를 쌓아 진행을 만들고, 로마 숫자와 기능으로 분석합니다." />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-3">
          <RootPicker value={tonic} onChange={setTonic} label="조 (으뜸음)" />
          <div className="flex flex-wrap items-end gap-3">
            <Field label="장단조">
              <Segmented value={mode} onChange={setMode} options={[{ value: 'major' as const, label: '장조' }, { value: 'minor' as const, label: '단조' }]} />
            </Field>
            <div>
              <span className="label">템포 (BPM)</span>
              <BpmInput value={bpm} onChange={setBpm} min={40} max={200} />
            </div>
            <Field label="박자">
              <select className="select" aria-label="박자" value={meter} onChange={(e) => setMeter(Number(e.target.value))}>
                <option value={2}>2/4</option>
                <option value={3}>3/4</option>
                <option value={4}>4/4</option>
              </select>
            </Field>
            <Field label="반주">
              <select className="select" aria-label="반주" value={style} onChange={(e) => setStyle(e.target.value as Style)}>
                {(Object.keys(STYLE_LABEL) as Style[]).map((s) => (
                  <option key={s} value={s}>
                    {STYLE_LABEL[s]}
                  </option>
                ))}
              </select>
            </Field>
            <label className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" checked={click} onChange={(e) => setClick(e.target.checked)} /> 메트로놈
            </label>
            <label className="flex items-center gap-1.5 text-sm" title="이전 코드와 가까운 자리바꿈을 골라 이동을 줄입니다">
              <input type="checkbox" checked={lead} onChange={(e) => setLead(e.target.checked)} /> 성부 진행 보이싱
            </label>
          </div>
        </div>
        <div className="panel-subtle space-y-2 p-3 text-sm">
          <div className="flex gap-2">
            <select className="select min-w-0 flex-1" value={presetId} onChange={(e) => setPresetId(e.target.value)} aria-label="프리셋">
              {PROGRESSION_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button className="btn btn-sm" onClick={loadPreset}>
              프리셋 적용
            </button>
          </div>
          <p className="faint text-xs">{PROGRESSION_PRESETS.find((p) => p.id === presetId)?.note}</p>
          <div className="flex items-center gap-2">
            <span className="muted">조옮김</span>
            <select className="select" value={transposeTo} onChange={(e) => setTransposeTo(e.target.value)} aria-label="옮길 조">
              {['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'].map((k) => (
                <option key={k} value={k}>
                  {fmt(k)}
                </option>
              ))}
            </select>
            <button className="btn btn-sm" onClick={transpose}>
              옮기기
            </button>
          </div>
          <div className="flex gap-2">
            <input className="input min-w-0 flex-1" placeholder="이름 (선택)" value={saveName} onChange={(e) => setSaveName(e.target.value)} aria-label="저장 이름" />
            <button className="btn btn-sm" onClick={save} disabled={!steps.length}>
              저장
            </button>
          </div>
          <div className="flex gap-2">
            <select className="select min-w-0 flex-1" value={loadId} onChange={(e) => setLoadId(e.target.value)} aria-label="저장한 진행">
              <option value="">저장한 진행 ({progressions.length})</option>
              {progressions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button className="btn btn-sm" onClick={load} disabled={!loadId}>
              불러오기
            </button>
          </div>
          {message ? <p className="faint text-xs">{message}</p> : null}
          <Link to="/my/progressions" className="link text-xs">
            저장한 진행 관리
          </Link>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button className="btn btn-primary" onClick={play} disabled={!steps.length}>
          재생
        </button>
        <button className="btn" onClick={loop} disabled={!steps.length}>
          반복 재생
        </button>
        <button className="btn" onClick={player.stop} disabled={!player.playing}>
          정지
        </button>
        <span className="faint ml-2 text-xs">
          {koreanKeyName(tonic, mode)}, 코드 {steps.length}개, {totalBeats}박 ({(totalBeats / meter).toFixed(totalBeats % meter ? 1 : 0)}마디)
        </span>
      </div>

      <ol className="mt-3 flex flex-wrap gap-2" aria-label="코드 진행">
        {steps.map((s, i) => {
          const a = analyses[i];
          const active = playingIdx === i;
          return (
            <li key={s.id}>
              <button
                className={cn(
                  'flex min-w-[88px] flex-col items-start rounded-md border px-2.5 py-1.5 text-left',
                  s.id === sel ? 'border-[var(--accent)]' : 'border-[var(--border-strong)]',
                  active ? 'bg-[var(--playing)] text-black' : 'bg-[var(--bg)]',
                )}
                style={{ width: `${Math.max(88, s.beats * 26)}px` }}
                onClick={() => setSel(s.id === sel ? null : s.id)}
                aria-pressed={s.id === sel}
              >
                <span className="sr-only">{i + 1}번째 코드 </span>
                <span className="text-base font-semibold">{a ? fmt(a.symbol) : s.symbol}</span>
                <span className="text-xs">
                  {a?.roman ?? '?'}
                  {a?.fn ? <span className={active ? '' : 'muted'}> {a.fn}</span> : null}
                </span>
                <span className={cn('text-[11px]', active ? '' : a?.diatonic ? 'faint' : 'text-[var(--role-seventh)]')}>{a ? (a.diatonic ? '조 안' : a.kind) : '해석 불가'}</span>
                <span className={cn('text-[11px]', active ? '' : 'faint')}>{s.beats}박</span>
              </button>
            </li>
          );
        })}
        {!steps.length ? <li className="faint text-sm">아래에서 코드를 추가하세요.</li> : null}
      </ol>

      {selIdx >= 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="muted">{selIdx + 1}번째 코드</span>
          <button className="btn btn-sm" onClick={() => move(sel!, -1)} disabled={selIdx === 0} aria-label="앞으로 이동">
            앞으로
          </button>
          <button className="btn btn-sm" onClick={() => move(sel!, 1)} disabled={selIdx === steps.length - 1} aria-label="뒤로 이동">
            뒤로
          </button>
          <select className="select" value={steps[selIdx].beats} onChange={(e) => update(sel!, { beats: Number(e.target.value) })} aria-label="길이">
            {[1, 2, 3, 4, 6, 8].map((b) => (
              <option key={b} value={b}>
                {b}박
              </option>
            ))}
          </select>
          <button className="btn btn-sm" onClick={() => remove(sel!)}>
            삭제
          </button>
          <span className="faint text-xs">새 코드는 선택한 코드 뒤에 들어갑니다.</span>
        </div>
      ) : null}

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <Tabs
            value={palette}
            onChange={setPalette}
            tabs={[
              { value: 'd3', label: '다이어토닉 3화음' },
              { value: 'd4', label: '다이어토닉 7화음' },
              { value: 'sec', label: '세컨더리 도미넌트' },
              { value: 'bor', label: mode === 'major' ? '차용화음' : '같은으뜸음 장조' },
              { value: 'text', label: '직접 입력' },
            ]}
          />
          <div className="mt-2 flex flex-wrap gap-1">
            {palette === 'text' ? (
              <form onSubmit={addText} className="flex flex-wrap items-center gap-2">
                <input className="input w-40" value={text} onChange={(e) => setText(e.target.value)} placeholder="예: F#m7b5" aria-label="코드 입력" />
                <button className="btn btn-sm" type="submit">
                  추가
                </button>
                {textErr ? <span className="text-xs text-[var(--bad)]">{textErr}</span> : null}
              </form>
            ) : (
              (palette === 'd3' ? pal.diatonic3 : palette === 'd4' ? pal.diatonic4 : palette === 'sec' ? pal.secondary : pal.borrowed).map((r) => {
                const sym = romanToSymbol(r, tonic);
                if (!sym) return null;
                const p = parseChordSymbol(sym);
                return (
                  <button key={r} className="btn flex-col px-2 py-1" onClick={() => addRoman(r)} title={`${r} 추가`}>
                    <span className="muted text-[11px]">{r.replace(/b(?=[IV])/g, '♭')}</span>
                    <span className="text-sm">{p ? fmt(chordSymbol(buildChord(p.root, p.type))) : sym}</span>
                  </button>
                );
              })
            )}
          </div>
          {mode === 'minor' ? (
            <p className="faint mt-2 text-xs">단조에서도 같은 으뜸음의 장음계를 기준으로 ♭III, ♭VI, ♭VII처럼 표기합니다. 팝과 재즈의 관습입니다. 클래식 분석은 III, VI, VII로 씁니다.</p>
          ) : null}
        </div>
        <div className="text-sm">
          {showA ? (
            <div>
              <p className="font-medium">
                {fmt(showA.symbol)} <span className="muted font-normal">{showA.roman}</span>
              </p>
              <p className="muted">{showA.chord.tones.map((t) => fmt(t.pc)).join(' ')}</p>
              <p className="mt-1">
                {showA.kind}
                {showA.fnLabel ? `, ${showA.fnLabel}` : ''}
              </p>
              {showA.outside.length ? <p className="muted">조 밖의 음: {showA.outside.map(fmt).join(', ')}</p> : null}
              <Link className="link text-xs" to={`/explore/chords?c=${encodeURIComponent(steps[showIdx]?.symbol ?? '')}`}>
                코드 탐색기에서 보기
              </Link>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <Piano from={36} to={84} marks={marks} labels={labels} height={110} />
        <p className="faint mt-1 text-xs">왼쪽 낮은 음이 베이스입니다. 성부 진행 보이싱을 켜면 이전 코드와 가까운 자리바꿈을 고릅니다.</p>
      </div>

      <More summary="기능 분석과 긴장감에 대하여">
        <ul className="list-disc pl-5">
          <li>T(토닉), SD(서브도미넌트), D(도미넌트)는 조성 음악에서 코드가 하는 역할을 묶은 분류입니다. 같은 코드도 맥락에 따라 다르게 해석될 수 있습니다.</li>
          <li>"긴장"과 "해결"은 서양 조성 음악에 익숙한 청자의 일반적인 인식이며, 측정 가능한 객관적 수치가 아니다.</li>
          <li>세컨더리 도미넌트, 차용화음, 트라이톤 대리 판정은 구성음과 근음 관계로 추정한 것입니다. 실제 곡에서는 앞뒤 흐름을 함께 보아야 합니다.</li>
          <li>
            관련 레슨: <Link className="link" to="/learn/l8-functions">화성 기능</Link>, <Link className="link" to="/learn/l9-secondary-dominant">세컨더리 도미넌트</Link>,{' '}
            <Link className="link" to="/learn/l9-borrowed">차용화음</Link>
          </li>
        </ul>
      </More>
      <Note>재생되는 소리는 Web Audio로 합성한 학습용 음원입니다.</Note>
    </div>
  );
}
