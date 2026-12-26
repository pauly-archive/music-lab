import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RootPicker, ToneList } from '@/components/music';
import { Fretboard } from '@/components/guitar/Fretboard';
import { Piano, type KeyMark } from '@/components/piano/Piano';
import { Staff } from '@/components/sheet-music/Staff';
import { KV, PageHeader, Section, Segmented } from '@/components/ui';
import {
  ascending,
  buildScale,
  diatonicChords,
  harmonicFunction,
  scaleKeySignature,
  scaleSteps,
} from '@/engine/theory/scales/build';
import { SCALE_CATEGORY_LABEL, SCALE_TYPES, SCALE_TYPE_MAP, type ScaleCategory } from '@/engine/theory/scales/catalog';
import { chordSymbol } from '@/engine/theory/chords/build';
import { fmtToken } from '@/engine/theory/intervals';
import { chromaOf, fmt, koreanKeyName, movableSolfege } from '@/engine/theory/notes';
import { TUNING_MAP } from '@/engine/theory/guitar';
import { sequential, simultaneous, usePlayer } from '@/hooks/useAudio';
import { useSettings } from '@/store/settings';

const CATS = Object.keys(SCALE_CATEGORY_LABEL) as ScaleCategory[];

export default function ScaleExplorerPage() {
  const [params, setParams] = useSearchParams();
  const root = params.get('root') ?? 'C';
  const typeId = SCALE_TYPE_MAP[params.get('type') ?? ''] ? params.get('type')! : 'major';
  const cmpId = params.get('cmp') ?? '';
  const [size, setSize] = useState<3 | 4>(3);
  const [view, setView] = useState<'piano' | 'guitar'>('piano');
  const [useKeySig, setUseKeySig] = useState(false);
  const tuningId = useSettings((s) => s.tuning);
  const player = usePlayer();

  const set = (patch: Record<string, string>) => setParams({ root, type: typeId, ...(cmpId ? { cmp: cmpId } : {}), ...patch }, { replace: true });
  const scale = buildScale(root, typeId);
  const steps = scaleSteps(scale);
  const asc = ascending(scale);
  const keySig = scaleKeySignature(scale);
  const diatonic = diatonicChords(scale, size);
  const cmp = cmpId && SCALE_TYPE_MAP[cmpId] ? buildScale(root, cmpId) : null;

  const pcMarks = new Map<number, KeyMark>(
    scale.notes.map((n, i) => [chromaOf(n.pc), { role: i === 0 ? 'root' : 'other', label: fmt(n.pc) }]),
  );
  const activePc = player.step !== null ? asc[player.step] : null;
  const vexKey = keySig && !keySig.theoretical && useKeySig ? (keySig.mode === 'minor' ? `${keySig.tonic}m` : keySig.tonic) : undefined;
  const isMajorMinor = typeId === 'major' || typeId === 'natural-minor' || typeId === 'harmonic-minor' || typeId === 'melodic-minor';

  return (
    <div>
      <PageHeader title="음계 탐색기" desc="근음과 음계 종류를 고르면 구성음과 간격, 그 음계에서 만들어지는 코드를 보여 줍니다." />

      <div className="grid gap-4 lg:grid-cols-2">
        <RootPicker value={root} onChange={(pc) => set({ root: pc })} label="으뜸음" />
        <div>
          <span className="label">음계 종류</span>
          <select className="select w-full" aria-label="음계 종류" value={typeId} onChange={(e) => set({ type: e.target.value })}>
            {CATS.map((c) => (
              <optgroup key={c} label={SCALE_CATEGORY_LABEL[c]}>
                {SCALE_TYPES.filter((t) => t.category === c).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nameKo} ({t.nameEn})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <span className="label mt-3">비교할 음계</span>
          <select className="select w-full" aria-label="비교할 음계" value={cmpId} onChange={(e) => set({ cmp: e.target.value })}>
            <option value="">비교 안 함</option>
            {SCALE_TYPES.filter((t) => t.id !== typeId).map((t) => (
              <option key={t.id} value={t.id}>
                {t.nameKo}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="mt-6 border-t border-[var(--border)] pt-5">
        <h2 className="text-xl font-semibold">
          {fmt(root)} {scale.type.nameKo}
        </h2>
        <p className="muted text-sm">
          {fmt(root)} {scale.type.nameEn}
          {isMajorMinor && typeId !== 'major' ? `, ${koreanKeyName(root, 'minor')} 계열` : typeId === 'major' ? `, ${koreanKeyName(root, 'major')}` : ''}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className="btn btn-primary" onClick={() => player.run(sequential(asc, 0.38, 0.5))}>
            올라가며 듣기
          </button>
          <button
            className="btn"
            onClick={() => player.run(sequential([...asc].reverse(), 0.38, 0.5).map((e, i) => ({ ...e, index: asc.length - 1 - i })))}
          >
            내려가며 듣기
          </button>
          {player.playing ? (
            <button className="btn" onClick={player.stop}>
              정지
            </button>
          ) : null}
          <span className="ml-auto">
            <Segmented
              size="sm"
              value={view}
              onChange={setView}
              options={[
                { value: 'piano', label: '피아노' },
                { value: 'guitar', label: '기타 지판' },
              ]}
            />
          </span>
        </div>

        <div className="mt-3">
          {view === 'piano' ? (
            <Piano
              from={48}
              to={83}
              pcMarks={pcMarks}
              marks={activePc ? new Map([[Number(scale.notes.find((n) => n.pitch === activePc)?.midi ?? 0), { role: 'added', label: fmt(activePc.replace(/\d+$/, '')) }]]) : undefined}
            />
          ) : (
            <Fretboard tuning={TUNING_MAP[tuningId] ?? TUNING_MAP.standard} marks={pcMarks} spellings={scale.notes.map((n) => n.pc)} />
          )}
        </div>
        <div className="mt-2">
          <Staff notes={asc} mode="sequence" keySig={vexKey} activeIndex={player.step} colors={asc.map((_, i) => (i === 0 || i === asc.length - 1 ? '--role-root' : undefined))} />
          {keySig ? (
            <label className="faint flex items-center gap-1 text-xs">
              <input type="checkbox" checked={useKeySig} onChange={(e) => setUseKeySig(e.target.checked)} />
              조표로 표시 ({keySig.label}
              {keySig.accidentals.length ? `: ${keySig.accidentals.map(fmt).join(' ')}` : ''})
            </label>
          ) : null}
        </div>
      </section>

      <Section title="구성">
        <ToneList
          items={scale.notes.map((n, i) => ({ name: n.pitch, role: i === 0 ? 'root' : 'other', sub: fmtToken(n.token) }))}
          onPlay={(n) => player.run(simultaneous([n], 1))}
        />
        <div className="mt-3">
          <KV
            rows={[
              ['구성음', scale.notes.map((n) => fmt(n.pc)).join(', ')],
              ['공식', scale.notes.map((n) => fmtToken(n.token)).join(', ')],
              ['간격', steps.map((s) => s.label).join(', ')],
              ['이동도 계이름', scale.notes.length === 7 ? scale.notes.map((_, i) => movableSolfege(i)).join(' ') : '7음 음계에만 해당'],
              ['조표', keySig ? `${keySig.label}${keySig.accidentals.length ? ` (${keySig.accidentals.map(fmt).join(', ')})` : ''}${keySig.theoretical ? ', 이론상의 조' : ''}` : '고정된 조표 없음'],
            ]}
          />
        </div>
        <p className="mt-3 text-sm">{scale.type.summary}</p>
        <p className="mt-1 text-sm">
          <span className="muted">쓰임:</span> {scale.type.usage}
        </p>
        {(typeId === 'harmonic-minor' || typeId === 'melodic-minor') && keySig ? (
          <p className="faint mt-1 text-xs">조표는 같은 으뜸음의 자연단음계를 따르고, 올린 음은 임시표로 적습니다.</p>
        ) : null}
      </Section>

      {cmp ? (
        <Section title={`비교: ${scale.type.nameKo} 와 ${cmp.type.nameKo}`}>
          <CompareScales a={scale.notes.map((n) => n.pc)} b={cmp.notes.map((n) => n.pc)} aName={scale.type.nameKo} bName={cmp.type.nameKo} />
          <button className="btn btn-sm mt-2" onClick={() => player.run(sequential(ascending(cmp), 0.38, 0.5))}>
            {cmp.type.nameKo} 듣기
          </button>
        </Section>
      ) : null}

      {diatonic.length ? (
        <Section
          title="다이어토닉 코드"
          aside={
            <Segmented
              size="sm"
              value={size}
              onChange={setSize}
              options={[
                { value: 3, label: '3화음' },
                { value: 4, label: '7화음' },
              ]}
            />
          }
        >
          <p className="muted mb-2 text-sm">음계의 음만 써서 각 음 위에 3도씩 쌓은 코드입니다.</p>
          <div className="overflow-x-auto">
            <table className="table-ml">
              <thead>
                <tr>
                  <th>도수</th>
                  <th>코드</th>
                  <th>구성음</th>
                  <th>기능</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {diatonic.map((d) => {
                  const fn = harmonicFunction(typeId === 'aeolian' ? 'natural-minor' : typeId, d.degree);
                  return (
                    <tr key={d.degree}>
                      <td className="font-medium whitespace-nowrap">{d.roman}</td>
                      <td className="whitespace-nowrap">
                        <Link className="link" to={`/explore/chords?c=${encodeURIComponent(d.chord.symbol)}`}>
                          {chordSymbol(d.chord)}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap">{d.chord.tones.map((t) => fmt(t.pc)).join(' ')}</td>
                      <td className="muted">{fn ? fn.label : ''}</td>
                      <td className="text-right">
                        <button className="btn btn-sm" onClick={() => player.run(simultaneous(d.chord.tones.map((t) => t.pitch), 1.4))}>
                          듣기
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!harmonicFunction(typeId, 1) ? <p className="faint mt-2 text-xs">화성 기능(T, SD, D)은 장조와 단조를 기준으로 한 개념이라 선법에서는 표시하지 않습니다.</p> : null}
        </Section>
      ) : (
        <Section title="다이어토닉 코드">
          <p className="faint text-sm">7음 음계가 아니어서 3도씩 쌓는 다이어토닉 코드를 만들지 않습니다.</p>
        </Section>
      )}
    </div>
  );
}

function CompareScales({ a, b, aName, bName }: { a: string[]; b: string[]; aName: string; bName: string }) {
  const ca = new Set(a.map(chromaOf));
  const cb = new Set(b.map(chromaOf));
  const onlyA = a.filter((n) => !cb.has(chromaOf(n)));
  const onlyB = b.filter((n) => !ca.has(chromaOf(n)));
  const common = a.filter((n) => cb.has(chromaOf(n)));
  return (
    <KV
      rows={[
        ['공통음', common.map(fmt).join(', ') || '없음'],
        [`${aName}에만`, onlyA.map(fmt).join(', ') || '없음'],
        [`${bName}에만`, onlyB.map(fmt).join(', ') || '없음'],
      ]}
    />
  );
}
