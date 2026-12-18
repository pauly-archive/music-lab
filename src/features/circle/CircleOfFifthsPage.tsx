import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Staff } from '@/components/sheet-music/Staff';
import { KV, More, PageHeader, Segmented, cn } from '@/components/ui';
import { chordSymbol } from '@/engine/theory/chords/build';
import { CIRCLE_OF_FIFTHS, keySignatureOf, type Mode } from '@/engine/theory/keys';
import { fmt, koreanKeyName } from '@/engine/theory/notes';
import { ascending, buildScale, diatonicChords, harmonicFunction } from '@/engine/theory/scales/build';
import { sequential, simultaneous, usePlayer } from '@/hooks/useAudio';

const SIZE = 420;
const C = SIZE / 2;
const R_OUT = 200;
const R_MID = 140;
const R_IN = 92;

function polar(r: number, deg: number) {
  const a = ((deg - 90) * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
}

function arc(r1: number, r2: number, a0: number, a1: number) {
  const [x0, y0] = polar(r2, a0);
  const [x1, y1] = polar(r2, a1);
  const [x2, y2] = polar(r1, a1);
  const [x3, y3] = polar(r1, a0);
  return `M${x0},${y0} A${r2},${r2} 0 0 1 ${x1},${y1} L${x2},${y2} A${r1},${r1} 0 0 0 ${x3},${y3} Z`;
}

export default function CircleOfFifthsPage() {
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<Mode>('major');
  const [useEnh, setUseEnh] = useState(false);
  const player = usePlayer();
  const n = CIRCLE_OF_FIFTHS.length;
  const entry = CIRCLE_OF_FIFTHS[index];
  const spelled = useEnh && entry.enharmonic ? entry.enharmonic : entry;
  const tonic = mode === 'major' ? spelled.major : spelled.minor;
  const sig = keySignatureOf(tonic, mode);
  const scaleId = mode === 'major' ? 'major' : 'natural-minor';
  const scale = buildScale(tonic, scaleId);
  const asc = ascending(scale);
  const chords = diatonicChords(scale, 3);
  const dom = CIRCLE_OF_FIFTHS[(index + 1) % n];
  const sub = CIRCLE_OF_FIFTHS[(index + n - 1) % n];
  const vexKey = sig.theoretical ? undefined : mode === 'minor' ? `${tonic}m` : tonic;
  const isNeighbor = (i: number) => i === (index + 1) % n || i === (index + n - 1) % n;

  const select = (i: number, m: Mode) => {
    setIndex(i);
    setMode(m);
    setUseEnh(false);
  };

  return (
    <div>
      <PageHeader title="5도권" desc="조를 완전5도 간격으로 배열했습니다. 시계 방향으로 샵이, 반시계 방향으로 플랫이 하나씩 늘어납니다." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,440px)_1fr]">
        <div>
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto w-full max-w-[440px]" role="group" aria-label="5도권">
            {CIRCLE_OF_FIFTHS.map((k, i) => {
              const a0 = i * 30 - 15;
              const a1 = i * 30 + 15;
              const selMaj = i === index && mode === 'major';
              const selMin = i === index && mode === 'minor';
              const [tx, ty] = polar((R_OUT + R_MID) / 2, i * 30);
              const [mx, my] = polar((R_MID + R_IN) / 2, i * 30);
              return (
                <g key={k.major}>
                  <path
                    d={arc(R_MID, R_OUT, a0, a1)}
                    className={cn('cursor-pointer stroke-[var(--border-strong)]', selMaj ? 'fill-[var(--accent)]' : isNeighbor(i) && mode === 'major' ? 'fill-[var(--accent-soft)]' : 'fill-[var(--bg)] hover:fill-[var(--bg-subtle)]')}
                    onClick={() => select(i, 'major')}
                    role="button"
                    aria-label={`${koreanKeyName(k.major, 'major')}`}
                    aria-pressed={selMaj}
                  />
                  <text x={tx} y={ty + 2} textAnchor="middle" dominantBaseline="middle" className={cn('pointer-events-none text-[17px] font-semibold', selMaj ? 'fill-[var(--accent-fg)]' : 'fill-[var(--fg)]')}>
                    {fmt(k.major)}
                  </text>
                  {k.enharmonic ? (
                    <text x={tx} y={ty + 19} textAnchor="middle" className={cn('pointer-events-none text-[11px]', selMaj ? 'fill-[var(--accent-fg)]' : 'fill-[var(--fg-faint)]')}>
                      {fmt(k.enharmonic.major)}
                    </text>
                  ) : null}
                  <path
                    d={arc(R_IN, R_MID, a0, a1)}
                    className={cn('cursor-pointer stroke-[var(--border-strong)]', selMin ? 'fill-[var(--accent)]' : isNeighbor(i) && mode === 'minor' ? 'fill-[var(--accent-soft)]' : 'fill-[var(--bg-subtle)] hover:fill-[var(--bg)]')}
                    onClick={() => select(i, 'minor')}
                    role="button"
                    aria-label={`${koreanKeyName(k.minor, 'minor')}`}
                    aria-pressed={selMin}
                  />
                  <text x={mx} y={my + 1} textAnchor="middle" dominantBaseline="middle" className={cn('pointer-events-none text-[13px]', selMin ? 'fill-[var(--accent-fg)]' : 'fill-[var(--fg-muted)]')}>
                    {fmt(k.minor)}m
                  </text>
                </g>
              );
            })}
            <text x={C} y={C - 8} textAnchor="middle" className="fill-[var(--fg)] text-[15px] font-semibold">
              {koreanKeyName(tonic, mode)}
            </text>
            <text x={C} y={C + 14} textAnchor="middle" className="fill-[var(--fg-muted)] text-[12px]">
              {sig.label}
            </text>
          </svg>
          <p className="faint mt-2 text-center text-xs">바깥 원은 장조, 안쪽 원은 나란한 단조입니다. 연한 칸은 이웃한 조입니다.</p>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="h2">
              {koreanKeyName(tonic, mode)} <span className="muted text-sm font-normal">{fmt(tonic)} {mode === 'major' ? 'major' : 'minor'}</span>
            </h2>
            {entry.enharmonic ? (
              <Segmented
                size="sm"
                label="이명동음 조"
                value={useEnh ? 'b' : 'a'}
                onChange={(v) => setUseEnh(v === 'b')}
                options={[
                  { value: 'a', label: fmt(mode === 'major' ? entry.major : entry.minor) },
                  { value: 'b', label: fmt(mode === 'major' ? entry.enharmonic.major : entry.enharmonic.minor) },
                ]}
              />
            ) : null}
          </div>
          <div className="mt-2">
            <KV
              rows={[
                ['조표', `${sig.label}${sig.accidentals.length ? ` (${sig.accidentals.map(fmt).join(', ')})` : ''}`],
                [mode === 'major' ? '나란한 단조' : '나란한 장조', koreanKeyName(mode === 'major' ? spelled.minor : spelled.major, mode === 'major' ? 'minor' : 'major')],
                ['딸림조 (시계 방향)', koreanKeyName(mode === 'major' ? dom.major : dom.minor, mode)],
                ['버금딸림조 (반시계 방향)', koreanKeyName(mode === 'major' ? sub.major : sub.minor, mode)],
                ['음계', scale.notes.map((x) => fmt(x.pc)).join(' ')],
              ]}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn btn-sm" onClick={() => player.run(sequential(asc, 0.3, 0.45))}>
              음계 듣기
            </button>
            {player.playing ? (
              <button className="btn btn-sm" onClick={player.stop}>
                정지
              </button>
            ) : null}
            <Link className="btn btn-sm" to={`/explore/scales?root=${encodeURIComponent(tonic)}&type=${scaleId}`}>
              음계 탐색기
            </Link>
          </div>
          <div className="mt-3">
            <Staff notes={asc} mode="sequence" keySig={vexKey} activeIndex={player.step} label={`${koreanKeyName(tonic, mode)} 음계`} />
          </div>
          <h3 className="h3 mt-4">다이어토닉 3화음</h3>
          <div className="mt-2 grid grid-cols-4 gap-1 sm:grid-cols-7">
            {chords.map((c) => {
              const f = harmonicFunction(scaleId, c.degree);
              return (
                <button key={c.degree} className="btn flex-col py-1" onClick={() => player.run(simultaneous(c.chord.tones.map((t) => t.pitch), 1.4))}>
                  <span className="text-xs muted">{c.roman}</span>
                  <span>{fmt(chordSymbol(c.chord))}</span>
                  {f ? <span className="faint text-[10px]">{f.fn}</span> : null}
                </button>
              );
            })}
          </div>
          <More summary="5도권 읽는 법">
            <ul className="list-disc pl-5">
              <li>시계 방향으로 한 칸 가면 완전5도 위의 조이고, 조표에 샵이 하나 늘거나 플랫이 하나 줍니다.</li>
              <li>이웃한 조는 조표가 하나만 달라 공통음이 많습니다. 그래서 조바꿈할 때 자주 쓰입니다.</li>
              <li>아래쪽 세 칸(B와 C♭, F♯과 G♭, D♭과 C♯)은 이명동음 조입니다. 같은 소리를 샵과 플랫 중 어느 쪽으로 쓰는지가 다릅니다.</li>
              <li>반시계 방향으로 근음을 읽으면 C F B♭ E♭ ... 처럼 완전4도씩 움직이고, 이것은 ii-V-I 같은 진행의 근음 움직임과 같습니다.</li>
            </ul>
          </More>
        </div>
      </div>
    </div>
  );
}
