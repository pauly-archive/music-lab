import { useState, useSyncExternalStore } from 'react';
import { Note, Section, Segmented } from '@/components/ui';
import { Link } from 'react-router-dom';
import { ColumnChart, LineChart, StatTile, type ColumnItem } from '@/components/ui/charts';
import {
  AREA_LABEL,
  areaRates,
  dayBefore,
  dayKey,
  daySummaries,
  formatDuration,
  frequentMistakes,
  lastDays,
  rangeTotal,
  startOfDay,
  streaks,
  type DaySummary,
  type MetronomeSession,
} from '@/engine/practice';
import { usePractice } from '@/store/practice';
import { useProgress } from '@/store/progress';
import { categoryLabel } from './categoryLabel';

type Range = 7 | 30 | 365;
const RANGES: { value: Range; label: string }[] = [
  { value: 7, label: '최근 7일' },
  { value: 30, label: '최근 30일' },
  { value: 365, label: '최근 1년' },
];

// 날짜가 바뀌는 것을 알도록 1분마다 시각을 다시 읽습니다.
function subscribeMinute(l: () => void) {
  const timer = window.setInterval(l, 60_000);
  return () => window.clearInterval(timer);
}
const minuteNow = () => Math.floor(Date.now() / 60_000) * 60_000;

/** 1분보다 작은 눈금은 초로 씁니다 */
const minuteTick = (v: number) => (v > 0 && v < 1 ? `${Math.round(v * 60)}초` : `${+v.toFixed(1)}분`);
const pct = (correct: number, total: number) => (total ? Math.round((correct / total) * 100) : 0);
const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
function dayName(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return `${m}월 ${d}일 ${WEEKDAY[new Date(y, m - 1, d).getDay()]}요일`;
}
const shortDay = (key: string) => {
  const [, m, d] = key.split('-').map(Number);
  return `${m}.${d}`;
};
const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
});

function dayItem(d: DaySummary): ColumnItem {
  const seconds = d.answerSeconds + d.metronomeSeconds;
  return {
    key: d.day,
    label: dayName(d.day),
    short: shortDay(d.day),
    value: seconds / 60,
    detail: `문제 ${d.answers}개${d.metronomeSeconds ? `, 메트로놈 ${formatDuration(d.metronomeSeconds)}` : ''}`,
    cells: [dayName(d.day), formatDuration(seconds), d.answers, d.correct, formatDuration(d.metronomeSeconds)],
  };
}

/** 1년 보기는 달마다 묶습니다 */
function monthItems(days: DaySummary[]): ColumnItem[] {
  const months = new Map<string, DaySummary>();
  for (const d of days) {
    const key = d.day.slice(0, 7);
    const m = months.get(key) ?? {
      day: key,
      answers: 0,
      correct: 0,
      answerSeconds: 0,
      metronomeSeconds: 0,
    };
    m.answers += d.answers;
    m.correct += d.correct;
    m.answerSeconds += d.answerSeconds;
    m.metronomeSeconds += d.metronomeSeconds;
    months.set(key, m);
  }
  return [...months.values()].map((m) => {
    const [y, mo] = m.day.split('-').map(Number);
    const seconds = m.answerSeconds + m.metronomeSeconds;
    const label = `${y}년 ${mo}월`;
    return {
      key: m.day,
      label,
      short: `${mo}월`,
      value: seconds / 60,
      detail: `문제 ${m.answers}개${m.metronomeSeconds ? `, 메트로놈 ${formatDuration(m.metronomeSeconds)}` : ''}`,
      cells: [label, formatDuration(seconds), m.answers, m.correct, formatDuration(m.metronomeSeconds)],
    };
  });
}

export function PracticeStats() {
  const practice = usePractice();
  const mistakes = useProgress((s) => s.mistakes);
  const now = useSyncExternalStore(subscribeMinute, minuteNow, minuteNow);
  const [range, setRange] = useState<Range>(30);
  const week = rangeTotal(practice, now, 7);
  const month = rangeTotal(practice, now, 30);
  const streak = streaks(practice, now);
  const days = daySummaries(practice, lastDays(now, range));
  const items = range === 365 ? monthItems(days) : days.map(dayItem);
  const rates = areaRates(practice, now, range);
  const since = startOfDay(dayBefore(now, range - 1));
  const missed = frequentMistakes(mistakes, since);
  const rangeLabel = RANGES.find((r) => r.value === range)?.label ?? '';
  const empty = !items.some((i) => i.value > 0) && !rates.length;
  return (
    <div className="space-y-8">
      <Note>
        연습 기록은 이 기능을 넣은 뒤에 푼 문제부터 날짜별로 쌓입니다. 그 전에 푼 문제는 날짜가 남아 있지 않아 이 화면에 넣지 못했고, 학습 진도 탭의 분야별 정답
        통계에는 그대로 있습니다. 로그인하면 공통 서버에 함께 저장합니다.
      </Note>
      <section aria-labelledby="practice-summary">
        <h2 id="practice-summary" className="h2">
          요약
        </h2>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          <StatTile label="최근 7일 연습" value={formatDuration(week.seconds)} sub={`문제 ${week.answers}개, ${week.activeDays}일 연습`} />
          <StatTile label="최근 30일 연습" value={formatDuration(month.seconds)} sub={`문제 ${month.answers}개, ${month.activeDays}일 연습`} />
          <StatTile label="연속 연습" value={`${streak.current}일`} sub={`최근 1년 가장 긴 기록 ${streak.longest}일`} />
        </div>
        <p className="faint mt-2 text-xs">
          걸린 시간은 앞 답을 고른 뒤나 화면을 연 뒤부터 다음 답을 고를 때까지이며 한 문제에 2분까지만 셉니다. 연속 연습은 오늘 아직 연습하지 않았으면 어제까지
          셉니다.
        </p>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm">기간</span>
        <Segmented label="통계 기간" value={range} onChange={setRange} options={RANGES} size="sm" />
      </div>

      {empty ? <p className="text-sm">{rangeLabel} 동안 남은 연습 기록이 없습니다.</p> : null}

      <div>
        <Section title={range === 365 ? '월별 연습 시간' : '날짜별 연습 시간'}>
          <ColumnChart
            label={`${rangeLabel} ${range === 365 ? '월별' : '날짜별'} 연습 시간`}
            items={items}
            format={(v) => formatDuration(v * 60)}
            tick={minuteTick}
            columns={[range === 365 ? '달' : '날짜', '연습 시간', '푼 문제', '맞힌 문제', '메트로놈']}
          />
        </Section>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <Section title="영역별 정답률">
            {rates.length === 0 ? (
              <p className="text-sm">{rangeLabel} 동안 푼 문제가 없습니다.</p>
            ) : (
              <table className="table-ml">
                <caption className="sr-only">{rangeLabel} 영역별 정답률</caption>
                <thead>
                  <tr>
                    <th scope="col">영역</th>
                    <th scope="col" className="w-2/5">
                      정답률
                    </th>
                    <th scope="col" className="text-right">
                      맞힌 문제
                    </th>
                    <th scope="col" className="text-right">
                      걸린 시간
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rates.map((r) => (
                    <tr key={r.area}>
                      <th scope="row" className="border-[var(--border)] font-normal text-[var(--fg)]">
                        {AREA_LABEL[r.area]}
                      </th>
                      <td>
                        <div className="flex items-center gap-2">
                          <div aria-hidden className="h-2 min-w-0 flex-1 rounded-full bg-[var(--accent-soft)]">
                            <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${pct(r.correct, r.total)}%` }} />
                          </div>
                          <span className="w-10 text-right tabular-nums">{pct(r.correct, r.total)}%</span>
                        </div>
                      </td>
                      <td className="text-right tabular-nums">
                        {r.correct}/{r.total}
                      </td>
                      <td className="text-right tabular-nums">{formatDuration(r.seconds)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>
        </div>
        <div>
          <Section title="자주 틀린 항목">
            {missed.length === 0 ? (
              <p className="text-sm">{rangeLabel} 동안 틀린 문제가 없습니다.</p>
            ) : (
              <table className="table-ml">
                <caption className="sr-only">{rangeLabel} 자주 틀린 항목</caption>
                <thead>
                  <tr>
                    <th scope="col">분류</th>
                    <th scope="col">정답</th>
                    <th scope="col" className="text-right">
                      틀린 횟수
                    </th>
                    <th scope="col" className="text-right">
                      마지막
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {missed.map((m) => (
                    <tr key={JSON.stringify([m.category, m.answer])}>
                      <td>{categoryLabel(m.category)}</td>
                      <td>{m.answer}</td>
                      <td className="text-right tabular-nums">{m.count}</td>
                      <td className="text-right">{dateFormat.format(m.lastAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="faint mt-2 text-xs">오답 기록에 남은 최근 200개 안에서 분류와 정답이 같은 것을 묶어 셉니다.</p>
          </Section>
        </div>
      </div>

      <MetronomeSection sessions={practice.metronome} days={days} since={since} range={range} rangeLabel={rangeLabel} />
    </div>
  );
}

const sessionTime = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function metronomeOfMonth(days: DaySummary[], month: string) {
  return days.filter((d) => d.day.startsWith(month)).reduce((n, d) => n + d.metronomeSeconds, 0);
}

function MetronomeSection({ sessions, days, since, range, rangeLabel }: { sessions: MetronomeSession[]; days: DaySummary[]; since: number; range: Range; rangeLabel: string }) {
  const inRange = sessions.filter((s) => s.startedAt >= since).sort((a, b) => a.startedAt - b.startedAt);
  const recent = inRange.slice(-10).reverse();
  const unitName = range === 365 ? '월별' : '날짜별';
  const minutes: ColumnItem[] = (range === 365 ? monthItems(days) : days.map(dayItem)).map((item, i) => {
    const sec = range === 365 ? metronomeOfMonth(days, item.key) : days[i].metronomeSeconds;
    return { ...item, value: sec / 60, detail: undefined, cells: [item.cells[0], formatDuration(sec)] };
  });
  const points: ColumnItem[] = inRange.slice(-100).map((s) => ({
    key: s.id,
    label: sessionTime.format(s.startedAt),
    short: shortDay(dayKey(s.startedAt)),
    value: s.bpm,
    detail: `${s.beats}/${s.unit}박자, ${formatDuration(s.seconds)}`,
    cells: [sessionTime.format(s.startedAt), s.bpm, `${s.beats}/${s.unit}`, formatDuration(s.seconds)],
  }));
  return (
    <section aria-labelledby="practice-metronome" className="space-y-6">
      <div>
        <h2 id="practice-metronome" className="h2">
          메트로놈 연습
        </h2>
        <p className="muted mt-1 text-sm">
          <Link className="link" to="/lab/metronome">
            메트로놈
          </Link>
          을 켰다가 정지할 때마다 한 번의 연습으로 남깁니다. 10초보다 짧은 연습은 남기지 않습니다.
        </p>
      </div>
      {inRange.length === 0 ? (
        <p className="text-sm">{rangeLabel} 동안 남은 메트로놈 연습이 없습니다.</p>
      ) : (
        <>
          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-medium">{unitName} 메트로놈 시간</h3>
              <div className="mt-2">
                <ColumnChart
                  label={`${rangeLabel} ${unitName} 메트로놈 시간`}
                  items={minutes}
                  format={(v) => formatDuration(v * 60)}
                  tick={minuteTick}
                  columns={[range === 365 ? '달' : '날짜', '메트로놈']}
                />
              </div>
            </div>
            <div>
              <h3 className="text-sm font-medium">BPM 변화</h3>
              <div className="mt-2">
                <LineChart
                  label={`${rangeLabel} 메트로놈 연습마다 BPM`}
                  points={points}
                  format={(v) => `${v} BPM`}
                  tick={(v) => `${v}`}
                  columns={['시작', 'BPM', '박자', '시간']}
                />
              </div>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-medium">최근 기록</h3>
            <table className="table-ml mt-2">
              <caption className="sr-only">최근 메트로놈 연습 10개</caption>
              <thead>
                <tr>
                  <th scope="col">시작</th>
                  <th scope="col" className="text-right">
                    BPM
                  </th>
                  <th scope="col" className="text-right">
                    박자
                  </th>
                  <th scope="col" className="text-right">
                    시간
                  </th>
                </tr>
              </thead>
              <tbody>
                {recent.map((s) => (
                  <tr key={s.id}>
                    <td>{sessionTime.format(s.startedAt)}</td>
                    <td className="text-right tabular-nums">{s.bpm}</td>
                    <td className="text-right tabular-nums">
                      {s.beats}/{s.unit}
                    </td>
                    <td className="text-right tabular-nums">{formatDuration(s.seconds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
