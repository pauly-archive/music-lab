import { describe, expect, it } from 'vitest';
import { grooveStrikes, stickingStrike } from '@/components/drums/DrumKit';

const p = { hat: [true, false, true, false], snare: [false, false, true, false], kick: [true, true, false, true] };

describe('드럼 그림의 손발 표시', () => {
  it('오른손 하이햇, 왼손 스네어, 오른발 킥으로 나눕니다', () => {
    expect(grooveStrikes(p, 0)).toEqual([
      { id: 'hihat', limb: 'rh' },
      { id: 'kick-pedal', limb: 'rf' },
    ]);
    expect(grooveStrikes(p, 2)).toEqual([
      { id: 'hihat', limb: 'rh' },
      { id: 'snare', limb: 'lh' },
    ]);
    expect(grooveStrikes(p, null)).toEqual([]);
  });
  it('두 발 모드는 킥마다 오른발과 왼발을 번갈아 씁니다', () => {
    expect(grooveStrikes(p, 1, { twoFeet: true })).toEqual([{ id: 'kick-pedal', limb: 'lf' }]);
    expect(grooveStrikes(p, 3, { twoFeet: true })).toEqual([{ id: 'kick-pedal', limb: 'rf' }]);
  });
  it('루디먼트 손 순서에서 손과 강세를 읽습니다', () => {
    expect(stickingStrike('R> L R R', 0)).toEqual([{ id: 'snare', limb: 'rh', accent: true }]);
    expect(stickingStrike('R> L R R', 1)).toEqual([{ id: 'snare', limb: 'lh', accent: false }]);
  });
});

import { KIT_EXERCISES, RUDIMENTS, RUDIMENT_VOICES } from '@/content/rhythm-section';
import { parseStep, stickingSteps, strikeEvents } from '@/engine/theory/drumStrikes';

describe('루디먼트와 세트 연습 데이터', () => {
  it('루디먼트 손 순서는 R, L과 강세 표시로만 되어 있고 박에 맞아떨어집니다', () => {
    for (const r of RUDIMENTS) {
      const strokes = r.sticking.split(/\s+/);
      expect(strokes.every((s) => /^[RL]>?$/.test(s)), r.id).toBe(true);
      expect(strokes.length % (r.perBeat / 2), r.id).toBe(0);
    }
  });
  it('치는 곳을 바꾸면 손마다 다른 부품을 칩니다', () => {
    const v = RUDIMENT_VOICES.find((x) => x.id === 'tom-snare')!;
    expect(stickingSteps('R L', v).map((s) => s[0].id)).toEqual(['tom-floor', 'snare']);
  });
  it('세트 연습은 모든 칸을 읽을 수 있고 박에 맞아떨어집니다', () => {
    const used = new Set<string>();
    for (const ex of KIT_EXERCISES) {
      expect(ex.steps.length % ex.perBeat, ex.id).toBe(0);
      for (const st of ex.steps) for (const h of parseStep(st)) used.add(h.id);
    }
    // 베이스 드럼 몸통은 킥 페달로 치므로 나머지 아홉 부품을 모두 씁니다
    expect(used.size).toBe(9);
  });
  it('칸마다 번호를 붙여 재생 이벤트를 만듭니다', () => {
    const { events, length } = strikeEvents([parseStep('cr.rh>+kp.rf'), parseStep('-')], 60, 2);
    expect(length).toBeCloseTo(1);
    expect(events.filter((e) => e.index !== undefined).map((e) => e.index)).toEqual([0, 1]);
    expect(events.filter((e) => e.instrument).map((e) => e.instrument)).toEqual(['crash', 'kick']);
  });
});

import { aroundKit, rampEvents } from '@/engine/theory/drumStrikes';

describe('루디먼트를 세트로 옮겨 치기', () => {
  it('박마다 스네어, 하이 탐, 미드 탐, 플로어 탐으로 옮겨 갑니다', () => {
    const ids = stickingSteps('R L R L R L R L R L R L R L R L', aroundKit(4)).map((s) => s[0].id);
    expect([ids[0], ids[4], ids[8], ids[12]]).toEqual(['snare', 'tom-high', 'tom-mid', 'tom-floor']);
  });
  it('빨라졌다 느려지기는 처음과 끝 묶음이 같은 빠르기이고 가운데가 더 빠릅니다', () => {
    const steps = stickingSteps('R L R L');
    const { events } = rampEvents(steps, 60, 4, 5, 2);
    const starts = events.filter((e) => e.index === 0).map((e) => e.time);
    const lens = starts.slice(1).map((t, i) => t - starts[i]);
    expect(lens[0]).toBeGreaterThan(lens[2]);
    expect(starts.length).toBe(5);
  });
});
