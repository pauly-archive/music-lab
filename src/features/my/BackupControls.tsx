import { useRef, useSyncExternalStore } from 'react';
import { applyBackup, conflictFile, downloadText, exportFile, readBackup, RECORD_LABEL, useHasConflictBackup } from '@/store/backup';
import { getCloud, syncNow } from '@/sync/pauly';
import { logProblem } from '@/store/statusLog';

type Notice = { text: string; bad?: boolean } | null;

// 가져오기를 마치면 화면이 기록을 다시 읽으며 새로 그려지므로 안내 문구는 화면 밖에 둡니다.
let notice: Notice = null;
const listeners = new Set<() => void>();
function show(next: Notice) {
  notice = next;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** 기록 내보내기, 가져오기, 충돌 사본 내려받기. 설정과 데이터 탭과 저장 상태 탭이 함께 씁니다 */
export function BackupControls() {
  const msg = useSyncExternalStore(subscribe, () => notice, () => null);
  const hasConflict = useHasConflictBackup();
  const fileRef = useRef<HTMLInputElement>(null);

  const exportNow = () => {
    const file = exportFile();
    downloadText(file.name, file.text);
    show({ text: `${file.name} 파일을 만들었습니다.` });
  };

  const downloadConflict = () => {
    const file = conflictFile();
    if (!file) {
      show({ text: '내려받을 충돌 사본이 없습니다.', bad: true });
      return;
    }
    downloadText(file.name, file.text);
    show({ text: `${file.name} 파일을 만들었습니다.` });
  };

  const fail = (text: string) => {
    show({ text, bad: true });
    logProblem('import', text);
  };

  const importFile = async (file: File) => {
    show(null);
    let text = '';
    try {
      text = await file.text();
    } catch {
      fail('파일을 읽지 못했습니다.');
      return;
    }
    const read = readBackup(text);
    if (!read.ok) {
      fail(`가져오지 않았습니다. ${read.error}`);
      return;
    }
    const names = Object.keys(read.data).map((k) => RECORD_LABEL[k] ?? k).join(', ');
    const ask = [
      '파일에 있는 항목은 파일 내용으로 바뀌고 나머지 항목은 그대로 둡니다.',
      `바뀌는 항목: ${names}`,
      '지금 기록은 충돌 사본으로 남겨 두며 이 화면에서 내려받을 수 있습니다.',
      '계속할까요?',
    ].join('\n');
    if (!window.confirm(ask)) return;
    try {
      applyBackup(read.data);
    } catch (e) {
      fail(e instanceof Error ? `가져오지 못했습니다. ${e.message}` : '가져오지 못했습니다.');
      return;
    }
    const parts = [`가져오기를 마쳤습니다. 바뀐 항목은 ${names}입니다.`];
    if (read.dropped) parts.push(`모양이 맞지 않는 항목 ${read.dropped}개는 버렸습니다.`);
    if (read.settingsSkipped) parts.push('예전 파일의 환경 설정은 기기마다 따로 두는 값이라 가져오지 않았습니다.');
    show({ text: parts.join(' ') });
    if (getCloud().enabled) void syncNow();
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={exportNow}>
          JSON 내보내기
        </button>
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
          JSON 가져오기
        </button>
        {hasConflict ? (
          <button type="button" className="btn" onClick={downloadConflict}>
            충돌 사본 내려받기
          </button>
        ) : null}
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="가져올 JSON 파일"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importFile(f);
            e.target.value = '';
          }}
        />
      </div>
      <p className="text-sm" role="status" aria-live="polite">
        {msg ? <span className={msg.bad ? 'text-[var(--bad)]' : undefined}>{msg.text}</span> : null}
      </p>
    </div>
  );
}
