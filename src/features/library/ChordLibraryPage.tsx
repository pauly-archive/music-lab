import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RootPicker } from '@/components/music';
import { PageHeader } from '@/components/ui';
import { buildChord, chordSymbol } from '@/engine/theory/chords/build';
import { CATEGORY_LABEL, CATEGORY_ORDER, CHORD_TYPES } from '@/engine/theory/chords/catalog';
import { fmtToken } from '@/engine/theory/intervals';
import { fmt } from '@/engine/theory/notes';
import { playNotes } from '@/hooks/useAudio';

export default function ChordLibraryPage() {
  const [root, setRoot] = useState('C');
  const [q, setQ] = useState('');
  const s = q.trim().toLowerCase();
  return (
    <div>
      <PageHeader title="코드 사전" desc={`코드 종류 ${CHORD_TYPES.length}개를 담았습니다. 근음을 바꾸면 구성음을 다시 계산합니다.`} />
      <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
        <RootPicker value={root} onChange={setRoot} />
        <input className="input w-full md:w-56" placeholder="검색 (maj7, 반감 등)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="코드 검색" />
      </div>
      {CATEGORY_ORDER.map((cat) => {
        const types = CHORD_TYPES.filter(
          (t) => t.category === cat && (!s || [t.suffix, t.nameKo, t.nameEn, ...t.aliases].some((x) => x.toLowerCase().includes(s))),
        );
        if (!types.length) return null;
        return (
          <section key={cat} className="mt-6">
            <h2 className="h2 mb-2">{CATEGORY_LABEL[cat]}</h2>
            <div className="overflow-x-auto">
              <table className="table-ml">
                <thead>
                  <tr>
                    <th>코드</th>
                    <th>이름</th>
                    <th>공식</th>
                    <th>구성음</th>
                    <th className="hidden md:table-cell">설명</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {types.map((t) => {
                    const chord = buildChord(root, t);
                    const sym = chordSymbol(chord);
                    return (
                      <tr key={t.id}>
                        <td className="whitespace-nowrap">
                          <Link to={`/explore/chords?c=${encodeURIComponent(`${root}${t.suffix}`)}`} className="link font-medium">
                            {fmt(sym)}
                          </Link>
                        </td>
                        <td className="whitespace-nowrap">
                          {t.nameKo}
                          <div className="faint text-xs">{t.nameEn}</div>
                        </td>
                        <td className="whitespace-nowrap">{t.formula.map(fmtToken).join(' ')}</td>
                        <td className="whitespace-nowrap">{chord.tones.map((x) => fmt(x.pc)).join(' ')}</td>
                        <td className="muted hidden text-xs md:table-cell">{t.summary}</td>
                        <td>
                          <button className="btn btn-sm" onClick={() => playNotes(chord.tones.map((x) => x.pitch), 1.6)} aria-label={`${sym} 듣기`}>
                            듣기
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}
