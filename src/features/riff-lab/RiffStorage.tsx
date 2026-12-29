/**
 * 리프 저장, 불러오기, JSON 파일 내보내기와 가져오기
 * 저장한 리프는 이 브라우저의 계정별 저장 공간에만 둔다. 선택하면 별도 기록으로 동기화한다.
 */
import ListSync from '@/sync/ListSync';
import { useRef, useState } from 'react';
import { Note, Section } from '@/components/ui';
import { DRUM_MAP, DRUM_PRESETS, RIFF_SCALES } from '@/content/metal/riffs';
import { fmt } from '@/engine/theory/notes';
import { addSavedRiff, cleanRiffName, parseRiffFile, parseSavedRiffs, riffFile, riffFileName, RIFF_NAME_MAX, type Riff, type SavedRiff } from '@/engine/theory/riff';
import { SCALE_TYPE_MAP } from '@/engine/theory/scales/catalog';
import { owner, readRecord, writeRecord } from '@/store/recordScope';

const STORE = 'riffs';
const DRUM_IDS = DRUM_PRESETS.map((d) => d.id);
const MAX_FILE_BYTES = 100_000;

function download(name: string, data: string) {
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const summary = (r: Riff) => `${fmt(r.root)} ${SCALE_TYPE_MAP[r.scale]?.nameKo ?? r.scale}, ${r.steps.length / 16}마디, ${r.bpm} BPM`;

export function RiffStorage({ riff, drumId, defaultName, onLoad }: { riff: Riff; drumId: string; defaultName: string; onLoad: (riff: Riff, drumId: string) => void }) {
  const [scope] = useState(owner);
  const [saved, setSaved] = useState<SavedRiff[]>(() => parseSavedRiffs(readRecord(STORE, scope), RIFF_SCALES, DRUM_IDS));
  const [name, setName] = useState('');
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const finalName = cleanRiffName(name || defaultName);

  const write = (next: SavedRiff[]) => {
    try {
      writeRecord(STORE, JSON.stringify(next), scope);
      setSaved(next);
      window.dispatchEvent(new Event("riffs:changed"));
      return true;
    } catch {
      setMsg({ text: '브라우저 저장 공간이 부족해 저장하지 못했습니다.', bad: true });
      return false;
    }
  };

  const save = () => {
    const entry: SavedRiff = { id: String(Date.now()), name: finalName, savedAt: new Date().toISOString(), drumId, riff: structuredClone(riff) };
    if (write(addSavedRiff(saved, entry))) setMsg({ text: `저장했습니다: ${entry.name}` });
  };

  const load = (s: SavedRiff) => {
    onLoad(structuredClone(s.riff), s.drumId);
    setName(s.name);
    setMsg({ text: `불러왔습니다: ${s.name}` });
  };

  const remove = (s: SavedRiff) => {
    if (write(saved.filter((x) => x.id !== s.id))) setMsg({ text: `삭제했습니다: ${s.name}` });
  };

  const exportFile = () => {
    download(riffFileName(new Date()), JSON.stringify(riffFile(finalName, drumId, riff), null, 2));
    setMsg({ text: `JSON 파일로 내보냈습니다: ${finalName}` });
  };

  const importFile = async (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setMsg({ text: '파일이 너무 큽니다. 리프 파일은 100KB 이하입니다.', bad: true });
      return;
    }
    try {
      const r = parseRiffFile(await file.text(), RIFF_SCALES, DRUM_IDS);
      onLoad(r.riff, r.drumId);
      setName(r.name);
      setMsg({ text: `가져왔습니다: ${r.name}. 목록에 남기려면 저장을 누르세요.` });
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : '파일을 읽지 못했습니다.', bad: true });
    }
  };

  return (
    <Section title="저장과 파일">
      <ListSync key={scope} onUpdate={setSaved}/>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grow sm:max-w-xs">
          <span className="label">이름</span>
          <input className="input w-full" value={name} maxLength={RIFF_NAME_MAX} placeholder={defaultName} onChange={(e) => setName(e.target.value)} />
        </label>
        <button type="button" className="btn btn-sm btn-primary" onClick={save}>
          저장
        </button>
        <button type="button" className="btn btn-sm" onClick={exportFile}>
          JSON 내보내기
        </button>
        <button type="button" className="btn btn-sm" onClick={() => fileRef.current?.click()}>
          JSON 가져오기
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label="리프 JSON 파일" onChange={(e) => void importFile(e.target.files?.[0])} />
      </div>
      <p className={msg?.bad ? 'mt-2 text-sm text-[var(--bad)]' : 'muted mt-2 text-sm'} aria-live="polite">
        {msg?.text ?? ''}
      </p>
      {saved.length ? (
        <ul className="mt-2 divide-y divide-[var(--border)] text-sm">
          {saved.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-2 py-1.5">
              <span className="font-medium">{s.name}</span>
              <span className="faint text-xs">
                {summary(s.riff)}, 드럼 {DRUM_MAP[s.drumId]?.name ?? s.drumId}, {new Date(s.savedAt).toLocaleString('ko-KR')}
              </span>
              <span className="grow" />
              <button type="button" className="btn btn-sm" onClick={() => load(s)}>
                불러오기
              </button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => remove(s)}>
                삭제
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="faint mt-2 text-sm">저장한 리프가 아직 없습니다.</p>
      )}
      <Note>계정 동기화를 켠 기기끼리 리프 저장과 삭제를 반영합니다. 같은 이름을 양쪽에서 다르게 편집하면 각 기기에 보존합니다. 같은 이름으로 저장하면 이전 것을 바꾸고, 최대 30개까지 남습니다.</Note>
    </Section>
  );
}
