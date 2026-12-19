import { describe, expect, it } from 'vitest';
import { SONG_MAP } from '@/content/songs';
import { CLASSICAL_LICENSE, CLASSICAL_PIECES, CLASSICAL_SCORE_URL } from '@/content/songs/classical';

describe('클래식 원곡 자료', () => {
  it('기존 곡과 겹치지 않는 고유한 경로를 사용합니다.', () => {
    expect(CLASSICAL_PIECES).toHaveLength(2);
    expect(new Set(CLASSICAL_PIECES.map((piece) => piece.id)).size).toBe(CLASSICAL_PIECES.length);
    for (const piece of CLASSICAL_PIECES) expect(SONG_MAP[piece.id]).toBeUndefined();
  });

  it('CC0 공개 녹음의 파일과 원본 출처를 갖습니다.', () => {
    expect(CLASSICAL_LICENSE).toBe('CC0 1.0');
    expect(CLASSICAL_SCORE_URL).toMatch(/^https:\/\/upload\.wikimedia\.org\/.*\.pdf$/);
    for (const piece of CLASSICAL_PIECES) {
      expect(piece.audioUrl).toMatch(/^https:\/\/upload\.wikimedia\.org\/.*\.ogg$/);
      expect(piece.recordingSource).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      expect(piece.duration).toBeGreaterThan(0);
      expect(piece.points.length).toBeGreaterThan(0);
    }
  });
});
