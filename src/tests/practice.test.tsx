// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  addAnswer,
  addSession,
  areaOf,
  areaRates,
  dayBefore,
  dayKey,
  EMPTY_PRACTICE,
  formatDuration,
  frequentMistakes,
  mergePractice,
  parsePractice,
  prune,
  rangeTotal,
  streaks,
  type PracticeData,
} from '@/engine/practice';
import { MemoryRouter } from 'react-router-dom';
import { lineRange, niceMax } from '@/components/ui/charts';
import { createSessionTracker } from '@/features/rhythm/metronomeSession';
import { PracticeStats } from '@/features/my/PracticeStats';
import { exportFile, readBackup } from '@/store/backup';
import { markPracticeStart, usePractice } from '@/store/practice';
import { useProgress } from '@/store/progress';
import { cleanRecord, records, validateRecords } from '@/store/recordScope';
import { keepPractice } from '@/sync/pauly';

const NOW = new Date(2026, 11, 25, 15, 0).getTime();
const DAY = 86_400_000;
const at = (daysAgo: number, hour = 12) => {
  const d = new Date(NOW);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - daysAgo, hour).getTime();
};
const answers = (data: PracticeData, daysAgo: number, category: string, right: number, wrong: number, seconds = 10) => {
  let d = data;
  for (let i = 0; i < right + wrong; i++) d = addAnswer(d, category, i < right, seconds, at(daysAgo));
  return d;
};

beforeEach(() => {
  localStorage.clear();
  usePractice.getState().reset();
  useProgress.getState().resetAll();
});
afterEach(cleanup);

describe('연습 기록 자료', () => {
  it('문제 분류를 영역으로 나눕니다', () => {
    expect(areaOf('ear:interval:basic')).toBe('ear');
    expect(areaOf('quiz:chord-name')).toBe('quiz');
    expect(areaOf('rhythm')).toBe('rhythm');
    expect(areaOf('rhythm-swing')).toBe('rhythm');
    expect(areaOf('reading:treble:staff')).toBe('reading');
    expect(areaOf('lesson:l1-note-names')).toBe('lesson');
    expect(areaOf('song:some-song')).toBe('song');
    expect(areaOf('something')).toBe('other');
  });

  it('하루 단위로 맞힌 수와 푼 수와 걸린 초를 더하고 한 문제에 2분까지만 셉니다', () => {
    let d = addAnswer(EMPTY_PRACTICE, 'ear:interval:basic', true, 30, NOW);
    d = addAnswer(d, 'ear:chord:triads', false, 999, NOW);
    expect(d.days[dayKey(NOW)]).toEqual({ ear: { correct: 1, total: 2, seconds: 150 } });
    expect(dayKey(NOW)).toBe('2026-12-25');
  });

  it('최근 365일만 두고 메트로놈은 10초 미만을 버립니다', () => {
    const old = { days: { [dayBefore(NOW, 365)]: { ear: { correct: 1, total: 1, seconds: 1 } }, [dayBefore(NOW, 364)]: { ear: { correct: 1, total: 1, seconds: 1 } } }, metronome: [] };
    expect(Object.keys(prune(old, NOW).days)).toEqual([dayBefore(NOW, 364)]);
    const session = { startedAt: NOW - 60_000, bpm: 100, beats: 4, unit: 4 };
    expect(addSession(EMPTY_PRACTICE, { ...session, seconds: 9 }, NOW).metronome).toHaveLength(0);
    expect(addSession(EMPTY_PRACTICE, { ...session, seconds: 10 }, NOW).metronome).toHaveLength(1);
    expect(addSession(EMPTY_PRACTICE, { ...session, startedAt: at(400), seconds: 60 }, NOW).metronome).toHaveLength(0);
  });

  it('값을 검사해 틀린 항목과 __proto__ 를 버리고 수를 셉니다', () => {
    const raw = JSON.parse(
      '{"days":{"__proto__":{"ear":{"correct":1,"total":1,"seconds":1}},"2026-12-25":{"ear":{"correct":2,"total":1,"seconds":1},"quiz":{"correct":1,"total":2,"seconds":5},"x":{"correct":0,"total":0,"seconds":0}},"2026-13-01":{}},"metronome":[{"id":"a","startedAt":1,"seconds":30,"bpm":120,"beats":4,"unit":4},{"id":"a","startedAt":1,"seconds":30,"bpm":120,"beats":4,"unit":4},{"id":"b","startedAt":1,"seconds":5,"bpm":120,"beats":4,"unit":4}]}',
    ) as unknown;
    const parsed = parsePractice(raw);
    expect(parsed?.data.days).toEqual({ '2026-12-25': { quiz: { correct: 1, total: 2, seconds: 5 } } });
    expect(parsed?.data.metronome.map((s) => s.id)).toEqual(['a']);
    expect(parsed?.dropped).toBe(6);
    expect(({} as Record<string, unknown>).ear).toBeUndefined();
    expect(parsePractice({ days: [] })).toBeNull();
  });

  it('두 기기 기록을 합칠 때 같은 날짜와 영역은 푼 수가 많은 쪽을 쓰고 메트로놈은 id 로 합칩니다', () => {
    const a = answers(answers(EMPTY_PRACTICE, 0, 'ear:x', 3, 0), 1, 'quiz:x', 1, 0);
    const b = answers(EMPTY_PRACTICE, 0, 'ear:x', 1, 4);
    const s = (id: string) => ({ id, startedAt: at(0), seconds: 30, bpm: 90, beats: 4, unit: 4 });
    const m = mergePractice({ ...a, metronome: [s('1'), s('2')] }, { ...b, metronome: [s('2'), s('3')] }, NOW);
    expect(m.days[dayKey(at(0))].ear).toEqual({ correct: 1, total: 5, seconds: 50 });
    expect(m.days[dayKey(at(1))].quiz?.total).toBe(1);
    expect(m.metronome.map((x) => x.id).sort()).toEqual(['1', '2', '3']);
  });

  it('연속 연습 일수는 오늘 아직 연습하지 않았으면 어제까지 셉니다', () => {
    let d = EMPTY_PRACTICE;
    for (const ago of [1, 2, 3, 5, 6, 7, 8]) d = answers(d, ago, 'quiz:x', 1, 0);
    expect(streaks(d, NOW)).toEqual({ current: 3, longest: 4 });
    expect(streaks(answers(d, 0, 'quiz:x', 1, 0), NOW).current).toBe(4);
    expect(streaks(EMPTY_PRACTICE, NOW)).toEqual({ current: 0, longest: 0 });
  });

  it('기간 합계와 영역별 정답률과 자주 틀린 항목을 셉니다', () => {
    let d = answers(EMPTY_PRACTICE, 0, 'ear:x', 3, 1, 60);
    d = answers(d, 10, 'quiz:x', 1, 1, 30);
    d = addSession(d, { startedAt: at(2), seconds: 120, bpm: 100, beats: 4, unit: 4 }, NOW);
    expect(rangeTotal(d, NOW, 7)).toEqual({ answers: 4, correct: 3, seconds: 360, activeDays: 2 });
    expect(rangeTotal(d, NOW, 30).answers).toBe(6);
    expect(areaRates(d, NOW, 30).map((r) => [r.area, r.correct, r.total])).toEqual([['ear', 3, 4], ['quiz', 1, 2]]);
    const mistakes = [
      { category: 'ear:interval:basic', answer: '완전5도', at: NOW - DAY },
      { category: 'ear:interval:basic', answer: '완전5도', at: NOW - 2 * DAY },
      { category: 'quiz:interval', answer: '장3도', at: NOW - DAY },
      { category: 'quiz:interval', answer: '장3도', at: NOW - 40 * DAY },
    ];
    expect(frequentMistakes(mistakes, NOW - 30 * DAY).map((m) => [m.answer, m.count])).toEqual([['완전5도', 2], ['장3도', 1]]);
    expect(formatDuration(30)).toBe('30초');
    expect(formatDuration(3900)).toBe('1시간 5분');
    expect(niceMax(7)).toBe(10);
    expect(niceMax(0)).toBe(1);
    expect(lineRange([100, 120])).toEqual([90, 130]);
  });
});

describe('연습 기록 저장과 동기화', () => {
  it('문제를 풀면 계정 공간의 practice 키에 날짜별로 남고 동기화와 백업 대상이 됩니다', () => {
    useProgress.getState().recordAnswer('ear:interval:basic', true);
    const saved = JSON.parse(localStorage.getItem('music-lab:practice') ?? 'null') as { version: number; state: PracticeData };
    expect(saved.version).toBe(1);
    expect(saved.state.days[dayKey(Date.now())].ear?.total).toBe(1);
    expect(() => validateRecords(records())).not.toThrow();
    expect(records().practice).toEqual(saved);
    expect(cleanRecord('practice', saved)).toEqual({ value: saved, dropped: 0 });
    const read = readBackup(exportFile().text);
    expect(read.ok && read.data.practice).toEqual(saved);
    expect(() => validateRecords({ practice: { version: 1, state: { days: 1 } } })).toThrow('연습 기록 형식이 맞지 않습니다.');
  });

  it('걸린 시간은 화면을 연 때나 앞 답부터 재고 2분까지만 셉니다', () => {
    markPracticeStart(NOW);
    usePractice.getState().recordAnswer('quiz:x', true, NOW + 30_000);
    usePractice.getState().recordAnswer('quiz:x', true, NOW + 30_000 + 600_000);
    expect(usePractice.getState().days[dayKey(NOW)].quiz).toEqual({ correct: 2, total: 2, seconds: 150 });
  });

  it('예전 화면이 올려 practice 키가 없는 서버 기록을 내려받아도 이 기기 연습 기록을 지우지 않습니다', () => {
    const practice = { version: 1, state: answers(EMPTY_PRACTICE, 0, 'ear:x', 1, 0) };
    expect(keepPractice({ practice }, { progress: 1 })).toEqual({ progress: 1, practice });
    const remote = { progress: 1, practice: { version: 1, state: EMPTY_PRACTICE } };
    expect(keepPractice({ practice }, remote)).toBe(remote);
    expect(keepPractice({}, { progress: 1 })).toEqual({ progress: 1 });
  });
});

describe('연습 기록 화면', () => {
  it('요약과 차트와 표로 보기를 그리고 화살표 키로 막대 값을 읽어 줍니다', () => {
    const now = Date.now();
    let d = EMPTY_PRACTICE;
    for (let i = 0; i < 5; i++) d = addAnswer(d, 'ear:interval:basic', i < 4, 60, now - i * 1000);
    usePractice.setState(d);
    render(
      <MemoryRouter>
        <PracticeStats />
      </MemoryRouter>,
    );
    expect(screen.getByText('최근 7일 연습')).toBeTruthy();
    expect(screen.getAllByText('문제 5개, 1일 연습')).toHaveLength(2);
    expect(screen.getByText('1일')).toBeTruthy();
    const chart = screen.getByRole('group', { name: /최근 30일 날짜별 연습 시간/ });
    fireEvent.keyDown(chart, { key: 'End' });
    expect(document.querySelector('[aria-live="polite"]')?.textContent).toMatch(/요일 5분, 문제 5개$/);
    expect(screen.getAllByRole('row').length).toBeGreaterThan(30);
    expect(screen.getByRole('rowheader', { name: '청음' })).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: '최근 1년' }));
    expect(screen.getByRole('group', { name: /최근 1년 월별 연습 시간/ })).toBeTruthy();
  });
});

describe('메트로놈 연습 기록', () => {
  it('시작부터 정지까지를 한 번으로 재고 가장 오래 쓴 템포와 박자를 남깁니다', () => {
    const saved: unknown[] = [];
    const t = createSessionTracker((s) => saved.push(s));
    t.stop(NOW);
    expect(saved).toEqual([]);
    t.start({ bpm: 100, beats: 4, unit: 4 }, NOW);
    t.change({ bpm: 120, beats: 3, unit: 4 }, NOW + 20_000);
    t.stop(NOW + 60_000);
    expect(saved).toEqual([{ startedAt: NOW, seconds: 60, bpm: 120, beats: 3, unit: 4 }]);
    t.start({ bpm: 90, beats: 4, unit: 4 }, NOW);
    t.start({ bpm: 90, beats: 4, unit: 4 }, NOW + 15_000);
    expect(saved).toHaveLength(2);
    expect(t.running()).toBe(true);
  });

  it('10초 미만은 버리고 남은 기록은 날짜별 연습 시간에 더합니다', () => {
    usePractice.getState().recordMetronome({ startedAt: NOW, seconds: 9.4, bpm: 100, beats: 4, unit: 4 }, NOW);
    usePractice.getState().recordMetronome({ startedAt: NOW, seconds: 90, bpm: 100, beats: 4, unit: 4 }, NOW);
    const state = usePractice.getState();
    expect(state.metronome).toHaveLength(1);
    expect(rangeTotal(state, NOW, 7)).toMatchObject({ seconds: 90, activeDays: 1, answers: 0 });
  });

  it('연습 기록 화면에 최근 기록과 날짜별 시간과 BPM 변화를 보여 줍니다', () => {
    const now = Date.now();
    let d = EMPTY_PRACTICE;
    for (const [i, bpm] of [100, 110, 120].entries()) d = addSession(d, { startedAt: now - (3 - i) * 60_000, seconds: 120, bpm, beats: 4, unit: 4 }, now, `s${i}`);
    usePractice.setState(d);
    render(
      <MemoryRouter>
        <PracticeStats />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: '메트로놈 연습' })).toBeTruthy();
    const line = screen.getByRole('group', { name: /메트로놈 연습마다 BPM/ });
    fireEvent.keyDown(line, { key: 'End' });
    expect([...document.querySelectorAll('[aria-live="polite"]')].map((e) => e.textContent).join('|')).toMatch(/120 BPM, 4\/4박자, 2분/);
    const recent = screen.getByRole('table', { name: '최근 메트로놈 연습 10개' });
    expect(recent.querySelectorAll('tbody tr')).toHaveLength(3);
    expect(recent.querySelector('tbody tr td:nth-child(2)')?.textContent).toBe('120');
    expect(screen.getByRole('group', { name: /최근 30일 날짜별 메트로놈 시간/ })).toBeTruthy();
  });

  it('메트로놈 기록이 없으면 안내만 보입니다', () => {
    render(
      <MemoryRouter>
        <PracticeStats />
      </MemoryRouter>,
    );
    expect(screen.getByText('최근 30일 동안 남은 메트로놈 연습이 없습니다.')).toBeTruthy();
  });
});
