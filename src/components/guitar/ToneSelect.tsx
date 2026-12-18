import type { BassTone, GuitarTone } from '@/engine/audio/engine';
import { useSettings } from '@/store/settings';

export const GUITAR_TONE_LABEL: Record<GuitarTone, string> = {
  distortion: '디스토션 기타',
  overdrive: '오버드라이브 기타',
  clean: '클린 일렉 기타',
  acoustic: '통기타 (스틸)',
  nylon: '클래식 기타 (나일론)',
};

export const BASS_TONE_LABEL: Record<BassTone, string> = {
  finger: '일렉 베이스 (손가락)',
  pick: '일렉 베이스 (피크)',
  acoustic: '어쿠스틱 베이스',
};

/** 기타 소리 종류 고르기. 고른 값은 설정에 저장되어 모든 화면에 같이 쓰인다. */
export function GuitarToneSelect({ loading }: { loading?: boolean }) {
  const tone = useSettings((s) => s.guitarTone);
  const set = useSettings((s) => s.set);
  return (
    <label className="flex items-center gap-1 text-sm">
      <span className="muted">기타 소리</span>
      <select className="select" value={tone} onChange={(e) => set('guitarTone', e.target.value as GuitarTone)}>
        {(Object.keys(GUITAR_TONE_LABEL) as GuitarTone[]).map((t) => (
          <option key={t} value={t}>
            {GUITAR_TONE_LABEL[t]}
          </option>
        ))}
      </select>
      {loading ? <span className="faint text-xs">샘플 불러오는 중</span> : null}
    </label>
  );
}

export function BassToneSelect({ loading }: { loading?: boolean }) {
  const tone = useSettings((s) => s.bassTone);
  const set = useSettings((s) => s.set);
  return (
    <label className="flex items-center gap-1 text-sm">
      <span className="muted">베이스 소리</span>
      <select className="select" value={tone} onChange={(e) => set('bassTone', e.target.value as BassTone)}>
        {(Object.keys(BASS_TONE_LABEL) as BassTone[]).map((t) => (
          <option key={t} value={t}>
            {BASS_TONE_LABEL[t]}
          </option>
        ))}
      </select>
      {loading ? <span className="faint text-xs">샘플 불러오는 중</span> : null}
    </label>
  );
}
