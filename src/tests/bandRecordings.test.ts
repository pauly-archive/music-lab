import { describe, expect, it } from 'vitest';
import { SONG_MAP } from '@/content/songs';
import { CLASSICAL_PIECES } from '@/content/songs/classical';
import { BAND_LICENSE, BAND_LICENSE_URL, BAND_RECORDINGS } from '@/content/songs/bandRecordings';

describe('밴드 원곡 자료', () => {
  it('곡마다 기존 곡과 겹치지 않는 상세 경로를 갖습니다.', () => {
    expect(BAND_RECORDINGS).toHaveLength(2);
    const ids = BAND_RECORDINGS.map((song) => song.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(SONG_MAP[id]).toBeUndefined();
      expect(CLASSICAL_PIECES.some((piece) => piece.id === id)).toBe(false);
    }
  });

  it('밴드의 공식 원곡 파일과 공개 라이선스를 기록합니다.', () => {
    expect(BAND_LICENSE).toBe('CC BY-SA 4.0');
    expect(BAND_LICENSE_URL).toBe('https://creativecommons.org/licenses/by-sa/4.0/');
    for (const song of BAND_RECORDINGS) {
      expect(song.audioUrl).toMatch(/^https:\/\/faircamp\.lorenzosmusic\.com\/.*\.mp3$/);
      expect(song.recordingSource).toMatch(/^https:\/\/faircamp\.lorenzosmusic\.com\//);
      expect(song.albumSource).toMatch(/^https:\/\/faircamp\.lorenzosmusic\.com\//);
      expect(song.duration).toBeGreaterThan(0);
      expect(song.points.length).toBeGreaterThan(0);
    }
  });
});
