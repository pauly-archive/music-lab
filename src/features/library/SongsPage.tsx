/**
 * 곡으로 배우기
 * - 실제 곡의 코드 진행(키, 템포, 구간별 코드)을 이론 엔진으로 분석한다
 * - 구간 재생, 조 옮기기, 로마 숫자와 내슈빌 넘버 보기, 진행 실험실로 보내기
 * - 곡 데이터로 만든 화성 테스트
 * 멜로디는 싣지 않고, 가사는 구간 위치를 찾기 위한 첫머리 몇 단어만 보여 준다. 코드 자료의 출처와 신뢰도를 함께 표시한다.
 */
import { BpmInput } from '@/components/BpmInput';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { KV, More, Note, PageHeader, Section, Segmented, TagList, TextLink, cn } from '@/components/ui';
import { fmtSymbol } from '@/engine/theory/chords/build';
import { parseChordSymbol } from '@/engine/theory/chords/parse';
import { fmt } from '@/engine/theory/notes';
import { analyzeChordInKey, nashvilleOf, voiceLead } from '@/engine/theory/progression';
import { accompEvents, ringOut, strumNotes, beatsLabel, capoOptions, capoShape, chordBeats, drumFeelFor, flattenBars, guideMelody, meterSub, plainLabel, songQuestion, toMeasures, transposeBars, transposeKey, type Accomp, type ChordSlot } from '@/engine/theory/song';
import { ARTISTS, SONG_MAP } from '@/content/songs';
import { FULL_SONGS } from '@/content/songs/full';
import { FULL_BEATS } from '@/content/songs/beats';
import { FULL_CUES } from '@/content/songs/cues';
import { OFFICIAL_RECORDINGS, officialWatchUrl } from '@/content/songs/official';
import { countNotes, loadMyMelody, myMelodyEvents, saveMyMelody, type MyMelody } from '@/engine/theory/myMelody';
import { MyMelodyRoll } from './MyMelodyRoll';
import type { Artist, Song } from '@/content/songs/types';
import type { ScheduledEvent } from '@/engine/audio/engine';
import { playNotes, usePlayer } from '@/hooks/useAudio';
import { useProgress } from '@/store/progress';
import { Sources } from '@/features/metal/common';
import { SongDrumBars, SongDrumLegend } from '@/components/drums/SongDrumBars';

const KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
type View = 'plain' | 'chord' | 'roman' | 'nashville';
type FullListen = 'backing' | 'guide' | 'mine';

/** 곡과 파트 이름에서 고정 seed 를 만들어 같은 파트가 같은 선율로 반복되게 한다. */
function seedOf(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}

const show = (symbol: string) => {
  const p = parseChordSymbol(symbol);
  return p ? fmtSymbol(p.root, p.type.suffix, p.bass) : symbol;
};

const FN_COLOR: Record<string, string> = { T: 'var(--role-fifth)', SD: 'var(--role-third)', D: 'var(--role-seventh)' };

/**
 * 코드를 마디 칸에 나눠 그린다. 세로선 하나가 한 마디이고, 코드가 여러 마디 이어지면 다음 마디에 흐린 글씨로 다시 적는다.
 * 칸 너비는 박 수에 비례한다.
 */
function Measures(props: {
  slots: ChordSlot[];
  bpb: number;
  chordKey: string;
  mode: Song['mode'];
  view: View;
  capo: number;
  words?: (string | null)[];
  active: number | null;
  onHear: (symbol: string, key: string) => void;
  compact?: boolean;
}) {
  const { slots, bpb, chordKey, mode, view, capo, words, active, onHear, compact } = props;
  const measures = toMeasures(slots, bpb);
  return (
    <div className="flex flex-wrap gap-y-2">
      {measures.map((cells, m) => (
        <div key={m} className={cn('flex border-l-2 border-[var(--border-strong)]', compact ? 'w-24' : 'w-32')}>
          {cells.map((cell, c) => {
            const a = analyzeChordInKey(cell.symbol, chordKey, mode);
            const on = active === cell.index;
            const color = a ? (a.diatonic ? FN_COLOR[a.fn ?? ''] : 'var(--role-tension)') : undefined;
            return (
              <button
                key={c}
                type="button"
                style={{ flex: cell.beats }}
                className={cn('min-w-0 rounded px-1 py-1 text-left', compact && 'text-sm', on && 'bg-[var(--playing)] text-black')}
                onClick={() => onHear(cell.symbol, chordKey)}
                title={`${show(cell.symbol)}, ${beatsLabel(slots[cell.index].beats, bpb)}${a ? `, ${a.roman}` : ''}`}
              >
                <div className={cn('truncate font-medium', cell.tie && !on && 'faint font-normal')}>{show(cell.symbol)}</div>
                {!cell.tie && words ? <div className="faint truncate text-xs">{words[cell.index] ?? '\u00a0'}</div> : null}
                {!cell.tie && capo ? <div className="faint truncate text-xs">모양 {show(capoShape(cell.symbol, capo))}</div> : null}
                {!cell.tie && view !== 'chord' ? (
                  <div className="truncate text-xs" style={{ color: on ? undefined : color }}>
                    {view === 'plain' ? plainLabel(cell.symbol, chordKey, mode) : view === 'roman' ? (a?.roman ?? '?') : nashvilleOf(cell.symbol, chordKey)}
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

const listen = (song: Song) => {
  const q = encodeURIComponent(`${song.artist} ${song.title}`);
  return [
    { label: 'Spotify', url: `https://open.spotify.com/search/${q}` },
    { label: 'Apple Music', url: `https://music.apple.com/kr/search?term=${q}` },
    { label: 'YouTube Music', url: `https://music.youtube.com/search?q=${q}` },
  ];
};

export default function SongsPage() {
  const { songId } = useParams();
  const song = songId ? SONG_MAP[songId] : undefined;
  if (songId && !song)
    return (
      <div>
        <PageHeader title="곡을 찾을 수 없습니다" />
        <TextLink to="/library/songs">곡 목록으로</TextLink>
      </div>
    );
  return song ? <SongDetail key={song.id} song={song} /> : <SongList />;
}

/** 곡 목록과 곡 화면 맨 위에 두는 저작권 안내 */
function ArrangeNote() {
  return (
    <Note tone="warn">
      저작권 때문에 원곡 음원과 노래 멜로디는 싣지 않았습니다. 여기서 들리는 반주는 공개 채보의 코드 진행만 가져와 이 사이트가 통기타, 피아노, 드럼의 기본 패턴으로 새로 편곡한 것이라 원곡의 연주와 다릅니다. 원곡은 공식 음원으로 들어 주세요.
    </Note>
  );
}

function SongTable({ songs }: { songs: Song[] }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="table-ml text-sm">
        <thead>
          <tr>
            <th>곡</th>
            <th>발매</th>
            <th>키</th>
            <th>템포</th>
            <th>살펴볼 화성</th>
          </tr>
        </thead>
        <tbody>
          {songs.map((s) => (
            <tr key={s.id}>
              <td className="whitespace-nowrap">
                <Link className="link font-medium" to={`/library/songs/${s.id}`}>
                  {s.title}
                </Link>
              </td>
              <td className="muted">{s.release}</td>
              <td className="whitespace-nowrap">
                {fmt(s.key)} {s.mode === 'major' ? '장조' : '단조'}
              </td>
              <td className="whitespace-nowrap">{s.bpm ? `${s.bpm} BPM` : '확인 안 됨'}</td>
              <td className="muted">{s.points.map((p) => p.title).join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 공식 발매곡이지만 공개 채보를 찾지 못한 곡. 코드를 지어내지 않고 발매 정보만 보여 준다 */
function Uncharted({ items }: { items: NonNullable<Artist['uncharted']> }) {
  return (
    <div className="mt-4">
      <p className="text-sm">
        아래 곡은 공식 음원으로 발매되었지만 옮길 만한 공개 채보를 찾지 못해 코드를 싣지 않았습니다. 확인되지 않은 코드를 지어내지 않기 위해서입니다. 채보를 알고 계시면 GitHub 이슈로 알려 주세요.
      </p>
      <div className="mt-2 overflow-x-auto">
        <table className="table-ml text-sm">
          <thead>
            <tr>
              <th>곡</th>
              <th>발매</th>
              <th>참고 자료</th>
            </tr>
          </thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.title}>
                <td className="whitespace-nowrap font-medium">
                  {u.title}
                  {u.titleEn ? <span className="faint ml-1 text-xs">{u.titleEn}</span> : null}
                </td>
                <td className="muted">{u.release}</td>
                <td>
                  {u.sources.map((x) => (
                    <a key={x.url} className="link mr-3 text-xs" href={x.url} target="_blank" rel="noreferrer">
                      {x.label}
                    </a>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SongList() {
  return (
    <div>
      <PageHeader title="곡으로 배우기" desc="실제 곡의 코드 진행으로 화성학 개념을 확인하고 테스트합니다." />
      <ArrangeNote />
      <TagList>
        {ARTISTS.map((a) => (
          <a key={a.id} href={`#${a.id}`} className="tag tag-stone">
            {a.name}
          </a>
        ))}
      </TagList>
      {ARTISTS.map((a) => (
        <Section key={a.id} id={a.id} title={`${a.name} (${a.nameEn})`}>
          <p className="text-sm">{a.summary}</p>
          {a.featured ? (
            <>
              <SongTable songs={a.featured.map((id) => SONG_MAP[id])} />
              <More summary="더보기">
                <SongTable songs={a.songs.filter((s) => !a.featured?.includes(s.id))} />
                {a.uncharted?.length ? <Uncharted items={a.uncharted} /> : null}
              </More>
            </>
          ) : (
            <SongTable songs={a.songs} />
          )}
          <Sources items={a.sources} />
        </Section>
      ))}
      <Note>
        코드 진행만 학습용으로 분석합니다. 가사는 위치를 찾을 수 있도록 구간 첫머리나 코드마다 부르는 낱말 하나만 세 글자까지 적었습니다. 코드는 사용자 채보 자료를 옮긴 것이라 공식 악보와 다를 수 있으며, 곡마다 출처와 채보의 투표 수를 적었습니다. 템포는 Spotify 자동 분석 값을 원곡 템포 반주 음원이나 다른 분석 자료와 비교해 맞췄고, 확인하지 못한 곡은 곡 정보에 그렇게 적었습니다. 곡마다 맨 아래 전곡 모드에서 채보 순서대로 곡 전체를 들을 수 있습니다. 원곡은 공식 음원으로 들어 주세요.
      </Note>
    </div>
  );
}

/** 전곡 모드에서 idx 번째 코드가 속한 구간 이름 */
function fullPartAt(parts: { name: string; bars: string[][] }[], idx: number): string {
  let n = 0;
  for (const p of parts) {
    n += p.bars.reduce((sum, b) => sum + b.length, 0);
    if (idx < n) return p.name;
  }
  return '';
}

const DRUM_NOTE =
  '드럼은 이 곡의 실제 드럼을 옮긴 것이 아니라 BPM과 박자에 맞춘 기본 8비트 패턴입니다. 후렴에서는 첫 박에 크래시를 치고 킥을 하나 더 넣으며, 4마디 이상인 구간은 마지막 박을 탐으로 채웁니다. 소리는 LinnDrum 드럼 머신의 퍼블릭 도메인 샘플입니다.';
const ACCOMP_NOTE: Record<Accomp, string> = {
  guitar: '통기타는 한 박을 둘로 나누어 다운, 다운 업, 업 다운 업 순서로 줄을 긁습니다. 음은 피아노 화음이 아니라 기타 줄 위에서 실제로 잡는 코드 모양에서 나오므로, 같은 코드라도 피아노와 음이 다르게 퍼집니다.',
  piano: '피아노는 왼손으로 코드의 가장 낮은 음을 길게 누르고, 오른손으로 화음을 한 박에 한 번씩 칩니다.',
  drums: DRUM_NOTE,
  band: `통기타, 피아노, 드럼을 함께 냅니다. 피아노는 기타와 겹치지 않도록 작게 냅니다. ${DRUM_NOTE}`,
};

/** 출처 채보가 카포를 끼운 프렛. 곡 데이터의 카포 설명에서 읽는다 */
const chartCapo = (song: Song) => Number(song.capo?.match(/(\d+)프렛/)?.[1] ?? 0);

function OfficialSongPlayer({ song, open, onOpen, onClose }: { song: Song; open: boolean; onOpen: () => void; onClose: () => void }) {
  const recording = OFFICIAL_RECORDINGS[song.id];
  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {recording ? (
          <>
            <button type="button" className="btn btn-primary" onClick={open ? onClose : onOpen} aria-expanded={open}>
              {open ? '원곡 플레이어 닫기' : '원곡 전체 듣기'}
            </button>
            <a className="link" href={officialWatchUrl(recording.videoId)} target="_blank" rel="noreferrer" onClick={onClose}>
              YouTube에서 직접 듣기
            </a>
          </>
        ) : <span className="muted">공식 음악 서비스에서 원곡을 찾을 수 있습니다.</span>}
        {listen(song).map((l) => (
          <a key={l.label} className="link" href={l.url} target="_blank" rel="noreferrer" onClick={onClose}>
            {l.label}에서 찾기
          </a>
        ))}
      </div>
      {recording ? <p className="faint mt-2 text-xs">공식 원곡은 YouTube에서 직접 재생하며 반주와는 별도로 들을 수 있습니다. 출처는 {recording.channel}입니다. 플레이어 재생이 제한되면 YouTube에서 직접 듣기를 이용해 주세요.</p> : null}
      {open && recording ? (
        <iframe
          title={`${song.artist} - ${song.title} 공식 원곡 플레이어`}
          className="mt-2 w-full max-w-2xl rounded border border-[var(--border)]"
          style={{ aspectRatio: '16 / 9', minHeight: 200 }}
          src={`https://www.youtube-nocookie.com/embed/${recording.videoId}?autoplay=1&playsinline=1`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : null}
    </div>
  );
}

function SongDetail({ song }: { song: Song }) {
  const player = usePlayer();
  const recordAnswer = useProgress((s) => s.recordAnswer);
  const [target, setTarget] = useState(song.key);
  const [bpm, setBpm] = useState(song.bpm ?? 80);
  const [view, setView] = useState<View>('plain');
  const [accomp, setAccomp] = useState<Accomp>('guitar');
  const [capo, setCapo] = useState(chartCapo(song));
  const [click, setClick] = useState(false);
  const [unit, setUnit] = useState<'bar' | 'half'>('bar');
  const per = chordBeats(song.meter, unit);
  const bpb = chordBeats(song.meter);
  const hasBeats = song.sections.every((sec) => sec.beats);
  const [playing, setPlaying] = useState<number | null>(null);
  const [originalOpen, setOriginalOpen] = useState(false);

  const sections = song.sections.map((sec) => {
    const from = sec.key ?? song.key;
    const key = transposeKey(from, song.key, target);
    return { ...sec, key, bars: transposeBars(sec.bars, song.key, target) };
  });

  const playSection = (i: number, loop: boolean) => {
    setOriginalOpen(false);
    const sec = sections[i];
    const { events, length } = accompEvents(accomp, flattenBars(sec.bars, per, sec.beats), sec.key, song.mode, bpm, click, song.meter, drumFeelFor(sec.name), capo);
    setPlaying(i);
    if (loop) void player.loop(events, length);
    else void player.run(ringOut(events));
  };
  const stop = () => {
    player.stop();
    setPlaying(null);
    setOriginalOpen(false);
  };

  const full = FULL_SONGS[song.id];
  const cues = FULL_CUES[song.id] ?? [];
  const [myMel, setMyMel] = useState<MyMelody>(() => loadMyMelody(song.id));
  const [withMel, setWithMel] = useState(false);
  const [fullListen, setFullListen] = useState<FullListen>('backing');
  const [editPart, setEditPart] = useState<number | null>(null);
  useEffect(() => saveMyMelody(song.id, myMel), [song.id, myMel]);
  const sub = meterSub(song.meter);
  const melCount = countNotes(myMel);
  const fullParts = (full?.parts ?? []).map((p, i) => ({ ...p, beats: FULL_BEATS[song.id]?.[i], key: transposeKey(p.key ?? song.key, song.key, target), bars: transposeBars(p.bars, song.key, target) }));
  /** 전곡 모드: 구간마다 반주를 만든 뒤 시간과 코드 번호를 이어 붙인다. playing 은 -1 로 둔다 */
  const playFull = (listenMode: FullListen) => {
    setOriginalOpen(false);
    const all: ScheduledEvent[] = [];
    let offset = 0;
    let count = 0;
    for (const part of fullParts) {
      const slots = flattenBars(part.bars, per, part.beats);
      const { events, length } = accompEvents(accomp, slots, part.key, song.mode, bpm, click, song.meter, drumFeelFor(part.name), capo);
      for (const e of events) all.push({ ...e, time: e.time + offset, index: e.index === undefined ? undefined : e.index + count });
      if (listenMode === 'guide') {
        const melody = guideMelody(slots, part.key, song.mode, bpm, song.meter, seedOf(`${song.id}:${part.name}`));
        for (const e of melody) all.push({ ...e, time: e.time + offset });
      }
      offset += length;
      count += slots.length;
    }
    if (listenMode === 'mine' && melCount) all.push(...myMelodyEvents(myMel, partSteps(), 60 / bpm / sub, target));
    setFullListen(listenMode);
    setPlaying(-1);
    void player.run(ringOut(all));
  };
  /** 파트마다 내 멜로디 칸 수. 한 박을 meterSub 칸으로 나눈다 */
  const partSteps = () => fullParts.map((p) => Math.round(flattenBars(p.bars, per, p.beats).reduce((n, x) => n + x.beats, 0) * sub));
  /** 파트 하나를 반주와 내 멜로디로 듣는다 */
  const playPartMel = (pi: number) => {
    setOriginalOpen(false);
    const part = fullParts[pi];
    const { events } = accompEvents(accomp, flattenBars(part.bars, per, part.beats), part.key, song.mode, bpm, click, song.meter, drumFeelFor(part.name), capo);
    setPlaying(null);
    void player.run(ringOut([...events.map((e) => ({ ...e, index: undefined })), ...myMelodyEvents(myMel, partSteps(), 60 / bpm / sub, target, pi)]));
  };
  /** 위쪽 버튼에서 전곡 모드로 내려가 첫 파트의 입력 격자를 연다 */
  const goMelody = () => {
    const empty = fullParts.findIndex((_, i) => !myMel[i]?.length);
    setEditPart((e) => e ?? Math.max(0, empty));
    requestAnimationFrame(() => document.getElementById('full-mode')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const setPartMel = (pi: number, notes: MyMelody[number]) => setMyMel((m) => ({ ...m, [pi]: notes }));
  /** 앞에 나온 같은 이름 파트의 멜로디를 복사한다 */
  const copyPrev = (pi: number) => {
    for (let j = pi - 1; j >= 0; j--) {
      if (fullParts[j].name === fullParts[pi].name && myMel[j]?.length) {
        const steps = partSteps()[pi];
        setPartMel(pi, myMel[j].filter((n) => n.step < steps).map((n) => ({ ...n, len: Math.min(n.len, steps - n.step) })));
        return;
      }
    }
  };
  const changeTarget = (k: string) => {
    stop();
    setTarget(k);
  };
  const allBars = sections.flatMap((sec) => sec.bars);
  const capoList = capoOptions(allBars).filter((c) => c.capo > 0).slice(0, 3);
  const hear = (symbol: string, key: string) => {
    setOriginalOpen(false);
    const a = analyzeChordInKey(symbol, key, song.mode);
    if (!a) return;
    if (accomp === 'piano') void playNotes(voiceLead(a.chord, null), 1.2, 'piano');
    else void playNotes(strumNotes(symbol, capo, () => voiceLead(a.chord, null)), 1.2, 'guitar-acoustic');
  };
  const labLink = (bars: string[][], key: string, lengths?: number[]) => {
    const slots = flattenBars(bars, per, lengths);
    const q = new URLSearchParams({ chords: slots.map((s) => s.symbol).join(','), key, mode: song.mode, bpm: String(bpm) });
    // 마디 안 코드 수가 다르면 박 수를 맞출 수 없으므로 가장 흔한 길이로 보낸다
    const beats = Math.max(1, Math.round(slots.reduce((sum, s) => sum + s.beats, 0) / slots.length));
    q.set('beats', String(beats));
    return `/lab/progression?${q.toString()}`;
  };

  const active = player.playing ? player.step : null;

  return (
    <div>
      <PageHeader title={song.title} desc={[song.artist, song.titleEn, song.release].filter(Boolean).join(' / ')} />
      <p className="-mt-3 mb-4 text-sm">
        <TextLink to="/library/songs">곡 목록</TextLink>
      </p>
      <ArrangeNote />

      <ol className="panel mb-2 list-decimal space-y-1 py-3 pr-3 pl-8 text-sm">
        <li>아래 코드 진행에서 구간마다 재생을 눌러 반주를 들어 봅니다. 원곡을 함께 틀어 두면 비교하기 쉽습니다.</li>
        <li>코드 하나를 누르면 그 화음만 들립니다. 색이 다른 코드가 이 곡의 특별한 순간입니다.</li>
        <li>화성 포인트에서 그 순간이 왜 그렇게 들리는지 읽고, 마지막 화성 테스트로 확인합니다.</li>
        {full ? <li>멜로디 찍기를 누르면 맨 아래 전곡 모드로 가서 원곡을 들으며 파트마다 멜로디를 직접 넣을 수 있습니다.</li> : null}
      </ol>

      <Section title="곡 정보">
        <KV
          rows={[
            ['키', `${fmt(song.key)} ${song.mode === 'major' ? '장조' : '단조'}`],
            ['템포', song.bpm ? `${song.bpm} BPM${song.meter === '6/8' ? ', 6/8박자' : ''}` : '확인 안 됨'],
            [
              '듣기',
              <span key="l" className="flex flex-wrap gap-3">
                {listen(song).map((l) => (
                  <a key={l.label} className="link" href={l.url} target="_blank" rel="noreferrer">
                    {l.label}에서 찾기
                  </a>
                ))}
              </span>,
            ],
          ]}
        />
        <More summary="자료를 어디서 가져왔고 얼마나 정확한가">
          <KV
            rows={[
              ['키', song.keyNote],
              ['템포', song.bpmNote],
              ...(song.capo ? ([['카포', song.capo]] as [string, string][]) : []),
              ['코드', song.dataNote],
            ]}
          />
        </More>
      </Section>

      <Section title="코드 진행">
        <div className="flex flex-wrap items-end gap-3">
          <label>
            <span className="label">반주 악기</span>
            <select
              className="select"
              value={accomp}
              onChange={(e) => {
                stop();
                setAccomp(e.target.value as Accomp);
              }}
            >
              <option value="guitar">통기타</option>
              <option value="piano">피아노</option>
              <option value="drums">드럼</option>
              <option value="band">함께 (통기타, 피아노, 드럼)</option>
            </select>
          </label>
          <div>
            <span className="label">빠르기 (BPM)</span>
            <BpmInput value={bpm} onChange={setBpm} min={40} max={200} />
          </div>
          {hasBeats ? null : (
            <label>
              <span className="label">코드 길이</span>
              <select
                className="input"
                value={unit}
                onChange={(e) => {
                  stop();
                  setUnit(e.target.value as 'bar' | 'half');
                }}
              >
                <option value="bar">한 마디</option>
                <option value="half">반 마디</option>
              </select>
            </label>
          )}
          {song.bpm && bpm !== song.bpm ? (
            <button type="button" className="btn btn-sm" onClick={() => setBpm(song.bpm ?? bpm)}>
              원곡 빠르기
            </button>
          ) : null}
          {full ? (
            <button type="button" className="btn btn-primary" onClick={() => playFull('backing')}>
              전곡 재생
            </button>
          ) : null}
          <button type="button" className="btn" onClick={stop} disabled={!player.playing}>
            정지
          </button>
          {full ? (
            <button type="button" className="btn" onClick={goMelody}>
              멜로디 찍기
            </button>
          ) : null}
          {player.loading ? <span className="faint text-sm">악기 소리 불러오는 중</span> : null}
          {playing === -1 && active !== null ? <span className="faint text-sm">전곡 {fullPartAt(fullParts, active)} 재생 중</span> : null}
        </div>
        <p className="muted mt-2 text-sm">
          {ACCOMP_NOTE[accomp]}
        </p>
        {accomp === 'drums' || accomp === 'band' ? <SongDrumLegend /> : null}

        <div className="panel mt-3 p-3 text-sm leading-6">
          <p className="font-medium">읽는 법</p>
          <p>
            큰 글씨는 코드 이름입니다. 아래 작은 글씨는 이 곡의 중심음 {fmt(sections[0]?.key ?? song.key)}에서 몇 번째 음 위에 쌓은 화음인지를 나타냅니다. 조를 옮겨도 이 숫자는 그대로입니다.
          </p>
          <p className="mt-1">
            <span style={{ color: FN_COLOR.T }}>초록 1도, 3도, 6도</span>는 안정된 소리, <span style={{ color: FN_COLOR.SD }}>파랑 2도, 4도</span>는 중심에서 떠나는 소리,{' '}
            <span style={{ color: FN_COLOR.D }}>주황 5도, 7도</span>는 다시 1도로 돌아가고 싶은 긴장입니다. <span style={{ color: 'var(--role-tension)' }}>보라</span>는 이 조의 음계에 없는 음이 섞인
            화음으로, 곡의 색이 바뀌는 지점입니다.
          </p>
          <p className="mt-1">
            구간 이름은 전주, 1절, 후렴 직전, 후렴, 브리지, 후주 순서로 씁니다. 브리지는 후렴을 몇 번 부른 뒤 분위기를 바꾸려고 한 번 끼워 넣는 부분입니다. 채보에 구간 이름이 없는 곡은 앞부분, 중간 부분처럼 위치로 나누었습니다.
          </p>
          <p className="mt-1">
            기타 커버 영상의 코드 이름이 이 표와 다르다면 카포 때문일 수 있습니다. 아래 더 많은 설정에서 카포를 고르면 코드 이름 아래에 그때 잡는 모양이 나타납니다.
          </p>
        </div>

        <More summary="더 많은 설정: 조 옮기기, 카포, 표기, 메트로놈">
          <div className="flex flex-wrap items-end gap-3">
            <label>
              <span className="label">조 옮기기</span>
              <select className="select" value={target} onChange={(e) => changeTarget(e.target.value)}>
                {KEYS.map((k) => (
                  <option key={k} value={k}>
                    {fmt(k)}
                    {k === song.key ? ' (원래 키)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">카포</span>
              <select className="select" value={capo} onChange={(e) => setCapo(Number(e.target.value))}>
                <option value={0}>없음</option>
                {[1, 2, 3, 4, 5, 6, 7].map((c) => (
                  <option key={c} value={c}>
                    {c}프렛
                  </option>
                ))}
              </select>
            </label>
            <Segmented
              label="아래 줄 표기"
              value={view}
              onChange={setView}
              options={[
                { value: 'plain', label: '도수' },
                { value: 'roman', label: '로마 숫자' },
                { value: 'nashville', label: '내슈빌' },
                { value: 'chord', label: '코드만' },
              ]}
            />
            <label className="flex items-center gap-1 text-sm">
              <input type="checkbox" checked={click} onChange={(e) => setClick(e.target.checked)} />
              메트로놈
            </label>
          </div>
          <p className="mt-2">
            카포는 기타 넥에 끼워 모든 줄의 음을 똑같이 올리는 도구입니다. 카포를 끼우면 같은 소리를 더 쉬운 코드 모양으로 칠 수 있습니다. 통기타 반주는 고른 카포 위치의 코드 모양으로 울리며, 처음에는 출처 채보의 카포 위치로 맞춰 둡니다.
            {capoList.length ? <> 이 곡은 {capoList.map((c) => `${c.capo}프렛`).join(', ')}에 끼우면 쉬운 모양이 많아집니다.</> : null}
          </p>
        </More>

        <div className="mt-3 space-y-4">
          {sections.map((sec, i) => {
            const slots = flattenBars(sec.bars, per, sec.beats);
            const totalBeats = slots.reduce((sum, s) => sum + s.beats, 0);
            const barCount = Math.floor(totalBeats / bpb + 1e-6);
            const nowBeat = playing === i && active !== null ? slots.slice(0, active).reduce((sum, s) => sum + s.beats, 0) : null;
            return (
              <div key={sec.name} className="panel p-3">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h3 className="font-medium">{sec.name}</h3>
                  {sec.cue && !sec.words ? <span className="muted text-sm">가사 &ldquo;{sec.cue} &hellip;&rdquo;부터</span> : null}
                  {sec.key !== sections[0].key || (song.sections[i].key && song.sections[i].key !== song.key) ? (
                    <span className="faint text-xs">이 구간의 조: {fmt(sec.key)}</span>
                  ) : null}
                  <span className="grow" />
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => playSection(i, false)}>
                    재생
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => playSection(i, true)}>
                    반복
                  </button>
                  <Link className="btn btn-sm btn-ghost" to={labLink(sec.bars, sec.key, sec.beats)}>
                    진행 실험실에서 열기
                  </Link>
                </div>
                <Measures
                  slots={slots}
                  bpb={bpb}
                  chordKey={sec.key}
                  mode={song.mode}
                  view={view}
                  capo={capo}
                  words={sec.words}
                  active={playing === i ? active : null}
                  onHear={hear}
                />
                {accomp === 'drums' || accomp === 'band' ? (
                  <SongDrumBars meter={song.meter ?? '4/4'} feel={drumFeelFor(sec.name)} bars={barCount} activeBar={nowBeat === null ? null : Math.floor(nowBeat / bpb + 1e-6)} />
                ) : null}
                {sec.note ? <p className="faint mt-2 text-xs">{sec.note}</p> : null}
              </div>
            );
          })}
        </div>
        <p className="faint mt-2 text-xs">{hasBeats ? '세로선 하나가 한 마디입니다. 코드가 여러 마디 이어지면 다음 마디에 흐린 글씨로 다시 적었습니다. 코드 길이는 ChordU의 음원 자동 분석을 채보에 맞춰 반 마디 단위로 반올림한 값이라 원곡과 조금 다를 수 있습니다. 코드를 누르고 있으면 몇 마디인지 보입니다.' : '세로선 하나가 한 마디입니다. 이 곡은 코드 길이를 확인할 자료를 찾지 못해 코드 하나를 한 마디로 적었습니다. 원곡에서 코드가 더 빨리 바뀌는 곳은 코드 길이를 반 마디로 바꿔 들어 보세요.'}</p>
        <More summary="도수와 로마 숫자 읽는 법">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>도수는 코드의 근음이 그 조의 으뜸음에서 몇 번째 음인지를 나타냅니다. F 장조라면 F가 1도, Bb이 4도, C가 5도입니다.</li>
            <li>조 안에서 자연스럽게 나오는 화음은 도수만 적었습니다. 조 안의 음만으로는 만들 수 없는 화음은 장화음, 단화음 같은 성질과 함께 조 밖이라고 적었습니다.</li>
            <li>로마 숫자는 같은 내용을 대문자(장화음)와 소문자(단화음)로 적는 방식입니다. V/V는 5도 화음으로 향하는 딸림화음, iv는 4도 단화음이라는 뜻입니다.</li>
            <li>조를 옮기면 코드 이름은 바뀌어도 도수는 그대로입니다. 그래서 도수로 보면 어느 조에서든 같은 진행으로 읽힙니다.</li>
          </ul>
        </More>
      </Section>

      <Section title="화성 포인트">
        <div className="space-y-4">
          {song.points.map((p) => (
            <div key={p.title}>
              <h3 className="font-medium">{p.title}</h3>
              <p className="mt-1 text-sm">{p.text}</p>
              {p.chords?.length ? (
                <div className="mt-2 flex flex-wrap gap-1">
                  {p.chords.map((c) => {
                    const key = song.sections.find((s) => s.bars.some((b) => b.includes(c)))?.key ?? song.key;
                    const a = analyzeChordInKey(c, key, song.mode);
                    return (
                      <button key={c} type="button" className="chip" onClick={() => hear(c, key)}>
                        {show(c)}
                        {a ? <span className="faint ml-1.5">{a.roman}</span> : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ))}
        </div>
        <More summary="분석에 쓴 용어">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>
              <TextLink to="/library/dictionary/secondary-dominant">세컨더리 도미넌트</TextLink>: 조 안의 다른 화음을 잠깐 으뜸음처럼 만드는 딸림화음입니다.
            </li>
            <li>
              <TextLink to="/library/dictionary/borrowed-chord">차용화음</TextLink>: 같은 으뜸음의 다른 조, 주로 단조에서 빌려 온 화음입니다.
            </li>
            <li>로마 숫자는 대문자가 장화음, 소문자가 단화음입니다. 내슈빌 넘버는 단화음에 - 를 붙입니다.</li>
          </ul>
        </More>
      </Section>

      <Section title="화성 테스트">
        <SongQuiz song={song} bpm={bpm} onRecord={recordAnswer} />
      </Section>

      {full ? (
        <Section id="full-mode" title="전곡 모드와 멜로디 찍기">
          <p className="muted text-sm">
            채보에 적힌 순서대로 곡 전체의 코드를 처음부터 끝까지 이어서 재생합니다. 가사는 파트 첫머리 세 글자만 적었고 중간 가사는 싣지 않았습니다. {full.votes ? `투표 ${full.votes}개를 받은` : '아직 투표가 없는'} Ultimate Guitar 사용자 채보를 옮긴 것이라 실제 음원의 구성이나 반복 횟수와 다를 수 있습니다. {hasBeats ? '코드 길이는 ChordU 자동 분석으로 맞췄습니다.' : '코드 길이 자료가 없어 코드 하나를 한 마디로 재생합니다.'} 위에서 고른 반주 악기, 빠르기, 조, 메트로놈 설정을 그대로 씁니다. 위쪽 전곡 재생은 반주만 재생합니다. 가이드 멜로디는 이곳에서만 선택할 수 있습니다.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-primary" onClick={() => playFull(withMel && melCount ? 'mine' : 'backing')}>
              전곡 재생
            </button>
            <button type="button" className="btn" onClick={() => playFull('guide')}>
              가이드 멜로디 포함 재생
            </button>
            <button type="button" className="btn" onClick={stop} disabled={!player.playing && !originalOpen}>
              정지
            </button>
            <label className="flex items-center gap-1 text-sm">
              <input type="checkbox" checked={withMel} disabled={!melCount} onChange={(e) => setWithMel(e.target.checked)} />
              내 멜로디 함께
            </label>
            {playing === -1 && active !== null ? <span className="faint text-sm">{fullPartAt(fullParts, active)} {fullListen === 'guide' ? '가이드 멜로디와 ' : fullListen === 'mine' ? '내 멜로디와 ' : ''}재생 중</span> : null}
          </div>
          <Note>
            가이드 멜로디는 곡의 코드, 박자, 빠르기를 바탕으로 새로 만든 연습용 플루트 선율이며 원곡 노래 멜로디가 아닙니다. 원곡 노래 멜로디는 싣지 않습니다. 파트마다 멜로디 찍기를 눌러 직접 음을 넣고 반주와 함께 들을 수도 있습니다. 찍은 음은 이 브라우저에만 저장되며 사이트나 다른 사람에게 보내지지 않습니다. 지금 찍은 음은 {melCount}개입니다.
          </Note>
          <OfficialSongPlayer song={song} open={originalOpen} onOpen={() => { stop(); setOriginalOpen(true); }} onClose={stop} />
          <div className="mt-3 space-y-2">
            {(() => {
              let n = 0;
              return fullParts.map((part, pi) => {
                const slots = flattenBars(part.bars, per, part.beats);
                const base = n;
                n += slots.length;
                return (
                <div key={pi} className="flex flex-wrap items-baseline gap-x-2 gap-y-1 border-t border-[var(--border)] pt-2">
                  <span className="w-20 shrink-0 text-sm font-medium">
                    {part.name}
                    {cues[pi] ? <span className="faint block text-xs font-normal">{cues[pi]}</span> : null}
                    {part.key !== fullParts[0].key || (full.parts[pi].key && full.parts[pi].key !== song.key) ? <span className="faint block text-xs">조 {fmt(part.key)}</span> : null}
                  </span>
                  <div className="min-w-0 flex-1 basis-64">
                    <Measures
                      slots={slots}
                      bpb={bpb}
                      chordKey={part.key}
                      mode={song.mode}
                      view={view}
                      capo={0}
                      active={playing === -1 && active !== null && active >= base && active < base + slots.length ? active - base : null}
                      onHear={hear}
                      compact
                    />
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                      <button type="button" className="btn btn-sm" onClick={() => setEditPart(editPart === pi ? null : pi)} aria-expanded={editPart === pi}>
                        {editPart === pi ? '찍기 닫기' : '멜로디 찍기'}
                      </button>
                      {myMel[pi]?.length ? <span className="faint text-xs">음 {myMel[pi].length}개</span> : null}
                    </div>
                    {editPart === pi ? (
                      <div className="mt-2 rounded border border-[var(--border)] p-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => playPartMel(pi)}>
                            파트 듣기
                          </button>
                          <button type="button" className="btn btn-sm" onClick={stop} disabled={!player.playing}>
                            정지
                          </button>
                          <button type="button" className="btn btn-sm" onClick={() => copyPrev(pi)} disabled={!fullParts.slice(0, pi).some((p, j) => p.name === part.name && myMel[j]?.length)}>
                            앞 파트 복사
                          </button>
                          <button type="button" className="btn btn-sm" onClick={() => setPartMel(pi, [])} disabled={!myMel[pi]?.length}>
                            지우기
                          </button>
                        </div>
                        <p className="faint mt-1 text-xs">빈 칸을 누르면 음이 들어가고, 음을 누르면 지워집니다. 굵은 세로줄이 마디의 시작입니다. 앞 파트 복사는 앞에 나온 같은 이름 파트의 멜로디를 그대로 가져옵니다.</p>
                        <MyMelodyRoll songKey={target} mode={song.mode} steps={partSteps()[pi]} barSteps={bpb * sub} beatSteps={sub} notes={myMel[pi] ?? []} activeStep={null} onChange={(n) => setPartMel(pi, n)} />
                      </div>
                    ) : null}
                  </div>
                </div>
                );
              });
            })()}
          </div>
        </Section>
      ) : (
        <Section id="full-mode" title="전곡 듣기">
          <p className="muted text-sm">이 곡은 전곡 반주용 채보가 아직 없습니다. 확인된 공식 원곡을 들을 수 있습니다.</p>
          <OfficialSongPlayer song={song} open={originalOpen} onOpen={() => { stop(); setOriginalOpen(true); }} onClose={stop} />
        </Section>
      )}

      <Sources items={song.sources} note="키와 템포를 어디서 확인했는지는 곡 정보에 적었습니다. 코드 진행은 사용자 채보이므로 실제 음원과 다를 수 있습니다." />
    </div>
  );
}

interface QuizProps {
  song: Song;
  bpm: number;
  onRecord: ReturnType<typeof useProgress.getState>['recordAnswer'];
}

function SongQuiz({ song, bpm, onRecord }: QuizProps) {
  const player = usePlayer();
  const [seed, setSeed] = useState(1);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  // 문제는 원래 키 기준으로 만든다
  const q = songQuestion(song, seed * 7919 + song.id.length);

  const choose = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const ok = i === q.answer;
    setScore((s) => ({ correct: s.correct + (ok ? 1 : 0), total: s.total + 1 }));
    onRecord(`song:${song.id}`, ok, ok ? undefined : { question: q.prompt, answer: q.choices[q.answer], given: q.choices[i] });
  };
  const next = () => {
    player.stop();
    setPicked(null);
    setSeed((s) => s + 1);
  };
  const playBlank = () => {
    if (q.section === undefined) return;
    const sec = song.sections[q.section];
    const { events, length } = accompEvents('piano', flattenBars(sec.bars, chordBeats(song.meter), sec.beats), sec.key ?? song.key, song.mode, bpm, false, song.meter);
    void player.loop(events, length);
  };

  const blankSlots = q.section !== undefined ? flattenBars(song.sections[q.section].bars, chordBeats(song.meter), song.sections[q.section].beats) : [];

  return (
    <div>
      <p className="faint mb-2 text-xs">
        이 곡의 원래 키 기준으로 문제를 냅니다. 맞힌 수는 {score.total}문제 중 {score.correct}문제입니다. 틀린 문제는 내 학습의 오답 노트에 저장됩니다.
      </p>
      <div className="panel p-4">
        <p className="font-medium">{q.prompt}</p>
        {q.kind === 'blank' ? (
          <div className="mt-3">
            <div className="flex flex-wrap gap-1">
              {blankSlots.map((s, k) => (
                <span key={k} className={cn('panel min-w-12 px-2 py-1 text-center text-sm', active(player, k) && 'bg-[var(--playing)] text-black')}>
                  {k === q.slot && picked === null ? '?' : show(s.symbol)}
                </span>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <button type="button" className="btn btn-sm btn-primary" onClick={playBlank}>
                구간 재생
              </button>
              <button type="button" className="btn btn-sm" onClick={player.stop} disabled={!player.playing}>
                정지
              </button>
            </div>
          </div>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {q.choices.map((c, i) => (
            <button
              key={c}
              type="button"
              className={cn('btn', picked !== null && i === q.answer && 'border-[var(--ok)] text-[var(--ok)]', picked === i && i !== q.answer && 'border-[var(--bad)] text-[var(--bad)]')}
              onClick={() => choose(i)}
            >
              {q.kind === 'blank' || q.kind === 'roman' ? c.split(', ').map((x) => (q.kind === 'blank' ? show(x) : x)).join(', ') : c.split(', ').map((x) => (/^[A-G]/.test(x) ? fmt(x) : x)).join(', ')}
            </button>
          ))}
        </div>
        {picked !== null ? (
          <div className="mt-3 text-sm">
            <p className={picked === q.answer ? 'text-[var(--ok)]' : 'text-[var(--bad)]'}>{picked === q.answer ? '정답' : '오답'}</p>
            <p className="muted mt-1">{q.explain}</p>
            <button type="button" className="btn btn-sm mt-2" onClick={next}>
              다음 문제
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function active(player: { playing: boolean; step: number | null }, k: number) {
  return player.playing && player.step === k;
}
