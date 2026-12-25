import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { KV, Note, Section } from '@/components/ui';
import { formatBytes, minutesLeft, STATUS_KIND_NAMES, STORAGE_LIMIT_BYTES, storageUsage, totalBytes, type UsageRow } from '@/lib/common';
import { clearProblems, useStatusLog } from '@/store/statusLog';
import { syncNow, tokenExpiry, useCloud, type CloudStatus } from '@/sync/pauly';
import { BackupControls } from './BackupControls';

const APP = 'music-lab';
const STATUS_LABEL: Record<CloudStatus, string> = {
  off: '연결 안 됨',
  reconnect: '다시 연결 필요',
  syncing: '동기화 중',
  synced: '동기화됨',
  error: '동기화 오류',
  conflict: '기록 충돌',
  pending: '저장 대기',
};
const timeFormat = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });
const formatTime = (ms: number) => timeFormat.format(ms);

// 사용량은 화면을 열 때, 다른 탭이 저장할 때, 다시 계산을 누를 때 셉니다.
type Usage = { rows: UsageRow[]; total: number; keys: number } | null;
let usage: Usage | undefined;
const usageListeners = new Set<() => void>();
function readUsage(): Usage {
  try {
    const rows = storageUsage(localStorage);
    return { rows, total: totalBytes(rows), keys: rows.reduce((s, r) => s + r.keys, 0) };
  } catch {
    return null;
  }
}
function recount() {
  usage = readUsage();
  usageListeners.forEach((l) => l());
}
function subscribeUsage(l: () => void) {
  usageListeners.add(l);
  window.addEventListener('storage', recount);
  return () => {
    usageListeners.delete(l);
    window.removeEventListener('storage', recount);
    // 다시 열 때 새로 셉니다
    if (usageListeners.size === 0) usage = undefined;
  };
}
function usageSnapshot(): Usage {
  if (usage === undefined) usage = readUsage();
  return usage;
}

// 로그인 남은 시간은 15초마다 다시 읽습니다.
function subscribeClock(l: () => void) {
  const timer = window.setInterval(l, 15_000);
  return () => window.clearInterval(timer);
}
const loginMinutes = () => minutesLeft(tokenExpiry());

export function StorageStatus() {
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <UsageSection />
        <SyncSection />
      </div>
      <div>
        <ProblemSection />
        <Section title="기록 파일">
          <p className="muted mb-3 text-sm">학습 기록과 작곡 작업을 JSON 파일로 내보내고 가져옵니다. 가져오면 지금 기록은 충돌 사본으로 남습니다.</p>
          <BackupControls />
        </Section>
      </div>
    </div>
  );
}

function UsageSection() {
  const u = useSyncExternalStore(subscribeUsage, usageSnapshot, () => null);
  const title = '브라우저 저장 공간';
  if (!u) {
    return (
      <Section title={title}>
        <Note tone="warn">브라우저 저장 공간을 읽지 못했습니다. 브라우저 설정이 저장을 막고 있을 수 있습니다.</Note>
      </Section>
    );
  }
  const pct = Math.min(100, (u.total / STORAGE_LIMIT_BYTES) * 100);
  const pctLabel = u.total > 0 && pct < 0.1 ? '0.1% 미만' : `${pct.toFixed(1)}%`;
  const full = pct >= 90;
  const shown = u.rows.filter((r) => r.keys > 0 || r.app === APP);
  return (
    <Section
      title={title}
      aside={
        <button type="button" className="btn btn-sm" onClick={recount}>
          다시 계산
        </button>
      }
    >
      <p className="muted text-sm">같은 주소의 앱들이 브라우저 저장 공간을 함께 씁니다. 보통 주소마다 약 5 MiB 입니다.</p>
      <div className="mt-3">
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <span>합계 {formatBytes(u.total)}</span>
          <span className="muted">약 5 MiB 의 {pctLabel}</span>
        </div>
        <div
          role="meter"
          aria-label="브라우저 저장 공간 사용량"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pct * 10) / 10}
          aria-valuetext={`약 5 MiB 중 ${formatBytes(u.total)}, ${pctLabel}`}
          className="mt-1 h-2 rounded-full border border-[var(--border)] bg-[var(--accent-soft)]"
        >
          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: full ? 'var(--bad)' : 'var(--accent)' }} />
        </div>
        {full ? <p className="mt-1 text-sm text-[var(--bad)]">공간이 거의 찼습니다. 기록을 내보낸 뒤 쓰지 않는 기록을 지워 주세요.</p> : null}
      </div>
      <table className="table-ml mt-3">
        <caption className="sr-only">앱별 브라우저 저장 공간 사용량</caption>
        <thead>
          <tr>
            <th scope="col">앱</th>
            <th scope="col" className="text-right">
              항목
            </th>
            <th scope="col" className="text-right">
              크기
            </th>
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.app} className={r.app === APP ? 'bg-[var(--accent-soft)]' : undefined}>
              <th scope="row" className="border-[var(--border)] font-normal text-[var(--fg)]">
                {r.app}
                {r.app === APP ? (
                  <>
                    {' '}
                    <span className="muted">이 앱</span>
                  </>
                ) : null}
              </th>
              <td className="text-right tabular-nums">{r.keys}</td>
              <td className="text-right tabular-nums">{formatBytes(r.bytes)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" className="border-[var(--border)] text-[var(--fg)]">
              합계
            </th>
            <td className="text-right tabular-nums">{u.keys}</td>
            <td className="text-right tabular-nums">{formatBytes(u.total)}</td>
          </tr>
        </tfoot>
      </table>
      <p className="faint mt-2 text-xs">크기는 글자 하나를 2바이트로 센 어림값입니다. 다른 앱의 기록은 보여 주기만 하고 바꾸지 않습니다.</p>
    </Section>
  );
}

function SyncSection() {
  const state = useCloud();
  const minutes = useSyncExternalStore(subscribeClock, loginMinutes, () => null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const signedIn = state.enabled && minutes !== null;
  const rows: [ReactNode, ReactNode][] = [
    ['상태', STATUS_LABEL[state.status]],
    ['계정', state.enabled ? state.email || state.name || '확인 중' : '로그인하지 않음'],
    ['마지막 동기화', state.lastSyncedAt ? formatTime(state.lastSyncedAt) : '아직 없음'],
    ['로그인 남은 시간', minutes !== null ? `약 ${minutes}분` : state.enabled ? '지남' : '로그인하지 않음'],
  ];
  if (state.error) rows.push(['안내', state.error]);
  const run = async () => {
    setBusy(true);
    setError('');
    try {
      await syncNow();
    } catch (e) {
      setError(e instanceof Error ? e.message : '동기화하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section title="동기화">
      <KV rows={rows} />
      <div className="mt-3 flex flex-wrap gap-2">
        {signedIn ? (
          <button type="button" className="btn btn-sm" disabled={busy} onClick={() => void run()}>
            지금 동기화
          </button>
        ) : null}
        <Link className="btn btn-sm" to="/my/settings">
          로그인 설정
        </Link>
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-[var(--bad)]">
          {error}
        </p>
      ) : null}
      <p className="faint mt-2 text-xs">로그인은 이 탭에서만 유지되고 로그인한 지 1시간이 지나면 구글 버튼을 다시 눌러야 서버에 저장합니다.</p>
    </Section>
  );
}

function ProblemSection() {
  const events = useStatusLog();
  return (
    <Section
      title="최근 문제"
      aside={
        events.length ? (
          <button type="button" className="btn btn-sm" onClick={clearProblems}>
            비우기
          </button>
        ) : null
      }
    >
      <p className="muted text-sm">저장 공간 부족, 동기화 오류, 기록 충돌, 로그인 만료나 거절, 가져오기 실패를 이 기기에만 최근 20개까지 남깁니다.</p>
      {events.length === 0 ? (
        <p className="mt-2 text-sm">기록된 문제가 없습니다.</p>
      ) : (
        <ol className="mt-2 divide-y divide-[var(--border)] border-y border-[var(--border)]">
          {events.map((e, i) => (
            <li key={`${e.at}-${i}`} className="py-2 text-sm">
              <p className="muted text-xs">
                <time dateTime={new Date(e.at).toISOString()}>{formatTime(e.at)}</time> {STATUS_KIND_NAMES[e.kind]}
              </p>
              <p>{e.message}</p>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
