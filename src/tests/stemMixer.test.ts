import { describe, expect, it } from 'vitest';
import { BAND_RECORDINGS, STEM_LABELS } from '@/content/songs/bandRecordings';
import { accompanimentParts, clampStemTime, toggleStem } from '@/engine/audio/stemMixer';

describe('밴드 합주 파트', () => {
  it('곡마다 실제 녹음 파트 여섯 개와 제작자 템포를 갖습니다.', () => {
    for (const song of BAND_RECORDINGS) {
      expect(new Set(song.stems).size).toBe(6);
      expect(song.stems).toContain('drums');
      expect(song.stems).toContain('guitar');
      expect(song.stems).toContain('bass');
      expect(song.stems).toContain('piano');
      expect(song.stems).toContain('vocals');
      expect(song.stems.every((id) => Boolean(STEM_LABELS[id]))).toBe(true);
      expect(song.bpm).toBeGreaterThan(0);
      expect(song.stemDuration).toBeGreaterThan(0);
      expect(song.kitUrl).toMatch(/^https:\/\/s3\.wasabisys\.com\/blocsonic\/remix-kits\//);
    }
    expect(BAND_RECORDINGS.map((song) => song.bpm)).toEqual([125.775, 98]);
  });

  it('반주만 선택하거나 원하는 파트를 끄고 켭니다.', () => {
    expect(accompanimentParts(['drums', 'vocals', 'bass'])).toEqual(['drums', 'bass']);
    expect(toggleStem(['drums', 'bass'], 'drums')).toEqual(['bass']);
    expect(toggleStem(['bass'], 'piano')).toEqual(['bass', 'piano']);
  });

  it('재생 위치를 녹음의 길이 안에 제한합니다.', () => {
    expect(clampStemTime(-1, 10)).toBe(0);
    expect(clampStemTime(3.5, 10)).toBe(3.5);
    expect(clampStemTime(12, 10)).toBe(10);
    expect(clampStemTime(Number.NaN, 10)).toBe(0);
  });
});
