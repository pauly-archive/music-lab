import { useState } from 'react';
import { CATEGORY_LABEL, CATEGORY_ORDER, CHORD_TYPES, type ChordCategory } from '@/engine/theory/chords/catalog';
import { fmtSuffix } from '@/engine/theory/chords/build';
import { Segmented } from '@/components/ui';

export function ChordTypePicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const current = CHORD_TYPES.find((t) => t.id === value);
  const [cat, setCat] = useState<ChordCategory>(current?.category ?? 'triad');
  const list = CHORD_TYPES.filter((t) => t.category === cat);
  return (
    <div>
      <span className="label">코드 종류</span>
      <Segmented
        size="sm"
        value={cat}
        onChange={setCat}
        options={CATEGORY_ORDER.map((c) => ({ value: c, label: CATEGORY_LABEL[c].split(' (')[0] }))}
      />
      <div className="mt-2 flex flex-wrap gap-1">
        {list.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={t.id === value}
            className="chip"
            title={`${t.nameKo} (${t.nameEn})`}
            onClick={() => onChange(t.id)}
          >
            {t.suffix ? fmtSuffix(t.suffix) : 'Major'}
          </button>
        ))}
      </div>
    </div>
  );
}
