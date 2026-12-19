import { describe, expect, it } from 'vitest';
import { BAND_NOTE_SCORES } from '@/content/songs/bandNotes';
import { BAND_RECORDINGS } from '@/content/songs/bandRecordings';
import { bandBarNotes, bandNoteEvents, bandNotesAt, type BandNoteScore } from '@/engine/theory/bandNotes';

const example: BandNoteScore = { steps: 16, tracks: { guitar: [[0, 8, 60, 70]], bass: [[4, 4, 36, 80]], drums: [[4, 1, 36, 95]] } };

describe('밴드 자동 채보 음표 재생', () => {
  it('곡마다 모든 악기의 유효한 음표와 실제 템포를 갖습니다.', () => {
    for (const song of BAND_RECORDINGS) {
      const score = BAND_NOTE_SCORES[song.stemSlug];
      expect(score.steps).toBe(Math.round(song.stemDuration / (60 / song.bpm / 4)));
      for (const part of song.stems) {
        const notes = score.tracks[part]!;
        expect(notes.length).toBeGreaterThan(0);
        for (const [step, length, midi, velocity] of notes) {
          expect(step).toBeGreaterThanOrEqual(0);
          expect(length).toBeGreaterThan(0);
          expect(step + length).toBeLessThanOrEqual(score.steps);
          expect(midi).toBeGreaterThanOrEqual(0);
          expect(midi).toBeLessThanOrEqual(127);
          expect(velocity).toBeGreaterThan(0);
          expect(velocity).toBeLessThanOrEqual(100);
        }
      }
    }
  });
  it('선택한 악기만 같은 박자에서 음표 단위로 연주합니다.', () => {
    const notes = bandNoteEvents(example, ['bass', 'drums'], 120).filter((e) => e.instrument);
    expect(notes).toHaveLength(2);
    expect(notes.map((e) => e.instrument)).toEqual(['bass', 'kick']);
    expect(notes.every((e) => e.time === 0.5)).toBe(true);
    expect(notes[0].midis).toEqual([36]);
    expect(notes[1].midis).toEqual([]);
  });
  it('마디 중간부터 시작해도 이어진 음의 남은 길이만 연주합니다.', () => {
    const events = bandNoteEvents(example, ['guitar'], 120, 4, 12);
    expect(events[0]).toMatchObject({ time: 0, midis: [60], duration: 0.48 });
    expect(events.filter((e) => e.index !== undefined).map((e) => e.index)).toEqual([4,5,6,7,8,9,10,11]);
  });
  it('화면의 음이름과 드럼 이름은 채보 데이터에서 가져옵니다.', () => {
    expect(bandNotesAt(example, 'guitar', 1)).toEqual(['C4']);
    expect(bandNotesAt(example, 'drums', 4)).toEqual(['킥']);
    expect(bandBarNotes(example,'bass',0)).toHaveLength(16);
    expect(bandNotesAt(example,'bass',8)).toEqual([]);
  });
});
