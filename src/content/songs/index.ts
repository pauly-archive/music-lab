/**
 * 곡으로 배우기의 가수와 곡 목록
 * 가수를 늘릴 때는 파일을 하나 만들고 여기 ARTISTS에 추가한다.
 */
import type { Artist, Song } from './types';
import { BOL4 } from './bol4';
import { HANRORO } from './hanroro';
import { SILICAGEL } from './silicagel';
import { WAVETOEARTH } from './wavetoearth';
import { CHOIYUREE } from './choiyuree';
import { JANNABI } from './jannabi';
import { DAY6 } from './day6';
import { NERDCONNECTION } from './nerdconnection';
import { YOUNHA } from './younha';
import { BACKNUMBER, OFFICIALHIGE, SPITZ } from './japan';
import { BLACKSKIRTS, HYUKOH } from './kindie';
import { BEAT_SOURCES, SECTION_BEATS } from './beats';
import { GROOVE_SOURCES } from './grooves';
import { chordU } from './sources';

export const ARTISTS: Artist[] = [HANRORO, BOL4, SILICAGEL, WAVETOEARTH, CHOIYUREE, JANNABI, DAY6, NERDCONNECTION, YOUNHA, OFFICIALHIGE, SPITZ, BACKNUMBER, BLACKSKIRTS, HYUKOH];

// 코드 길이와 그 출처를 곡 데이터에 붙인다
for (const artist of ARTISTS) {
  for (const song of artist.songs) {
    const grooveSource = GROOVE_SOURCES[song.id];
    if (grooveSource && !song.sources.some(s => s.url === grooveSource.url)) song.sources = [...song.sources, grooveSource];
    const beats = SECTION_BEATS[song.id];
    if (!beats) continue;
    song.sections = song.sections.map((sec, i) => ({ ...sec, beats: beats[i] }));
    const beatSource = BEAT_SOURCES[song.id];
    if (!beatSource) continue;
    const url = chordU('', beatSource).url;
    const has = song.sources.find((s) => s.url === url);
    if (has) has.label = `${has.label.replace(/\)$/, '')}, 코드 길이)`;
    else song.sources = [...song.sources, { label: 'ChordU: 박 단위 코드 자동 분석 (코드 길이)', url }];
  }
}

export const ALL_SONGS: Song[] = ARTISTS.flatMap((a) => a.songs);

export const SONG_MAP: Record<string, Song> = Object.fromEntries(ALL_SONGS.map((s) => [s.id, s]));

export const ARTIST_OF: Record<string, Artist> = Object.fromEntries(ARTISTS.flatMap((a) => a.songs.map((s) => [s.id, a])));

/** 공식 악보가 아닌 사용자 채보 출처. 곡 화면 위에 안내를 띄우는 데 씁니다 */
export const userChartSources = (song: Song) => song.sources.filter((x) => /사용자 (코드 )?채보/.test(x.label));
export function userChartNotice(song: Song): string | null {
  const list = userChartSources(song);
  if (!list.length) return null;
  const names = [...new Set(list.map((x) => x.label.split(/[:,]/)[0].trim()))].join(', ');
  return `코드 진행은 공식 악보가 아니라 ${names}에 사용자가 올린 코드 채보를 바탕으로 간략화했습니다. 원곡과 다를 수 있으니 음원을 들으며 직접 확인해 주세요.`;
}
