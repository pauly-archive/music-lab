import { useEffect, useRef, useState } from 'react';
import { Note, TextLink, cn } from '@/components/ui';
import { STEM_LABELS, type BandRecording, type StemId } from '@/content/songs/bandRecordings';
import { StemMixer, accompanimentParts, clampStemTime, toggleStem } from '@/engine/audio/stemMixer';
import { recordingTimeLabel } from './RecordingPlayer';

type Status = 'idle' | 'loading' | 'playing' | 'paused' | 'error';
interface Manifest {
  waveforms: Partial<Record<StemId, number[]>>;
}

function Waveform({ values, progress }: { values: number[]; progress: number }) {
  return (
    <div aria-hidden="true" className="flex h-7 min-w-0 flex-1 items-center gap-px">
      {values.map((v, index) => (
        <span key={index} className="min-w-px flex-1" style={{
          height: `${Math.max(2, Math.min(1, v) * 24)}px`,
          backgroundColor: index / values.length < progress ? 'var(--accent)' : 'var(--border-strong)',
        }} />
      ))}
    </div>
  );
}

export function BandStemMixer({ song }: { song: BandRecording }) {
  const base = `${import.meta.env.BASE_URL}audio/band-stems/${song.stemSlug}`;
  const [selection, setSelection] = useState<StemId[]>(song.stems);
  const selectionRef = useRef<StemId[]>(song.stems);
  const mixerRef = useRef<StemMixer | null>(null);
  const ticketRef = useRef(0);
  const positionRef = useRef(0);
  const [position, setPosition] = useState(0);
  const [status, setStatus] = useState<Status>('idle');
  const [loaded, setLoaded] = useState(0);
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const duration = song.stemDuration;

  useEffect(() => {
    const abort = new AbortController();
    void fetch(`${base}/manifest.json`, { signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Waveform load failed');
        return response.json() as Promise<Manifest>;
      })
      .then((data) => { if (!abort.signal.aborted) setManifest(data); })
      .catch(() => undefined);
    return () => {
      abort.abort();
      ticketRef.current += 1;
      mixerRef.current?.dispose();
      mixerRef.current = null;
    };
  }, [base]);

  useEffect(() => {
    if (status !== 'playing') return;
    const timer = window.setInterval(() => {
      const mixer = mixerRef.current;
      if (!mixer) return;
      const time = mixer.position;
      positionRef.current = time;
      setPosition(time);
      if (time >= duration) {
        mixer.pause();
        setStatus('idle');
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [duration, status]);

  function choose(ids: StemId[]) {
    selectionRef.current = ids;
    setSelection(ids);
    mixerRef.current?.select(ids);
  }

  async function play() {
    if (selectionRef.current.length === 0) return;
    const ticket = ++ticketRef.current;
    setStatus('loading');
    try {
      const mixer = mixerRef.current ?? new StemMixer(base, song.stems, duration);
      mixerRef.current = mixer;
      await mixer.ready((count) => { if (ticket === ticketRef.current) setLoaded(count); });
      if (ticket !== ticketRef.current) return;
      if (selectionRef.current.length === 0) { setStatus('paused'); return; }
      const offset = positionRef.current >= duration ? 0 : positionRef.current;
      mixer.start(offset, selectionRef.current);
      positionRef.current = offset;
      setPosition(offset);
      setStatus('playing');
    } catch {
      if (ticket !== ticketRef.current) return;
      mixerRef.current?.dispose();
      mixerRef.current = null;
      setLoaded(0);
      setStatus('error');
    }
  }

  function pause() {
    const time = mixerRef.current?.pause() ?? positionRef.current;
    positionRef.current = time;
    setPosition(time);
    setStatus('paused');
  }

  function stop() {
    ticketRef.current += 1;
    if (status === 'loading') {
      mixerRef.current?.dispose();
      mixerRef.current = null;
      setLoaded(0);
    } else mixerRef.current?.stop();
    positionRef.current = 0;
    setPosition(0);
    setStatus('idle');
  }

  function seek(time: number) {
    const target = clampStemTime(time, duration);
    positionRef.current = target;
    setPosition(target);
    if (status === 'playing') {
      if (target >= duration) {
        mixerRef.current?.pause();
        setStatus('paused');
      } else mixerRef.current?.start(target, selectionRef.current);
    }
  }

  const allSelected = selection.length === song.stems.length;
  const backing = accompanimentParts(song.stems);
  const backingSelected = selection.length === backing.length && backing.every((id) => selection.includes(id));
  const statusText = status === 'loading' ? `음원 준비 중 ${loaded}/${song.stems.length}` : status === 'playing' ? '재생 중' :
    status === 'paused' ? '일시정지' : status === 'error' ? '재생 오류' : '재생 대기';

  return (
    <div className="panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">악기별 소리와 전체 합주</p>
        <span className="muted text-sm">{song.bpm} BPM</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="chip" aria-pressed={allSelected} onClick={() => choose(song.stems)}>전체 합주</button>
        <button type="button" className="chip" aria-pressed={backingSelected} onClick={() => choose(backing)}>반주만</button>
        <button type="button" className="chip" onClick={() => choose([])}>선택 해제</button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary" disabled={status === 'playing' || status === 'loading' || selection.length === 0} onClick={() => void play()}>재생</button>
        <button type="button" className="btn" disabled={status !== 'playing'} onClick={pause}>일시정지</button>
        <button type="button" className="btn" onClick={stop}>정지</button>
        <span className="muted text-sm" role="status">{statusText}</span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <span className="text-sm tabular-nums">{recordingTimeLabel(position)}</span>
        <input type="range" className="min-w-0 flex-1 accent-[var(--accent)]" aria-label="합주 재생 위치"
          min={0} max={duration} step={0.1} value={Math.min(position, duration)} onChange={(event) => seek(Number(event.currentTarget.value))} />
        <span className="text-sm tabular-nums">{recordingTimeLabel(Math.round(duration))}</span>
      </div>
      <div className="mt-4 border-t border-[var(--border)] pt-2">
        <p className="muted mb-2 text-xs">선택한 파트 {selection.length}/{song.stems.length}개</p>
        {song.stems.map((part) => (
          <div key={part} className={cn('flex min-h-12 items-center gap-2 border-b border-[var(--border)] py-2', !selection.includes(part) && 'opacity-60')}>
            <label className="flex w-24 shrink-0 items-center gap-2 text-sm">
              <input type="checkbox" checked={selection.includes(part)} aria-label={`${STEM_LABELS[part]} 소리`}
                onChange={() => choose(toggleStem(selectionRef.current, part))} className="accent-[var(--accent)]" />
              {STEM_LABELS[part]}
            </label>
            <Waveform values={manifest?.waveforms?.[part] ?? []} progress={position / duration} />
            <button type="button" className="btn btn-sm shrink-0" aria-label={`${STEM_LABELS[part]} 단독 선택`}
              aria-pressed={selection.length === 1 && selection[0] === part} onClick={() => choose([part])}>단독</button>
          </div>
        ))}
      </div>
      <Note>파트를 선택한 뒤 재생하면 같은 시간축으로 함께 연주합니다. 재생 중에도 파트를 켜고 끌 수 있습니다. 파형은 실제 녹음의 소리 크기를 표시합니다.</Note>
      {status === 'error' ? <Note tone="warn">악기별 음원을 불러오지 못했습니다. 다시 재생하거나 <TextLink to={song.recordingSource}>공식 원곡 페이지</TextLink>에서 확인할 수 있습니다.</Note> : null}
    </div>
  );
}
