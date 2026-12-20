import { Link } from 'react-router-dom';
import { Note } from '@/components/ui';
import { cloudAvailable, useCloud, type CloudStatus } from '@/store/cloud';
import { useAccount } from '@/store/account';
import { useCloud as usePauly } from '@/sync/pauly';
import { PaulySection } from './PaulySync';

const STATUS_LABEL: Record<CloudStatus, string> = {
  off: '연결 안 됨',
  reconnect: '다시 연결 필요',
  connecting: '연결 중',
  syncing: '동기화 중',
  synced: '동기화됨',
  error: '동기화 오류',
};

function timeText(t: number | null) {
  if (!t) return '없음';
  return new Date(t).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });
}

/** 상단 메뉴 오른쪽 끝의 계정 버튼 */
export function AccountButton() {
  const { enabled, status, connect } = useCloud();
  const accountEmail = useAccount((s) => s.email);
  const pauly = usePauly();
  if (pauly.enabled) return <Link to="/login" className="btn btn-ghost btn-sm">{pauly.status === 'reconnect' ? '다시 연결' : '내 계정'}</Link>;
  if (accountEmail)
    return (
      <Link to="/login" className="btn btn-ghost btn-sm" title="계정">
        {accountEmail.split('@')[0]}
      </Link>
    );
  if (cloudAvailable() && enabled && status === 'reconnect')
    return (
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => void connect()}>
        다시 연결
      </button>
    );
  if (cloudAvailable() && enabled)
    return (
      <Link to="/my/settings" className="btn btn-ghost btn-sm" title="동기화 설정">
        {STATUS_LABEL[status]}
      </Link>
    );
  return (
    <Link to="/login" className="btn btn-sm">
      로그인
    </Link>
  );
}

/** 내 학습, 환경 설정의 동기화 영역 */
export function CloudSection() {
  const pauly = usePauly();
  return <><PaulySection />{!pauly.enabled ? <details><summary>기존 구글 드라이브 연결</summary><LegacyCloudSection /></details> : null}</>;
}
function LegacyCloudSection() {
  const { enabled, email, name, status, error, lastSyncedAt, connect, syncNow, disconnect } = useCloud();

  if (!cloudAvailable())
    return (
      <section className="space-y-3">
        <h2 className="h2">구글 계정 동기화</h2>
        <Note>구글 로그인은 아직 설정되지 않았습니다. 사이트 관리자가 구글 OAuth 클라이언트 ID를 등록하면 켜집니다.</Note>
      </section>
    );

  return (
    <section className="space-y-3">
      <h2 className="h2">구글 계정 동기화</h2>
      <p className="muted text-sm">
        구글 계정으로 로그인하면 학습 기록을 내 구글 드라이브의 앱 전용 숨김 폴더에 저장하고, 기록이 바뀔 때마다 자동으로 맞춥니다. 다른 기기에서 같은 계정으로 로그인하면 기록이 이어집니다.
      </p>
      <table className="text-sm">
        <tbody>
          <tr>
            <td className="faint pr-4">상태</td>
            <td>{STATUS_LABEL[status]}</td>
          </tr>
          {enabled ? (
            <tr>
              <td className="faint pr-4">계정</td>
              <td>{name ? `${name}, ${email}` : email}</td>
            </tr>
          ) : null}
          <tr>
            <td className="faint pr-4">마지막 동기화</td>
            <td>{timeText(lastSyncedAt)}</td>
          </tr>
        </tbody>
      </table>
      {error ? <p className="text-sm text-[var(--bad)]">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        {!enabled ? (
          <button className="btn btn-primary" disabled={status === 'connecting'} onClick={() => void connect()}>
            Google 로그인
          </button>
        ) : (
          <>
            {status === 'reconnect' || status === 'error' ? (
              <button className="btn btn-primary" onClick={() => void connect()}>
                다시 연결
              </button>
            ) : (
              <button className="btn" disabled={status === 'syncing'} onClick={() => void syncNow()}>
                지금 동기화
              </button>
            )}
            <button className="btn" onClick={() => void disconnect()}>
              로그아웃
            </button>
            <Link to="/login#withdraw" className="btn">
              회원 탈퇴
            </Link>
          </>
        )}
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer">무엇을 저장하나</summary>
        <ul className="muted mt-2 list-disc space-y-1 pl-5">
          <li>완료한 레슨, 즐겨찾기, 퀴즈와 청음의 분야별 정답 수, 오답 기록, 저장한 코드 진행을 저장합니다.</li>
          <li>화면 테마, 음량 같은 환경 설정은 기기마다 다를 수 있어 저장하지 않습니다.</li>
          <li>기록은 내 구글 드라이브에만 있습니다. 이 사이트에는 서버가 없어 운영자가 기록을 볼 수 없습니다.</li>
          <li>구글이 준 접근 토큰은 이 탭에만 보관하며 탭을 닫으면 지워집니다. 토큰은 보통 한 시간 뒤 만료되고, 그때는 다시 연결 버튼을 한 번 누르면 됩니다.</li>
          <li>두 기기에서 동시에 기록이 바뀌면 둘을 합칩니다. 이때 한 기기에서 지운 항목이 다시 나타날 수 있습니다.</li>
        </ul>
      </details>
    </section>
  );
}
