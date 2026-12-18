import { describe, expect, it } from 'vitest';
import { METERS, RHYTHM_LEVELS, TPQ, accentEvents, barTicks, makeBar, onsets, rhythmChoices, rhythmEvents, sameRhythm, scoreTaps, swingTick, type TimeSig } from '@/engine/theory/rhythm';

describe('리듬 만들기', () => {
  it('단계와 박자표마다 만든 마디는 길이가 딱 한 마디이고 음표가 겹치지 않는다', () => {
    for (const lv of RHYTHM_LEVELS) {
      for (const sig of lv.sigs) {
        for (let seed = 1; seed <= 60; seed++) {
          const bar = makeBar(lv.level, sig, seed);
          let t = 0;
          for (const n of bar) {
            expect(n.start, `${lv.level} ${sig} ${seed}`).toBe(t);
            expect(n.dur).toBeGreaterThan(0);
            t += n.dur;
          }
          expect(t, `${lv.level} ${sig} ${seed}`).toBe(barTicks(sig));
          expect(onsets(bar).length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('같은 seed 는 같은 리듬을 만든다', () => {
    expect(makeBar(4, '4/4', 7)).toEqual(makeBar(4, '4/4', 7));
  });

  it('보기 네 개는 서로 다르고 정답은 그중 하나다', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { choices, answer } = rhythmChoices(3, '4/4', seed);
      expect(choices).toHaveLength(4);
      expect(answer).toBeGreaterThanOrEqual(0);
      expect(answer).toBeLessThan(4);
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) expect(sameRhythm(choices[i], choices[j]), `${seed} ${i} ${j}`).toBe(false);
    }
  });
});

describe('리듬 재생', () => {
  it('카운트인 한 마디 뒤에 음표가 박에 맞춰 나온다', () => {
    const bar = [
      { start: 0, dur: 12 },
      { start: 12, dur: 6 },
      { start: 18, dur: 6 },
      { start: 24, dur: 24 },
    ];
    const { events, start, length } = rhythmEvents(bar, '4/4', { bpm: 60, countIn: 1 });
    expect(start).toBe(4);
    expect(length).toBe(8);
    const notes = events.filter((e) => e.index !== undefined).map((e) => e.time);
    expect(notes).toEqual([4, 5, 5.5, 6]);
    // 카운트인 첫 박은 강박 클릭이다
    expect(events.find((e) => e.time === 0)?.instrument).toBe('click-accent');
  });

  it('스윙은 박 뒤쪽 8분음표를 셋잇단 셋째 자리로 늦춘다', () => {
    expect(swingTick(6)).toBe(8);
    expect(swingTick(18)).toBe(20);
    expect(swingTick(12)).toBe(12);
    expect(swingTick(3)).toBe(3);
  });

  it('6/8박자는 한 박을 8분음표 셋으로 나누고 첫 박에 강세를 둔다', () => {
    expect(METERS['6/8'].beatTicks).toBe(TPQ * 1.5);
    const { events } = accentEvents('6/8', 60, 1);
    expect(events).toHaveLength(6);
    expect(events[0].instrument).toBe('kick');
    expect(events.slice(1).every((e) => e.instrument === 'hat')).toBe(true);
  });

  it('박자표마다 강박이 마디 첫 박에만 온다', () => {
    for (const sig of ['2/4', '3/4', '4/4'] as TimeSig[]) {
      const { events } = accentEvents(sig, 60, 2);
      const kicks = events.filter((e) => e.instrument === 'kick').map((e) => e.time);
      expect(kicks).toEqual([0, METERS[sig].beats]);
    }
  });
});

describe('따라 치기 채점', () => {
  it('정확히 치면 100점이고 늦거나 빠른 정도를 ms 로 알려 준다', () => {
    expect(scoreTaps([1, 2, 3], [1, 2, 3]).score).toBe(100);
    const r = scoreTaps([1, 2, 3], [1.05, 1.98, 3]);
    expect(r.offsets).toEqual([50, -20, 0]);
    expect(r.extra).toBe(0);
    expect(r.score).toBeLessThan(100);
  });

  it('놓친 음과 쓸데없는 두드림은 점수를 깎는다', () => {
    const r = scoreTaps([1, 2, 3], [1, 2.5, 3]);
    expect(r.offsets).toEqual([0, null, 0]);
    expect(r.extra).toBe(1);
    expect(r.score).toBe(57);
  });
});
