import { useState, type FormEvent } from 'react';
import { Section } from '@/components/ui';
import { useAccount } from '@/store/account';
import { cloudAvailable, useCloud } from '@/store/cloud';

/** 로그인 화면 아래의 회원 탈퇴. 구글 연결과 이메일 계정을 따로 탈퇴한다. */
export function WithdrawSection() {
  const googleOn = useCloud((s) => s.enabled) && cloudAvailable();
  const accountEmail = useAccount((s) => s.email);
  if (!googleOn && !accountEmail) return null;
  return (
    <Section title="회원 탈퇴">
      <div id="withdraw" className="space-y-6">
        <p className="muted text-sm">탈퇴하면 이 사이트가 보관하던 학습 기록을 지우고 로그인 연결을 끊습니다. 지운 기록은 되살릴 수 없습니다.</p>
        {googleOn ? <GoogleWithdraw /> : null}
        {accountEmail ? <EmailWithdraw email={accountEmail} /> : null}
      </div>
    </Section>
  );
}

function ClearLocal({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      이 브라우저의 학습 기록도 지우기
    </label>
  );
}

function GoogleWithdraw() {
  const { email, withdraw } = useCloud();
  const [clearLocal, setClearLocal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async () => {
    if (!window.confirm(`${email} 구글 연결을 탈퇴할까요? 구글 드라이브에 저장된 Music Lab 기록을 지우고 접근 권한을 해제합니다.`)) return;
    setBusy(true);
    setError('');
    try {
      await withdraw({ clearLocal });
    } catch (e) {
      setError(e instanceof Error ? e.message : '탈퇴하지 못했습니다. 잠시 뒤 다시 해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <h3 className="font-semibold">구글 계정</h3>
      <p className="faint text-xs">구글 계정 자체는 지워지지 않습니다. 드라이브의 Music Lab 숨김 파일을 지우고 이 앱의 접근 권한을 해제합니다.</p>
      <ClearLocal checked={clearLocal} onChange={setClearLocal} />
      <button type="button" className="btn" disabled={busy} onClick={() => void run()}>
        {busy ? '처리 중' : '구글 연결 탈퇴'}
      </button>
      {error ? <p className="text-sm text-[var(--bad)]">{error}</p> : null}
    </div>
  );
}

function EmailWithdraw({ email }: { email: string }) {
  const deleteAccount = useAccount((s) => s.deleteAccount);
  const [password, setPassword] = useState('');
  const [clearLocal, setClearLocal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password || busy) return;
    if (!window.confirm(`${email} 계정을 탈퇴할까요? 계정과 서버의 학습 기록을 모두 지웁니다.`)) return;
    setBusy(true);
    setError('');
    try {
      await deleteAccount(password, { clearLocal });
    } catch (err) {
      setError(err instanceof Error ? err.message : '탈퇴하지 못했습니다. 잠시 뒤 다시 해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="space-y-2" onSubmit={(e) => void submit(e)}>
      <h3 className="font-semibold">이메일 계정</h3>
      <p className="faint text-xs">본인 확인을 위해 비밀번호를 한 번 더 입력해 주세요. 계정, 로그인 기록, 서버의 학습 기록이 모두 지워집니다.</p>
      <label className="block">
        <span className="label">비밀번호</span>
        <input type="password" className="input w-full" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      <ClearLocal checked={clearLocal} onChange={setClearLocal} />
      <button type="submit" className="btn" disabled={busy || !password}>
        {busy ? '처리 중' : '이메일 계정 탈퇴'}
      </button>
      {error ? <p className="text-sm text-[var(--bad)]">{error}</p> : null}
    </form>
  );
}
