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
