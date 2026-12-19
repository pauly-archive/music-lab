import { useEffect, useRef, useState } from 'react';
import { Note, TextLink } from '@/components/ui';

export function recordingTimeLabel(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

interface RecordingPlayerProps {
  audioUrl: string;
  recordingSource: string;
  durationSeconds: number;
  label: string;
  credit: string;
}

export function RecordingPlayer({ audioUrl, recordingSource, durationSeconds, label, credit }: RecordingPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(durationSeconds);
  const [error, setError] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    return () => { audio?.pause(); };
  }, []);

  function play() {
    const audio = audioRef.current;
    if (!audio) return;
    setError(false);
    void audio.play().catch(() => { setError(true); setPlaying(false); });
  }

  function stop() {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setPosition(0);
    setPlaying(false);
  }

  return (
    <div className="panel p-4">
          <p className="text-sm font-medium">{label}</p>
          <p className="muted mt-1 text-sm">{credit}</p>
          <audio
            ref={audioRef}
            src={audioUrl}
            preload="metadata"
            onLoadedMetadata={(event) => {
              const value = event.currentTarget.duration;
              if (Number.isFinite(value) && value > 0) setDuration(value);
            }}
            onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={() => { setError(true); setPlaying(false); }}
          />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-primary" onClick={play} disabled={playing}>재생</button>
            <button type="button" className="btn" onClick={() => audioRef.current?.pause()} disabled={!playing}>일시정지</button>
            <button type="button" className="btn" onClick={stop}>정지</button>
            <span className="muted text-sm" aria-live="polite">{playing ? '재생 중' : '재생 대기'}</span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <span className="text-sm tabular-nums">{recordingTimeLabel(position)}</span>
            <input
              type="range"
              aria-label="재생 위치"
              min={0}
              max={duration}
              step={0.1}
              value={Math.min(position, duration)}
              onChange={(event) => {
                const audio = audioRef.current;
                if (!audio || audio.readyState < 1) return;
                const value = Number(event.currentTarget.value);
                audio.currentTime = value;
                setPosition(value);
              }}
              className="min-w-0 flex-1 accent-[var(--accent)]"
            />
            <span className="text-sm tabular-nums">{recordingTimeLabel(Math.round(duration))}</span>
          </div>
          {error ? <Note tone="warn">음원을 재생할 수 없습니다. <TextLink to={recordingSource}>공개 음원 원본 페이지</TextLink>에서 직접 들을 수 있습니다.</Note> : null}
        </div>
  );
}
