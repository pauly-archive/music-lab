import { describe, expect, it } from 'vitest';
import { DRUM_MAP, DRUM_PRESETS, RIFF_PRESETS, RIFF_SCALES } from '@/content/metal/riffs';
import {
  MAX_SAVED_RIFFS,
  addSavedRiff,
  cleanRiffName,
  isRiff,
  parseRiffFile,
  parseSavedRiffs,
  riffFile,
  riffFileName,
  type Riff,
  type SavedRiff,
} from '@/engine/theory/riff';

const DRUM_IDS = DRUM_PRESETS.map((d) => d.id);
const repeatTo = (line: boolean[], n: number) => Array.from({ length: n }, (_, i) => line[i % line.length] ?? false);

/** 리프 실험실과 같은 방식으로 예제에서 리프를 만든다 */
function presetRiff(i = 0): Riff {
  const p = RIFF_PRESETS[i];
  const d = DRUM_MAP[p.drums].pattern;
  const n = p.steps.length;
  return { root: p.root, scale: p.scale, bpm: p.bpm, steps: p.steps.map((s) => ({ ...s })), drums: { kick: repeatTo(d.kick, n), snare: repeatTo(d.snare, n), hat: repeatTo(d.hat, n) } };
}

const fileText = (patch: Record<string, unknown> = {}, riffPatch: Partial<Riff> = {}) =>
  JSON.stringify({ ...riffFile('테스트', 'rock', { ...presetRiff(), ...riffPatch }), ...patch });

describe('리프 형식 검사', () => {
  it('모든 예제 리프는 형식에 맞는다', () => {
    RIFF_PRESETS.forEach((_, i) => expect(isRiff(presetRiff(i), RIFF_SCALES)).toBe(true));
  });
  it('음계 행 범위를 넘는 칸, 모르는 속성, 길이가 다른 드럼은 거부한다', () => {
    const r = presetRiff();
    expect(isRiff({ ...r, scale: 'minor-pentatonic', steps: r.steps.map((s, k) => (k === 0 ? { deg: 6 } : s)) }, RIFF_SCALES)).toBe(false);
    expect(isRiff({ ...r, steps: r.steps.map((s, k) => (k === 0 ? { ...s, color: 'red' } : s)) }, RIFF_SCALES)).toBe(false);
    expect(isRiff({ ...r, drums: { ...r.drums, kick: r.drums.kick.slice(1) } }, RIFF_SCALES)).toBe(false);
    expect(isRiff({ ...r, bpm: 300 }, RIFF_SCALES)).toBe(false);
    expect(isRiff({ ...r, root: 'H' }, RIFF_SCALES)).toBe(false);
    expect(isRiff({ ...r, scale: 'major' }, RIFF_SCALES)).toBe(false);
    expect(isRiff({ ...r, steps: r.steps.slice(0, 12), drums: { kick: [], snare: [], hat: [] } }, RIFF_SCALES)).toBe(false);
  });
});

describe('리프 파일', () => {
  it('내보낸 파일을 다시 읽으면 같은 리프가 된다', () => {
    const r = presetRiff(2);
    const back = parseRiffFile(JSON.stringify(riffFile('  내   리프 ', 'gallop', r)), RIFF_SCALES, DRUM_IDS);
    expect(back).toEqual({ name: '내 리프', drumId: 'gallop', riff: r });
  });
  it('형식이 다르면 이유를 알려 준다', () => {
    expect(() => parseRiffFile('{', RIFF_SCALES, DRUM_IDS)).toThrow('JSON 파일이 아닙니다.');
    expect(() => parseRiffFile(fileText({ app: 'art-lab' }), RIFF_SCALES, DRUM_IDS)).toThrow('Music Lab 리프 파일이 아닙니다.');
    expect(() => parseRiffFile(fileText({ version: 2 }), RIFF_SCALES, DRUM_IDS)).toThrow('지원하지 않는 리프 파일 버전입니다.');
    expect(() => parseRiffFile(fileText({}, { bpm: 10 }), RIFF_SCALES, DRUM_IDS)).toThrow('리프 내용이 올바르지 않습니다.');
  });
  it('모르는 드럼 이름은 첫 드럼으로 바꾼다', () => {
    expect(parseRiffFile(fileText({ drumId: 'unknown' }), RIFF_SCALES, DRUM_IDS).drumId).toBe(DRUM_IDS[0]);
  });
  it('파일 이름은 영문과 날짜로 만든다', () => {
    expect(riffFileName(new Date(2026, 11, 3, 7, 5))).toBe('music-lab-riff-20261203-0705.json');
  });
  it('이름은 공백을 정리하고 40자로 자르며 비면 기본 이름을 쓴다', () => {
    expect(cleanRiffName('  a  b  ')).toBe('a b');
    expect(cleanRiffName('가'.repeat(50)).length).toBe(40);
    expect(cleanRiffName('   ')).toBe('이름 없는 리프');
  });
});

describe('저장 목록', () => {
  const entry = (name: string, id = name): SavedRiff => ({ id, name, savedAt: '2026-12-23T00:00:00.000Z', drumId: 'rock', riff: presetRiff() });
  it('형식이 맞지 않는 항목과 깨진 기록은 건너뛴다', () => {
    const raw = JSON.stringify([entry('a'), { id: 'x', name: 'bad' }, { ...entry('b'), drumId: 'unknown' }]);
    expect(parseSavedRiffs(raw, RIFF_SCALES, DRUM_IDS).map((s) => s.name)).toEqual(['a']);
    expect(parseSavedRiffs('{broken', RIFF_SCALES, DRUM_IDS)).toEqual([]);
    expect(parseSavedRiffs(null, RIFF_SCALES, DRUM_IDS)).toEqual([]);
  });
  it('같은 이름은 바꾸고 새 항목을 맨 앞에 두며 최대 개수를 지킨다', () => {
    let list = [entry('a', '1'), entry('b', '2')];
    list = addSavedRiff(list, entry('a', '3'));
    expect(list.map((s) => s.id)).toEqual(['3', '2']);
    for (let i = 0; i < 40; i++) list = addSavedRiff(list, entry(`n${i}`));
    expect(list.length).toBe(MAX_SAVED_RIFFS);
    expect(list[0].name).toBe('n39');
  });
});
