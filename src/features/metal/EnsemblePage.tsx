/**
 * 밴드와 합주
 * - 역할 듣기: 코드 진행 하나를 드럼, 베이스, 리듬 기타, 건반, 리드로 나누어 트랙별로 켜고 끈다
 * - 코드 차트: 코드 이름, 로마 숫자, 내슈빌 넘버를 나란히 보고 조를 바꿔 본다
 * - 찬양팀, 즉흥 연주, 음감, 귀로 카피하기, 합주에서 듣는 법
 * 편곡 패턴은 직접 만든 기본형이며 특정 곡의 편곡이 아니다.
 */
import { useState } from 'react';
import { KV, More, Note, PageHeader, Planned, Section, TextLink, cn } from '@/components/ui';
import { fmt } from '@/engine/theory/notes';
import { fmtSymbol } from '@/engine/theory/chords/build';
import { parseChordSymbol } from '@/engine/theory/chords/parse';
import { PROGRESSION_PRESETS, analyzeChordInKey, nashvilleOf, presetSymbols, type KeyMode } from '@/engine/theory/progression';
import { ALL_TRACKS, TRACKS, bandEvents, type TrackId, type TrackSet } from '@/engine/theory/ensemble';
import { usePlayer } from '@/hooks/useAudio';
import { BassToneSelect, GuitarToneSelect } from '@/components/guitar/ToneSelect';
import { Sources } from './common';

const PRESETS = PROGRESSION_PRESETS.filter((p) => p.romans.length <= 8);
const TONICS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

const wp = (title: string) => ({ label: `Wikipedia: ${title.replace(/_/g, ' ')}`, url: `https://en.wikipedia.org/wiki/${title}` });

const display = (symbol: string) => {
  const p = parseChordSymbol(symbol);
  return p ? fmtSymbol(p.root, p.type.suffix, p.bass) : symbol;
};

export default function EnsemblePage() {
  const player = usePlayer();
  const [presetId, setPresetId] = useState('pop-axis');
  const [tonic, setTonic] = useState('C');
  const [bpm, setBpm] = useState(96);
  const [tracks, setTracks] = useState<TrackSet>(ALL_TRACKS);
  const [chartKey, setChartKey] = useState('G');

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const mode: KeyMode = preset.mode;
  const symbols = presetSymbols(preset, tonic);

  const restart = (next: { symbols?: string[]; bpm?: number; tracks?: TrackSet }) => {
    if (!player.playing) return;
    const { events, length } = bandEvents(next.symbols ?? symbols, next.bpm ?? bpm, next.tracks ?? tracks);
    void player.loop(events, length);
  };
  const play = () => {
    const { events, length } = bandEvents(symbols, bpm, tracks);
    void player.loop(events, length);
  };
  const toggle = (id: TrackId) => {
    const next = { ...tracks, [id]: !tracks[id] };
    setTracks(next);
    restart({ tracks: next });
  };
  const solo = (id: TrackId) => {
    const next = Object.fromEntries(TRACKS.map((t) => [t.id, t.id === id])) as TrackSet;
    setTracks(next);
    restart({ tracks: next });
  };
  const all = () => {
    setTracks(ALL_TRACKS);
    restart({ tracks: ALL_TRACKS });
  };
  const changePreset = (id: string) => {
    setPresetId(id);
    const p = PRESETS.find((x) => x.id === id) ?? PRESETS[0];
    restart({ symbols: presetSymbols(p, tonic) });
  };
  const changeTonic = (t: string) => {
    setTonic(t);
    restart({ symbols: presetSymbols(preset, t) });
  };
  const changeBpm = (v: number) => {
    const next = Math.max(50, Math.min(200, Math.round(v) || bpm));
    setBpm(next);
    restart({ bpm: next });
  };

  const chartSymbols = presetSymbols(preset, chartKey);

  return (
    <div>
      <PageHeader title="밴드와 합주" desc="밴드의 각 악기가 하는 일과 합주에 필요한 기본기를 정리합니다." />

      <Section title="역할 듣기">
        <div className="flex flex-wrap items-end gap-3">
          <label>
            <span className="label">진행</span>
            <select className="select" value={presetId} onChange={(e) => changePreset(e.target.value)}>
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">조</span>
            <select className="select" value={tonic} onChange={(e) => changeTonic(e.target.value)}>
              {TONICS.map((t) => (
                <option key={t} value={t}>
                  {fmt(t)} {mode === 'major' ? '장조' : '단조'}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">BPM</span>
            <input type="number" className="input w-24" min={50} max={200} value={bpm} onChange={(e) => changeBpm(Number(e.target.value))} />
          </label>
          <GuitarToneSelect />
          <BassToneSelect loading={player.loading} />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-sm btn-primary" onClick={play}>
            반복 재생
          </button>
          <button type="button" className="btn btn-sm" onClick={player.stop} disabled={!player.playing}>
            정지
          </button>
          <span className="faint text-xs">피아노, 기타, 베이스는 녹음 샘플이고 드럼은 합성음입니다. 한 코드가 한 마디입니다.</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1">
          {symbols.map((s, i) => {
            const a = analyzeChordInKey(s, tonic, mode);
            return (
              <div key={i} className={cn('panel min-w-20 px-3 py-2 text-center', player.step === i && 'bg-[var(--accent-soft)]')}>
                <div className="font-medium">{display(s)}</div>
                <div className="faint text-xs">{a?.roman ?? ''}</div>
                <div className="faint text-xs">{nashvilleOf(s, tonic)}</div>
              </div>
            );
          })}
        </div>
        <p className="faint mt-1 text-xs">위부터 코드 이름 / 로마 숫자 / 내슈빌 넘버</p>

        <div className="mt-4 overflow-x-auto">
          <table className="table-ml text-sm">
            <thead>
              <tr>
                <th>트랙</th>
                <th>켜기</th>
                <th>이 예제에서 하는 일</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {TRACKS.map((t) => (
                <tr key={t.id}>
                  <td className="whitespace-nowrap font-medium">{t.label}</td>
                  <td>
                    <button type="button" className="chip" aria-pressed={tracks[t.id]} onClick={() => toggle(t.id)}>
                      {tracks[t.id] ? '켜짐' : '꺼짐'}
                    </button>
                  </td>
                  <td className="muted">{t.plays}</td>
                  <td>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => solo(t.id)}>
                      이것만
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-sm" onClick={all}>
            모두 켜기
          </button>
          <span className="faint text-xs">트랙을 끄면 반복 재생 중에도 바로 반영됩니다.</span>
        </div>

        <More summary="이렇게 들어 보기">
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>베이스만 켭니다. 코드가 바뀌는 순간을 베이스가 알려 준다는 것을 확인합니다.</li>
            <li>드럼과 베이스를 함께 켭니다. 킥과 베이스가 같은 자리에서 나와 리듬의 바닥을 만듭니다.</li>
            <li>리듬 기타만 켭니다. 파워코드에는 3음이 없어 장조 코드와 단조 코드가 구별되지 않습니다.</li>
            <li>건반을 더합니다. 3음이 들어오면서 vi 같은 단화음의 색이 드러납니다.</li>
            <li>리드를 켜고 다른 트랙을 하나씩 끕니다. 선율이 어떤 반주 위에서 가장 또렷하게 들리는지 비교합니다.</li>
            <li>자기 악기 트랙을 끄고 그 자리를 직접 연주합니다. 반주 음원에 맞춰 연습하는 방법입니다.</li>
          </ol>
        </More>
      </Section>

      <Section title="코드 차트와 내슈빌 넘버">
        <p className="text-sm">
          내슈빌 넘버 시스템은 코드를 으뜸음 기준의 숫자로 적는 방법입니다. 숫자는 조와 무관한 관계를 나타내므로 조를 바꿔도 차트를 다시 쓸 필요가 없습니다.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label>
            <span className="label">차트를 옮길 조</span>
            <select className="select" value={chartKey} onChange={(e) => setChartKey(e.target.value)}>
              {TONICS.map((t) => (
                <option key={t} value={t}>
                  {fmt(t)}
                </option>
              ))}
            </select>
          </label>
          <span className="faint text-xs">진행: {preset.name}</span>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="table-ml text-sm">
            <tbody>
              <tr>
                <th className="whitespace-nowrap">{fmt(tonic)} 코드</th>
                {symbols.map((s, i) => (
                  <td key={i}>{display(s)}</td>
                ))}
              </tr>
              <tr>
                <th className="whitespace-nowrap">{fmt(chartKey)} 코드</th>
                {chartSymbols.map((s, i) => (
                  <td key={i}>{display(s)}</td>
                ))}
              </tr>
              <tr>
                <th>로마 숫자</th>
                {preset.romans.map((r, i) => (
                  <td key={i}>{r.replace('b', '♭')}</td>
                ))}
              </tr>
              <tr>
                <th>내슈빌</th>
                {symbols.map((s, i) => (
                  <td key={i}>{nashvilleOf(s, tonic)}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <More summary="표기 규칙과 배경">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>근음의 도수를 아라비아 숫자로 적습니다. 단화음은 숫자 뒤에 - 또는 m을 붙입니다. 7, sus4 같은 성질은 코드 기호와 같이 적습니다.</li>
            <li>1950년대 후반 내슈빌에서 The Jordanaires의 Neal Matthews Jr.가 녹음 세션용 보컬 파트를 빨리 적으려고 만든 방식에서 출발했습니다.</li>
            <li>로마 숫자 분석과 개념은 비슷하지만, 분석보다 연주 현장의 빠른 기록과 조 옮기기에 초점이 있습니다.</li>
            <li>이 화면은 단조 진행도 으뜸음을 1로 적습니다. 팀마다 단조를 적는 방식이 다를 수 있으므로 미리 맞춰 두는 것이 좋습니다.</li>
          </ul>
        </More>
      </Section>

      <Section title="악기별 역할">
        <div className="overflow-x-auto">
          <table className="table-ml text-sm">
            <thead>
              <tr>
                <th>역할</th>
                <th>하는 일</th>
                <th>합주에서 주의할 점</th>
              </tr>
            </thead>
            <tbody>
              {ROLES.map(([role, does, care]) => (
                <tr key={role}>
                  <td className="whitespace-nowrap font-medium">{role}</td>
                  <td>{does}</td>
                  <td className="muted">{care}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="faint mt-2 text-xs">역할 구분은 일반적인 경향이며 곡과 팀에 따라 달라집니다.</p>
      </Section>

      <Section title="교회 찬양팀">
        <p className="text-sm">
          현대 예배 음악은 보통 찬양팀이 이끌며, 기타 연주자나 피아노 연주자가 인도자 역할을 맡는 경우가 많습니다. 구성은 일반 밴드와 비슷하지만, 회중이 함께 부르기 쉬운 반주가 목표라는 점이 다릅니다.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>콘티: 부를 곡과 순서, 조를 미리 정합니다. 조는 인도자와 회중이 부르기 편한 음역을 기준으로 고릅니다.</li>
          <li>숫자 차트: 조가 자주 바뀌므로 내슈빌 넘버나 로마 숫자로 적어 두면 옮기기 쉽습니다. 기타는 카포를 쓰면 같은 운지로 조를 올릴 수 있습니다.</li>
          <li>반복과 끝내기: 후렴 반복, 간주, 끝내기를 인도자의 손짓이나 말로 알리는 경우가 많습니다. 사인을 미리 맞춥니다.</li>
          <li>음량: 회중의 노래가 들리도록 반주를 너무 채우지 않습니다. 건반과 기타가 같은 음역에서 겹치지 않게 나눕니다.</li>
        </ul>
      </Section>

      <Section title="즉흥 연주와 애드리브">
        <p className="text-sm">
          애드리브(ad lib)는 라틴어 ad libitum에서 온 말로 &apos;원하는 대로&apos;라는 뜻이며, 음악에서는 여러 형태의 즉흥을 가리킵니다. 블루스, 록, 재즈처럼 연주자가 솔로와 선율, 반주를 즉석에서 만드는 장르가 많습니다.
        </p>
        <More summary="처음 시작하는 순서">
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>코드 구성음만으로 연주합니다. 코드가 바뀌는 순간 그 코드의 3음을 치면 진행이 또렷하게 들립니다.</li>
            <li>펜타토닉 음계로 범위를 넓힙니다. 위의 역할 듣기에서 리드를 끄고 반주 위에 즉흥으로 얹어 봅니다.</li>
            <li>짧은 동기를 만들고 반복하거나 조금씩 바꿉니다. 음을 많이 치는 것보다 쉼을 두는 것이 더 효과적일 때가 많습니다.</li>
            <li>다른 연주자의 프레이즈에 응답합니다. 주고받기(콜 앤 리스폰스)는 합주 즉흥의 기본입니다.</li>
          </ol>
          <p className="mt-2 text-sm">
            관련: <TextLink to="/explore/scales?root=A&type=minor-pentatonic">A 마이너 펜타토닉</TextLink>, <TextLink to="/lab/progression">진행 실험실</TextLink>
          </p>
        </More>
      </Section>

      <Section title="장르별 프리스타일">
        <div className="overflow-x-auto">
          <table className="table-ml text-sm">
            <thead>
              <tr>
                <th>장르</th>
                <th>즉흥이 주로 나오는 곳</th>
                <th>출발점</th>
              </tr>
            </thead>
            <tbody>
              {FREESTYLE.map(([genre, where, start]) => (
                <tr key={genre}>
                  <td className="whitespace-nowrap font-medium">{genre}</td>
                  <td>{where}</td>
                  <td className="muted">{start}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="faint mt-2 text-xs">장르 안에서도 연주자와 곡에 따라 차이가 큽니다. 경향으로만 참고합니다.</p>
      </Section>

      <Section title="상대음감과 절대음감">
        <KV
          rows={[
            ['상대음감', '기준음과 비교해 음정을 듣고 음을 알아내거나 다시 내는 능력입니다. 훈련으로 기를 수 있고 합주와 귀 카피에 바로 쓰입니다.'],
            ['절대음감', '기준음 없이 음 이름을 알아내는 능력입니다. 1만 명 중 1명이라는 수치가 널리 알려져 있지만 정확하지 않을 수 있고, 2019년 리뷰에서는 음악 전공 학생 중 최소 4%로 보고되었습니다.'],
          ]}
        />
        <p className="mt-2 text-sm">
          합주에서 더 자주 필요한 것은 상대음감입니다. <TextLink to="/practice/ear-training">청음 훈련</TextLink>의 음정과 코드 문제로 연습할 수 있습니다.
        </p>
      </Section>

      <Section title="귀로 카피하기">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>조 찾기: 곡이 끝나는 음이나 가장 편하게 쉬는 음을 찾습니다. 그 음이 으뜸음일 가능성이 높습니다.</li>
          <li>베이스 따기: 코드가 바뀔 때 베이스가 내는 음을 먼저 찾습니다. 대부분 코드의 근음입니다.</li>
          <li>장, 단 구별: 근음 위에서 장3화음과 단3화음을 번갈아 쳐 보고 원곡과 맞는 쪽을 고릅니다.</li>
          <li>진행 확인: 찾은 코드를 로마 숫자로 바꿔 보면 I, IV, V, vi처럼 자주 나오는 틀이 보입니다.</li>
          <li>세부: 7음, sus, 분수 코드 같은 색은 마지막에 맞춥니다.</li>
        </ol>
        <p className="mt-2 text-sm">
          실제 곡으로 연습하려면 <TextLink to="/library/songs">곡으로 배우기</TextLink>를 참고하세요.
        </p>
      </Section>

      <Section title="합주에서 듣는 법">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>드럼의 킥과 스네어를 기준으로 박을 맞춥니다. 내 악기보다 드럼을 먼저 듣습니다.</li>
          <li>베이스와 같은 음역에서 기타나 건반이 낮은 음을 많이 치면 소리가 탁해집니다. 음역을 나눕니다.</li>
          <li>보컬이 부르는 동안은 반주를 비우고, 보컬이 쉬는 자리에서 채웁니다.</li>
          <li>모르는 부분에서는 근음만 치거나 쉬는 것이 틀린 음을 크게 치는 것보다 낫습니다.</li>
          <li>합주를 녹음해서 다시 듣습니다. 연주 중에는 들리지 않던 박 밀림과 음량 차이가 들립니다.</li>
        </ul>
      </Section>

      <div className="mb-6">
      <Planned
        title="합주 실험실"
        phase="역할 듣기의 트랙 켜기, 끄기는 지금 동작합니다. 아래는 이어서 만들 기능입니다."
        items={['트랙별 패턴 편집과 음량 조절', '인트로, 벌스, 코러스 같은 곡 구성 배치', '내 연주 녹음과 반주 비교', '리프 실험실의 리프를 기타 트랙으로 불러오기']}
      />
      </div>

      <Note>
        편곡 패턴과 선율은 모두 이 프로젝트에서 직접 만든 기본형입니다. 사실 정보는 아래 출처에서 확인한 내용만 적었습니다.
      </Note>

      <Sources
        items={[
          wp('Nashville_Number_System'),
          wp('Contemporary_worship_music'),
          wp('Ad_libitum'),
          wp('Musical_improvisation'),
          wp('Relative_pitch'),
          wp('Absolute_pitch'),
        ]}
      />
    </div>
  );
}

const ROLES: [string, string, string][] = [
  ['리드 기타', '솔로, 오블리가토, 곡을 대표하는 선율이나 리프를 맡습니다.', '보컬이 부를 때는 음을 줄입니다. 솔로 음량은 미리 맞춥니다.'],
  ['리듬 기타', '코드와 리듬으로 곡의 틀을 채웁니다. 록과 메탈에서는 파워코드와 팜 뮤트로 리프를 만듭니다.', '드럼의 하이햇이나 스네어와 리듬을 맞춥니다.'],
  ['베이스', '코드의 근음으로 화성의 바닥을 정하고 드럼과 함께 리듬을 만듭니다.', '킥과 같은 자리에 음을 두면 단단해집니다. 코드가 바뀌기 직전에 다음 근음으로 이어 줍니다.'],
  ['드럼', '박과 템포, 곡의 구간 변화를 이끕니다.', '필인 뒤에 템포가 빨라지지 않게 합니다. 곡의 구간이 바뀌는 신호를 분명하게 줍니다.'],
  ['건반', '화음의 3음과 7음으로 코드의 색을 채우고, 패드나 피아노로 빈자리를 메웁니다.', '왼손 낮은 음이 베이스와 겹치지 않게 합니다. 기타와 음역을 나눕니다.'],
  ['보컬', '선율과 가사를 전달합니다. 곡의 중심입니다.', '부르기 편한 조를 정하고 반주자와 공유합니다.'],
];

const FREESTYLE: [string, string, string][] = [
  ['재즈', '테마 뒤의 솔로입니다. 코드가 지나갈 때마다 그 코드의 음을 골라 선율을 만듭니다.', '코드 구성음과 가이드 톤(3음, 7음)'],
  ['블루스', '12마디 형식 위의 솔로와 주고받기입니다.', '마이너 펜타토닉, 블루스 음계'],
  ['록', '기타 솔로, 라이브에서 늘어나는 간주와 잼입니다.', '펜타토닉, 리프 변형'],
  ['메탈', '미리 짠 솔로와 즉흥 솔로가 곡에 따라 섞입니다. 리프는 대부분 정해져 있습니다.', '자연단음계, 화성단음계, 펜타토닉'],
  ['찬양', '후렴 반복, 간주, 자유롭게 이어 부르는 구간에서 반주와 선율을 즉석에서 채웁니다.', '코드 구성음, 숫자 차트'],
  ['클래식', '협주곡의 카덴차처럼 정해진 자리입니다. 오늘날에는 악보로 적힌 카덴차를 연주하는 경우도 많습니다.', '작품 양식에 맞는 화성과 음형'],
];
