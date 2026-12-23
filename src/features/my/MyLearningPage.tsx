import { useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Field, Note, PageHeader, Segmented, Tabs } from '@/components/ui';
import { CURRICULUM } from '@/content/curriculum';
import { LESSONS, lessonsOfLevel } from '@/content/lessons';
import { SONG_MAP } from '@/content/songs';
import { CloudSection } from './CloudSync';
import { audio, type PianoSampleState } from '@/engine/audio/engine';
import { TUNINGS } from '@/engine/theory/guitar';
import type { AccidentalPref, LabelMode } from '@/engine/theory/notes';
import { useProgress, validateImport, type ExportFile, type Favorite } from '@/store/progress';
import { DEFAULT_SETTINGS, useSettings, type Theme } from '@/store/settings';
import { EAR_CHORD_SETS, EAR_INTERVAL_SETS, EAR_PROGRESSION_SETS, EAR_SCALE_SETS } from '@/engine/quiz';
import { readingCategoryLabel } from '@/engine/reading';

type Tab = 'progress' | 'favorites' | 'mistakes' | 'progressions' | 'settings';
const TABS: { value: Tab; label: string }[] = [
  { value: 'progress', label: '학습 진도' },
  { value: 'favorites', label: '즐겨찾기' },
  { value: 'mistakes', label: '오답 기록' },
  { value: 'progressions', label: '저장한 코드 진행' },
  { value: 'settings', label: '설정과 데이터' },
];

const KIND_LABEL: Record<Favorite['kind'], string> = {
  lesson: '레슨',
  chord: '코드',
  scale: '음계',
  term: '용어',
  artist: '아티스트',
  genre: '장르',
  technique: '연주 기법',
};

const CATEGORY_LABEL: Record<string, string> = {
  'quiz:chord-tones': '퀴즈: 코드 구성음',
  'quiz:chord-name': '퀴즈: 코드 이름',
  'quiz:interval': '퀴즈: 음정 이름',
  'quiz:key-signature': '퀴즈: 조표',
  'quiz:diatonic': '퀴즈: 다이어토닉',
  rhythm: '리듬: 받아쓰기',
  'rhythm-tap': '리듬: 따라 치기',
  'rhythm-meter': '리듬: 박자표 맞히기',
  'rhythm-swing': '리듬: 스윙 구별',
};

const EAR_KINDS: Record<string, { label: string; sets: Record<string, { label: string }> }> = {
  interval: { label: '음정', sets: EAR_INTERVAL_SETS },
  chord: { label: '코드', sets: EAR_CHORD_SETS },
  scale: { label: '음계', sets: EAR_SCALE_SETS },
  progression: { label: '코드 진행', sets: EAR_PROGRESSION_SETS },
};

function categoryLabel(c: string): string {
  if (CATEGORY_LABEL[c]) return CATEGORY_LABEL[c];
  if (c.startsWith('lesson:')) return `레슨: ${LESSONS.find((l) => l.id === c.slice(7))?.title ?? c.slice(7)}`;
  if (c.startsWith('song:')) return `곡 분석: ${SONG_MAP[c.slice(5)]?.title ?? c.slice(5)}`;
  if (c.startsWith('ear:')) {
    const [, kind, set] = c.split(':');
    const ear = EAR_KINDS[kind];
    return ear ? `청음: ${ear.label}, ${ear.sets[set]?.label ?? set}` : c;
  }
  return readingCategoryLabel(c) ?? c;
}

export default function MyLearningPage() {
  const { tab = 'progress' } = useParams();
  const navigate = useNavigate();
  const current = (TABS.some((t) => t.value === tab) ? tab : 'progress') as Tab;
  return (
    <div>
      <PageHeader title="내 학습" desc="학습 기록은 이 브라우저에 저장됩니다. 구글 계정으로 로그인하면 다른 기기와 자동으로 동기화됩니다." />
      <Tabs value={current} onChange={(v) => navigate(`/my/${v}`)} tabs={TABS} />
      {current === 'progress' ? <ProgressTab /> : null}
      {current === 'favorites' ? <FavoritesTab /> : null}
      {current === 'mistakes' ? <MistakesTab /> : null}
      {current === 'progressions' ? <ProgressionsTab /> : null}
      {current === 'settings' ? <SettingsTab /> : null}
    </div>
  );
}

function ProgressTab() {
  const { completed, stats } = useProgress();
  const done = LESSONS.filter((l) => completed[l.id]).length;
  const statRows = Object.entries(stats).sort((a, b) => b[1].total - a[1].total);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section>
        <h2 className="h2">레슨 완료 {done}/{LESSONS.length}</h2>
        <table className="table-ml mt-2">
          <thead>
            <tr>
              <th>레벨</th>
              <th>완료</th>
              <th className="w-1/2">진행</th>
            </tr>
          </thead>
          <tbody>
            {CURRICULUM.map((lv) => {
              const ls = lessonsOfLevel(lv.level);
              const n = ls.filter((l) => completed[l.id]).length;
              return (
                <tr key={lv.level}>
                  <td>
                    <Link to={`/learn/level/${lv.level}`} className="link">
                      레벨 {lv.level} / {lv.title}
                    </Link>
                  </td>
                  <td className="tabular-nums">{ls.length ? `${n}/${ls.length}` : '레슨 준비 중'}</td>
                  <td>
                    {ls.length ? (
                      <div className="h-1.5 rounded bg-[var(--bg-subtle)]">
                        <div className="h-1.5 rounded bg-[var(--accent)]" style={{ width: `${(n / ls.length) * 100}%` }} />
                      </div>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      <section>
        <h2 className="h2">문제 풀이 통계</h2>
        {statRows.length ? (
          <table className="table-ml mt-2">
            <thead>
              <tr>
                <th>분류</th>
                <th>정답</th>
                <th>정답률</th>
              </tr>
            </thead>
            <tbody>
              {statRows.map(([k, s]) => (
                <tr key={k}>
                  <td>{categoryLabel(k)}</td>
                  <td className="tabular-nums">
                    {s.correct}/{s.total}
                  </td>
                  <td className="tabular-nums">{Math.round((s.correct / s.total) * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="faint mt-2 text-sm">
            아직 기록이 없습니다. <Link to="/practice/quiz" className="link">이론 퀴즈</Link>나 <Link to="/practice/ear-training" className="link">청음 훈련</Link>을 풀어 보세요.
          </p>
        )}
      </section>
    </div>
  );
}

function FavoritesTab() {
  const { favorites, toggleFavorite } = useProgress();
  if (!favorites.length) return <p className="faint text-sm">즐겨찾기가 없습니다. 레슨, 코드, 용어 화면의 즐겨찾기 버튼으로 추가할 수 있습니다.</p>;
  return (
    <table className="table-ml">
      <thead>
        <tr>
          <th>종류</th>
          <th>이름</th>
          <th>추가한 날</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {favorites.map((f) => (
          <tr key={`${f.kind}:${f.id}`}>
            <td className="muted">{KIND_LABEL[f.kind]}</td>
            <td>
              <Link to={f.path} className="link">
                {f.label}
              </Link>
            </td>
            <td className="faint">{new Date(f.addedAt).toLocaleDateString('ko-KR')}</td>
            <td>
              <button className="btn btn-sm" onClick={() => toggleFavorite(f)}>
                해제
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function MistakesTab() {
  const { mistakes, removeMistake, clearMistakes } = useProgress();
  if (!mistakes.length) return <p className="faint text-sm">오답 기록이 없습니다.</p>;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="muted text-sm">최근 {mistakes.length}개 (최대 200개 보관)</span>
        <button
          className="btn btn-sm"
          onClick={() => {
            if (window.confirm('오답 기록을 모두 지울까요?')) clearMistakes();
          }}
        >
          모두 지우기
        </button>
      </div>
      <table className="table-ml">
        <thead>
          <tr>
            <th>분류</th>
            <th>문제</th>
            <th>정답</th>
            <th>내 답</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {mistakes.map((m) => (
            <tr key={m.id}>
              <td className="muted text-xs">{categoryLabel(m.category)}</td>
              <td>{m.question}</td>
              <td className="text-[var(--ok)]">{m.answer}</td>
              <td className="text-[var(--bad)]">{m.given}</td>
              <td>
                <button className="btn btn-sm" onClick={() => removeMistake(m.id)}>
                  삭제
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProgressionsTab() {
  const { progressions, deleteProgression } = useProgress();
  if (!progressions.length)
    return (
      <p className="faint text-sm">
        저장한 진행이 없습니다. <Link to="/lab/progression" className="link">코드 진행 실험실</Link>에서 저장할 수 있습니다.
      </p>
    );
  return (
    <table className="table-ml">
      <thead>
        <tr>
          <th>이름</th>
          <th>코드</th>
          <th>저장한 날</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {progressions.map((p) => {
          const d = p.data as { steps?: { symbol: string }[] };
          return (
            <tr key={p.id}>
              <td>{p.name}</td>
              <td className="muted">{d.steps?.map((s) => s.symbol).join(' ')}</td>
              <td className="faint">{new Date(p.savedAt).toLocaleDateString('ko-KR')}</td>
              <td className="whitespace-nowrap">
                <Link to={`/lab/progression?load=${encodeURIComponent(p.id)}`} className="btn btn-sm">
                  열기
                </Link>{' '}
                <button
                  className="btn btn-sm"
                  onClick={() => {
                    if (window.confirm(`"${p.name}"을 삭제할까요?`)) deleteProgression(p.id);
                  }}
                >
                  삭제
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const PIANO_LABEL: Record<PianoSampleState, string> = {
  idle: '소리를 한 번 내면 녹음 샘플을 불러옵니다',
  loading: '녹음 샘플을 불러오는 동안 합성 피아노로 재생',
  ready: '그랜드 피아노 녹음 샘플',
  failed: '샘플을 불러오지 못해 합성 피아노로 재생',
};

function PianoSoundStatus() {
  const state = useSyncExternalStore(
    (l) => audio.subscribePiano(l),
    () => audio.getPianoState(),
    () => 'idle' as PianoSampleState,
  );
  return <p className="text-sm">피아노 소리: {PIANO_LABEL[state]}</p>;
}

function SettingsTab() {
  const settings = useSettings();
  const progress = useProgress();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  const exportJson = () => {
    const data: ExportFile = {
      app: 'music-lab',
      version: 1,
      exportedAt: new Date().toISOString(),
      progress: { completed: progress.completed, favorites: progress.favorites, stats: progress.stats, mistakes: progress.mistakes, progressions: progress.progressions },
      settings: Object.fromEntries(Object.keys(DEFAULT_SETTINGS).map((k) => [k, settings[k as keyof typeof DEFAULT_SETTINGS]])),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `music-lab-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg('내보내기 파일을 만들었습니다.');
  };

  const importJson = async (file: File) => {
    try {
      const parsed = validateImport(JSON.parse(await file.text()));
      if (!parsed) {
        setMsg('Music Lab 내보내기 파일이 아닙니다.');
        return;
      }
      if (!window.confirm('현재 학습 기록을 파일 내용으로 바꿉니다. 계속할까요?')) return;
      progress.replaceAll(parsed.progress);
      for (const [k, v] of Object.entries(parsed.settings)) {
        if (k in DEFAULT_SETTINGS && typeof v === typeof DEFAULT_SETTINGS[k as keyof typeof DEFAULT_SETTINGS]) {
          settings.set(k as keyof typeof DEFAULT_SETTINGS, v as never);
        }
      }
      setMsg('가져오기를 마쳤습니다.');
    } catch {
      setMsg('파일을 읽을 수 없습니다.');
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="space-y-4">
        <h2 className="h2">표시와 소리</h2>
        <Field label="화면 테마">
          <Segmented
            value={settings.theme}
            onChange={(v: Theme) => settings.set('theme', v)}
            options={[
              { value: 'system' as Theme, label: '시스템' },
              { value: 'light' as Theme, label: '라이트' },
              { value: 'dark' as Theme, label: '다크' },
            ]}
          />
        </Field>
        <Field label="건반 음 이름">
          <Segmented
            value={settings.noteLabels}
            onChange={(v: LabelMode) => settings.set('noteLabels', v)}
            options={[
              { value: 'letter' as LabelMode, label: 'C D E' },
              { value: 'solfege' as LabelMode, label: '도 레 미' },
              { value: 'both' as LabelMode, label: '둘 다' },
              { value: 'none' as LabelMode, label: '숨김' },
            ]}
          />
        </Field>
        <Field label="검은건반 기본 표기">
          <Segmented
            value={settings.accidental}
            onChange={(v: AccidentalPref) => settings.set('accidental', v)}
            options={[
              { value: 'sharp' as AccidentalPref, label: '♯ (C♯)' },
              { value: 'flat' as AccidentalPref, label: '♭ (D♭)' },
            ]}
          />
        </Field>
        <Field label={`음량 ${Math.round(settings.volume * 100)}%`}>
          <input type="range" min={0} max={1} step={0.05} value={settings.volume} onChange={(e) => settings.set('volume', Number(e.target.value))} className="w-56" aria-label="음량" />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={settings.muted} onChange={(e) => settings.set('muted', e.target.checked)} /> 소리 끄기
        </label>
        <PianoSoundStatus />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={settings.showFrequency} onChange={(e) => settings.set('showFrequency', e.target.checked)} /> 피아노에서 주파수 표시
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={settings.showKeyHints} onChange={(e) => settings.set('showKeyHints', e.target.checked)} /> PC 키보드 단축키 표시
        </label>
        <Field label="기타 튜닝 기본값">
          <select className="select" value={settings.tuning} onChange={(e) => settings.set('tuning', e.target.value)}>
            {TUNINGS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
        <button className="btn btn-sm" onClick={settings.reset}>
          설정 초기화
        </button>
      </section>
      <section className="space-y-3">
        <h2 className="h2">데이터</h2>
        <Note>기록은 이 브라우저에 저장됩니다. 구글 계정으로 로그인하지 않으면 브라우저 데이터를 지울 때 사라지고 다른 기기와 동기화되지 않습니다. 로그인하지 않고 옮기려면 JSON 파일로 내보낸 뒤 가져오기를 씁니다.</Note>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={exportJson}>
            JSON 내보내기
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            JSON 가져오기
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importJson(f);
              e.target.value = '';
            }}
          />
          <button
            className="btn"
            onClick={() => {
              if (window.confirm('학습 진도, 즐겨찾기, 오답, 저장한 진행을 모두 지울까요? 되돌릴 수 없습니다.')) {
                progress.resetAll();
                setMsg('학습 기록을 모두 지웠습니다.');
              }
            }}
          >
            학습 기록 초기화
          </button>
        </div>
        {msg ? <p className="text-sm">{msg}</p> : null}
      </section>
      <CloudSection />
    </div>
  );
}
