import { Note } from 'tonal';
import { LETTERS, SOLFEGE, type Letter } from '@/engine/theory/notes';
import { Segmented } from '@/components/ui';

const ACCS = [
  { value: 'bb', label: '𝄫' },
  { value: 'b', label: '♭' },
  { value: '', label: '♮' },
  { value: '#', label: '♯' },
  { value: '##', label: '𝄪' },
];

/** 음이름 + 임시표 + 옥타브 선택 (표기를 정확히 지정할 때 사용) */
export function NotePicker({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const n = Note.get(value);
  const letter = (n.letter || 'C') as Letter;
  const acc = n.acc ?? '';
  const oct = n.oct ?? 4;
  const set = (l: string, a: string, o: number) => onChange(`${l}${a}${o}`);
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label="음이름"
          value={letter}
          onChange={(l) => set(l, acc, oct)}
          options={LETTERS.map((l) => ({ value: l, label: l, title: SOLFEGE[l] }))}
        />
        <Segmented label="임시표" value={acc} onChange={(a) => set(letter, a, oct)} options={ACCS} />
        <select
          className="select"
          aria-label="옥타브"
          value={oct}
          onChange={(e) => set(letter, acc, Number(e.target.value))}
        >
          {[1, 2, 3, 4, 5, 6, 7].map((o) => (
            <option key={o} value={o}>
              옥타브 {o}
            </option>
          ))}
        </select>
      </div>
    </fieldset>
  );
}
