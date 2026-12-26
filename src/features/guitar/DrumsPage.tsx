import { useState } from 'react';
import { BpmInput } from '@/components/BpmInput';
import { PageHeader, Section, Segmented, Tag, TagList, cn } from '@/components/ui';
import { DRUM_GROOVES, DRUM_PARTS, KIT_EXERCISES, RUDIMENTS, RUDIMENT_VOICES, SOURCES, type DrumPart, type RudimentVoice } from '@/content/rhythm-section';
import { aroundKit, parseStep, rampEvents, stickingSteps, strikeEvents, type HandMap } from '@/engine/theory/drumStrikes';
import { DRUM_NUMBER, DrumKit, LIMB, LimbLegend, grooveStrikes, stickingStrike } from '@/components/drums/DrumKit';
import type { DrumPattern } from '@/engine/theory/riff';
import { drumEvents } from '@/engine/theory/rhythmSection';
import { usePlayer } from '@/hooks/useAudio';
import { Sources } from '@/features/metal/common';

type Row = keyof DrumPattern;
const ROWS: { id: Row; label: string; limb: keyof typeof LIMB }[] = [
  { id: 'hat', label: '하이햇', limb: 'rh' },
  { id: 'snare', label: '스네어', limb: 'lh' },
  { id: 'kick', label: '킥', limb: 'rf' },
];

const PART_NAMES = Object.fromEntries(DRUM_PARTS.map((p) => [p.id, p.name])) as Record<DrumPart['id'], string>;
const ORDERED = [...DRUM_PARTS].sort((a, b) => DRUM_NUMBER[a.id] - DRUM_NUMBER[b.id]);

export default function DrumsPage() {
  return (
    <div>
      <PageHeader title="드럼 기초" desc="드럼 세트의 구성과 기본 리듬, 손 연습인 루디먼트를 듣고 직접 바꿔 봅니다." />
      <KitSection />
      <GrooveSection />
      <RudimentSection />
      <KitExerciseSection />
    </div>
  );
}

/** 드럼 세트 그림과 부품 설명. 번호나 그림을 누르면 그 부품의 설명이 펼쳐진다 */
function KitSection() {
  const player = usePlayer();
  const [sel, setSel] = useState<DrumPart['id']>('kick');
  const hear = (instrument: DrumPart['play'][number]['instrument']) =>
    void player.run([{ time: 0, midis: [], duration: 2, instrument, velocity: 0.9, index: 0 }]);
  const pick = (id: DrumPart['id']) => {
    setSel(id);
    const p = DRUM_PARTS.find((x) => x.id === id);
    if (p) hear(p.play[0].instrument);
  };
  return (
    <Section title="드럼 세트 둘러보기">
      <p className="muted mb-3 max-w-3xl text-sm">
        드럼 세트는 크게 북, 심벌, 페달 세 가지로 이루어집니다. 그림의 번호나 부품 목록을 누르면 그 부품이 무엇이고 어떻게 치는지 설명이 펼쳐지고 소리가 납니다. 그림은 오른손잡이 드러머가 의자에 앉아 앞을 본 배치이며, 실제 세트는 사람마다 배치와 탐 수가 다릅니다.
      </p>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <ol className="order-2 space-y-1 md:order-1">
          {ORDERED.map((p) => {
            const open = p.id === sel;
            return (
              <li key={p.id} className={cn('rounded border', open ? 'border-[var(--accent)]' : 'border-[var(--border)]')}>
                <button type="button" className="flex w-full items-center gap-2 px-3 py-2 text-left" aria-expanded={open} onClick={() => pick(p.id)}>
                  <span className={cn('inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold', open ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]' : 'border-[var(--border-strong)]')}>
                    {DRUM_NUMBER[p.id]}
                  </span>
                  <span className="font-medium">{p.name}</span>
                  <Tag>{p.kind}</Tag>
                  {p.row ? <span className="faint ml-auto text-xs">리듬 표의 {p.row} 줄</span> : null}
                </button>
                {open ? (
                  <div className="space-y-2 px-3 pb-3 text-sm leading-6">
                    <p className="faint text-xs">{p.en}</p>
                    <dl className="space-y-1.5">
                      {(
                        [
                          ['어디에 있나', p.where],
                          ['어떻게 치나', p.how],
                          ['어떤 소리', p.sound],
                          ['어디에 쓰나', p.role],
                        ] as const
                      ).map(([k, v]) => (
                        <div key={k} className="grid grid-cols-[5.5rem_1fr] gap-2">
                          <dt className="muted">{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="flex flex-wrap gap-2">
                      {p.play.map((x) => (
                        <button key={x.label} type="button" className="btn btn-sm" onClick={() => hear(x.instrument)}>
                          {x.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
        <div className="order-1 md:order-2 md:sticky md:top-4 md:self-start">
          <DrumKit selected={sel} onPick={pick} names={PART_NAMES} label="드럼 세트 그림. 번호를 누르면 그 부품의 설명이 펼쳐집니다" />
          <p className="faint mt-1 text-xs">드럼 소리는 1980년대 LinnDrum 드럼 머신의 퍼블릭 도메인 샘플이라 지금의 어쿠스틱 드럼과는 다르게 들릴 수 있습니다. 샘플을 받는 동안에는 합성음이 납니다.</p>
        </div>
      </div>
      <Sources items={[...new Set(DRUM_PARTS.map((p) => p.source))]} />
    </Section>
  );
}

function GrooveSection() {
  const player = usePlayer();
  const [grooveId, setGrooveId] = useState(DRUM_GROOVES[0].id);
  const groove = DRUM_GROOVES.find((g) => g.id === grooveId) ?? DRUM_GROOVES[0];
  const [pattern, setPattern] = useState<DrumPattern>(groove.pattern);
  const [bpm, setBpm] = useState(groove.bpm);
  const [edited, setEdited] = useState(false);

  const loop = (p: DrumPattern, b: number) => {
    const { events, length } = drumEvents(p, b);
    void player.loop(events, length);
  };
  const pick = (id: string) => {
    const g = DRUM_GROOVES.find((x) => x.id === id) ?? DRUM_GROOVES[0];
    setGrooveId(id);
    setPattern(g.pattern);
    setBpm(g.bpm);
    setEdited(false);
    if (player.playing) loop(g.pattern, g.bpm);
  };
  const toggle = (row: Row, i: number) => {
    const next = { ...pattern, [row]: pattern[row].map((v, k) => (k === i ? !v : v)) };
    setPattern(next);
    setEdited(true);
    if (player.playing) loop(next, bpm);
  };

  return (
    <Section title="기본 리듬 듣기">
      <Segmented label="리듬" value={grooveId} onChange={pick} options={DRUM_GROOVES.map((g) => ({ value: g.id, label: g.name }))} />
      <p className="muted mt-2 max-w-3xl text-sm">{groove.desc}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => loop(pattern, bpm)}>
          반복 재생
        </button>
        <button type="button" className="btn btn-sm" onClick={player.stop} disabled={!player.playing}>
          정지
        </button>
        <BpmInput
          label="BPM"
          value={bpm}
          min={40}
          max={260}
          onChange={(v) => {
            setBpm(v);
            if (player.playing) loop(pattern, v);
          }}
        />
        {edited ? (
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => pick(grooveId)}>
            처음 패턴으로
          </button>
        ) : null}
      </div>
      <div className="mt-3 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
      <div className="order-2 overflow-x-auto lg:order-1">
        <table className="w-full max-w-xl table-fixed text-xs" role="grid" aria-label="드럼 패턴, 칸을 눌러 켜고 끕니다" style={{ minWidth: 56 + pattern.kick.length * 28 }}>
          <thead>
            <tr>
              <th className="w-[3.5rem]" />
              {pattern.kick.map((_, i) => (
                <th key={i} className={cn('faint pb-1 text-center font-normal', i % 4 === 0 && 'text-[var(--fg)]')}>
                  {i % 4 === 0 ? i / 4 + 1 : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.id}>
                <td className="pr-2 whitespace-nowrap">
                  <span className="muted">{r.label}</span>
                  <span className="block text-[0.7rem] font-medium" style={{ color: LIMB[r.limb].color }}>
                    {r.id === 'kick' && grooveId === 'double' ? '양발' : LIMB[r.limb].name}
                  </span>
                </td>
                {pattern[r.id].map((on, i) => (
                  <td key={i} className={cn('p-px sm:p-0.5', i % 4 === 0 && 'pl-1 sm:pl-1.5')}>
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={`${r.label} ${i + 1}번째 칸`}
                      onClick={() => toggle(r.id, i)}
                      style={on ? { background: LIMB[r.limb].color } : undefined}
                      className={cn(
                        'block h-6 w-full rounded border',
                        on ? 'border-transparent' : 'border-[var(--border-strong)] bg-[var(--bg)]',
                        player.step === i && 'ring-2 ring-[var(--playing)]',
                      )}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
        <div className="order-1 lg:order-2">
          <DrumKit
            names={PART_NAMES}
            strikes={grooveStrikes(pattern, player.playing ? player.step : null, { twoFeet: grooveId === 'double' })}
            label="지금 치는 부품과 손발이 색으로 표시되는 드럼 세트 그림"
          />
          <LimbLegend limbs={grooveId === 'double' ? ['rh', 'lh', 'rf', 'lf'] : ['rh', 'lh', 'rf']} />
          <p className="faint mt-1 text-xs">재생하면 지금 치는 부품이 그 부품을 맡은 손발의 색으로 바뀌고, 위에 어느 손발로 치는지 나옵니다.</p>
        </div>
      </div>
      <p className="faint mt-1 text-xs">한 칸은 16분음표이고 숫자는 박입니다. 칸을 눌러 켜고 끌 수 있습니다. 오른손잡이 드러머는 보통 오른손으로 하이햇, 왼손으로 스네어, 오른발로 킥 페달을 칩니다. 하이햇은 닫은 하이햇을 스틱으로 친 소리, 스네어는 스네어 드럼, 킥은 페달로 친 베이스 드럼이며 위 그림에서 각각 2번, 4번, 7번입니다.</p>
      {groove.source ? <Sources items={[groove.source]} note="리듬 패턴은 이 사이트에서 만든 연습용 예제입니다." /> : null}
    </Section>
  );
}

function RudimentSection() {
  const player = usePlayer();
  const [bpm, setBpm] = useState(80);
  const [voiceId, setVoiceId] = useState<RudimentVoice>('snare');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [ramp, setRamp] = useState(false);
  const voice = RUDIMENT_VOICES.find((v) => v.id === voiceId) ?? RUDIMENT_VOICES[0];
  const cur = RUDIMENTS.find((r) => r.id === playingId);
  const handMap = (v: (typeof RUDIMENT_VOICES)[number], perBeat: number): HandMap => (v.id === 'around' ? aroundKit(perBeat) : v);
  const strikes = player.playing && cur ? stickingStrike(cur.sticking, player.step, handMap(voice, cur.perBeat)) : [];
  const start = (id: string, b = bpm, voiceNow = voice) => {
    const r = RUDIMENTS.find((x) => x.id === id);
    if (!r) return;
    const v = handMap(voiceNow, r.perBeat);
    setPlayingId(id);
    if (ramp) {
      void player.run(rampEvents(stickingSteps(r.sticking, v), b, r.perBeat).events);
      return;
    }
    const { events, length } = strikeEvents(stickingSteps(r.sticking, v), b, r.perBeat);
    void player.loop(events, length);
  };
  return (
    <Section title="루디먼트">
      <p className="max-w-3xl leading-7">
        루디먼트는 스틱을 다루는 기본 손동작입니다. 타악기 협회인 Percussive Arts Society는 40가지를 국제 드럼 루디먼트로 정리했습니다. 그 가운데 롤과 디들 일곱 가지를 들어 봅니다. 손 순서는 협회가 공개한 악보에 적힌 그대로입니다.
      </p>
      <div className="mt-2 flex flex-wrap items-end gap-4">
        <BpmInput
          label="BPM"
          value={bpm}
          onChange={(v) => {
            setBpm(v);
            if (player.playing && playingId) start(playingId, v);
          }}
          min={40}
          max={200}
        />
        <label className="text-sm">
          <span className="label">치는 곳</span>
          <select
            className="select"
            value={voiceId}
            onChange={(e) => {
              const v = RUDIMENT_VOICES.find((x) => x.id === e.target.value) ?? RUDIMENT_VOICES[0];
              setVoiceId(v.id);
              if (player.playing && playingId) start(playingId, bpm, v);
            }}
          >
            {RUDIMENT_VOICES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="mt-2 flex items-center gap-1.5 text-sm">
        <input type="checkbox" checked={ramp} onChange={(e) => setRamp(e.target.checked)} />
        느리게 시작해 빨라졌다가 다시 느려지기
      </label>
      <p className="faint mt-1 text-xs">
        {voice.desc} 루디먼트는 정해진 횟수가 없고, 위에 보이는 한 묶음을 끊지 않고 계속 이어 칩니다. 반복 재생은 정지를 누를 때까지 이어 치고, 빨라졌다 느려지기를 켜면 한 묶음을 열두 번 치는 동안 BPM의 1.6배까지 올렸다가 다시 내립니다. PAS 악보도 느리게 시작해 빠르게, 다시 느리게 연습하라고 안내합니다.
      </p>
      <div className="mt-3 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <table className="table-ml w-full text-sm">
        <tbody>
          {RUDIMENTS.map((r) => {
            const strokes = r.sticking.split(/\s+/);
            const active = player.playing && playingId === r.id;
            return (
              <tr key={r.id}>
                <td className="w-40">
                  <div className="font-medium">{r.name}</div>
                  <div className="faint text-xs">
                    {r.en}, {r.group}
                  </div>
                </td>
                <td>
                  <TagList>
                    {strokes.map((s, i) => (
                      <span key={i}>
                        {active && player.step === i ? (
                          <span className="tag font-semibold" style={{ background: LIMB[s.startsWith('R') ? 'rh' : 'lh'].color, color: 'var(--bg)' }}>
                            {s.replace('>', ' 강세')}
                          </span>
                        ) : (
                          <Tag tone={s.startsWith('R') ? 'sky' : 'clay'}>{s.replace('>', ' 강세')}</Tag>
                        )}
                      </span>
                    ))}
                  </TagList>
                  <p className="muted mt-1">{r.desc}</p>
                </td>
                <td className="w-24 text-right whitespace-nowrap sm:w-40">
                  <button type="button" className="btn btn-sm" onClick={() => start(r.id)}>
                    {ramp ? '재생' : '반복 재생'}
                  </button>{' '}
                  <button type="button" className="btn btn-sm" onClick={player.stop} disabled={!active}>
                    정지
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
        <div className="order-first lg:sticky lg:top-4 lg:order-none">
          <DrumKit names={PART_NAMES} strikes={strikes} label="루디먼트를 칠 때 손과 부품을 보여 주는 드럼 세트 그림" />
          <LimbLegend limbs={['rh', 'lh']} />
          <p className="faint mt-1 text-xs">재생하면 지금 치는 부품이 그 손의 색으로 바뀌고, 위에 오른손인지 왼손인지 나옵니다.</p>
        </div>
      </div>
      <p className="faint mt-1 text-xs">R은 오른손, L은 왼손입니다. 강세 표시가 있는 음은 세게 칩니다. 트리플 스트로크 롤은 16분음표 셋잇단, 나머지는 16분음표로 칩니다. 플램과 드래그처럼 앞꾸밈음이 붙는 루디먼트는 이 사이트의 소리로 정확히 낼 수 없어 넣지 않았습니다.</p>
      <Sources items={[SOURCES.pasRudiments, SOURCES.rudiment]} />
    </Section>
  );
}

const STEP_ROWS: DrumPart['id'][] = ['crash', 'ride', 'hihat', 'tom-high', 'tom-mid', 'snare', 'tom-floor', 'kick-pedal', 'hihat-pedal'];

/** 세트 전체를 돌며 치는 연습. 표의 칸 색이 치는 손발이다 */
function KitExerciseSection() {
  const player = usePlayer();
  const [id, setId] = useState(KIT_EXERCISES[0].id);
  const ex = KIT_EXERCISES.find((x) => x.id === id) ?? KIT_EXERCISES[0];
  const [bpm, setBpm] = useState(ex.bpm);
  const steps = ex.steps.map(parseStep);
  const rows = STEP_ROWS.filter((r) => steps.some((hits) => hits.some((h) => h.id === r)));
  const limbs = (['rh', 'lh', 'rf', 'lf'] as const).filter((l) => steps.some((hits) => hits.some((h) => h.limb === l)));
  const step = player.playing ? player.step : null;
  const play = (e = ex, b = bpm) => {
    const { events, length } = strikeEvents(e.steps.map(parseStep), b, e.perBeat);
    void player.loop(events, length);
  };
  const pick = (next: string) => {
    const e = KIT_EXERCISES.find((x) => x.id === next) ?? KIT_EXERCISES[0];
    setId(e.id);
    setBpm(e.bpm);
    if (player.playing) play(e, e.bpm);
  };
  const unit = ({ 2: '8분음표', 3: '8분음표 셋잇단', 4: '16분음표', 6: '16분음표 셋잇단' } as Record<number, string>)[ex.perBeat] ?? '';
  return (
    <Section title="세트 연습">
      <p className="muted max-w-3xl text-sm">
        하이햇, 스네어, 킥 말고도 크래시, 라이드, 탐, 하이햇 페달까지 써 봅니다. 그루브는 박자를 이어 가는 기본 리듬이고, 필인은 구간이 바뀌기 전에 리듬을 잠깐 바꿔 채우는 부분입니다. 표의 칸 색은 그 칸을 치는 손발입니다.
      </p>
      {(['그루브', '필인'] as const).map((k) => (
        <div key={k} className="mt-2 flex flex-wrap items-center gap-2">
          <span className="muted w-12 shrink-0 text-sm">{k}</span>
          <Segmented label={k} value={ex.kind === k ? id : ''} onChange={pick} options={KIT_EXERCISES.filter((x) => x.kind === k).map((x) => ({ value: x.id, label: x.name }))} />
        </div>
      ))}
      <p className="mt-2 max-w-3xl text-sm">{ex.desc}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => play()}>
          반복 재생
        </button>
        <button type="button" className="btn btn-sm" onClick={player.stop} disabled={!player.playing}>
          정지
        </button>
        <BpmInput
          label="BPM"
          value={bpm}
          min={40}
          max={200}
          onChange={(v) => {
            setBpm(v);
            if (player.playing) play(ex, v);
          }}
        />
      </div>
      <div className="mt-3 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
        <div className="order-2 overflow-x-auto lg:order-1">
          <table className="w-full max-w-xl table-fixed text-xs" aria-label={`${ex.name} 드럼 표`}>
            <thead>
              <tr>
                <th className="w-[4.5rem]" />
                {steps.map((_, i) => (
                  <th key={i} className={cn('faint pb-1 text-center font-normal', i % ex.perBeat === 0 && 'text-[var(--fg)]')}>
                    {i % ex.perBeat === 0 ? i / ex.perBeat + 1 : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r}>
                  <td className="muted truncate pr-1 whitespace-nowrap">{PART_NAMES[r]}</td>
                  {steps.map((hits, i) => {
                    const h = hits.find((x) => x.id === r);
                    return (
                      <td key={i} className={cn('p-px', i % ex.perBeat === 0 && 'pl-1')}>
                        <span
                          className={cn('block h-5 rounded-sm border text-center text-[9px] leading-5 font-bold text-[var(--bg)]', h ? 'border-transparent' : 'border-[var(--border)]', step === i && 'ring-2 ring-[var(--playing)]')}
                          style={h ? { background: LIMB[h.limb].color } : undefined}
                          title={h ? `${PART_NAMES[r]}, ${LIMB[h.limb].name}${h.accent ? ', 세게' : ''}${h.open ? ', 열고' : ''}` : undefined}
                        >
                          {h?.accent ? '>' : h?.open ? 'o' : ''}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="faint mt-1 text-xs">
            한 칸은 {unit}이고 숫자는 박입니다. 칸 안의 &gt; 는 세게, o 는 하이햇을 열고 치는 칸입니다.
          </p>
        </div>
        <div className="order-1 lg:order-2">
          <DrumKit names={PART_NAMES} strikes={step === null ? [] : (steps[step] ?? [])} label="세트 연습에서 지금 치는 부품과 손발을 보여 주는 드럼 세트 그림" />
          <LimbLegend limbs={[...limbs]} />
        </div>
      </div>
      <Sources items={[SOURCES.kit, SOURCES.hihat, SOURCES.ride, SOURCES.tom, SOURCES.crash]} note="연습 패턴은 모두 이 사이트에서 만든 것이며 실제 곡을 옮기지 않았습니다." />
    </Section>
  );
}
