/**
 * BPM 입력
 *
 * 숫자를 지우거나 한 자리씩 칠 때 바로 최솟값이나 최댓값으로 바뀌지 않도록, 입력 중인 글자는 따로 들고 있다.
 * 범위 안의 숫자가 되면 바로 반영하고, 칸을 벗어나거나 Enter를 누를 때 범위 밖이면 가장 가까운 값으로 맞춘다.
 * 옆의 빼기, 더하기 버튼은 5씩 바꾼다.
 */
import { useState } from 'react';
import { cn } from '@/components/ui';

interface Props {
  value: number;
  onChange: (bpm: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** 입력칸 앞에 보이는 글자. 비우면 바깥 label 을 쓴다고 보고 그리지 않는다 */
  label?: string;
  className?: string;
}

export function BpmInput({ value, onChange, min = 40, max = 240, step = 5, label, className }: Props) {
  const [draft, setDraft] = useState(String(value));
  const [shown, setShown] = useState(value);
  const [warn, setWarn] = useState(false);
  if (value !== shown) {
    setShown(value);
    setDraft(String(value));
  }

  const clamp = (n: number) => Math.max(min, Math.min(max, Math.round(n)));
  const commit = () => {
    const n = Number(draft);
    if (draft === '' || !Number.isFinite(n)) {
      setDraft(String(value));
      setWarn(false);
      return;
    }
    const next = clamp(n);
    setWarn(next !== n);
    setDraft(String(next));
    if (next !== value) onChange(next);
  };
  const bump = (d: number) => {
    const next = clamp(value + d);
    setWarn(false);
    setDraft(String(next));
    if (next !== value) onChange(next);
  };

  return (
    <span className={cn('inline-flex flex-wrap items-center gap-1 text-sm', className)}>
      {label ? <span className="muted">{label}</span> : null}
      <button type="button" className="btn btn-sm" onClick={() => bump(-step)} disabled={value <= min} aria-label={`BPM ${step} 내리기`}>
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        className="input w-16 text-center tabular-nums"
        value={draft}
        aria-label={`BPM, ${min}부터 ${max}까지`}
        onChange={(e) => {
          const text = e.target.value.replace(/\D/g, '').slice(0, 3);
          setDraft(text);
          const n = Number(text);
          if (text !== '' && n >= min && n <= max) {
            setWarn(false);
            if (n !== value) onChange(n);
          }
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            bump(1);
          }
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            bump(-1);
          }
        }}
      />
      <button type="button" className="btn btn-sm" onClick={() => bump(step)} disabled={value >= max} aria-label={`BPM ${step} 올리기`}>
        +
      </button>
      {warn ? (
        <span className="faint text-xs" role="status">
          {min}부터 {max}까지 입력할 수 있습니다.
        </span>
      ) : null}
    </span>
  );
}
