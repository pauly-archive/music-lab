import { describe, expect, it } from 'vitest';
import { countNotes, myMelodyEvents, parseMyMelody } from '@/engine/theory/myMelody';
import { tonicMidi } from '@/engine/theory/composition';
import { FULL_CUES } from '@/content/songs/cues';
import { FULL_SONGS } from '@/content/songs/full';

describe('내 멜로디', () => {
  it('저장된 값에서 잘못된 음은 버리고 파트 번호별로 읽는다', () => {
    const m = parseMyMelody(JSON.stringify({ 0: [{ step: 0, len: 2, off: 0 }, { step: -1, len: 1, off: 0 }], x: [], 2: 'bad' }));
    expect(m).toEqual({ 0: [{ step: 0, len: 2, off: 0 }] });
    expect(parseMyMelody('{깨진')).toEqual({});
    expect(countNotes(m)).toBe(1);
  });

  it('파트 길이만큼 시간을 밀어 이어 붙이고 파트를 넘는 음은 자른다', () => {
    const m = { 0: [{ step: 7, len: 4, off: 0 }], 1: [{ step: 0, len: 2, off: 4 }] };
    const ev = myMelodyEvents(m, [8, 8], 0.25, 'C');
    expect(ev.map((e) => e.time)).toEqual([1.75, 2]);
    expect(ev[0].duration).toBeCloseTo(0.25 * 0.95);
    expect(ev[1].midis).toEqual([tonicMidi('C') + 4]);
  });

  it('조를 바꾸면 으뜸음 기준으로 같이 옮겨지고 한 파트만 들을 수도 있다', () => {
    const m = { 1: [{ step: 2, len: 1, off: 7 }] };
    const ev = myMelodyEvents(m, [8, 8], 0.25, 'D', 1);
    expect(ev).toHaveLength(1);
    expect(ev[0].time).toBe(0.5);
    expect(ev[0].midis).toEqual([tonicMidi('D') + 7]);
  });
});

describe('전곡 모드 가사 첫머리', () => {
  it('파트 수와 같고 첫머리 세 글자까지만 싣는다', () => {
    for (const [id, cues] of Object.entries(FULL_CUES)) {
      expect(cues.length, id).toBe(FULL_SONGS[id].parts.length);
      for (const c of cues) if (c) expect(c.replace(/~$/, '').replace(/\s/g, '').length, `${id} ${c}`).toBeLessThanOrEqual(3);
    }
  });
});
