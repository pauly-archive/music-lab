import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { NAV, type NavGroup } from './nav';
import { audio } from '@/engine/audio/engine';
import { useSettings, type Theme } from '@/store/settings';
import { cn } from '@/components/ui';
import { startAutoSync } from '@/store/cloud';
import { startAccountSync } from '@/store/account';
import { startAutoSync as startPaulySync } from '@/sync/pauly';
import { useRecordRevision } from '@/store/recordScope';
import { AccountButton } from '@/features/my/CloudSync';
import { markPracticeStart } from '@/store/practice';

function useApplyTheme() {
  const theme = useSettings((s) => s.theme);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}

function useAudioSettings() {
  const volume = useSettings((s) => s.volume);
  const muted = useSettings((s) => s.muted);
  const guitarTone = useSettings((s) => s.guitarTone);
  const bassTone = useSettings((s) => s.bassTone);
  useEffect(() => {
    audio.setVolume(volume);
    audio.setMuted(muted);
  }, [volume, muted]);
  useEffect(() => {
    audio.setGuitarTone(guitarTone);
    audio.setBassTone(bassTone);
  }, [guitarTone, bassTone]);
}

function isGroupActive(g: NavGroup, path: string) {
  return g.items.some((i) => path === i.path || path.startsWith(i.path + '/'));
}

function DesktopNav() {
  const { pathname } = useLocation();
  // 열린 메뉴는 그 메뉴를 연 경로에서만 유지된다. 페이지가 바뀌면 자동으로 닫힌다.
  const [openState, setOpenState] = useState<{ id: string; path: string } | null>(null);
  const open = openState && openState.path === pathname ? openState.id : null;
  const setOpen = (id: string | null) => setOpenState(id ? { id, path: pathname } : null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpenState(null);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpenState(null);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, []);
  return (
    <nav ref={ref} aria-label="주 메뉴" className="hidden items-center gap-0.5 lg:flex">
      {NAV.map((g) => (
        <div key={g.id} className="relative">
          <button
            type="button"
            aria-expanded={open === g.id}
            aria-haspopup="true"
            onClick={() => setOpen(open === g.id ? null : g.id)}
            className={cn(
              'rounded px-2.5 py-1.5 text-sm hover:bg-[var(--bg-subtle)]',
              isGroupActive(g, pathname) ? 'font-medium text-[var(--fg)]' : 'text-[var(--fg-muted)]',
            )}
          >
            {g.label}
          </button>
          {open === g.id ? (
            <div className="absolute top-full left-0 z-40 mt-1 min-w-48 rounded-md border border-[var(--border)] bg-[var(--bg)] py-1">
              {g.items.map((i) => (
                <NavLink
                  key={i.path}
                  to={i.path}
                  end
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-between gap-4 px-3 py-1.5 text-sm hover:bg-[var(--bg-subtle)]',
                      isActive && 'text-[var(--accent)]',
                      i.status === 'planned' && 'text-[var(--fg-faint)]',
                    )
                  }
                >
                  <span>{i.label}</span>
                  {i.status === 'planned' ? <span className="text-xs">예정</span> : null}
                </NavLink>
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </nav>
  );
}

function MobileNav({ onClose }: { onClose: () => void }) {
  return (
    <div className="border-t border-[var(--border)] lg:hidden">
      <nav aria-label="주 메뉴" className="container-ml grid grid-cols-2 gap-x-4 gap-y-4 py-4 sm:grid-cols-3">
        {NAV.map((g) => (
          <div key={g.id}>
            <p className="faint mb-1 text-xs font-medium">{g.label}</p>
            <ul>
              {g.items.map((i) => (
                <li key={i.path}>
                  <NavLink
                    to={i.path}
                    end
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn('block py-1 text-sm', isActive && 'text-[var(--accent)]', i.status === 'planned' && 'faint')
                    }
                  >
                    {i.label}
                    {i.status === 'planned' ? ' (예정)' : ''}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}

const THEME_NEXT: Record<Theme, Theme> = { system: 'light', light: 'dark', dark: 'system' };
const THEME_LABEL: Record<Theme, string> = { system: '시스템', light: '라이트', dark: '다크' };

function HeaderControls() {
  const { theme, muted, set } = useSettings();
  return (
    <div className="flex items-center gap-1">
      <Link to="/library/dictionary" className="btn btn-ghost btn-sm" aria-label="사전 검색">
        검색
      </Link>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        aria-pressed={muted}
        onClick={() => {
          set('muted', !muted);
          if (!muted) audio.stopAll();
        }}
      >
        {muted ? '소리 꺼짐' : '소리 켜짐'}
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        title="화면 테마 바꾸기"
        onClick={() => set('theme', THEME_NEXT[theme])}
      >
        {THEME_LABEL[theme]}
      </button>
    </div>
  );
}

export function Layout() {
  const recordRevision = useRecordRevision();
  useApplyTheme();
  useAudioSettings();
  const { pathname } = useLocation();
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menu = menuPath === pathname;
  const setMenu = (v: boolean) => setMenuPath(v ? pathname : null);
  const menuButton = useRef<HTMLButtonElement>(null);

  // 휴대폰 메뉴가 열려 있으면 Esc 로 닫고 메뉴 버튼으로 초점을 돌려준다.
  useEffect(() => {
    if (!menu) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuPath(null);
      menuButton.current?.focus();
    };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [menu]);

  // 페이지를 옮기면 남은 소리를 멈추고 맨 위로 이동한다. 연습 기록의 걸린 시간도 이 화면부터 다시 센다.
  useEffect(() => {
    audio.stopAll();
    window.scrollTo(0, 0);
    markPracticeStart();
  }, [pathname]);

  useEffect(() => startAutoSync(), []);
  useEffect(() => startAccountSync(), []);
  useEffect(() => startPaulySync(), []);

  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && audio.stopAll();
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">
        본문으로 건너뛰기
      </a>
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--canvas)]">
        <div className="container-ml flex h-13 items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link to="/" className="font-semibold tracking-tight whitespace-nowrap">
              Music Lab
            </Link>
            <DesktopNav />
          </div>
          <div className="flex items-center gap-1">
            <div className="hidden sm:block">
              <HeaderControls />
            </div>
            <button
              type="button"
              ref={menuButton}
              className="btn btn-sm lg:hidden"
              aria-expanded={menu}
              aria-controls="mobile-menu"
              onClick={() => setMenu(!menu)}
            >
              {menu ? '닫기' : '메뉴'}
            </button>
            <AccountButton />
          </div>
        </div>
        {menu ? (
          <div id="mobile-menu">
            <div className="container-ml pb-2 sm:hidden">
              <HeaderControls />
            </div>
            <MobileNav onClose={() => setMenu(false)} />
          </div>
        ) : null}
      </header>
      <main id="main" className="container-ml flex-1 py-6 sm:py-8">
        <Suspense fallback={<p className="faint text-sm">불러오는 중</p>}>
          <Outlet key={recordRevision} />
        </Suspense>
      </main>
      <footer className="border-t border-[var(--border)]">
        <div className="container-ml faint flex flex-wrap justify-between gap-2 py-4 text-xs">
          <span>Music Lab의 학습 기록은 이 브라우저에 저장되며, 구글 로그인으로 공통 서버에 동기화하거나 기존 드라이브 연결을 계속 사용할 수 있습니다. 피아노는 퍼블릭 도메인 그랜드 피아노 녹음 샘플입니다. 기타와 베이스는{' '}
            <a className="link" href="https://github.com/gleitz/midi-js-soundfonts" target="_blank" rel="noreferrer noopener">
              FluidR3_GM 사운드폰트
            </a>
            (
            <a className="link" href="https://creativecommons.org/licenses/by/3.0/us/" target="_blank" rel="noreferrer noopener">
              CC BY 3.0
            </a>
            ) 샘플입니다. 드럼은{' '}
            <a className="link" href="https://smpldsnds.github.io/drum-machines/" target="_blank" rel="noreferrer noopener">
              LinnDrum 드럼 머신의 퍼블릭 도메인 샘플
            </a>
            이고, 메트로놈은 브라우저에서 만든 합성음입니다.
            <span className="mt-1 block">
              틀린 코드, 잘못된 설명, 동작 오류 같은 오류 제보는 언제든 환영합니다.{' '}
              <a className="link" href="https://github.com/pauly-archive/music-lab/issues" target="_blank" rel="noreferrer noopener">
                GitHub 이슈
              </a>
              에 남겨 주세요.
            </span>
          </span>
          <span className="flex flex-wrap gap-3">
            <Link className="link" to="/my/storage">
              저장 상태
            </Link>
            <a className="link" href={`${import.meta.env.BASE_URL}privacy.html`}>
              개인정보처리방침
            </a>
            <a className="link" href={`${import.meta.env.BASE_URL}terms.html`}>
              이용 안내
            </a>
            <a className="link" href="https://github.com/pauly-archive/music-lab" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}
