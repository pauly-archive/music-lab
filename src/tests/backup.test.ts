// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { applyBackup, conflictFile, exportFile, readBackup } from '@/store/backup';
import { backupText, makeBackup } from '@/lib/common';
import { EXAMPLE } from '@/engine/theory/composition';
import { OWNER_KEY, records, writeRecord } from '@/store/recordScope';

const state = (lesson: string) => ({ completed: { [lesson]: 1 }, favorites: [], stats: { interval: { correct: 1, total: 2 } }, mistakes: [], progressions: [] });
const progress = (lesson: string) => ({ version: 1, state: state(lesson) });
const saved = (id: string) => ({ id, savedAt: '2026-12-25T00:00:00.000Z', data: { ...EXAMPLE, title: id } });
const day = new Date('2026-12-25T03:00:00Z');

beforeEach(() => {
  localStorage.clear();
});

describe('백업 파일 형식', () => {
  it('내보낸 파일을 다시 읽으면 같은 기록이고 공통 형식과 파일 이름을 씁니다', () => {
    writeRecord('progress', JSON.stringify(progress('a')));
    writeRecord('compositions', JSON.stringify([saved('c1')]));
    const file = exportFile(day);
    expect(file.name).toBe('music-lab-backup-2026-12-25.json');
    const json = JSON.parse(file.text) as Record<string, unknown>;
    expect(json).toMatchObject({ format: 'pauly-archive-backup', version: 1, app: 'music-lab', kind: 'export', exportedAt: day.toISOString() });
    const read = readBackup(file.text);
    expect(read.ok && read.data).toEqual(records());
    expect(read.ok && !read.legacy && read.dropped === 0).toBe(true);
  });

  it('지금 보고 있는 계정 공간만 내보냅니다', () => {
    writeRecord('progress', JSON.stringify(progress('guest')));
    localStorage.setItem(OWNER_KEY, 'u1');
    writeRecord('progress', JSON.stringify(progress('account')));
    const json = JSON.parse(exportFile(day).text) as { data: { progress: { state: { completed: Record<string, number> } } } };
    expect(Object.keys(json.data.progress.state.completed)).toEqual(['account']);
  });

  it('다른 앱, 다른 버전, 깨진 JSON, 모르는 파일은 이유와 함께 거절합니다', () => {
    const other = readBackup(backupText(makeBackup('art-lab', { progress: progress('a') })));
    expect(other).toEqual({ ok: false, error: '다른 앱의 백업 파일입니다. (art-lab)' });
    const v2 = readBackup(JSON.stringify({ ...makeBackup('music-lab', {}), version: 2 }));
    expect(v2.ok).toBe(false);
    expect(readBackup('{').ok).toBe(false);
    expect(readBackup(JSON.stringify({ hello: 1 })).ok).toBe(false);
    expect(readBackup(JSON.stringify({ app: 'art-lab', version: 1, progress: state('a') })).ok).toBe(false);
  });

  it('예전 내보내기 파일과 예전 충돌 사본을 읽습니다', () => {
    const oldExport = readBackup(JSON.stringify({ app: 'music-lab', version: 1, exportedAt: '2026-01-01T00:00:00.000Z', progress: state('old'), settings: { theme: 'dark' } }));
    expect(oldExport.ok && oldExport.legacy).toBe(true);
    expect(oldExport.ok && oldExport.data.progress).toEqual(progress('old'));
    expect(oldExport.ok && oldExport.settingsSkipped).toBe(true);
    const oldConflict = readBackup(JSON.stringify({ app: 'music-lab', exportedAt: '2026-01-01T00:00:00.000Z', data: { progress: progress('backup'), compositions: [saved('c1')] } }));
    expect(oldConflict.ok && oldConflict.legacy && Object.keys(oldConflict.data).sort()).toEqual(['compositions', 'progress']);
  });

  it('__proto__ 같은 키와 접두사가 섞인 키는 버립니다', () => {
    const text = '{"format":"pauly-archive-backup","version":1,"app":"music-lab","kind":"export","exportedAt":"x","data":{"__proto__":{"polluted":1},"constructor":1,"music-lab:progress":1,"progress":' + JSON.stringify(progress('a')) + '}}';
    const read = readBackup(text);
    expect(read.ok && Object.keys(read.data)).toEqual(['progress']);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('값 모양을 동기화 검사와 같은 기준으로 확인하고 버린 항목 수를 셉니다', () => {
    const bad = { ...state('a'), favorites: [{ kind: 'lesson', id: 'x', label: 'x', path: 'https://example.test', addedAt: 1 }], mistakes: [{ id: 1 }] };
    const read = readBackup(backupText(makeBackup('music-lab', { progress: { version: 1, state: bad }, compositions: [saved('ok'), { id: 'broken' }], riffs: [], 'composition-current': { nope: true } })));
    expect(read.ok && Object.keys(read.data).sort()).toEqual(['compositions', 'progress']);
    expect(read.ok && read.dropped).toBe(5);
  });
});

describe('가져오기', () => {
  it('지금 기록을 충돌 사본으로 남긴 뒤 같은 키는 파일 것으로 바꾸고 나머지는 둡니다', () => {
    writeRecord('progress', JSON.stringify(progress('mine')));
    writeRecord('compositions', JSON.stringify([saved('keep')]));
    const read = readBackup(backupText(makeBackup('music-lab', { progress: progress('file') })));
    if (!read.ok) throw new Error(read.error);
    applyBackup(read.data, day);
    expect(records().progress).toEqual(progress('file'));
    expect(records().compositions).toEqual([saved('keep')]);
    const copy = conflictFile();
    expect(copy?.name).toBe('music-lab-conflict-backup-2026-12-25.json');
    const json = JSON.parse(copy!.text) as { kind: string; data: Record<string, unknown> };
    expect(json.kind).toBe('conflict-backup');
    expect(json.data).toEqual({ progress: progress('mine'), compositions: [saved('keep')] });
  });

  it('예전 모양으로 남은 충돌 사본도 공통 형식으로 내려받습니다', () => {
    localStorage.setItem('music-lab:conflict-backup', JSON.stringify({ app: 'music-lab', exportedAt: '2026-12-20T10:00:00.000Z', data: { progress: progress('old') } }));
    const copy = conflictFile();
    expect(copy?.name).toBe('music-lab-conflict-backup-2026-12-20.json');
    expect(JSON.parse(copy!.text)).toMatchObject({ format: 'pauly-archive-backup', kind: 'conflict-backup', exportedAt: '2026-12-20T10:00:00.000Z', data: { progress: progress('old') } });
    expect(readBackup(copy!.text).ok).toBe(true);
  });

  it('남길 기록이 없으면 앞의 충돌 사본을 지우지 않습니다', () => {
    localStorage.setItem('music-lab:conflict-backup', backupText(makeBackup('music-lab', { progress: progress('earlier') }, 'conflict-backup', day)));
    applyBackup({ progress: progress('file') }, day);
    expect(JSON.parse(conflictFile()!.text).data).toEqual({ progress: progress('earlier') });
  });
});
