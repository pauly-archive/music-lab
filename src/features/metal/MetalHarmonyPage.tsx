import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Fretboard, posKey } from '@/components/guitar/Fretboard';
import { GuitarPianoSync } from '@/components/guitar/GuitarPianoSync';
import { TabView } from '@/components/guitar/TabView';
import { RootPicker } from '@/components/music';
import { Piano, type KeyMark } from '@/components/piano/Piano';
import { KV, More, Note, PageHeader, Section } from '@/components/ui';
import { buildChord, chordSymbol } from '@/engine/theory/chords/build';
import { TUNING_MAP, powerChordShape } from '@/engine/theory/guitar';
import { analyzeInterval, fmtToken } from '@/engine/theory/intervals';
import { chromaOf, fmt, midiOf, pcOf } from '@/engine/theory/notes';
import { ascending, buildScale } from '@/engine/theory/scales/build';
import type { TabPhrase } from '@/engine/theory/tab';
import type { ScheduledEvent } from '@/engine/audio/engine';
import { sequential, simultaneous, usePlayer } from '@/hooks/useAudio';
import { useSettings } from '@/store/settings';

interface Topic {
  id: string;
  title: string;
  body: string[];
  scale?: string;
  interval?: [string, string][];
  chord?: string;
  tab?: TabPhrase;
  progression?: { label: string; chords: string[]; romans: string[] }[];
  link?: { to: string; label: string };
}

const P5 = (s: number, f: number) => [
  { s, f },
  { s: s + 1, f: f + 2 },
];

const TOPICS: Topic[] = [
  {
    id: 'tritone',
    title: '증4도, 감5도, 트라이톤',
    body: [
      '반음 6개 떨어진 음정을 트라이톤(온음 셋)이라고 부릅니다. 같은 소리라도 표기에 따라 이름이 다릅니다.',
      'E에서 A♯은 4도 이름이므로 증4도, E에서 B♭은 5도 이름이므로 감5도입니다. 소리(반음 수)는 같고 화성에서의 역할과 표기가 다릅니다.',
      '긴장감이 큰 음정이라 메탈 리프에서 자주 쓰이지만, 블루스(♭5 블루 노트), 재즈(도미넌트 7화음의 3음과 7음), 클래식에서도 중요한 음정입니다.',
    ],
    interval: [
      ['E3', 'A#3'],
      ['E3', 'Bb3'],
    ],
    link: { to: '/explore/intervals', label: '음정 탐색기' },
  },
  {
    id: 'minor-pentatonic',
    title: '마이너 펜타토닉',
    body: ['단조 음계에서 2음과 6음을 뺀 5음 음계입니다. 반음 간격이 없어 어떤 음을 길게 끌어도 부딪힘이 적습니다.', '록, 블루스, 메탈 솔로에서 가장 먼저 익히는 음계 중 하나입니다.'],
    scale: 'minor-pentatonic',
  },
  {
    id: 'blues',
    title: '블루스 음계',
    body: ['마이너 펜타토닉에 ♭5(블루 노트)를 더한 6음 음계입니다. 리프에서 ♭5를 지나가는 음으로 쓰면 무거운 색이 납니다.'],
    scale: 'blues',
  },
  {
    id: 'natural-minor',
    title: '내추럴 마이너 (에올리안)',
    body: ['장음계의 6번째 음에서 시작한 음계입니다. 메탈 리프와 솔로의 기본 틀로 많이 씁니다.', '단조 i, ♭VI, ♭VII 화음(E 단조에서 Em, C, D)은 이 음계에서 나옵니다.'],
    scale: 'natural-minor',
  },
  {
    id: 'harmonic-minor',
    title: '하모닉 마이너',
    body: ['내추럴 마이너의 7음을 반음 올린 음계입니다. ♭6과 7 사이가 증2도(반음 3개)라 독특한 색이 납니다.', '클래식 단조 화성에서 V(장3화음)를 만들기 위해 쓰는 음계이며, 네오클래시컬 메탈에서도 자주 씁니다.'],
    scale: 'harmonic-minor',
  },
  {
    id: 'phrygian',
    title: '프리지안',
    body: ['내추럴 마이너에서 2음을 반음 내린 음계입니다. 근음 바로 위의 ♭2가 어둡고 긴장된 색을 만듭니다.', 'E 프리지안은 E F G A B C D, 즉 C 장음계를 E부터 친 것입니다.'],
    scale: 'phrygian',
  },
  {
    id: 'phrygian-dominant',
    title: '프리지안 도미넌트',
    body: ['하모닉 마이너의 5번째 음에서 시작한 음계입니다. 프리지안에서 3음만 장3도로 바뀐 형태입니다.', '♭2와 장3도 사이의 증2도가 플라멩코, 중동풍 음악에서도 들리는 색을 만듭니다.'],
    scale: 'phrygian-dominant',
  },
  {
    id: 'diminished',
    title: '디미니시드',
    body: ['단3도를 계속 쌓은 감7화음(dim7)은 네 음이 모두 같은 간격(반음 3개)이라 어느 음을 근음으로 봐도 모양이 같습니다.', '반음, 온음이 번갈아 나오는 디미니시드 음계도 같은 대칭성을 가집니다. 긴장감 있는 경과 화음과 솔로 런에 씁니다.'],
    chord: 'dim7',
  },
  {
    id: 'chromatic',
    title: '크로매틱 움직임',
    body: ['반음씩 움직이는 진행입니다. 파워코드를 반음씩 옮기거나, 리프 안에서 음계 밖의 음을 지나가는 음으로 씁니다.', '조성이 흐려지고 긴장감이 커집니다.'],
    tab: {
      title: '파워코드 반음 이동 (예시)',
      tuning: 'standard',
      bpm: 110,
      steps: [
        { notes: P5(0, 0), len: 4, pick: 'D' },
        { notes: P5(0, 1), len: 4, pick: 'D' },
        { notes: P5(0, 2), len: 4, pick: 'D' },
        { notes: P5(0, 1), len: 4, pick: 'D' },
      ],
    },
  },
  {
    id: 'pedal',
    title: '페달 포인트',
    body: ['한 음(주로 낮은 근음)을 계속 반복하면서 그 위의 음이나 화음을 바꾸는 방법입니다. 오르간의 발건반에서 이름이 왔습니다.', '기타에서는 낮은 개방현을 팜 뮤트로 반복하고 사이에 다른 음을 끼워 넣는 리프로 자주 씁니다.'],
    tab: {
      title: '6번 줄 개방 E 페달 (예시)',
      tuning: 'standard',
      bpm: 120,
      steps: [
        { notes: [{ s: 0, f: 0 }], len: 2, pm: true, pick: 'D' },
        { notes: [{ s: 0, f: 0 }], len: 2, pm: true, pick: 'D' },
        { notes: [{ s: 1, f: 2 }], len: 2, pick: 'D' },
        { notes: [{ s: 0, f: 0 }], len: 2, pm: true, pick: 'D' },
        { notes: [{ s: 0, f: 0 }], len: 2, pm: true, pick: 'D' },
        { notes: [{ s: 1, f: 3 }], len: 2, pick: 'D' },
        { notes: [{ s: 0, f: 0 }], len: 2, pm: true, pick: 'D' },
        { notes: [{ s: 1, f: 5 }], len: 2, pick: 'D' },
      ],
      note: 'E(페달) 사이에 B, C, D가 끼어듭니다. 직접 만든 예시입니다.',
    },
  },
  {
    id: 'progressions',
    title: '자주 쓰는 진행',
    body: [
      '단조의 i, ♭VI, ♭VII는 내추럴 마이너에서 나오는 화음으로 록과 메탈에서 흔합니다.',
      'i, ♭II는 프리지안의 ♭2를 쓴 진행으로 어두운 색이 강합니다.',
      '파워코드로 치면 3음이 없어 장, 단 구분이 사라지고, 리프의 근음 움직임이 진행을 결정합니다.',
    ],
    progression: [
      { label: '에올리안 진행', chords: ['E', 'C', 'D', 'E'], romans: ['i', '♭VI', '♭VII', 'i'] },
      { label: '프리지안 진행', chords: ['E', 'F', 'E', 'F'], romans: ['i', '♭II', 'i', '♭II'] },
      { label: '단조 i, iv, v', chords: ['E', 'A', 'B', 'E'], romans: ['i', 'iv', 'v', 'i'] },
    ],
    link: { to: '/lab/progression', label: '코드 진행 실험실' },
  },
  {
    id: 'dissonance',
    title: '불협화음과 솔로 음계',
    body: [
      '단2도(반음), 트라이톤, 장7도는 강한 불협 음정입니다. 메탈에서는 이런 음정을 해결하지 않고 긴장감 자체로 쓰기도 합니다.',
      '솔로에서는 리프의 바탕 음계(내추럴 마이너, 프리지안 등)를 기준으로, 펜타토닉으로 안정감을, 하모닉 마이너나 프리지안 도미넌트로 이국적인 색을 더하는 식으로 고릅니다.',
      '어떤 음계가 정답인 것은 아니다. 배경 리프의 음과 부딪히는지 귀로 확인하는 것이 가장 중요합니다.',
    ],
    interval: [
      ['E3', 'F3'],
      ['E3', 'D#4'],
    ],
  },
];

export default function MetalHarmonyPage() {
  return (
    <div>
      <PageHeader title="메탈과 화성학" desc="파워코드부터 프리지안 도미넌트까지, 메탈에서 자주 쓰는 소리를 같은 이론 엔진으로 분석합니다." />
      <PowerChordSection />
      <TopicsSection />
      <Note>
        여기 나오는 음계와 기법은 메탈에서 자주 쓰일 뿐 메탈만의 것이 아닙니다. 같은 음계가 블루스, 재즈, 클래식, 민속 음악에서도 쓰입니다. 예시 리프는 모두
        직접 만든 것이며 실제 곡을 옮긴 것이 아닙니다.
      </Note>
    </div>
  );
}

function PowerChordSection() {
  const [root, setRoot] = useState('E');
  const tuningId = useSettings((s) => s.tuning);
  const tuning = TUNING_MAP[tuningId] ?? TUNING_MAP.standard;
  const player = usePlayer();
  const shape = powerChordShape(tuning, root, 0) ?? powerChordShape(tuning, root, 1);
  const rootPc = pcOf(root);
  const fifth = buildChord(rootPc, '5', 2).tones.find((t) => t.token === '5')!.pc;
  const major = buildChord(rootPc, 'maj', 3);
  const minor = buildChord(rootPc, 'm', 3);
  const iv = analyzeInterval(`${rootPc}3`, `${fifth}3`);
  const shapeNotes = shape ? [shape.root, shape.fifth, ...(shape.octave ? [shape.octave] : [])] : [];
  const posMarks = new Map<string, KeyMark>(
    shapeNotes.map((p, i) => [posKey(p.string, p.fret), { role: i === 1 ? 'fifth' : 'root', label: fmt(i === 1 ? fifth : rootPc) }]),
  );
  const pianoMarks = new Map<number, KeyMark>(shapeNotes.map((p, i) => [p.midi, { role: i === 1 ? 'fifth' : 'root', label: fmt(i === 1 ? fifth : rootPc) }]));
  const midis = shapeNotes.map((p) => p.midi);
  const sym = `${fmt(rootPc)}5`;

  const compare = () => {
    const ev: ScheduledEvent[] = [
      { time: 0, midis, duration: 1.2, instrument: 'guitar', index: 0 },
      { time: 1.5, midis: major.tones.map((t) => t.midi), duration: 1.2, instrument: 'piano', index: 1 },
      { time: 3, midis: minor.tones.map((t) => t.midi), duration: 1.2, instrument: 'piano', index: 2 },
    ];
    void player.run(ev);
  };

  return (
    <Section title={`파워코드: ${sym}`}>
      <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
        <RootPicker value={root} onChange={setRoot} />
        <KV
          rows={[
            ['근음', fmt(rootPc)],
            ['구성음', `${fmt(rootPc)}, ${fmt(fifth)} (옥타브 ${fmt(rootPc)})`],
            ['음정', `${iv.nameKo} (${iv.short})`],
            ['반음 수', `${iv.semitones}`],
            ['공식', ['1', '5', '8'].map(fmtToken).join(' ')],
          ]}
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => void player.run(simultaneous(midis, 1.4, 'guitar'))}>
          {sym} 듣기
        </button>
        <button type="button" className="btn btn-sm" onClick={compare}>
          {sym}, {chordSymbol(major)}, {chordSymbol(minor)} 차례로
        </button>
        <button type="button" className="btn btn-sm" onClick={player.stop} disabled={!player.playing}>
          정지
        </button>
        <span className="faint self-center text-xs">기타와 비교 화음 모두 녹음 샘플로 재생합니다.</span>
      </div>
      <div className="mt-3 max-w-3xl">
        <Fretboard tuning={tuning} frets={12} posMarks={posMarks} labels="letter" ariaLabel="파워코드 위치" />
      </div>
      <div className="mt-2">
        <Piano from={36} to={71} marks={pianoMarks} height={90} minWhiteWidth={16} />
      </div>
      <table className="table-ml mt-4 w-full max-w-2xl text-sm">
        <thead>
          <tr>
            <th className="text-left">코드</th>
            <th className="text-left">구성음</th>
            <th className="text-left">3음</th>
            <th className="text-left">성격</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="font-medium">{sym}</td>
            <td>
              {fmt(rootPc)} {fmt(fifth)}
            </td>
            <td className="muted">없음</td>
            <td>장조도 단조도 아님</td>
          </tr>
          <tr>
            <td className="font-medium">{chordSymbol(major)}</td>
            <td>{major.tones.map((t) => fmt(t.pc)).join(' ')}</td>
            <td>{fmt(major.tones.find((t) => t.role === 'third')!.pc)} (장3도)</td>
            <td>장3화음</td>
          </tr>
          <tr>
            <td className="font-medium">{chordSymbol(minor)}</td>
            <td>{minor.tones.map((t) => fmt(t.pc)).join(' ')}</td>
            <td>{fmt(minor.tones.find((t) => t.role === 'third')!.pc)} (단3도)</td>
            <td>단3화음</td>
          </tr>
        </tbody>
      </table>
      <More summary="왜 장조도 단조도 아닌가">
        <p>
          장3화음과 단3화음을 가르는 것은 근음 위의 3음입니다. 장3도(반음 4개)면 장3화음, 단3도(반음 3개)면 단3화음입니다. 파워코드는 근음과 완전5도만 있고 3음이
          없으므로 그 자체로는 장, 단을 정할 수 없습니다. 그래서 같은 {sym}을 장조 곡에서도 단조 곡에서도 쓸 수 있고, 장, 단의 느낌은 주변의 멜로디, 베이스,
          다른 악기가 정합니다.
        </p>
        <p className="mt-2">
          엄밀히 말하면 두 음으로 된 파워코드는 3화음이 아니라 음정(겹음)에 가깝습니다. 코드 기호에서는 관례적으로 {sym}처럼 숫자 5를 붙여 코드처럼 부릅니다.
        </p>
        <p className="mt-2">
          디스토션을 걸면 음들이 서로 섞이며 원래 없던 주파수(결합음)가 생깁니다. 완전5도는 진동수 비가 단순한 3:2에 가까워 결합음이 근음과 잘 어울리지만, 3도가
          들어가면 더 복잡한 비율의 결합음이 생겨 탁하게 들리기 쉽습니다. 이것이 디스토션 기타에서 파워코드를 많이 쓰는 이유 중 하나로 설명됩니다.
        </p>
        <p className="mt-2">
          운지: 6번 줄에서 근음을 검지로, 한 줄 위 두 프렛 뒤를 약지로 누르면 완전5도가 됩니다. 튜닝을 바꾸면 위 지판의 모양도 바뀝니다. Drop 튜닝에서는 6번 줄과 5번 줄의
          같은 프렛을 한 손가락으로 누릅니다.
        </p>
        <p className="mt-2">
          <Link to={`/explore/chords?root=${encodeURIComponent(rootPc)}&type=5`} className="link">
            코드 탐색기에서 {sym} 보기
          </Link>
          {', '}
          <Link to="/metal/techniques/power-chord" className="link">
            파워코드 연습 패턴
          </Link>
        </p>
      </More>
    </Section>
  );
}

function TopicsSection() {
  const [id, setId] = useState(TOPICS[0].id);
  const [root, setRoot] = useState('E');
  const tuningId = useSettings((s) => s.tuning);
  const tuning = TUNING_MAP[tuningId] ?? TUNING_MAP.standard;
  const player = usePlayer();
  const t = TOPICS.find((x) => x.id === id) ?? TOPICS[0];

  let marks: Map<number, KeyMark> | undefined;
  let spellings: string[] = [];
  let playNotes: string[] = [];
  let caption = '';
  if (t.scale) {
    const sc = buildScale(root, t.scale, 3);
    marks = new Map(sc.notes.map((n, i) => [chromaOf(n.pc), { role: i === 0 ? 'root' : 'other', label: fmt(n.pc) } as KeyMark]));
    spellings = sc.notes.map((n) => n.pc);
    playNotes = ascending(sc);
    caption = `${fmt(root)} ${sc.type.nameKo}: ${sc.notes.map((n) => fmt(n.pc)).join(' ')} (${sc.notes.map((n) => fmtToken(n.token)).join(' ')})`;
  } else if (t.chord) {
    const ch = buildChord(root, t.chord, 3);
    marks = new Map(ch.tones.map((x) => [chromaOf(x.pc), { role: x.role, label: fmt(x.pc) } as KeyMark]));
    spellings = ch.tones.map((x) => x.pc);
    playNotes = ch.tones.map((x) => x.pitch);
    caption = `${chordSymbol(ch)}: ${ch.tones.map((x) => fmt(x.pc)).join(' ')}`;
  }

  return (
    <Section title="주제별 화성">
      <div className="flex flex-wrap gap-1">
        {TOPICS.map((x) => (
          <button key={x.id} type="button" className="chip" aria-pressed={x.id === id} onClick={() => setId(x.id)}>
            {x.title}
          </button>
        ))}
      </div>
      <div className="mt-4">
        <h3 className="font-medium">{t.title}</h3>
        <div className="mt-1 max-w-3xl space-y-1 text-sm leading-6">
          {t.body.map((b) => (
            <p key={b}>{b}</p>
          ))}
        </div>

        {t.scale || t.chord ? (
          <div className="mt-3">
            <div className="max-w-xl">
              <RootPicker value={root} onChange={setRoot} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">{caption}</span>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => void player.run(t.scale ? sequential(playNotes, 0.3, 0.45, 'guitar') : sequential(playNotes, 0.35, 1.2, 'piano'))}
              >
                {t.scale ? '음계 재생' : '차례로 듣기'}
              </button>
              <button type="button" className="btn btn-sm" onClick={player.stop} disabled={!player.playing}>
                정지
              </button>
              <Link to={t.scale ? `/explore/scales?root=${encodeURIComponent(root)}&type=${t.scale}` : `/explore/chords?root=${encodeURIComponent(root)}&type=${t.chord}`} className="link text-sm">
                탐색기에서 자세히
              </Link>
            </div>
            <div className="mt-3">
              <GuitarPianoSync tuning={tuning} frets={15} marks={marks} spellings={spellings} />
            </div>
          </div>
        ) : null}

        {t.interval ? <IntervalPairs pairs={t.interval} /> : null}
        {t.tab ? (
          <div className="mt-3">
            <TabView phrase={t.tab} />
          </div>
        ) : null}
        {t.progression ? <PowerProgressions items={t.progression} /> : null}
        {t.link ? (
          <p className="mt-3 text-sm">
            <Link to={t.link.to} className="link">
              {t.link.label}에서 더 보기
            </Link>
          </p>
        ) : null}
      </div>
    </Section>
  );
}

function IntervalPairs({ pairs }: { pairs: [string, string][] }) {
  const player = usePlayer();
  return (
    <table className="table-ml mt-3 w-full max-w-2xl text-sm">
      <thead>
        <tr>
          <th className="text-left">음</th>
          <th className="text-left">음정</th>
          <th className="text-left">반음</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {pairs.map(([a, b]) => {
          const iv = analyzeInterval(a, b);
          return (
            <tr key={a + b}>
              <td>
                {fmt(a)} → {fmt(b)}
              </td>
              <td>
                {iv.nameKo} ({iv.short})
              </td>
              <td className="tabular-nums">{iv.semitones}</td>
              <td className="text-right">
                <button type="button" className="btn btn-sm" onClick={() => void player.run(simultaneous([a, b], 1.4, 'guitar'))}>
                  듣기
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function PowerProgressions({ items }: { items: { label: string; chords: string[]; romans: string[] }[] }) {
  const player = usePlayer();
  const [cur, setCur] = useState(-1);
  const play = (chords: string[], idx: number) => {
    setCur(idx);
    const beat = 60 / 100;
    const ev: ScheduledEvent[] = chords.flatMap((c, i) => {
      const r = midiOf(`${c}2`) < 40 ? midiOf(`${c}3`) : midiOf(`${c}2`);
      return [0, 1, 2, 3].map((k) => ({ time: (i * 4 + k) * beat, midis: [r, r + 7, r + 12], duration: k === 3 ? beat : 0.2, instrument: k === 3 ? 'guitar' : 'guitar-mute', index: i }) as ScheduledEvent);
    });
    void player.run(ev);
  };
  return (
    <div className="mt-3">
      <table className="table-ml w-full max-w-2xl text-sm">
        <tbody>
          {items.map((p, i) => (
            <tr key={p.label}>
              <td className="muted whitespace-nowrap">{p.label}</td>
              <td>
                {p.chords.map((c, k) => (
                  <span key={k} className={cur === i && player.step === k && player.playing ? 'font-bold text-[var(--accent)]' : ''}>
                    {k ? ' → ' : ''}
                    {fmt(c)}5 <span className="faint text-xs">{p.romans[k]}</span>
                  </span>
                ))}
              </td>
              <td className="text-right">
                <button type="button" className="btn btn-sm" onClick={() => play(p.chords, i)} aria-label={`${p.label} 재생`}>
                  재생
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" className="btn btn-sm" onClick={player.stop} disabled={!player.playing}>
          정지
        </button>
        <span className="faint text-xs">E 단조 기준이며, 파워코드를 팜 뮤트로 세 번 치고 한 번 울려 재생합니다.</span>
      </div>
    </div>
  );
}
