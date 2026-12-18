import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Note } from 'tonal';
import { NotePicker } from '@/components/music/NotePicker';
import { Piano, rangeFor, type KeyMark } from '@/components/piano/Piano';
import { Staff } from '@/components/sheet-music/Staff';
import { KV, More, Note as Callout, PageHeader, Section, Segmented, TextLink } from '@/components/ui';
import {
  CONSONANCE_LABEL,
  INTERVAL_CHOICES,
  INTERVAL_NOTES,
  analyzeInterval,
  englishName,
  koreanName,
  transpose,
} from '@/engine/theory/intervals';
import { fmt, freqOf, midiOf, midiToName, solfegeOf } from '@/engine/theory/notes';
import { sequential, simultaneous, usePlayer } from '@/hooks/useAudio';
import { useSettings } from '@/store/settings';

function wholeToneText(semitones: number): string {
  const w = Math.floor(semitones / 2);
  const h = semitones % 2;
  if (semitones === 0) return '0 (같은 음)';
  if (h === 0) return `온음 ${w}개`;
  if (w === 0) return '반음 1개';
  return `온음 ${w}개 + 반음 1개`;
}

export default function IntervalExplorerPage() {
  const [params, setParams] = useSearchParams();
  const a = params.get('a') && !Note.get(params.get('a')!).empty ? params.get('a')! : 'C4';
  const b = params.get('b') && !Note.get(params.get('b')!).empty ? params.get('b')! : 'E4';
  const [mode, setMode] = useState<'pick' | 'build'>('pick');
  const [keyTarget, setKeyTarget] = useState<'a' | 'b'>('b');
  const pref = useSettings((s) => s.accidental);
  const player = usePlayer();

  const update = (na: string, nb: string) => setParams({ a: na, b: nb }, { replace: true });
  const info = useMemo(() => analyzeInterval(a, b), [a, b]);
  const lowFirst = midiOf(a) <= midiOf(b);
  const range = rangeFor([midiOf(a), midiOf(b)], 2);
  const marks = new Map<number, KeyMark>([
    [midiOf(a), { role: 'root', label: fmt(Note.pitchClass(a)) }],
    [midiOf(b), { role: 'third', label: fmt(Note.pitchClass(b)) }],
  ]);
  const simpleNote = INTERVAL_NOTES[info.simple.name];

  return (
    <div>
      <PageHeader title="음정 탐색기" desc="두 음 사이의 거리와 이름을 분석합니다. 반음 수가 같아도 음이름에 따라 음정 이름이 달라집니다." />

      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: 'pick', label: '두 음 고르기' },
          { value: 'build', label: '음정으로 만들기' },
        ]}
      />

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <NotePicker label="첫 음" value={a} onChange={(v) => update(v, b)} />
        {mode === 'pick' ? (
          <NotePicker label="둘째 음" value={b} onChange={(v) => update(a, v)} />
        ) : (
          <div>
            <span className="label">첫 음에서 위로 쌓을 음정</span>
            <select
              className="select w-full sm:w-auto"
              value={info.direction === 'down' ? '' : info.name}
              onChange={(e) => update(a, transpose(a, e.target.value))}
            >
              {INTERVAL_CHOICES.map((i) => (
                <option key={i} value={i}>
                  {koreanName(i)} ({englishName(i)})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="mt-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={() => player.run(sequential(lowFirst ? [a, b] : [b, a], 0.6, 0.9))}>
              차례로 듣기
            </button>
            <button className="btn" onClick={() => player.run(simultaneous([a, b], 1.8))}>
              동시에 듣기
            </button>
            {player.playing ? (
              <button className="btn" onClick={player.stop}>
                정지
              </button>
            ) : null}
          </div>
          <div className="faint flex items-center gap-2 text-xs">
            건반을 누르면 바뀌는 음
            <Segmented
              size="sm"
              value={keyTarget}
              onChange={setKeyTarget}
              options={[
                { value: 'a', label: '첫 음' },
                { value: 'b', label: '둘째 음' },
              ]}
            />
          </div>
        </div>
        <Piano
          from={range.from}
          to={range.to}
          marks={marks}
          onKeyDown={(m) => {
            const name = midiToName(m, pref);
            if (keyTarget === 'a') update(name, b);
            else update(a, name);
          }}
        />
        <div className="mt-2">
          <Staff notes={[a, b]} mode="sequence" colors={['--role-root', '--role-third']} />
        </div>
      </div>

      <Section title={`${fmt(Note.pitchClass(a))} → ${fmt(Note.pitchClass(b))}: ${info.nameKo}`}>
        <KV
          rows={[
            ['음정', `${info.nameKo} (${info.nameEn}, ${info.short})`],
            ['반음 수', `${info.semitones}개`],
            ['온음 환산', wholeToneText(info.semitones)],
            ['방향', info.direction === 'up' ? '위로' : info.direction === 'down' ? '아래로' : '같은 음'],
            ['구분', info.isCompound ? `복음정 (옥타브 + ${info.simple.nameKo})` : '단음정 (한 옥타브 이내)'],
            ['전위 음정', `${info.inversion.nameKo} (위아래를 바꾸면, 두 음정의 도수 합은 9)`],
            ['협화 분류', CONSONANCE_LABEL[info.consonance]],
            [
              '주파수',
              `${fmt(a)} ${freqOf(a).toFixed(2)} Hz, ${fmt(b)} ${freqOf(b).toFixed(2)} Hz, 비율 ${info.ratioEqual.toFixed(4)}${info.ratioJust ? ` (순정률 근사 ${info.ratioJust})` : ''}`,
            ],
            ['계이름', `${solfegeOf(a)} → ${solfegeOf(b)}`],
          ]}
        />
        {simpleNote ? <p className="mt-3 text-sm">{simpleNote}</p> : null}
        {info.enharmonicEquivalents.length ? (
          <Callout>
            반음 {info.semitones}개 거리는{' '}
            {info.enharmonicEquivalents
              .slice(0, 3)
              .map((e) => e.nameKo)
              .join(', ')}{' '}
            로도 쓸 수 있습니다. 같은 소리라도 어느 음이름을 쓰느냐(도수)에 따라 이름과 쓰임이 달라집니다.
            {info.semitones === 6 ? (
              <>
                {' '}
                예를 들어 <TextLink to="/explore/intervals?a=C4&b=F%234">C-F♯ 은 증4도</TextLink>,{' '}
                <TextLink to="/explore/intervals?a=C4&b=Gb4">C-G♭ 은 감5도</TextLink> 입니다.
              </>
            ) : null}
          </Callout>
        ) : null}
        <More summary="음정 이름 붙이는 법">
          <ol className="list-decimal space-y-1 pl-5">
            <li>도수: 두 음의 음이름(C, D, E...)이 몇 칸 떨어져 있는지 셉니다. 시작 음을 1로 셉니다. C에서 E는 C, D, E이므로 3도입니다.</li>
            <li>성질: 같은 도수 안에서 반음 수로 장, 단, 완전, 증, 감을 정합니다. 3도 중 반음 4개는 장3도, 3개는 단3도입니다.</li>
            <li>1, 4, 5, 8도는 완전 계열(완전, 증, 감), 2, 3, 6, 7도는 장단 계열(장, 단, 증, 감)입니다.</li>
          </ol>
          <p className="mt-2">
            관련 학습: <TextLink to="/learn/l2-intervals">음정이란</TextLink>,{' '}
            <TextLink to="/learn/l2-quality">장, 단, 완전, 증, 감</TextLink>,{' '}
            <TextLink to="/learn/l2-major-minor-third">장3도와 단3도</TextLink>
          </p>
        </More>
      </Section>

      <Section title={`${fmt(a)} 에서 쌓은 음정`}>
        <div className="overflow-x-auto">
          <table className="table-ml">
            <thead>
              <tr>
                <th>음정</th>
                <th>위의 음</th>
                <th>반음</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {INTERVAL_CHOICES.filter((i) => Number(i.replace(/\D/g, '')) <= 8).map((i) => {
                const top = transpose(a, i);
                return (
                  <tr key={i} className={info.name === i ? 'bg-[var(--accent-soft)]' : undefined}>
                    <td>{koreanName(i)}</td>
                    <td>{fmt(top)}</td>
                    <td>{midiOf(top) - midiOf(a)}</td>
                    <td className="text-right">
                      <button className="btn btn-sm" onClick={() => update(a, top)}>
                        선택
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
