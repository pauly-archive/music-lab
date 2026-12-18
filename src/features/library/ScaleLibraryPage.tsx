import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RootPicker } from '@/components/music';
import { PageHeader } from '@/components/ui';
import { fmtToken } from '@/engine/theory/intervals';
import { fmt } from '@/engine/theory/notes';
import { ascending, buildScale, stepPattern } from '@/engine/theory/scales/build';
import { SCALE_CATEGORY_LABEL, SCALE_TYPES, type ScaleCategory } from '@/engine/theory/scales/catalog';
import { sequential, usePlayer } from '@/hooks/useAudio';

const CATS = Object.keys(SCALE_CATEGORY_LABEL) as ScaleCategory[];

export default function ScaleLibraryPage() {
  const [root, setRoot] = useState('C');
  const player = usePlayer();
  return (
    <div>
      <PageHeader title="음계 사전" desc={`음계 ${SCALE_TYPES.length}개를 담았습니다. W는 온음, H는 반음입니다.`} />
      <RootPicker value={root} onChange={setRoot} label="으뜸음" />
      {CATS.map((cat) => {
        const types = SCALE_TYPES.filter((t) => t.category === cat);
        if (!types.length) return null;
        return (
          <section key={cat} className="mt-6">
            <h2 className="h2 mb-2">{SCALE_CATEGORY_LABEL[cat]}</h2>
            <div className="overflow-x-auto">
              <table className="table-ml">
                <thead>
                  <tr>
                    <th>음계</th>
                    <th>공식</th>
                    <th>구성음</th>
                    <th>간격</th>
                    <th className="hidden md:table-cell">설명</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {types.map((t) => {
                    const s = buildScale(root, t.id);
                    return (
                      <tr key={t.id}>
                        <td className="whitespace-nowrap">
                          <Link to={`/explore/scales?root=${encodeURIComponent(root)}&type=${t.id}`} className="link font-medium">
                            {t.nameKo}
                          </Link>
                          <div className="faint text-xs">{t.nameEn}</div>
                        </td>
                        <td className="whitespace-nowrap">{t.formula.map(fmtToken).join(' ')}</td>
                        <td className="whitespace-nowrap">{s.notes.map((n) => fmt(n.pc)).join(' ')}</td>
                        <td className="whitespace-nowrap text-xs">{t.id === 'chromatic' ? 'H x 12' : stepPattern(s)}</td>
                        <td className="muted hidden text-xs md:table-cell">{t.summary}</td>
                        <td>
                          <button className="btn btn-sm" onClick={() => player.run(sequential(ascending(s), 0.28, 0.4))} aria-label={`${t.nameKo} 듣기`}>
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
