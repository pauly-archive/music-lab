import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Note, PageHeader, Section, Segmented } from '@/components/ui';
import { checkEmail, checkPassword, PASSWORD_MIN } from '@/auth/policy';
import { accountAvailable, useAccount } from '@/store/account';
import { cloudAvailable, useCloud } from '@/store/cloud';
import { WithdrawSection } from './Withdraw';
import { PaulySection } from './PaulySync';
import { useCloud as usePauly } from '@/sync/pauly';

type Mode = 'login' | 'signup';

export default function LoginPage() {
  const [params, setParams] = useSearchParams();
  const verifyToken = params.get('verify');
  const pauly = usePauly();
  return (
    <div className="max-w-xl">
      <PageHeader title="로그인" desc="로그인하면 학습 기록을 다른 기기에서도 이어서 볼 수 있습니다. 로그인하지 않아도 모든 기능을 쓸 수 있습니다." />
      {verifyToken ? <VerifyBox token={verifyToken} onDone={() => setParams({}, { replace: true })} /> : null}
      <PaulySection />
      {!pauly.enabled ? <><details className="mt-4"><summary>기존 구글 드라이브 연결</summary><GoogleBox /></details><EmailBox /><WithdrawSection /></> : null}
    </div>
  );
}

function GoogleBox() {
  const { enabled, email, status, error, connect } = useCloud();
  if (!cloudAvailable()) return null;
  return (
    <Section title="구글 계정">
      {enabled ? (
        <p className="text-sm">
          {email} 계정으로 연결되어 있습니다.{' '}
          <Link to="/my/settings" className="link">
            동기화 설정
          </Link>
        </p>
      ) : (
        <>
          <button type="button" className="btn btn-primary" disabled={status === 'connecting'} onClick={() => void connect()}>
            {status === 'connecting' ? '연결 중' : '구글로 로그인'}
          </button>
          <p className="faint mt-2 text-xs">학습 기록은 내 구글 드라이브의 앱 전용 숨김 폴더에 저장되며, 이 사이트 운영자는 볼 수 없습니다.</p>
        </>
      )}
      {error ? <p className="mt-2 text-sm text-[var(--bad)]">{error}</p> : null}
    </Section>
  );
}

function VerifyBox({ token, onDone }: { token: string; onDone: () => void }) {
  const verify = useAccount((s) => s.verify);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const started = useRef(false);
  useEffect(() => {
    if (started.current || !accountAvailable()) return;
    started.current = true;
    verify(token)
      .then((text) => setMsg({ ok: true, text }))
      .catch((e: unknown) => setMsg({ ok: false, text: e instanceof Error ? e.message : '확인하지 못했습니다.' }))
      .finally(onDone);
  }, [token, verify, onDone]);
  if (!accountAvailable()) return <Note tone="warn">계정 서버가 아직 연결되지 않아 가입 확인을 할 수 없습니다.</Note>;
  return msg ? <Note tone={msg.ok ? 'info' : 'warn'}>{msg.text}</Note> : <p className="muted text-sm">가입 확인 중입니다.</p>;
}

function EmailBox() {
  const { email: signedIn, status, error: syncError, signup, login, logout, syncNow, lastSyncedAt } = useAccount();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const available = accountAvailable();

  if (signedIn)
    return (
      <Section title="이메일 계정">
        <p className="text-sm">{signedIn} 계정으로 로그인되어 있습니다.</p>
        <p className="faint mt-1 text-xs">
          {status === 'syncing' ? '동기화 중입니다.' : lastSyncedAt ? `마지막 동기화 ${new Date(lastSyncedAt).toLocaleString('ko-KR')}` : '아직 동기화하지 않았습니다.'}
        </p>
        {syncError ? <p className="mt-1 text-sm text-[var(--bad)]">{syncError}</p> : null}
        <div className="mt-3 flex gap-2">
          <button type="button" className="btn btn-sm" onClick={() => void syncNow()}>
            지금 동기화
          </button>
          <button type="button" className="btn btn-sm" onClick={() => void logout()}>
            로그아웃
          </button>
        </div>
      </Section>
    );

  const emailCheck = email ? checkEmail(email) : null;
  const pwCheck = mode === 'signup' && password ? checkPassword(password, emailCheck?.ok ? emailCheck.email : '') : null;
  const mismatch = mode === 'signup' && password2.length > 0 && password !== password2;
  const ready =
    available &&
    !busy &&
    emailCheck?.ok === true &&
    (mode === 'login' ? password.length > 0 : pwCheck?.ok === true && password === password2);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || !emailCheck?.ok) return;
    setBusy(true);
    setResult(null);
    try {
      if (mode === 'signup') {
        setResult({ ok: true, text: await signup(emailCheck.email, password) });
        setPassword('');
        setPassword2('');
      } else await login(emailCheck.email, password);
    } catch (err) {
      setResult({ ok: false, text: err instanceof Error ? err.message : '요청을 처리하지 못했습니다.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title="이메일 계정">
      <div className="mb-3">
        <Segmented
          label="이메일 계정"
          value={mode}
          onChange={(m) => {
            setMode(m);
            setResult(null);
          }}
          options={[
            { value: 'login', label: '로그인' },
            { value: 'signup', label: '회원가입' },
          ]}
        />
      </div>
      {!available ? (
        <div className="mb-3">
          <Note tone="warn">이메일 계정 서버는 아직 연결되지 않았습니다. 지금은 입력 규칙만 확인할 수 있고, 로그인은 구글 계정으로 해 주세요.</Note>
        </div>
      ) : null}
      <form onSubmit={(e) => void submit(e)} className="space-y-3" noValidate>
        <label className="block">
          <span className="label">이메일</span>
          <input
            type="email"
            className="input w-full"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={emailCheck ? !emailCheck.ok : undefined}
          />
          {emailCheck && !emailCheck.ok ? <span className="mt-1 block text-xs text-[var(--bad)]">{emailCheck.reason}</span> : null}
          {mode === 'signup' && !email ? (
            <span className="faint mt-1 block text-xs">스팸 가입을 막기 위해 Gmail, 네이버, 카카오, 다음, 네이트, iCloud, Outlook, Yahoo, Proton 메일만 받습니다.</span>
          ) : null}
        </label>
        <label className="block">
          <span className="label">비밀번호</span>
          <input
            type="password"
            className="input w-full"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {pwCheck && !pwCheck.ok ? <span className="mt-1 block text-xs text-[var(--bad)]">{pwCheck.reason}</span> : null}
          {mode === 'signup' && !password ? (
            <span className="faint mt-1 block text-xs">{PASSWORD_MIN}자 이상으로 정해 주세요. 기억하기 쉬운 긴 문장이 짧고 복잡한 비밀번호보다 안전합니다.</span>
          ) : null}
        </label>
        {mode === 'signup' ? (
          <label className="block">
            <span className="label">비밀번호 확인</span>
            <input type="password" className="input w-full" autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} />
            {mismatch ? <span className="mt-1 block text-xs text-[var(--bad)]">비밀번호가 서로 다릅니다.</span> : null}
          </label>
        ) : null}
        <button type="submit" className="btn btn-primary" disabled={!ready}>
          {busy ? '처리 중' : mode === 'signup' ? '가입하기' : '로그인'}
        </button>
        {result ? <p className={result.ok ? 'text-sm' : 'text-sm text-[var(--bad)]'}>{result.text}</p> : null}
      </form>
      {mode === 'signup' ? (
        <p className="faint mt-3 text-xs">
          가입하면 메일로 확인 링크를 보냅니다. 링크를 열어야 로그인할 수 있습니다. 비밀번호는 서버에서 scrypt로 해시해 저장하며 원문은 남기지 않습니다.
        </p>
      ) : null}
    </Section>
  );
}
