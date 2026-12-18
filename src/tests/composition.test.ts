import { describe, expect, it } from 'vitest';
import { EXAMPLE, STEPS_PER_BAR, chordOfBar, compositionEvents, isChordTone, isComposition, noteLabel, noteMidi, placeNote, resizeBars, toMidiFile } from '@/engine/theory/composition';

describe('작곡 실험실', () => {
  it('조를 바꾸면 멜로디가 같은 거리만큼 옮겨진다', () => {
    const d = { ...EXAMPLE, key: 'D' };
    expect(noteMidi(d, 0) - noteMidi(EXAMPLE, 0)).toBe(2);
    expect(EXAMPLE.melody.map((n) => noteMidi(d, n.off) - noteMidi(EXAMPLE, n.off))).toEqual(EXAMPLE.melody.map(() => 2));
    expect(chordOfBar(d, 0)?.symbol).toBe('D');
    expect(chordOfBar(d, 2)?.symbol).toBe('Bm');
    expect(noteLabel(EXAMPLE, 0)).toBe('C4');
    expect(noteLabel({ key: 'Bb' }, 1)).toMatch(/^B/);
  });

  it('코드 구성음을 가려낸다', () => {
    // 1마디 C 코드에서 E는 구성음, D는 아니다
    expect(isChordTone(EXAMPLE, { step: 0, len: 2, off: 4 })).toBe(true);
    expect(isChordTone(EXAMPLE, { step: 0, len: 2, off: 2 })).toBe(false);
    // 2마디 G 코드에서 B는 구성음이다
    expect(isChordTone(EXAMPLE, { step: 8, len: 2, off: 11 })).toBe(true);
  });

  it('새 음과 겹치는 음은 지우고 마디 밖으로 나가는 길이는 자른다', () => {
    const m = placeNote(
      [
        { step: 0, len: 4, off: 0 },
        { step: 4, len: 2, off: 2 },
      ],
      { step: 2, len: 2, off: 7 },
      32,
    );
    expect(m).toEqual([
      { step: 2, len: 2, off: 7 },
      { step: 4, len: 2, off: 2 },
    ]);
    expect(placeNote([], { step: 30, len: 8, off: 0 }, 32)).toEqual([{ step: 30, len: 2, off: 0 }]);
  });

  it('마디 수를 줄이면 넘치는 음을 지우고 늘리면 코드를 이어 붙인다', () => {
    const two = resizeBars(EXAMPLE, 2);
    expect(two.chords).toEqual(['I', 'V']);
    expect(two.melody.every((n) => n.step + n.len <= 2 * STEPS_PER_BAR)).toBe(true);
    expect(resizeBars(EXAMPLE, 8).chords).toEqual(['I', 'V', 'vi', 'IV', 'I', 'V', 'vi', 'IV']);
  });

  it('재생 길이는 마디 수와 빠르기로 정해지고 칸마다 표시용 이벤트가 있다', () => {
    const { events, length } = compositionEvents({ ...EXAMPLE, bpm: 120 });
    expect(length).toBe(8);
    const marks = events.filter((e) => e.index !== undefined);
    expect(marks).toHaveLength(EXAMPLE.bars * STEPS_PER_BAR);
    expect(marks[1].time).toBeCloseTo(0.25);
    expect(compositionEvents({ ...EXAMPLE, accomp: 'none' }).events.filter((e) => e.velocity).length).toBe(EXAMPLE.melody.length);
  });

  it('표준 MIDI 파일 머리와 트랙 넷을 만든다', () => {
    const bytes = toMidiFile(EXAMPLE);
    const text = (from: number) => String.fromCharCode(...bytes.slice(from, from + 4));
    expect(text(0)).toBe('MThd');
    expect([bytes[9], bytes[11]]).toEqual([1, 4]);
    expect((bytes[12] << 8) | bytes[13]).toBe(480);
    let pos = 14;
    let tracks = 0;
    while (pos < bytes.length) {
      expect(text(pos)).toBe('MTrk');
      const len = (bytes[pos + 4] << 24) | (bytes[pos + 5] << 16) | (bytes[pos + 6] << 8) | bytes[pos + 7];
      // 트랙은 끝 표시로 닫힌다
      expect([...bytes.slice(pos + 8 + len - 3, pos + 8 + len)]).toEqual([0xff, 0x2f, 0]);
      pos += 8 + len;
      tracks++;
    }
    expect(tracks).toBe(4);
    expect(pos).toBe(bytes.length);
  });

  it('가져온 JSON 의 모양을 검사한다', () => {
    expect(isComposition(EXAMPLE)).toBe(true);
    expect(isComposition({ ...EXAMPLE, bars: 0 })).toBe(false);
    expect(isComposition({ ...EXAMPLE, accomp: 'x' })).toBe(false);
    expect(isComposition(null)).toBe(false);
  });
});
