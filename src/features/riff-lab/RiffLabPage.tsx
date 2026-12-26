/**
 * 리프 실험실
 * - 음계의 행과 16분음표 칸으로 리프를 찍는다 (스텝 시퀀서)
 * - 파워코드, 팜 뮤트, 강세를 칸마다 켠다
 * - 기본 드럼과 메트로놈을 함께 반복 재생한다
 * - 타브와 지판에 현재 연주 위치를 보여 주고, 리프를 분석한다
 * - 만든 리프를 브라우저에 저장하고 JSON 파일로 내보내거나 가져온다
 * 프리셋은 직접 만든 학습용 패턴이며 실제 곡의 리프가 아니다.
 */
import { DrumKit, LimbLegend, grooveStrikes } from '@/components/drums/DrumKit';
import { DRUM_PARTS } from '@/content/rhythm-section';
import { BpmInput } from '@/components/BpmInput';
import { useMemo, useState } from 'react';
import { More, PageHeader, Section, Segmented, TextLink, cn } from '@/components/ui';
import { RootPicker } from '@/components/music';
import { Fretboard, posKey } from '@/components/guitar/Fretboard';
import { TabGrid } from '@/components/guitar/TabView';
import type { KeyMark } from '@/components/piano/Piano';
import { TUNINGS, TUNING_MAP, stringNumber } from '@/engine/theory/guitar';
import { fmt, midiOf, midiToName } from '@/engine/theory/notes';
import { SCALE_TYPE_MAP } from '@/engine/theory/scales/catalog';
import {
  analyzeRiff,
  remapSteps,
  riffEvents,
  riffRows,
  riffToPhrase,
  stepMidis,
  type DrumPattern,
  type Riff,
  type RiffRow,
  type RiffStep,
} from '@/engine/theory/riff';
import { DRUM_MAP, DRUM_PRESETS, RIFF_PRESETS, RIFF_PRESET_MAP, RIFF_SCALES } from '@/content/metal/riffs';
import { playNotes, usePlayer } from '@/hooks/useAudio';
import { GuitarToneSelect } from '@/components/guitar/ToneSelect';
import { useSettings } from '@/store/settings';
import { RiffStorage } from './RiffStorage';

const DRUM_PART_NAMES = Object.fromEntries(DRUM_PARTS.map((p) => [p.id, p.name])) as Record<(typeof DRUM_PARTS)[number]['id'], string>;
type DrumRow = keyof DrumPattern;
const DRUM_ROWS: { key: DrumRow; label: string }[] = [
  { key: 'hat', label: '하이햇' },
  { key: 'snare', label: '스네어' },
  { key: 'kick', label: '킥' },
];

const fit = <T,>(arr: T[], n: number, fill: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => (i < arr.length ? arr[i] : fill(i)));
const repeatTo = (line: boolean[], n: number) => Array.from({ length: n }, (_, i) => line[i % line.length] ?? false);
const drumsFor = (id: string, n: number): DrumPattern => {
  const p = (DRUM_MAP[id] ?? DRUM_MAP.rock).pattern;
  return { kick: repeatTo(p.kick, n), snare: repeatTo(p.snare, n), hat: repeatTo(p.hat, n) };
};

function fromPreset(id: string): Riff {
  const p = RIFF_PRESET_MAP[id] ?? RIFF_PRESETS[0];
  return { root: p.root, scale: p.scale, bpm: p.bpm, steps: p.steps.map((s) => ({ ...s })), drums: drumsFor(p.drums, p.steps.length) };
}

export default function RiffLabPage() {
  const tuningId = useSettings((s) => s.tuning);
  const setSetting = useSettings((s) => s.set);
  const tuning = TUNING_MAP[tuningId] ?? TUNING_MAP.standard;
  const player = usePlayer();

  const [presetId, setPresetId] = useState(RIFF_PRESETS[0].id);
  const [riff, setRiff] = useState<Riff>(() => fromPreset(RIFF_PRESETS[0].id));
  const [drumId, setDrumId] = useState(RIFF_PRESETS[0].drums);
  const [drumsOn, setDrumsOn] = useState(true);
  const [clickOn, setClickOn] = useState(false);
  const [edited, setEdited] = useState(false);

  const rows = useMemo(() => riffRows(tuning, riff.root, riff.scale), [tuning, riff.root, riff.scale]);
  const phrase = useMemo(() => riffToPhrase(riff, tuning, rows), [riff, tuning, rows]);
  const analysis = useMemo(() => analyzeRiff(riff, rows), [riff, rows]);
  const n = riff.steps.length;

  const restart = (next: Riff, opt = { drums: drumsOn, click: clickOn }, nextRows = rows) => {
    const { events, length } = riffEvents(next, nextRows, opt);
    void player.loop(events, length);
  };
  /** 상태를 바꾸고, 반복 재생 중이면 바뀐 리프로 다시 재생한다 */
  const apply = (next: Riff, nextRows = rows, isEdit = true) => {
    setRiff(next);
    setEdited(isEdit);
    if (player.playing) restart(next, undefined, nextRows);
  };

  const play = (loop: boolean) => {
    const { events, length } = riffEvents(riff, rows, { drums: drumsOn, click: clickOn });
    if (loop) void player.loop(events, length);
    else void player.run(events);
  };

  const loadPreset = (id: string) => {
    const r = fromPreset(id);
    setPresetId(id);
    setDrumId(RIFF_PRESET_MAP[id]?.drums ?? 'rock');
    apply(r, riffRows(tuning, r.root, r.scale), false);
  };

  const setRoot = (root: string) => {
    const next = { ...riff, root };
    apply(next, riffRows(tuning, root, riff.scale));
  };
  const setScale = (scale: string) => {
    const nextRows = riffRows(tuning, riff.root, scale);
    apply({ ...riff, scale, steps: remapSteps(riff.steps, rows, nextRows) }, nextRows);
  };
  const setBpm = (v: number) => apply({ ...riff, bpm: Math.max(40, Math.min(240, Math.round(v) || riff.bpm)) }, rows, edited);
  const setLength = (len: number) => {
    const steps = fit(riff.steps, len, (i) => ({ ...riff.steps[i % riff.steps.length] }));
    const drums = {
      kick: fit(riff.drums.kick, len, (i) => riff.drums.kick[i % riff.drums.kick.length]),
      snare: fit(riff.drums.snare, len, (i) => riff.drums.snare[i % riff.drums.snare.length]),
      hat: fit(riff.drums.hat, len, (i) => riff.drums.hat[i % riff.drums.hat.length]),
    };
    apply({ ...riff, steps, drums });
  };
  const loadRiff = (r: Riff, d: string) => {
    setDrumId(d);
    apply(r, riffRows(tuning, r.root, r.scale));
  };
  const pickDrums = (id: string) => {
    setDrumId(id);
    apply({ ...riff, drums: drumsFor(id, n) });
  };
  const clear = () => apply({ ...riff, steps: riff.steps.map(() => ({ deg: null })) });
  const toggleOption = (key: 'drums' | 'click', on: boolean) => {
    const opt = { drums: key === 'drums' ? on : drumsOn, click: key === 'click' ? on : clickOn };
    if (key === 'drums') setDrumsOn(on);
    else setClickOn(on);
    if (player.playing) restart(riff, opt);
  };

  const setStep = (i: number, st: RiffStep) => {
    const steps = riff.steps.map((s, k) => (k === i ? st : s));
    apply({ ...riff, steps });
    if (!player.playing && st.deg !== null) void playNotes(stepMidis(rows, st), 0.35, st.pm ? 'guitar-mute' : 'guitar');
  };
  const toggleNote = (i: number, r: number) => {
    const cur = riff.steps[i];
    setStep(i, cur.deg === r ? { deg: null } : { ...cur, deg: r });
  };
  const toggleFlag = (i: number, flag: 'power' | 'pm' | 'accent') => {
    const cur = riff.steps[i];
    if (cur.deg === null) return;
    setStep(i, { ...cur, [flag]: !cur[flag] });
  };
  const toggleDrum = (row: DrumRow, i: number) => {
    const line = riff.drums[row].map((v, k) => (k === i ? !v : v));
    apply({ ...riff, drums: { ...riff.drums, [row]: line } });
  };

  // 지판 표시: 재생 중에는 지금 칸, 멈췄을 때는 리프 전체
  const active = player.step;
  const current = active !== null ? phrase.steps[active] : undefined;
  const posMarks = new Map<string, KeyMark>();
  for (const st of current ? [current] : phrase.steps)
    for (const nt of st.notes) posMarks.set(posKey(nt.s, nt.f), { role: current ? 'added' : 'other', label: String(nt.f) });
  const maxFret = Math.max(12, ...phrase.steps.flatMap((s) => s.notes.map((x) => x.f + 2)));
  const currentText =
    current && current.notes.length
      ? current.notes.map((nt) => `${stringNumber(tuning, nt.s)}번 줄 ${nt.f}프렛 (${fmt(midiToName(midiOf(tuning.strings[nt.s]) + nt.f))})`).join(', ')
      : null;
  const preset = RIFF_PRESET_MAP[presetId];

  return (
    <div>
      <PageHeader title="리프 실험실" desc="음계와 리듬을 골라 리프를 만들고 타브와 지판으로 확인합니다." />

      <Section title="만들기">
        <RootPicker value={riff.root} onChange={setRoot} />
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <span className="label">예제</span>
            <select className="select w-full" value={presetId} onChange={(e) => loadPreset(e.target.value)} aria-label="예제 리프">
              {RIFF_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="label">음계</span>
            <select className="select w-full" value={riff.scale} onChange={(e) => setScale(e.target.value)} aria-label="음계">
              {RIFF_SCALES.map((id) => (
                <option key={id} value={id}>
                  {SCALE_TYPE_MAP[id]?.nameKo ?? id}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="label">튜닝</span>
            <select className="select w-full" value={tuning.id} onChange={(e) => setSetting('tuning', e.target.value)} aria-label="튜닝">
              {TUNINGS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="label">드럼</span>
            <select className="select w-full" value={drumId} onChange={(e) => pickDrums(e.target.value)} aria-label="드럼 패턴">
              {DRUM_PRESETS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="label">BPM</span>
            <BpmInput value={riff.bpm} onChange={setBpm} min={40} max={240} />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <GuitarToneSelect loading={player.loading} />
          <Segmented
            label="길이"
            size="sm"
            value={n}
            onChange={setLength}
            options={[
              { value: 16, label: '1마디' },
              { value: 32, label: '2마디' },
            ]}
          />
          <label className="flex items-center gap-1 text-sm">
            <input type="checkbox" checked={drumsOn} onChange={(e) => toggleOption('drums', e.target.checked)} />
            드럼
          </label>
          <label className="flex items-center gap-1 text-sm">
            <input type="checkbox" checked={clickOn} onChange={(e) => toggleOption('click', e.target.checked)} />
            메트로놈
          </label>
          <span className="faint text-xs">{DRUM_MAP[drumId]?.desc}</span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-sm btn-primary" onClick={() => play(false)}>
            재생
          </button>
          <button type="button" className="btn btn-sm" onClick={() => play(true)}>
            반복 재생
          </button>
          <button type="button" className="btn btn-sm" onClick={player.stop} disabled={!player.playing}>
            정지
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={clear}>
            음 지우기
          </button>
          <span className="faint text-xs">
            {fmt(riff.root)} {SCALE_TYPE_MAP[riff.scale]?.nameKo}, {tuning.name}, {riff.bpm} BPM
          </span>
        </div>
        {preset && !edited ? <p className="muted mt-2 text-sm">{preset.note}</p> : null}

        <div className="flex flex-wrap items-start gap-4">
        <RiffGrid
          riff={riff}
          rows={rows}
          active={active}
          onNote={toggleNote}
          onFlag={toggleFlag}
          onDrum={toggleDrum}
        />
        {drumsOn && drumId !== 'none' ? (
          <div className="mt-3 w-full max-w-sm space-y-1">
            <DrumKit
              names={DRUM_PART_NAMES}
              strikes={grooveStrikes(riff.drums, player.playing ? active : null, { twoFeet: drumId === 'double' })}
              label="리프와 함께 치는 드럼 부품과 손발이 색으로 표시되는 드럼 세트 그림"
            />
            <LimbLegend limbs={drumId === 'double' ? ['rh', 'lh', 'rf', 'lf'] : ['rh', 'lh', 'rf']} />
            <p className="faint text-xs">재생하면 드럼에서 지금 치는 부품이 맡은 손발의 색으로 바뀝니다. 부품 이름과 치는 법은 드럼 기초 화면에서 자세히 볼 수 있습니다.</p>
          </div>
        ) : null}
        </div>
        <p className="faint mt-1 text-xs">
          칸 하나가 16분음표이고 굵은 세로선이 한 박입니다. 음 칸을 누르면 그 음이 들어가고 다시 누르면 쉼이 됩니다. 파워, 뮤트, 강세는 음이 있는 칸에서만 켤 수 있습니다.
        </p>
      </Section>

      <RiffStorage riff={riff} drumId={drumId} defaultName={preset && !edited ? preset.name : '내 리프'} onLoad={loadRiff} />

      <Section title="타브와 지판">
        <TabGrid phrase={phrase} active={active} />
        <p className="faint mt-1 text-xs">위쪽이 1번 줄입니다. 칸 위치는 12프렛 안에서 가장 낮은 줄을 고른 결과이며, 실제로는 다른 위치에서도 칠 수 있습니다.</p>
        <div className="mt-3 max-w-3xl">
          <Fretboard tuning={tuning} frets={maxFret} posMarks={posMarks} labels="letter" />
          <p className="faint mt-1 text-xs">
            {currentText ? `지금: ${currentText}` : current ? '지금: 쉼' : '회색: 이 리프에서 쓰는 위치입니다. 재생하면 지금 치는 위치가 노란색으로 바뀝니다.'}
          </p>
        </div>
      </Section>

      <Section title="분석">
        <div className="grid gap-4 md:grid-cols-[14rem_1fr]">
          <div>
            <h3 className="mb-1 text-sm font-medium">쓰인 음</h3>
            {analysis.notes.length ? (
              <table className="table-ml text-sm">
                <thead>
                  <tr>
                    <th>도수</th>
                    <th>음</th>
                    <th>횟수</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.notes.map((x) => (
                    <tr key={x.label}>
                      <td>{x.label}</td>
                      <td>{fmt(x.pc)}</td>
                      <td>{x.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="muted text-sm">없음</p>
            )}
          </div>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {analysis.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
        <More summary="리프를 만드는 순서">
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>근음과 음계를 고릅니다. 처음에는 E 자연단음계처럼 개방현을 근음으로 쓰는 조합이 쉽습니다.</li>
            <li>근음을 팜 뮤트로 16분음표나 8분음표로 깔아 리듬의 바탕을 만듭니다.</li>
            <li>강세를 줄 자리에 근음이 아닌 음이나 파워코드를 넣습니다. 박 위보다 박 사이에 두면 엇박 느낌이 납니다.</li>
            <li>드럼을 켜고 킥과 기타 리듬이 맞는지 들어 봅니다. 갤럽 리프는 갤럽 킥과 잘 맞습니다.</li>
            <li>느린 BPM에서 익숙해지면 조금씩 올립니다.</li>
          </ol>
          <p className="muted mt-2 text-sm">
            음계를 바꾸면 각 음이 새 음계에서 가장 가까운 음으로 옮겨집니다. 같은 리듬에 자연단음계, 프리지안, 화성단음계를 번갈아 적용해 색이 어떻게 달라지는지 비교해 보면 좋습니다.
          </p>
        </More>
        <More summary="이 실험실의 한계">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>기타와 베이스는 FluidR3_GM 사운드폰트 녹음 샘플이고 드럼은 LinnDrum 드럼 머신 샘플입니다. 실제 앰프 소리와는 차이가 있습니다.</li>
            <li>벤딩, 슬라이드, 하모닉스 같은 기법은 리프 실험실에서 입력하지 않습니다. 기법별 예제는 연주 기법 화면에서 들을 수 있습니다.</li>
            <li>예제 리프는 모두 이 프로젝트에서 직접 만든 연습 패턴이며 실제 곡의 리프를 옮기지 않았습니다.</li>
          </ul>
        </More>
        <p className="mt-3 text-sm">
          관련: <TextLink to="/metal/harmony">메탈과 화성학</TextLink>, <TextLink to="/metal/techniques/palm-mute">팜 뮤트</TextLink>,{' '}
          <TextLink to="/metal/techniques/gallop">갤럽</TextLink>, <TextLink to="/lab/metronome">메트로놈</TextLink>
        </p>
      </Section>
    </div>
  );
}

interface GridProps {
  riff: Riff;
  rows: RiffRow[];
  active: number | null;
  onNote: (i: number, row: number) => void;
  onFlag: (i: number, flag: 'power' | 'pm' | 'accent') => void;
  onDrum: (row: DrumRow, i: number) => void;
}

const FLAGS: { key: 'power' | 'pm' | 'accent'; label: string; mark: string }[] = [
  { key: 'power', label: '파워코드', mark: '5' },
  { key: 'pm', label: '팜 뮤트', mark: 'PM' },
  { key: 'accent', label: '강세', mark: '>' },
];

/** 행 = 음계의 음(위가 높은 음), 열 = 16분음표 칸 */
function RiffGrid({ riff, rows, active, onNote, onFlag, onDrum }: GridProps) {
  const idx = riff.steps.map((_, i) => i);
  const col = (i: number) => cn('p-0 border-b border-[var(--border)]', i % 4 === 3 ? 'border-r-2 border-r-[var(--border-strong)]' : 'border-r', active === i && 'bg-[var(--accent-soft)]');
  const head = 'sticky left-0 z-10 bg-[var(--canvas)] pr-2 text-right font-normal whitespace-nowrap';
  const cell = 'block h-6 w-full text-[10px] leading-6';
  const noteRows = rows.map((row, r) => ({ row, r })).reverse();
  return (
    <div className="mt-3 w-full max-w-full overflow-x-auto pb-1 lg:w-auto">
      <table className="w-full table-fixed border-collapse text-xs" style={{ minWidth: 72 + idx.length * 26, maxWidth: 72 + idx.length * 28 }} aria-label="리프 입력 격자">
        <thead>
          <tr>
            <th className={cn(head, 'w-[4.5rem]')} />
            {idx.map((i) => (
              <th key={i} className={cn('h-5 font-normal', active === i ? 'bg-[var(--playing)] text-black' : 'faint')}>
                {i % 4 === 0 ? i / 4 + 1 : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {noteRows.map(({ row, r }) => {
            const isRoot = r === 0 || row.token === '8';
            return (
              <tr key={r}>
                <th scope="row" className={cn(head, isRoot && 'font-medium')}>
                  {row.label} {fmt(row.pc)}
                </th>
                {idx.map((i) => {
                  const st = riff.steps[i];
                  const on = st.deg === r;
                  return (
                    <td key={i} className={col(i)}>
                      <button
                        type="button"
                        aria-pressed={on}
                        aria-label={`${i + 1}번째 칸 ${row.label} ${fmt(row.pc)}${on && st.power ? ', 파워코드 5' : ''}`}
                        className={cell}
                        style={on ? { background: `var(${isRoot ? '--role-root' : '--accent'})`, color: 'var(--accent-fg)' } : undefined}
                        onClick={() => onNote(i, r)}
                      >
                        {on && st.power ? '5' : ''}
                      </button>
                    </td>
                  );
                })}
              </tr>
            );
          })}
          {FLAGS.map((f, k) => (
            <tr key={f.key} className={k === 0 ? 'border-t-2 border-[var(--border-strong)]' : undefined}>
              <th scope="row" className={head}>
                {f.label}
              </th>
              {idx.map((i) => {
                const st = riff.steps[i];
                const on = st.deg !== null && !!st[f.key];
                return (
                  <td key={i} className={col(i)}>
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={`${i + 1}번째 칸 ${f.label}${on ? ` ${f.mark}` : ''}`}
                      disabled={st.deg === null}
                      className={cn(cell, st.deg === null && 'opacity-30')}
                      style={on ? { background: 'var(--fg-muted)', color: 'var(--bg)' } : undefined}
                      onClick={() => onFlag(i, f.key)}
                    >
                      {on ? f.mark : ''}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
          {DRUM_ROWS.map((d, k) => (
            <tr key={d.key} className={k === 0 ? 'border-t-2 border-[var(--border-strong)]' : undefined}>
              <th scope="row" className={head}>
                {d.label}
              </th>
              {idx.map((i) => {
                const on = riff.drums[d.key][i];
                return (
                  <td key={i} className={col(i)}>
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={`${i + 1}번째 칸 ${d.label}${on ? ' x' : ''}`}
                      className={cell}
                      style={on ? { background: 'var(--role-other)', color: 'var(--accent-fg)' } : undefined}
                      onClick={() => onDrum(d.key, i)}
                    >
                      {on ? 'x' : ''}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
