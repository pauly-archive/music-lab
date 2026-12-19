import { useState } from 'react';
import { BpmInput } from '@/components/BpmInput';
import { Note, cn } from '@/components/ui';
import { STEM_LABELS, type BandRecording, type StemId } from '@/content/songs/bandRecordings';
import { BAND_NOTE_SCORES } from '@/content/songs/bandNotes';
import { BAND_BAR_STEPS, bandBarNotes, bandNoteEvents } from '@/engine/theory/bandNotes';
import { usePlayer } from '@/hooks/useAudio';

const partLabel = (part: StemId) => part === 'vocals' ? '보컬 선율 (플루트)' : STEM_LABELS[part];

export function BandNotePlayer({ song }: { song: BandRecording }) {
  const score = BAND_NOTE_SCORES[song.stemSlug];
  const player = usePlayer();
  const [parts, setParts] = useState<StemId[]>(song.stems);
  const [bpm, setBpm] = useState(Math.round(song.bpm));
  const [bar, setBar] = useState(0);
  const bars = Math.ceil(score.steps / BAND_BAR_STEPS);
  const active = player.playing ? player.step : null;
  const displayBar = active === null ? bar : Math.floor(active / BAND_BAR_STEPS);
  const busy = player.loading || player.playing;
  const secondsPerStep = 60 / bpm / 4;

  function choose(next: StemId[]) {
    player.stop();
    setParts(next);
  }

  function play(selected: StemId[], start = 0, end = score.steps) {
    if (!selected.length) return;
    setParts(selected);
    setBar(Math.floor(start / BAND_BAR_STEPS));
    void player.run(bandNoteEvents(score, selected, bpm, start, end));
  }

  function changeBar(next: number) {
    player.stop();
    setBar(Math.min(bars - 1, Math.max(0, next)));
  }

  return (
    <div className="space-y-4">
      <Note>공개된 악기별 연주에서 음높이와 리듬을 자동 채보했습니다. 녹음 전체를 틀지 않고 기존 가요와 같은 악기 샘플 및 합성음으로 음표를 하나씩 연주합니다. 보컬은 플루트로 연주합니다. 일부 화음, 드럼 타격과 음 길이는 단순화한 학습용 근사입니다.</Note>
      <div className="panel space-y-3 p-3">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <span className="label">빠르기 (BPM)</span>
            <BpmInput value={bpm} min={40} max={200} onChange={(value) => { player.stop(); setBpm(value); }} />
          </div>
          <div className="text-sm">
            <p className="muted">제작자 템포 {song.bpm} BPM</p>
            <p>전체 {bars}마디, {Math.round(score.steps * secondsPerStep)}초</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" disabled={player.loading || !parts.length} onClick={() => play(parts)}>전체 재생</button>
          <button type="button" className="btn" disabled={player.loading} onClick={() => play(song.stems)}>전체 합주</button>
          <button type="button" className="btn" disabled={player.loading} onClick={() => play(song.stems.filter((p) => p !== 'vocals'))}>반주만 재생</button>
          <button type="button" className="btn" disabled={!busy} onClick={player.stop}>정지</button>
        </div>
        <div role="status" className="text-sm">
          {player.loading ? '악기 소리를 준비합니다.' : active !== null ? `${displayBar + 1}마디, ${Math.floor(active % BAND_BAR_STEPS / 4) + 1}박 재생 중` : '정지'}
          {' / '}{parts.length}개 파트 선택
        </div>
        <progress className="h-2 w-full" aria-label="전곡 재생 위치" value={active ?? 0} max={score.steps} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-sm" onClick={() => choose(song.stems)}>모두 선택</button>
          <button type="button" className="btn btn-sm" onClick={() => choose([])}>선택 해제</button>
        </div>
        <div className="overflow-x-auto">
          <table className="table-ml text-sm">
            <thead><tr><th>파트</th><th>음표 수</th><th>단독 듣기</th></tr></thead>
            <tbody>
              {song.stems.map((part) => (
                <tr key={part}>
                  <td>
                    <label className="inline-flex items-center gap-2">
                      <input type="checkbox" checked={parts.includes(part)} onChange={(e) => choose(e.target.checked ? [...parts, part] : parts.filter((p) => p !== part))} />
                      <span>{partLabel(part)}</span>
                    </label>
                  </td>
                  <td className="tabular-nums">{score.tracks[part]?.length ?? 0}</td>
                  <td><button type="button" className="btn btn-sm" disabled={player.loading} onClick={() => play([part])} aria-label={`${partLabel(part)} 단독 재생`}>재생</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div>
        <h3 className="mb-2 font-medium">마디별 음표</h3>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-sm" disabled={displayBar === 0} onClick={() => changeBar(displayBar - 1)}>이전 마디</button>
          <select className="select w-auto" aria-label="마디 선택" value={displayBar} onChange={(e) => changeBar(Number(e.target.value))}>
            {Array.from({ length: bars }, (_, i) => <option key={i} value={i}>{i + 1}마디</option>)}
          </select>
          <button type="button" className="btn btn-sm" disabled={displayBar === bars - 1} onClick={() => changeBar(displayBar + 1)}>다음 마디</button>
          <button type="button" className="btn btn-sm" disabled={player.loading || !parts.length} onClick={() => play(parts, displayBar * BAND_BAR_STEPS, Math.min(score.steps, (displayBar + 1) * BAND_BAR_STEPS))}>이 마디 재생</button>
          <button type="button" className="btn btn-sm" disabled={player.loading || !parts.length} onClick={() => play(parts, displayBar * BAND_BAR_STEPS)}>여기부터 재생</button>
        </div>
        <p className="muted mb-2 text-xs">한 박을 4칸으로 나눕니다. 같은 칸에 여러 음이 있으면 함께 울립니다. 빈 칸은 쉬는 구간입니다.</p>
        <div className="overflow-x-auto" tabIndex={0} aria-label="마디별 악기 음표 표">
          <table className="table-ml text-xs" style={{ minWidth: '1000px' }}>
            <thead>
              <tr><th rowSpan={2}>악기</th>{[1, 2, 3, 4].map((beat) => <th key={beat} colSpan={4} className="text-center">{beat}박</th>)}</tr>
              <tr>{Array.from({ length: BAND_BAR_STEPS }, (_, i) => <th key={i} className="text-center">{i % 4 + 1}</th>)}</tr>
            </thead>
            <tbody>
              {song.stems.map((part) => (
                <tr key={part} className={cn(!parts.includes(part) && 'faint')}>
                  <th className="whitespace-nowrap text-left">{partLabel(part)}</th>
                  {bandBarNotes(score, part, displayBar).map((notes, step) => (
                    <td key={step} className={cn('min-w-12 whitespace-nowrap text-center font-mono', active === displayBar * BAND_BAR_STEPS + step && parts.includes(part) && 'bg-[var(--playing)] text-black')}>
                      {notes.length ? notes.map((n) => <div key={n}>{n}</div>) : '−'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
