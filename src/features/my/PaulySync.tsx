import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Note, Section } from '@/components/ui';
import { conflictBackup, connect, disconnect, importDrive, importGuest, renderGoogleButton, resolveConflict, syncNow, useCloud, withdraw } from '@/sync/pauly';

export function PaulySection() {
  const state = useCloud();
  const google = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const needsLogin = !state.enabled || state.status === 'reconnect';
  useEffect(() => {
    if (!needsLogin || !google.current) return;
    void renderGoogleButton(google.current, (token) => void connect(token)).catch(e => setError(String(e.message ?? e)));
  }, [needsLogin, state.email]);
  const run = async (fn: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true); setError('');
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : '처리하지 못했습니다.'); }
    finally { setBusy(false); }
  };
  const download = () => {
    const data = conflictBackup();
    if (!data) { setError('내려받을 충돌 백업이 없습니다.'); return; }
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'music-lab-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const labels = { off: '연결 안 됨', reconnect: '다시 연결 필요', syncing: '동기화 중', synced: '동기화됨', error: '동기화 오류', conflict: '기록 충돌', pending: '저장 대기' };
  return <Section title="공통 서버 계정">
    <p className="muted text-sm">로그인하면 내 학습 기록과 작곡 작업을 계정별로 저장합니다. 기존 구글 드라이브와 이 브라우저의 기록은 그대로 유지합니다.</p>
    <p className="faint mt-1 text-xs">로그인은 이 탭에서만 유지됩니다. 탭을 닫거나 로그인한 지 1시간이 지나면 구글 버튼을 다시 눌러야 서버에 저장합니다.</p>
    {state.enabled ? <p className="text-sm mt-2">{state.email} / {labels[state.status]}{state.lastSyncedAt ? ' / ' + new Date(state.lastSyncedAt).toLocaleString('ko-KR') : ''}</p> : null}
    {needsLogin ? <div className="mt-3" ref={google} /> : null}
    {state.error || error ? <Note tone="warn">{error || state.error}</Note> : null}
    {state.enabled ? <>
      <div className="flex flex-wrap gap-2 mt-3">
        <button type="button" className="btn" disabled={busy || needsLogin || state.status === 'syncing'} onClick={() => void run(() => syncNow())}>지금 동기화</button>
        <button type="button" className="btn" disabled={busy} onClick={disconnect}>로그아웃</button>
      </div>
      {state.status === 'conflict' ? <div className="flex flex-wrap gap-2 mt-3">
        <button type="button" className="btn" disabled={busy} onClick={() => void run(() => resolveConflict('local'))}>이 기기 기록 사용</button>
        <button type="button" className="btn" disabled={busy} onClick={() => void run(() => resolveConflict('server'))}>서버 기록 사용</button>
      </div> : null}
      <details className="mt-3 text-sm">
        <summary>기존 기록 복사 및 백업</summary>
        <p className="muted mt-2">선택한 경우에만 기존 기록을 복사합니다. 원본 드라이브와 브라우저 기록은 변경하지 않습니다. 곡에 직접 입력한 멜로디와 환경 설정은 기기에만 저장합니다.</p>
        <div className="flex flex-wrap gap-2 mt-2">
          <button type="button" className="btn" disabled={busy || state.status !== 'synced'} onClick={() => { if (window.confirm('이 브라우저의 기존 학습과 작곡 기록을 현재 계정에 복사할까요?')) void run(importGuest); }}>브라우저 기록 복사</button>
          <button type="button" className="btn" disabled={busy || state.status !== 'synced'} onClick={() => { if (window.confirm('같은 구글 계정의 드라이브 학습 기록을 복사할까요?')) void run(() => importDrive()); }}>드라이브 기록 복사</button>
          <button type="button" className="btn" onClick={download}>이전 기록 백업</button>
        </div>
      </details>
      <details className="mt-3 text-sm">
        <summary>Music Lab 서버 기록 삭제</summary>
        <p className="muted mt-2">서버의 Music Lab 기록과 이 계정의 브라우저 동기화 기록을 삭제하고 로그아웃합니다. 기존 비로그인 기록과 다른 앱, 구글 드라이브의 데이터는 변경하지 않습니다.</p>
        <button type="button" className="btn mt-2" disabled={busy || needsLogin} onClick={() => { if (window.confirm('Music Lab의 공통 서버와 이 계정의 브라우저 동기화 기록을 삭제할까요?')) void run(() => withdraw({ clearLocal: true })); }}>서버 기록 삭제</button>
      </details>
    </> : <p className="faint mt-2 text-xs">구글 로그인을 하지 않아도 학습할 수 있습니다. <Link className="link" to="/my/settings">기존 연결 설정</Link>에서 드라이브를 이용할 수 있습니다.</p>}
  </Section>;
}
