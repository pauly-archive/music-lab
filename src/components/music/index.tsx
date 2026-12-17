import { useSettings } from '@/store/settings';
import { PITCH_CLASSES, chromaOf, fmt, freqOf, solfegeOf, spellChroma } from '@/engine/theory/notes';
import { fmtToken } from '@/engine/theory/intervals';
import type { Role } from '@/engine/theory/chords/build';
import { cn, Segmented } from '@/components/ui';
import type { KeyMark, MarkRole } from '@/components/piano/Piano';

export const ROLE_CSS: Record<MarkRole | Role, string> = {
  root: 'role-root',
  third: 'role-third',
  fifth: 'role-fifth',
  seventh: 'role-seventh',
  tension: 'role-tension',
  other: 'role-other',
  bass: 'role-other',
  added: 'role-added',
  selected: 'role-other',
};

export const ROLE_VAR: Record<string, string> = {
  root: '--role-root',
  third: '--role-third',
  fifth: '--role-fifth',
  seventh: '--role-seventh',
  tension: '--role-tension',
  other: '--role-other',
  bass: '--role-other',
  added: '--role-added',
  selected: '--role-other',
};

/** 12개 음높이 기준 근음 선택. 검은건반 표기는 ♯/♭ 설정을 따른다. */
export function RootPicker({ value, onChange, label = '근음' }: { value: string; onChange: (pc: string) => void; label?: string }) {
  const pref = useSettings((s) => s.accidental);
  const setPref = useSettings((s) => s.set);
  const current = chromaOf(value);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="label mb-0">{label}</span>
        <Segmented
          size="sm"
          label="임시표 표기"
          value={pref}
          options={[
            { value: 'sharp', label: '♯ 표기' },
            { value: 'flat', label: '♭ 표기' },
          ]}
          onChange={(v) => {
            setPref('accidental', v);
            if (PITCH_CLASSES[current].isBlack) onChange(spellChroma(current, v));
          }}
        />
      </div>
      <div className="grid grid-cols-6 gap-1 sm:grid-cols-12">
        {PITCH_CLASSES.map((pc) => {
          const name = pref === 'sharp' ? pc.sharp : pc.flat;
          const selected = current === pc.chroma;
          return (
            <button
              key={pc.chroma}
              type="button"
              aria-pressed={selected}
              className={cn('chip px-1', pc.isBlack && !selected && 'bg-[var(--bg-subtle)]')}
              onClick={() => onChange(selected && pc.isBlack ? value : name)}
            >
              {fmt(selected ? value : name)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface ToneItem {
  name: string;
  role?: MarkRole | Role;
  sub?: string;
  highlight?: boolean;
}

/** 구성음 목록: 음이름, 계이름, 도수 */
export function ToneList({ items, onPlay }: { items: ToneItem[]; onPlay?: (name: string) => void }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((t, i) => (
        <li key={`${t.name}-${i}`}>
          <button
            type="button"
            onClick={() => onPlay?.(t.name)}
            className={cn(
              'flex min-w-12 flex-col items-center rounded border px-2 py-1 text-sm',
              t.role ? ROLE_CSS[t.role] : '',
              t.highlight ? 'border-[var(--role-added)] ring-1 ring-[var(--role-added)]' : 'border-[var(--border)]',
            )}
            title={onPlay ? '눌러서 듣기' : undefined}
          >
            <span className="font-semibold" style={{ color: t.role ? 'var(--role)' : undefined }}>
              {fmt(t.name.replace(/\d+$/, ''))}
            </span>
            <span className="faint text-[11px]">{solfegeOf(t.name)}</span>
            {t.sub ? <span className="muted text-[11px]">{t.sub}</span> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function RoleLegend({ roles }: { roles: (MarkRole | Role)[] }) {
  const LABEL: Record<string, string> = {
    root: '근음',
    third: '3도 (또는 sus)',
    fifth: '5도',
    seventh: '6도, 7도',
    tension: '텐션',
    bass: '베이스',
    added: '새로 더해지거나 바뀐 음',
    other: '선택한 음',
    selected: '선택한 음',
  };
  return (
    <ul className="faint flex flex-wrap gap-x-3 gap-y-1 text-xs">
      {[...new Set(roles)].map((r) => (
        <li key={r} className={cn('flex items-center gap-1', ROLE_CSS[r])}>
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: 'var(--role)' }} />
          {LABEL[r]}
        </li>
      ))}
    </ul>
  );
}

export function tokenLabel(token: string): string {
  return fmtToken(token);
}

export function freqLabel(name: string): string {
  try {
    return `${freqOf(name).toFixed(2)} Hz`;
  } catch {
    return '';
  }
}

export function marksFrom(items: { midi: number; role: MarkRole; label?: string }[]): Map<number, KeyMark> {
  return new Map(items.map((i) => [i.midi, { role: i.role, label: i.label }]));
}
