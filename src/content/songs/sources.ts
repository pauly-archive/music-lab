/**
 * 곡 데이터에서 자주 쓰는 출처 모양
 * - 코드: Ultimate Guitar 사용자 채보
 * - 키와 템포: SongBPM. Spotify의 자동 분석 값을 보여 주는 사이트다.
 */
import type { Source } from '@/content/metal/types';

export const ugChart = (title: string, id: string, extra = ''): Source => ({
  label: `Ultimate Guitar: ${title} Chords (사용자 채보${extra ? `, ${extra}` : ''})`,
  url: `https://tabs.ultimate-guitar.com/tab/${id}`,
});

export const songBpm = (title: string, path: string): Source => ({
  label: `SongBPM: ${title} (Spotify 자동 분석)`,
  url: `https://songbpm.com/${path}`,
});

export const wiki = (label: string, lang: 'ko' | 'en', page: string): Source => ({
  label: `${lang === 'ko' ? '한국어 위키백과' : 'Wikipedia'}: ${label}`,
  url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(page).replace(/%2F/g, '/')}`,
});

export const karaokeVersion = (title: string, path: string): Source => ({
  label: `Karaoke Version: ${title} (원곡 템포와 조로 만든 반주 음원)`,
  url: `https://www.karaoke-version.com/custombackingtrack/${path}.html`,
});

export const chordU = (title: string, slug: string): Source => ({
  label: `ChordU: ${title} (자동 분석 템포)`,
  url: `https://chordu.com/chords-tabs--${encodeURIComponent(slug).replace(/%2B/g, '+')}`,
});

export const AUTO_BPM = '자동 분석 값이라 실제 박의 두 배나 절반으로 잡혔을 수 있습니다.';
