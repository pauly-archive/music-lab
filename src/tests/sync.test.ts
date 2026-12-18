import { describe, expect, it } from 'vitest';
import { EMPTY_PROGRESS, makeSyncDoc, mergeProgress, parseSyncDoc, planSync, sameProgress, SYNC_FILE_NAME } from '@/sync/merge';
import { AuthError, findSyncFile, readFile, writeFile, getUserInfo } from '@/sync/googleDrive';
import type { ProgressData } from '@/store/progress';

const A: ProgressData = {
  completed: { 'l1-note-names': 100, 'l2-intervals': 300 },
  favorites: [{ kind: 'chord', id: 'maj7', label: 'Cmaj7', path: '/explore/chords?c=Cmaj7', addedAt: 50 }],
  stats: { interval: { correct: 3, total: 5 }, chord: { correct: 1, total: 1 } },
  mistakes: [{ id: 'm1', category: 'interval', question: 'q1', answer: 'a', given: 'b', at: 10 }],
  progressions: [{ id: 'p1', name: '첫 진행', savedAt: 100, data: { chords: ['C'] } }],
};
const B: ProgressData = {
  completed: { 'l1-note-names': 50, 'l3-major-scale': 400 },
  favorites: [
    { kind: 'chord', id: 'maj7', label: 'Cmaj7', path: '/explore/chords?c=Cmaj7', addedAt: 70 },
    { kind: 'term', id: 'avoid-note', label: 'Avoid Note', path: '/library/dictionary/avoid-note', addedAt: 80 },
  ],
  stats: { interval: { correct: 6, total: 9 }, 'song:ipchun': { correct: 2, total: 3 } },
  mistakes: [
    { id: 'm1', category: 'interval', question: 'q1', answer: 'a', given: 'b', at: 10 },
    { id: 'm2', category: 'chord', question: 'q2', answer: 'c', given: 'd', at: 20 },
  ],
  progressions: [{ id: 'p1', name: '고친 진행', savedAt: 200, data: { chords: ['C', 'G'] } }],
};

describe('기록 병합', () => {
  it('완료 레슨은 합집합이고 더 이른 시각을 남긴다', () => {
    const m = mergeProgress(A, B);
    expect(m.completed).toEqual({ 'l1-note-names': 50, 'l2-intervals': 300, 'l3-major-scale': 400 });
  });

  it('즐겨찾기와 오답은 중복 없이 합친다', () => {
    const m = mergeProgress(A, B);
    expect(m.favorites.map((f) => f.id)).toEqual(['avoid-note', 'maj7']);
    expect(m.favorites.find((f) => f.id === 'maj7')?.addedAt).toBe(50);
    expect(m.mistakes.map((x) => x.id)).toEqual(['m2', 'm1']);
  });

  it('정답 통계는 더하지 않고 문제 수가 많은 쪽을 남긴다', () => {
    const m = mergeProgress(A, B);
    expect(m.stats.interval).toEqual({ correct: 6, total: 9 });
    expect(m.stats.chord).toEqual({ correct: 1, total: 1 });
    expect(m.stats['song:ipchun']).toEqual({ correct: 2, total: 3 });
  });

  it('저장한 진행은 더 최근에 저장한 쪽을 남긴다', () => {
    expect(mergeProgress(A, B).progressions[0].name).toBe('고친 진행');
  });

  it('순서를 바꿔도, 두 번 합쳐도 결과가 같다', () => {
    const ab = mergeProgress(A, B);
    expect(sameProgress(ab, mergeProgress(B, A))).toBe(true);
    expect(sameProgress(mergeProgress(ab, B), ab)).toBe(true);
  });

  it('오답은 최근 200개까지만 남긴다', () => {
    const many = (p: string, n: number): ProgressData => ({
      ...EMPTY_PROGRESS,
      mistakes: Array.from({ length: n }, (_, i) => ({ id: `${p}${i}`, category: 'c', question: 'q', answer: 'a', given: 'g', at: i })),
    });
    expect(mergeProgress(many('a', 150), many('b', 150)).mistakes).toHaveLength(200);
  });
});

describe('동기화 계획', () => {
  it('원격 문서가 없으면 이 기기 기록을 rev 1로 올린다', () => {
    expect(planSync(A, null, null)).toEqual({ action: 'upload', progress: A, rev: 1 });
  });

  it('원격이 마지막으로 맞춘 그대로면 덮어써서 삭제도 반영한다', () => {
    const remote = makeSyncDoc(B, 4, new Date(0));
    const local = { ...B, favorites: [] };
    const plan = planSync(local, remote, 4);
    expect(plan).toEqual({ action: 'upload', progress: local, rev: 5 });
  });

  it('다른 기기가 그 사이에 올렸거나 처음 연결이면 병합한다', () => {
    const remote = makeSyncDoc(B, 7, new Date(0));
    expect(planSync(A, remote, 4).action).toBe('merge');
    const first = planSync(A, remote, null);
    expect(first.action).toBe('merge');
    expect(first.rev).toBe(8);
    expect(sameProgress(first.progress, mergeProgress(A, B))).toBe(true);
  });
});

describe('원격 문서 검사', () => {
  it('정상 문서를 읽는다', () => {
    const doc = makeSyncDoc(A, 3, new Date('2026-12-18T00:00:00Z'));
    expect(parseSyncDoc(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
  });

  it('다른 앱의 문서나 깨진 값은 거부하거나 걸러 낸다', () => {
    expect(parseSyncDoc(null)).toBeNull();
    expect(parseSyncDoc({ app: 'other', kind: 'progress', version: 1, rev: 1 })).toBeNull();
    expect(parseSyncDoc({ app: 'music-lab', kind: 'progress', version: 2, rev: 1 })).toBeNull();
    const dirty = parseSyncDoc({
      app: 'music-lab',
      kind: 'progress',
      version: 1,
      rev: 1,
      progress: {
        completed: { ok: 1, bad: 'x' },
        stats: { ok: { correct: 1, total: 2 }, bad: { correct: 5, total: 2 } },
        favorites: [{ kind: 'chord', id: 'x', label: 'x', path: 'javascript:alert(1)', addedAt: 1 }],
        mistakes: 'nope',
      },
    });
    expect(dirty?.progress.completed).toEqual({ ok: 1 });
    expect(Object.keys(dirty?.progress.stats ?? {})).toEqual(['ok']);
    expect(dirty?.progress.favorites).toEqual([]);
    expect(dirty?.progress.mistakes).toEqual([]);
  });
});

type Call = { url: string; init?: RequestInit };
function fakeFetch(responses: Response[]) {
  const calls: Call[] = [];
  const f = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const r = responses.shift();
    if (!r) throw new Error('예상하지 않은 요청');
    return r;
  }) as unknown as typeof fetch;
  return { f, calls };
}
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json' } });

describe('구글 드라이브 클라이언트', () => {
  it('앱 전용 폴더에서 파일을 찾고 토큰을 헤더로 보낸다', async () => {
    const { f, calls } = fakeFetch([json({ files: [{ id: 'abc' }] })]);
    expect(await findSyncFile(f, 'tok')).toBe('abc');
    expect(calls[0].url).toContain('spaces=appDataFolder');
    expect(decodeURIComponent(calls[0].url)).toContain(SYNC_FILE_NAME);
    const headers = calls[0].init?.headers as Record<string, string> | undefined;
    expect(headers?.Authorization).toBe('Bearer tok');
  });

  it('파일이 없으면 appDataFolder에 새로 만든다', async () => {
    const { f, calls } = fakeFetch([json({ id: 'new' })]);
    expect(await writeFile(f, 'tok', null, { a: 1 })).toBe('new');
    expect(calls[0].init?.method).toBe('POST');
    expect(String(calls[0].init?.body)).toContain('"parents":["appDataFolder"]');
  });

  it('파일이 있으면 내용만 바꾼다', async () => {
    const { f, calls } = fakeFetch([json({ id: 'abc' })]);
    expect(await writeFile(f, 'tok', 'abc', { a: 1 })).toBe('abc');
    expect(calls[0].init?.method).toBe('PATCH');
    expect(calls[0].url).toContain('/upload/drive/v3/files/abc?uploadType=media');
  });

  it('401은 다시 연결이 필요한 인증 오류로 바꾼다', async () => {
    const { f } = fakeFetch([json({}, 401)]);
    await expect(readFile(f, 'tok', 'abc')).rejects.toBeInstanceOf(AuthError);
  });

  it('사용자 정보에서 이메일과 이름만 읽는다', async () => {
    const { f } = fakeFetch([json({ email: 'a@example.com', name: '테스트', sub: '1' })]);
    expect(await getUserInfo(f, 'tok')).toEqual({ email: 'a@example.com', name: '테스트' });
  });
});
