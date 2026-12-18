import { useState } from 'react';
import { Fretboard, posKey } from '@/components/guitar/Fretboard';
import { BassToneSelect } from '@/components/guitar/ToneSelect';
import type { KeyMark } from '@/components/piano/Piano';
import { KV, More, PageHeader, Section, Segmented, Tag, TagList } from '@/components/ui';
import { BASS_PATTERNS, BASS_PROGRESSIONS, BASS_TECHNIQUES, BASS_TUNINGS, DRUM_GROOVES, SOURCES } from '@/content/rhythm-section';
import { midiOf, midiToName } from '@/engine/theory/notes';
import { bassEvents, bassLine, drumEvents } from '@/engine/theory/rhythmSection';
import { usePlayer } from '@/hooks/useAudio';
import { Sources } from '@/features/metal/common';

const TUNING = BASS_TUNINGS[0];

/** 줄과 프렛 위치. 낮은 프렛을 먼저 고른다. */
function posOf(midi: number): { s: number; f: number } | null {
  let best: { s: number; f: number } | null = null;
  TUNING.strings.forEach((open, s) => {
    const f = midi - midiOf(open);
    if (f >= 0 && f <= 12 && (!best || f < best.f)) best = { s, f };
  });
  return best;
}

export default function BassPage() {
  const player = usePlayer();
  const [patternId, setPatternId] = useState(BASS_PATTERNS[0].id);
  const [progId, setProgId] = useState(BASS_PROGRESSIONS[0].id);
  const [bpm, setBpm] = useState(96);
  const [withDrums, setWithDrums] = useState(true);
  const pattern = BASS_PATTERNS.find((p) => p.id === patternId) ?? BASS_PATTERNS[0];
  const prog = BASS_PROGRESSIONS.find((p) => p.id === progId) ?? BASS_PROGRESSIONS[0];
  const notes = bassLine(prog.chords, pattern);

  const build = (p = pattern, c = prog, b = bpm, d = withDrums) => {
    const bass = bassEvents(c.chords, p, b);
    if (!d) return bass;
    const groove = drumEvents(DRUM_GROOVES[0].pattern, b);
    const drums = c.chords.flatMap((_, bar) => groove.events.filter((e) => e.instrument).map((e) => ({ ...e, time: e.time + bar * groove.length, index: undefined })));
    return { events: [...bass.events, ...drums], length: bass.length };
  };
  const play = () => {
    const { events, length } = build();
    void player.loop(events, length);
  };
  const restart = (p = pattern, c = prog, b = bpm, d = withDrums) => {
    if (!player.playing) return;
    const { events, length } = build(p, c, b, d);
    void player.loop(events, length);
  };

  const current = player.step !== null ? notes[player.step] : undefined;
  const posMarks = new Map<string, KeyMark>();
  for (const n of current ? [current] : notes) {
    const p = posOf(n.midi);
    if (p) posMarks.set(posKey(p.s, p.f), { role: current ? 'added' : n.step === 0 ? 'root' : 'other', label: midiToName(n.midi).replace(/-?\d+$/, '') });
  }

  return (
    <div>
      <PageHeader title="베이스 기초" desc="베이스의 역할과 튜닝, 주법을 정리하고 기본 베이스 라인을 코드 진행 위에서 들어 봅니다." />

      <Section title="베이스 라인 듣기">
        <div className="flex flex-wrap items-end gap-3">
          <label>
            <span className="label">코드 진행</span>
            <select
              className="select"
              value={progId}
              onChange={(e) => {
                setProgId(e.target.value);
                restart(pattern, BASS_PROGRESSIONS.find((p) => p.id === e.target.value));
              }}
            >
              {BASS_PROGRESSIONS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">BPM</span>
            <input
              type="number"
              className="input w-24"
              min={50}
              max={200}
              value={bpm}
              onChange={(e) => {
                const v = Math.max(50, Math.min(200, Math.round(Number(e.target.value)) || bpm));
                setBpm(v);
                restart(pattern, prog, v);
              }}
            />
          </label>
          <BassToneSelect loading={player.loading} />
        </div>
        <div className="mt-3">
          <Segmented
            label="패턴"
            value={patternId}
            onChange={(id) => {
              setPatternId(id);
              restart(BASS_PATTERNS.find((p) => p.id === id));
            }}
            options={BASS_PATTERNS.map((p) => ({ value: p.id, label: p.name }))}
          />
        </div>
        <p className="muted mt-2 max-w-3xl text-sm">{pattern.desc}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-sm btn-primary" onClick={play}>
            반복 재생
          </button>
          <button type="button" className="btn btn-sm" onClick={player.stop} disabled={!player.playing}>
            정지
          </button>
          <label className="flex items-center gap-1 text-sm">
            <input
              type="checkbox"
              checked={withDrums}
              onChange={(e) => {
                setWithDrums(e.target.checked);
                restart(pattern, prog, bpm, e.target.checked);
              }}
            />
            드럼 함께
          </label>
        </div>
        <div className="mt-3 max-w-3xl">
          <Fretboard tuning={TUNING} frets={12} posMarks={posMarks} labels="letter" ariaLabel="베이스 지판" />
          <p className="faint mt-1 text-xs">
            {current ? '노란색: 지금 치는 위치' : '빨간색은 각 마디의 근음, 회색은 패턴에 나오는 다른 음입니다. 재생하면 지금 치는 위치가 노란색으로 바뀝니다.'}
          </p>
        </div>
        <More summary="이 패턴의 음 목록">
          <table className="table-ml text-sm">
            <tbody>
              {prog.chords.map((c, bar) => (
                <tr key={bar}>
                  <td className="faint w-16">{bar + 1}마디</td>
                  <td className="w-16 font-medium">
                    {c.root}
                    {c.minor ? 'm' : ''}
                  </td>
                  <td>
                    {notes
                      .filter((n) => n.bar === bar)
                      .map((n) => midiToName(n.midi))
                      .join(', ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </More>
      </Section>

      <Section title="베이스가 하는 일">
        <p className="max-w-3xl leading-7">
          밴드에서 반주의 리듬, 화성, 박을 받치는 악기들을 리듬 섹션이라고 부르며, 그 중심은 보통 드럼과 베이스입니다. 팝, 록, 재즈 밴드의 리듬 섹션은 대개 드러머, 베이스 연주자, 그리고 기타나 건반 같은 화음 악기 연주자로 이루어집니다.
        </p>
        <Sources items={[SOURCES.rhythmSection]} />
      </Section>

      <Section title="튜닝과 구조">
        <KV
          rows={BASS_TUNINGS.map((t) => [
            t.name,
            <span key={t.id}>
              {t.strings.join(', ')} / {t.desc}
            </span>,
          ])}
        />
        <p className="muted mt-2 max-w-3xl text-sm">4현 일렉트릭 베이스의 표준 스케일 길이는 34인치(약 86cm)로, 기타보다 넥이 깁니다.</p>
        <Sources items={[SOURCES.bass]} />
      </Section>

      <Section title="주법">
        <table className="table-ml w-full text-sm">
          <tbody>
            {BASS_TECHNIQUES.map((t) => (
              <tr key={t.name}>
                <td className="w-36 font-medium whitespace-nowrap">{t.name}</td>
                <td className="muted">{t.how}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Sources items={[SOURCES.bass, SOURCES.slap]} />
      </Section>

      <Section title="워킹 베이스">
        <p className="max-w-3xl leading-7">
          워킹 베이스는 싱코페이션 없이 같은 길이의 음, 대개 4분음표를 고르게 이어 가는 베이스 반주입니다. 다음 코드의 근음을 향해 음계를 따라 한 걸음씩 움직이는 경우가 많고, 재즈와 블루스에서 가장 흔히 씁니다.
        </p>
        <div className="mt-2">
          <TagList>
            <Tag tone="sage">4분음표</Tag>
            <Tag tone="sky">근음에서 근음으로</Tag>
            <Tag tone="sand">재즈, 블루스</Tag>
          </TagList>
        </div>
        <Sources items={[SOURCES.bassline]} note="베이스 라인과 코드 진행은 이 사이트에서 만든 연습용 예제입니다. 베이스는 FluidR3_GM 사운드폰트 녹음 샘플, 드럼은 합성음입니다." />
      </Section>
    </div>
  );
}
