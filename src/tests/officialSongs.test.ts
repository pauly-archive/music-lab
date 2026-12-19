import { describe, expect, it } from 'vitest';
import { ALL_SONGS } from '@/content/songs';
import { OFFICIAL_RECORDINGS, officialWatchUrl } from '@/content/songs/official';

describe('공식 원곡 플레이어 자료', () => {
  it('모든 채보 수록곡이 공식 영상과 출처를 가진다', () => {
    expect(Object.keys(OFFICIAL_RECORDINGS).sort()).toEqual(ALL_SONGS.map((song) => song.id).sort());
    for (const song of ALL_SONGS) {
      const recording = OFFICIAL_RECORDINGS[song.id]!;
      expect(recording.videoId).toMatch(/^[\w-]{11}$/);
      expect(recording.channel.length).toBeGreaterThan(0);
      expect(song.sources.some((s) => s.url === officialWatchUrl(recording.videoId))).toBe(true);
    }
  });
});
