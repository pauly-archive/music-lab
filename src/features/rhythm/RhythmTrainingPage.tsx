import { useEffect, useRef, useState } from 'react';
import { BpmInput } from '@/components/BpmInput';
import { Field, More, Note, PageHeader, Section, Segmented, Tabs, cn } from '@/components/ui';
import { RhythmStaff } from '@/components/sheet-music/RhythmStaff';
import { audio, type LoopHandle } from '@/engine/audio/engine';
import {
  METERS,
  RHYTHM_LEVELS,
  accentEvents,
  durationName,
  makeBar,
  onsets,
  rhythmChoices,
  rhythmEvents,
  scoreTaps,
  type RNote,
  type TapResult,
  type TimeSig,
} from '@/engine/theory/rhythm';
import { usePlayer } from '@/hooks/useAudio';
import { useKeys } from '@/hooks/useKeys';
import { useProgress } from '@/store/progress';

type Mode = 'dictation' | 'tap' | 'meter' | 'swing';

const TABS: { value: Mode; label: string }[] = [
  { value: 'dictation', label: '듣고 맞히기' },
  { value: 'tap', label: '따라 치기' },
  { value: 'meter', label: '박자표 맞히기' },
  { value: 'swing', label: '스윙 구별' },
];

const newSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

export default function RhythmTrainingPage() {
  const [mode, setMode] = useState<Mode>('dictation');
  const [level, setLevel] = useState(2);
  const [bpm, setBpm] = useState(80);
  const lv = RHYTHM_LEVELS.find((l) => l.level === level)!;
  return (
    <div>
      <PageHeader title="리듬 훈련" desc="박자에 맞춰 리듬을 듣고, 읽고, 직접 쳐 봅니다. 모든 문제는 한 마디 카운트인 뒤에 시작합니다." />
      <Tabs value={mode} tabs={TABS} onChange={setMode} />
      {mode === 'dictation' || mode === 'tap' ? (
        <div className="mb-4 flex flex-wrap items-end gap-4">
          <Field label="단계">
            <select className="input" aria-label="단계" value={level} onChange={(e) => setLevel(Number(e.target.value))}>
              {RHYTHM_LEVELS.map((l) => (
                <option key={l.level} value={l.level}>
                  {l.level}단계 {l.name}
                </option>
              ))}
            </select>
          </Field>
          <div>
            <span className="label">빠르기 (BPM)</span>
            <BpmInput value={bpm} onChange={setBpm} min={40} max={160} />
          </div>
        </div>
      ) : null}
      {mode === 'dictation' ? <Dictation key={`d${level}`} level={level} sigs={lv.sigs} bpm={bpm} /> : null}
      {mode === 'tap' ? <TapAlong key={`t${level}`} level={level} sigs={lv.sigs} bpm={bpm} /> : null}
      {mode === 'meter' ? <MeterQuiz /> : null}
      {mode === 'swing' ? <SwingQuiz /> : null}
      <More summary="음표 길이 읽는 법">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>4분음표 하나가 4/4박자의 한 박입니다. 2분음표는 두 박, 온음표는 네 박을 끕니다.</li>
          <li>8분음표는 한 박을 둘로, 16분음표는 넷으로 나눈 길이입니다. 같은 박 안의 짧은 음표는 꼬리 대신 빔으로 묶어 적습니다.</li>
          <li>점이 붙으면 원래 길이의 절반만큼 길어집니다. 점4분음표는 한 박 반입니다.</li>
          <li>셋잇단음표는 한 박을 셋으로 똑같이 나눈 것입니다. 위에 3을 적어 표시합니다.</li>
          <li>6/8박자는 8분음표 셋을 한 박으로 느끼는 박자입니다. 한 마디에 점4분음표 길이의 박이 둘 있습니다.</li>
          <li>당김음은 약한 자리에서 시작한 음이 다음 강한 자리까지 이어져 강세가 앞당겨지는 리듬입니다.</li>
        </ul>
      </More>
    </div>
  );
}

function sigFor(sigs: TimeSig[], seed: number): TimeSig {
  return sigs[seed % sigs.length];
}

/** PC에서만 보이는 키 안내 */
function KeyHint({ items }: { items: [string, string][] }) {
  return (
    <p className="faint mt-2 hidden text-sm sm:block">
      {items.map(([k, what]) => (
        <span key={k} className="mr-3 inline-block">
          <kbd className="kbd">{k}</kbd> {what}
        </span>
      ))}
    </p>
  );
}

function Score({ score }: { score: { correct: number; total: number } }) {
  return score.total ? <span className="faint text-sm">맞힌 수는 {score.total}문제 중 {score.correct}문제입니다.</span> : null;
}

/** 리듬을 듣고 네 악보 중 하나를 고른다 */
function Dictation({ level, sigs, bpm }: { level: number; sigs: TimeSig[]; bpm: number }) {
  const player = usePlayer();
  const record = useProgress((s) => s.recordAnswer);
  const [seed, setSeed] = useState(newSeed);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const sig = sigFor(sigs, seed);
  const { choices, answer } = rhythmChoices(level, sig, seed);

  const play = (bar: RNote[]) => {
    const { events } = rhythmEvents(bar, sig, { bpm, countIn: 1 });
    void player.run(events);
  };
  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const ok = i === answer;
    setScore((s) => ({ correct: s.correct + (ok ? 1 : 0), total: s.total + 1 }));
    record('rhythm', ok);
  };
  const next = () => {
    player.stop();
    setPicked(null);
    setSeed(newSeed());
  };
  useKeys({
    ' ': () => (player.playing ? player.stop() : play(choices[answer])),
    Escape: () => player.stop(),
    Enter: next,
    n: next,
    ...Object.fromEntries(choices.map((_, i) => [String(i + 1), () => pick(i)])),
  });

  return (
    <Section title={`${sig}박자 리듬 받아쓰기`}>
      <p className="muted text-sm">재생을 누르면 한 마디 동안 박을 센 다음 리듬이 나옵니다. 들은 리듬과 같은 악보를 고르세요. 작은 클릭 소리가 박의 위치입니다.</p>
      <div className="my-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary" onClick={() => play(choices[answer])}>
          재생
        </button>
        <button type="button" className="btn" onClick={() => player.stop()} disabled={!player.playing}>
          정지
        </button>
        <button type="button" className="btn" onClick={next}>
          다음 문제
        </button>
        <Score score={score} />
      </div>
      <KeyHint items={[['스페이스', '재생과 정지'], ['1 ~ 4', '보기 고르기'], ['Enter', '다음 문제']]} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {choices.map((bar, i) => {
          const state = picked === null ? '' : i === answer ? 'border-[var(--ok)]' : i === picked ? 'border-[var(--bad)]' : '';
          return (
            <div key={i} className={cn('panel p-2', state)}>
              <RhythmStaff bar={bar} sig={sig} label={`보기 ${i + 1}`} />
              <div className="flex gap-2">
                <button type="button" className="btn btn-sm" disabled={picked !== null} onClick={() => pick(i)}>
                  {i + 1}번 고르기
                </button>
                {picked !== null ? (
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => play(bar)}>
                    이 리듬 듣기
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      {picked !== null ? (
        <p className="mt-3 text-sm">
          {picked === answer ? '맞았습니다. ' : `틀렸습니다. 정답은 ${answer + 1}번입니다. `}
          정답 리듬은 {choices[answer].map((n) => (n.rest ? '쉼표' : durationName(n.dur, n.triplet))).join(', ')} 순서입니다.
        </p>
      ) : null}
    </Section>
  );
}

/** 악보를 보고 박에 맞춰 두드린다. 오디오 시계로 시각을 재서 채점한다 */
function TapAlong({ level, sigs, bpm }: { level: number; sigs: TimeSig[]; bpm: number }) {
  const record = useProgress((s) => s.recordAnswer);
  const [seed, setSeed] = useState(newSeed);
  const [phase, setPhase] = useState<'idle' | 'count' | 'play' | 'done'>('idle');
  const [result, setResult] = useState<TapResult | null>(null);
  const [demo, setDemo] = useState(false);
  const handle = useRef<LoopHandle | null>(null);
  const taps = useRef<number[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const sig = sigFor(sigs, seed);
  const bar = makeBar(level, sig, seed);
  const repeat = 2;

  const clear = () => {
    handle.current?.stop();
    handle.current = null;
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const start = async (withRhythm: boolean) => {
    clear();
    if (!(await audio.unlock())) return;
    const { events, start: rel, length, secPerTick } = rhythmEvents(bar, sig, { bpm, countIn: 1, repeat });
    // 따라 치기에서는 리듬 소리를 빼고 박 클릭만 들려준다
    const evs = withRhythm ? events : events.filter((e) => e.index === undefined);
    taps.current = [];
    setResult(null);
    setDemo(withRhythm);
    setPhase('count');
    handle.current = audio.sequence(evs);
    const base = handle.current.start ?? audio.now;
    const barSec = METERS[sig].beats * (60 / bpm);
    const expected = Array.from({ length: repeat }, (_, r) => onsets(bar).map((o) => base + rel + r * barSec + o * secPerTick)).flat();
    timers.current.push(setTimeout(() => setPhase('play'), rel * 1000));
    timers.current.push(
      setTimeout(() => {
        handle.current = null;
        if (withRhythm) {
          setPhase('idle');
          return;
        }
        const r = scoreTaps(expected, taps.current);
        setResult(r);
        setPhase('done');
        record('rhythm-tap', r.score >= 70);
      }, (length + 0.3) * 1000),
    );
  };

  const running = phase === 'count' || phase === 'play';
  const [hit, setHit] = useState(false);
  const tap = () => {
    if (!running || demo) return;
    taps.current.push(audio.now);
    audio.play([], { instrument: 'hat', duration: 0.05, velocity: 0.5 });
    setHit(true);
    timers.current.push(setTimeout(() => setHit(false), 90));
  };
  const stop = () => {
    clear();
    setPhase('idle');
  };
  const next = () => {
    clear();
    setPhase('idle');
    setResult(null);
    setSeed(newSeed());
  };
  // 치는 동안에는 스페이스, J, F 어느 것을 눌러도 두드림으로 센다
  const keyTap = () => (running ? tap() : void start(false));
  useKeys({
    ' ': keyTap,
    j: () => running && tap(),
    f: () => running && tap(),
    Escape: stop,
    Enter: () => !running && next(),
    n: () => !running && next(),
    d: () => !running && void start(true),
  });

  return (
    <Section title={`${sig}박자 따라 치기`}>
      <p className="muted text-sm">
        시작을 누르면 한 마디 동안 박을 센 뒤 같은 리듬을 두 번 칩니다. 악보를 보며 음이 시작하는 자리마다 아래 큰 버튼을 누르세요. PC에서는 스페이스, F, J 키로 칠 수 있습니다. 쉼표에서는 치지 않습니다. 먼저 들어 보려면 시범 듣기를 누르세요.
      </p>
      <div className="my-3">
        <RhythmStaff bar={bar} sig={sig} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary" onClick={() => void start(false)} disabled={phase === 'count' || phase === 'play'}>
          시작
        </button>
        <button type="button" className="btn" onClick={() => void start(true)} disabled={phase === 'count' || phase === 'play'}>
          시범 듣기
        </button>
        <button type="button" className="btn" onClick={stop} disabled={!running}>
          정지
        </button>
        <button type="button" className="btn" onClick={next}>
          다음 리듬
        </button>
        <span className="faint text-sm">{phase === 'count' ? '박을 세는 중입니다' : phase === 'play' ? (demo ? '시범 연주 중입니다' : '지금 치세요') : ''}</span>
      </div>
      <button
        type="button"
        onPointerDown={tap}
        className={cn(
          'mt-4 h-24 w-full rounded-lg border-2 text-lg font-medium select-none',
          phase === 'play' && !demo ? 'border-[var(--accent)]' : 'border-[var(--border)]',
          hit && 'bg-[var(--accent-soft)]',
        )}
      >
        두드리기
      </button>
      <KeyHint items={[['스페이스', '시작, 치는 중에는 두드리기'], ['F, J', '두드리기'], ['D', '시범 듣기'], ['Esc', '정지'], ['Enter', '다음 리듬']]} />
      {result ? (
        <div className="mt-3 text-sm">
          <p>
            점수는 {result.score}점입니다. 음 {result.offsets.length}개 중 {result.offsets.filter((o) => o !== null).length}개를 맞혔고
            {result.extra ? `, 필요 없는 두드림이 ${result.extra}번 있었습니다.` : ', 필요 없는 두드림은 없었습니다.'}
          </p>
          <p className="faint mt-1">
            음마다 어긋난 정도는 {result.offsets.map((o) => (o === null ? '놓침' : `${o > 0 ? '+' : ''}${o}ms`)).join(', ')}입니다. 양수는 늦게, 음수는 일찍 친 것입니다.
          </p>
        </div>
      ) : null}
      <Note>기기와 블루투스 이어폰에 따라 소리가 늦게 나올 수 있습니다. 모든 음이 같은 방향으로 늦거나 빠르면 기기 지연일 수 있으니 유선 이어폰이나 스피커로 해 보세요.</Note>
    </Section>
  );
}

const METER_OPTIONS: TimeSig[] = ['2/4', '3/4', '4/4', '6/8'];

/** 강박과 약박만 듣고 박자표를 맞힌다 */
function MeterQuiz() {
  const player = usePlayer();
  const record = useProgress((s) => s.recordAnswer);
  const [seed, setSeed] = useState(newSeed);
  const [picked, setPicked] = useState<TimeSig | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const answer = METER_OPTIONS[seed % METER_OPTIONS.length];
  const bpm = answer === '6/8' ? 60 : 96;
  const play = (sig: TimeSig) => {
    const { events } = accentEvents(sig, sig === '6/8' ? 60 : 96, 3);
    void player.run(events);
  };
  const pick = (s: TimeSig) => {
    if (picked) return;
    setPicked(s);
    const ok = s === answer;
    setScore((x) => ({ correct: x.correct + (ok ? 1 : 0), total: x.total + 1 }));
    record('rhythm-meter', ok);
  };
  const next = () => {
    player.stop();
    setPicked(null);
    setSeed(newSeed());
  };
  useKeys({
    ' ': () => (player.playing ? player.stop() : play(answer)),
    Escape: () => player.stop(),
    Enter: next,
    n: next,
    ...Object.fromEntries(METER_OPTIONS.map((s, i) => [String(i + 1), () => pick(s)])),
  });
  return (
    <Section title="박자표 맞히기">
      <p className="muted text-sm">
        낮은 북소리가 마디의 첫 박, 강박입니다. 강박이 몇 박마다 돌아오는지 세어 보세요. 6/8박자는 8분음표 셋을 한 묶음으로 두 번 세고, 3/4박자는 4분음표 셋을 셉니다.
      </p>
      <div className="my-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary" onClick={() => play(answer)}>
          재생
        </button>
        <button type="button" className="btn" onClick={() => player.stop()} disabled={!player.playing}>
          정지
        </button>
        <button type="button" className="btn" onClick={next}>
          다음 문제
        </button>
        <Score score={score} />
      </div>
      <KeyHint items={[['스페이스', '재생과 정지'], ['1 ~ 4', '2/4, 3/4, 4/4, 6/8 순서로 고르기'], ['Enter', '다음 문제']]} />
      <Segmented
        label="박자표"
        value={picked ?? ('' as TimeSig)}
        onChange={pick}
        options={METER_OPTIONS.map((s) => ({ value: s, label: `${s}박자`, disabled: picked !== null }))}
      />
      {picked ? (
        <div className="mt-3 text-sm">
          <p>{picked === answer ? '맞았습니다.' : `틀렸습니다. 정답은 ${answer}박자입니다.`}</p>
          <p className="faint mt-1">
            {answer}박자는 한 마디에 {METERS[answer].beats}박이고, 박을 {METERS[answer].count.join(', ')}로 셉니다.
            {answer === '6/8' ? ' 한 박 안에서 8분음표 셋이 작게 들립니다.' : ''} 문제의 빠르기는 {bpm} BPM입니다.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {METER_OPTIONS.map((s) => (
              <button key={s} type="button" className="btn btn-sm btn-ghost" onClick={() => play(s)}>
                {s}박자 듣기
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </Section>
  );
}

/** 같은 8분음표 리듬을 스트레이트와 스윙 중 어느 쪽으로 쳤는지 맞힌다 */
function SwingQuiz() {
  const player = usePlayer();
  const record = useProgress((s) => s.recordAnswer);
  const [seed, setSeed] = useState(newSeed);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const bar = makeBar(2, '4/4', seed);
  const swing = seed % 2 === 0;
  const play = (sw: boolean) => {
    const { events } = rhythmEvents(bar, '4/4', { bpm: 100, countIn: 1, swing: sw, repeat: 2 });
    void player.run(events);
  };
  const pick = (v: boolean) => {
    if (picked !== null) return;
    setPicked(v);
    const ok = v === swing;
    setScore((x) => ({ correct: x.correct + (ok ? 1 : 0), total: x.total + 1 }));
    record('rhythm-swing', ok);
  };
  const next = () => {
    player.stop();
    setPicked(null);
    setSeed(newSeed());
  };
  useKeys({
    ' ': () => (player.playing ? player.stop() : play(swing)),
    Escape: () => player.stop(),
    Enter: next,
    n: next,
    '1': () => pick(false),
    '2': () => pick(true),
  });
  return (
    <Section title="스트레이트와 스윙 구별">
      <p className="muted text-sm">
        스트레이트는 8분음표 둘을 똑같은 길이로 칩니다. 스윙은 한 박을 셋으로 나눠 앞 음을 두 칸, 뒤 음을 한 칸 길이로 쳐서 출렁이는 느낌이 납니다. 악보는 같고 연주만 다릅니다.
      </p>
      <div className="my-3">
        <RhythmStaff bar={bar} sig="4/4" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary" onClick={() => play(swing)}>
          재생
        </button>
        <button type="button" className="btn" onClick={() => player.stop()} disabled={!player.playing}>
          정지
        </button>
        <button type="button" className="btn" disabled={picked !== null} onClick={() => pick(false)}>
          스트레이트
        </button>
        <button type="button" className="btn" disabled={picked !== null} onClick={() => pick(true)}>
          스윙
        </button>
        <button type="button" className="btn" onClick={next}>
          다음 문제
        </button>
        <Score score={score} />
      </div>
      <KeyHint items={[['스페이스', '재생과 정지'], ['1', '스트레이트'], ['2', '스윙'], ['Enter', '다음 문제']]} />
      {picked !== null ? (
        <div className="mt-3 text-sm">
          <p>{picked === swing ? '맞았습니다.' : `틀렸습니다. 방금 연주는 ${swing ? '스윙' : '스트레이트'}입니다.`}</p>
          {onsets(bar).some((o) => o % 12 === 6) ? null : <p className="faint mt-1">이 리듬에는 박 뒤쪽 8분음표가 없어 두 연주가 똑같이 들립니다. 다음 문제로 넘어가 주세요.</p>}
          <div className="mt-2 flex gap-2">
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => play(false)}>
              스트레이트로 듣기
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => play(true)}>
              스윙으로 듣기
            </button>
          </div>
        </div>
      ) : null}
    </Section>
  );
}
