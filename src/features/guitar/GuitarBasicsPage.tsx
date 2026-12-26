import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChordDiagram, OPEN_CHORDS } from '@/components/guitar/ChordDiagram';
import { GuitarPianoSync } from '@/components/guitar/GuitarPianoSync';
import { GuitarToneSelect } from '@/components/guitar/ToneSelect';
import { TabView } from '@/components/guitar/TabView';
import { RootPicker, RoleLegend } from '@/components/music';
import type { KeyMark } from '@/components/piano/Piano';
import { KV, More, PageHeader, Section, Segmented, cn } from '@/components/ui';
import { buildChord, chordSymbol } from '@/engine/theory/chords/build';
import { CHORD_TYPE_MAP } from '@/engine/theory/chords/catalog';
import { TUNINGS, TUNING_MAP, noteAt } from '@/engine/theory/guitar';
import { fmt, midiOf, pcOf } from '@/engine/theory/notes';
import { ascending, buildScale } from '@/engine/theory/scales/build';
import { SCALE_TYPE_MAP } from '@/engine/theory/scales/catalog';
import type { TabPhrase } from '@/engine/theory/tab';
import { sequential, simultaneous, usePlayer } from '@/hooks/useAudio';
import { useSettings } from '@/store/settings';
import { Anatomy } from './Anatomy';

const SCALE_IDS = ['major', 'natural-minor', 'major-pentatonic', 'minor-pentatonic', 'blues', 'harmonic-minor', 'dorian', 'phrygian', 'phrygian-dominant', 'mixolydian'];
const CHORD_IDS = ['maj', 'm', '5', '7', 'maj7', 'm7', 'dim', 'sus4'];
const PRESETS = [
  { label: 'C 장음계', root: 'C', mode: 'scale', type: 'major' },
  { label: 'C 메이저 펜타토닉', root: 'C', mode: 'scale', type: 'major-pentatonic' },
  { label: 'E 마이너 펜타토닉', root: 'E', mode: 'scale', type: 'minor-pentatonic' },
  { label: 'C 장3화음', root: 'C', mode: 'chord', type: 'maj' },
  { label: 'E5 파워코드', root: 'E', mode: 'chord', type: '5' },
] as const;

const TAB_EXAMPLE: TabPhrase = {
  title: '타브 읽기 예시',
  tuning: 'standard',
  bpm: 80,
  steps: [
    { notes: [{ s: 1, f: 3 }], len: 4 },
    { notes: [{ s: 2, f: 2 }], len: 4 },
    { notes: [{ s: 3, f: 0 }], len: 4 },
    { notes: [{ s: 4, f: 1 }], len: 4 },
  ],
  note: '5번 줄 3프렛(C), 4번 줄 2프렛(E), 3번 줄 개방(G), 2번 줄 1프렛(C) 순서로 칩니다. C 장3화음을 한 음씩 펼친 것입니다.',
};

export default function GuitarBasicsPage() {
  const [params, setParams] = useSearchParams();
  const tuningId = useSettings((s) => s.tuning);
  const setSetting = useSettings((s) => s.set);
  const tuning = TUNING_MAP[tuningId] ?? TUNING_MAP.standard;
  const mode = params.get('mode') === 'chord' ? 'chord' : params.get('mode') === 'notes' ? 'notes' : 'scale';
  const root = pcOf(params.get('root') ?? 'C') || 'C';
  const rawType = params.get('type') ?? '';
  const type = mode === 'chord' ? (CHORD_IDS.includes(rawType) ? rawType : 'maj') : SCALE_IDS.includes(rawType) ? rawType : 'major';
  const [frets, setFrets] = useState(15);
  const player = usePlayer();

  const set = (patch: Record<string, string>) => setParams({ mode, root, type, ...patch }, { replace: true });

  let marks: Map<number, KeyMark> | undefined;
  let spellings: string[] = [];
  let tones: string[] = [];
  let title = '';
  let detailLink = '';
  if (mode === 'scale') {
    const sc = buildScale(root, type);
    spellings = sc.notes.map((n) => n.pc);
    marks = new Map(sc.notes.map((n, i) => [((n.midi % 12) + 12) % 12, { role: i === 0 ? 'root' : 'other', label: fmt(n.pc) } as KeyMark]));
    tones = ascending(sc);
    title = `${fmt(root)} ${sc.type.nameKo}`;
    detailLink = `/explore/scales?root=${encodeURIComponent(root)}&type=${type}`;
  } else if (mode === 'chord') {
    const ch = buildChord(root, type, 3);
    spellings = ch.tones.map((t) => t.pc);
    marks = new Map(ch.tones.map((t) => [((t.midi % 12) + 12) % 12, { role: t.role, label: fmt(t.pc) } as KeyMark]));
    tones = ch.tones.map((t) => t.pitch);
    title = `${chordSymbol(ch)} (${CHORD_TYPE_MAP[type]?.nameKo ?? ''})`;
    detailLink = `/explore/chords?root=${encodeURIComponent(root)}&type=${type}`;
  }
  const playScale = () => void player.run(sequential(tones, 0.32, 0.5, 'guitar'));
  const playChord = () => void player.run(simultaneous(tones, 1.6, 'guitar'));

  return (
    <div>
      <PageHeader title="기타 기초" desc="지판의 음과 튜닝을 피아노와 함께 보며 익힙니다." />

      <Section title="인터랙티브 지판">
        <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
          <RootPicker value={root} onChange={(pc) => set({ root: pc })} />
          <div className="space-y-3">
            <div>
              <span className="label">튜닝</span>
              <select className="select w-full" aria-label="튜닝" value={tuning.id} onChange={(e) => setSetting('tuning', e.target.value)}>
                {TUNINGS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.strings.map((s) => fmt(s.replace(/\d+$/, ''))).join(' ')})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                label="표시"
                value={mode}
                onChange={(v) => set({ mode: v, type: v === 'chord' ? 'maj' : 'major' })}
                options={[
                  { value: 'scale', label: '음계' },
                  { value: 'chord', label: '코드' },
                  { value: 'notes', label: '모든 음' },
                ]}
              />
            </div>
            {mode !== 'notes' ? (
              <select className="select w-full" value={type} onChange={(e) => set({ type: e.target.value })} aria-label={mode === 'scale' ? '음계 종류' : '코드 종류'}>
                {(mode === 'scale' ? SCALE_IDS : CHORD_IDS).map((id) => (
                  <option key={id} value={id}>
                    {mode === 'scale' ? SCALE_TYPE_MAP[id].nameKo : `${CHORD_TYPE_MAP[id].nameKo} (${CHORD_TYPE_MAP[id].suffix || '장3화음'})`}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="chip"
              aria-pressed={mode === p.mode && root === p.root && type === p.type}
              onClick={() => set({ mode: p.mode, root: p.root, type: p.type })}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="mt-4 mb-2 flex flex-wrap items-center gap-2">
          <h3 className="font-medium">{mode === 'notes' ? `${tuning.name}의 모든 음` : title}</h3>
          {mode === 'scale' ? (
            <button type="button" className="btn btn-sm btn-primary" onClick={playScale}>
              음계 재생
            </button>
          ) : mode === 'chord' ? (
            <button type="button" className="btn btn-sm btn-primary" onClick={playChord}>
              코드 재생
            </button>
          ) : null}
          {mode !== 'notes' ? (
            <button type="button" className="btn btn-sm" onClick={player.stop} disabled={!player.playing}>
              정지
            </button>
          ) : null}
          <span className="ml-auto" />
          <GuitarToneSelect />
          <label className="flex items-center gap-1 text-sm">
            <span className="muted">프렛</span>
            <select className="select" value={frets} onChange={(e) => setFrets(Number(e.target.value))}>
              {[12, 15, 17, 22, 24].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <GuitarPianoSync tuning={tuning} frets={frets} marks={marks} spellings={spellings} showAll={mode === 'notes'} />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          {mode === 'chord' ? <RoleLegend roles={['root', 'third', 'fifth', 'seventh']} /> : mode === 'scale' ? <RoleLegend roles={['root', 'other']} /> : <span />}
          {detailLink ? (
            <Link to={detailLink} className="link text-sm">
              {mode === 'scale' ? '음계 탐색기에서 자세히' : '코드 탐색기에서 자세히'}
            </Link>
          ) : null}
        </div>
        <p className="faint mt-1 text-xs">
          튜닝을 바꾸면 사이트 전체(음계, 코드 탐색기의 지판 보기 포함)에 적용됩니다. 소리는 녹음된 기타 샘플이며, 기타 종류는 타브 재생 화면에서 고를 수 있습니다.
        </p>
      </Section>

      <Section title="튜닝">
        <TuningTable current={tuning.id} onPick={(id) => setSetting('tuning', id)} />
        <More summary="줄 굵기, 장력, 셋업">
          <p>
            튜닝을 낮추면 같은 줄의 장력이 줄어 줄이 출렁이고 음정이 불안해질 수 있습니다. 그래서 낮은 튜닝(Drop C, Drop B 등)에는 더 굵은 줄(게이지)을
            쓰거나, 줄 길이(스케일)가 긴 기타, 7현, 8현 기타를 쓰는 경우가 많습니다.
          </p>
          <p className="mt-2">
            줄 굵기나 튜닝을 바꾸면 넥이 받는 힘이 달라지므로 넥 휨, 줄 높이(액션), 인토네이션을 다시 맞추는 셋업이 필요할 수 있습니다. 자세한 용어는{' '}
            <Link to="/metal/gear" className="link">
              기타 장비
            </Link>{' '}
            페이지에 있습니다.
          </p>
        </More>
      </Section>

      <Section title="기타의 구조">
        <Anatomy />
      </Section>

      <Section title="줄, 프렛, 음이름">
        <FretSemitone tuningId={tuning.id} />
        <More summary="기본 원리">
          <ul className="list-disc space-y-1 pl-5">
            <li>일반 기타는 6줄이고 표준 튜닝은 낮은 줄부터 E A D G B E 입니다. 가장 가는 줄이 1번 줄, 가장 굵은 줄이 6번 줄입니다.</li>
            <li>아무것도 누르지 않고 치는 줄을 개방현이라고 합니다.</li>
            <li>프렛 한 칸은 반음 하나입니다. 12프렛을 누르면 개방현보다 한 옥타브 높은 같은 음이름이 납니다.</li>
            <li>
              이웃한 줄 사이는 대부분 완전4도(5반음)이고, G 줄과 B 줄 사이만 장3도(4반음)입니다. 그래서 같은 음이 지판의 여러 위치에 나타납니다. 위의 지판에서
              음을 누르면 같은 음높이의 위치가 모두 표시됩니다.
            </li>
            <li>
              기타 악보(오선보)는 실제 소리보다 한 옥타브 높게 적는 관례가 있습니다. 표준 튜닝의 6번 줄 개방 E는 피아노의 E2(MIDI 40)와 같은 높이입니다.
            </li>
          </ul>
        </More>
      </Section>

      <Section title="타브 읽기">
        <TabView phrase={TAB_EXAMPLE} />
        <More summary="타브 악보란">
          <p>
            타브(TAB)는 음이름 대신 몇 번 줄의 몇 번 프렛을 누를지 적는 기타 악보입니다. 가로줄 여섯 개가 기타 줄이고, 위쪽 줄이 가장 높은 1번 줄입니다. 숫자는
            프렛 번호, 0은 개방현입니다. 위아래로 같은 위치에 숫자가 있으면 동시에 칩니다. 리듬은 표기가 생략되는 경우가 많아 오선보나 음원과 함께 읽는 것이
            좋습니다. 이 사이트의 타브는 칸 너비로 길이를 나타냅니다.
          </p>
        </More>
      </Section>

      <Section title="코드 운지">
        <div className="flex flex-wrap gap-2">
          {OPEN_CHORDS.map((c) => (
            <ChordDiagram key={c.name} shape={c} />
          ))}
        </div>
        <p className="faint mt-1 text-xs">위가 너트이고 세로줄 왼쪽이 6번 줄입니다. 숫자는 손가락 번호이며 1 검지 / 2 중지 / 3 약지 / 4 새끼입니다. x는 치지 않는 줄, o는 개방현입니다. 누르면 소리가 납니다.</p>
        <More summary="피크 사용과 자세">
          <ul className="list-disc space-y-1 pl-5">
            <li>피크는 엄지와 검지 옆면으로 잡고 끝이 조금만 나오게 합니다. 너무 길게 잡으면 줄에 걸립니다.</li>
            <li>손목을 중심으로 작게 움직이고, 어깨와 팔에 힘을 뺍니다.</li>
            <li>왼손 엄지는 넥 뒤에 두고, 손가락 끝을 세워 프렛 바로 뒤를 누릅니다.</li>
            <li>앉아서 칠 때는 기타 바디가 몸에 붙도록 하고, 넥이 너무 처지지 않게 합니다. 서서 칠 때는 스트랩 높이를 앉았을 때와 비슷하게 맞추면 운지가 덜 바뀝니다.</li>
            <li>처음에는 소리가 끊기지 않는지, 다른 줄이 울리지 않는지 천천히 확인합니다.</li>
          </ul>
        </More>
      </Section>
    </div>
  );
}

function TuningTable({ current, onPick }: { current: string; onPick: (id: string) => void }) {
  const maxStrings = Math.max(...TUNINGS.map((t) => t.strings.length));
  return (
    <div className="overflow-x-auto">
      <table className="table-ml table-tight w-full text-sm">
        <thead>
          <tr>
            <th className="text-left">튜닝</th>
            {Array.from({ length: maxStrings }, (_, i) => (
              <th key={i} className="text-center font-normal">
                {maxStrings - i}
              </th>
            ))}
            <th className="hidden text-left lg:table-cell">설명</th>
          </tr>
        </thead>
        <tbody>
          {TUNINGS.map((t) => {
            const pad = maxStrings - t.strings.length;
            return (
              <tr key={t.id} className={cn(t.id === current && 'bg-[var(--bg-subtle)]')}>
                <td className="whitespace-nowrap">
                  <button type="button" className="link" aria-pressed={t.id === current} onClick={() => onPick(t.id)}>
                    {t.name}
                  </button>
                </td>
                {Array.from({ length: pad }, (_, i) => (
                  <td key={`p${i}`} />
                ))}
                {t.strings.map((s, i) => (
                  <td key={i} className="text-center whitespace-nowrap tabular-nums">
                    {fmt(s)}
                  </td>
                ))}
                <td className="muted hidden lg:table-cell">{t.desc}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="faint mt-1 text-xs">숫자는 줄 번호이며 1번이 가장 높은 줄입니다. 튜닝 이름을 누르면 위 지판이 바뀝니다.</p>
    </div>
  );
}

function FretSemitone({ tuningId }: { tuningId: string }) {
  const tuning = TUNING_MAP[tuningId] ?? TUNING_MAP.standard;
  const [s, setS] = useState(0);
  const string = Math.min(s, tuning.strings.length - 1);
  const cells = Array.from({ length: 13 }, (_, f) => noteAt(tuning, string, f));
  const open = midiOf(tuning.strings[string]);
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
        <span className="muted">줄 선택</span>
        <Segmented
          size="sm"
          label="줄"
          value={string}
          onChange={setS}
          options={tuning.strings.map((nm, i) => ({ value: i, label: `${tuning.strings.length - i}번 ${fmt(nm.replace(/\d+$/, ''))}` }))}
        />
      </div>
      <div className="overflow-x-auto">
        <table className="table-ml table-tight text-center text-sm">
          <tbody>
            <tr>
              <th className="text-left font-normal">프렛</th>
              {cells.map((c) => (
                <td key={c.fret} className="faint">
                  {c.fret}
                </td>
              ))}
            </tr>
            <tr>
              <th className="text-left font-normal">음</th>
              {cells.map((c) => (
                <td key={c.fret} className={cn(c.fret % 12 === 0 && 'font-semibold')}>
                  {fmt(c.name)}
                </td>
              ))}
            </tr>
            <tr>
              <th className="text-left font-normal">반음</th>
              {cells.map((c) => (
                <td key={c.fret} className="faint">
                  +{c.midi - open}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <KV rows={[['원리', '개방현 음높이에 프렛 수만큼 반음을 더하면 그 위치의 음높이가 됩니다. 12프렛에서 옥타브가 됩니다.']]} />
    </div>
  );
}
