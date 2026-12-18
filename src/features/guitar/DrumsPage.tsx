import { useState } from 'react';
import { PageHeader, Section, Segmented, Tag, TagList, cn } from '@/components/ui';
import { DRUM_GROOVES, KIT_PIECES, RUDIMENTS, SOURCES } from '@/content/rhythm-section';
import type { DrumPattern } from '@/engine/theory/riff';
import { drumEvents, rudimentEvents } from '@/engine/theory/rhythmSection';
import { usePlayer } from '@/hooks/useAudio';
import { Sources } from '@/features/metal/common';

type Row = keyof DrumPattern;
const ROWS: { id: Row; label: string }[] = [
  { id: 'hat', label: '하이햇' },
  { id: 'snare', label: '스네어' },
  { id: 'kick', label: '킥' },
];

export default function DrumsPage() {
  return (
    <div>
      <PageHeader title="드럼 기초" desc="드럼 세트의 구성과 기본 리듬, 손 연습인 루디먼트를 듣고 직접 바꿔 봅니다." />
      <GrooveSection />
      <Section title="드럼 세트 구성">
        <p className="muted mb-2 max-w-3xl text-sm">드럼 세트는 정해진 표준이 없지만, 보통 아래 악기들로 이루어집니다.</p>
        <table className="table-ml w-full text-sm">
          <tbody>
            {KIT_PIECES.map((k) => (
              <tr key={k.name}>
                <td className="w-32 font-medium whitespace-nowrap">{k.name}</td>
                <td className="faint w-44 text-xs">{k.en}</td>
                <td className="muted">{k.how}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Sources items={[SOURCES.kit, SOURCES.bassDrum]} />
      </Section>
      <RudimentSection />
    </div>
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
        <label className="flex items-center gap-1 text-sm">
          <span className="muted">BPM</span>
          <input
            type="number"
            className="input w-20"
            min={40}
            max={260}
            value={bpm}
            onChange={(e) => {
              const v = Math.max(40, Math.min(260, Math.round(Number(e.target.value)) || bpm));
              setBpm(v);
              if (player.playing) loop(pattern, v);
            }}
          />
        </label>
        {edited ? (
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => pick(grooveId)}>
            처음 패턴으로
          </button>
        ) : null}
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="text-xs" role="grid" aria-label="드럼 패턴, 칸을 눌러 켜고 끕니다">
          <thead>
            <tr>
              <th />
              {pattern.kick.map((_, i) => (
                <th key={i} className={cn('faint w-7 pb-1 text-center font-normal', i % 4 === 0 && 'text-[var(--fg)]')}>
                  {i % 4 === 0 ? i / 4 + 1 : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.id}>
                <td className="muted pr-2 whitespace-nowrap">{r.label}</td>
                {pattern[r.id].map((on, i) => (
                  <td key={i} className={cn('p-0.5', i % 4 === 0 && 'pl-1.5')}>
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={`${r.label} ${i + 1}번째 칸`}
                      onClick={() => toggle(r.id, i)}
                      className={cn(
                        'h-6 w-6 rounded border',
                        on ? 'border-[var(--accent)] bg-[var(--accent)]' : 'border-[var(--border-strong)] bg-[var(--bg)]',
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
      <p className="faint mt-1 text-xs">한 칸은 16분음표이고 숫자는 박입니다. 칸을 눌러 켜고 끌 수 있습니다. 드럼 소리는 브라우저에서 만든 합성음입니다.</p>
      {groove.source ? <Sources items={[groove.source]} note="리듬 패턴은 이 사이트에서 만든 연습용 예제입니다." /> : null}
    </Section>
  );
}

function RudimentSection() {
  const player = usePlayer();
  const [bpm, setBpm] = useState(80);
  const [playingId, setPlayingId] = useState<string | null>(null);
  return (
    <Section title="루디먼트">
      <p className="max-w-3xl leading-7">
        루디먼트는 스틱을 다루는 기본 손동작입니다. 타악기 협회인 Percussive Arts Society는 40가지를 국제 스네어 드럼 루디먼트로 정리했습니다. 그 가운데 세 가지를 스네어 소리로 들어 봅니다.
      </p>
      <label className="mt-2 flex items-center gap-1 text-sm">
        <span className="muted">BPM</span>
        <input type="number" className="input w-20" min={40} max={200} value={bpm} onChange={(e) => setBpm(Math.max(40, Math.min(200, Math.round(Number(e.target.value)) || bpm)))} />
      </label>
      <table className="table-ml mt-3 w-full text-sm">
        <tbody>
          {RUDIMENTS.map((r) => {
            const strokes = r.sticking.split(/\s+/);
            const active = player.playing && playingId === r.id;
            return (
              <tr key={r.id}>
                <td className="w-44">
                  <div className="font-medium">{r.name}</div>
                  <div className="faint text-xs">{r.en}</div>
                </td>
                <td>
                  <TagList>
                    {strokes.map((s, i) => (
                      <span key={i} className={cn(active && player.step === i && 'ring-2 ring-[var(--playing)] rounded-full')}>
                        <Tag tone={s.startsWith('R') ? 'sky' : 'clay'}>{s.replace('>', ' 강세')}</Tag>
                      </span>
                    ))}
                  </TagList>
                  <p className="muted mt-1">{r.desc}</p>
                </td>
                <td className="w-40 text-right whitespace-nowrap">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setPlayingId(r.id);
                      const { events, length } = rudimentEvents(r.sticking, bpm);
                      void player.loop(events, length);
                    }}
                  >
                    반복 재생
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
      <p className="faint mt-1 text-xs">R은 오른손, L은 왼손입니다. 강세 표시가 있는 음은 세게 칩니다.</p>
      <Sources items={[SOURCES.rudiment]} />
    </Section>
  );
}
