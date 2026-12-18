/**
 * 곡으로 배우기의 가수와 곡 목록
 * 가수를 늘릴 때는 파일을 하나 만들고 여기 ARTISTS에 추가한다.
 */
import type { Artist, Song } from './types';
import { HANRORO } from './hanroro';
import { SILICAGEL } from './silicagel';
import { WAVETOEARTH } from './wavetoearth';
import { CHOIYUREE } from './choiyuree';
import { JANNABI } from './jannabi';
import { DAY6 } from './day6';
import { NERDCONNECTION } from './nerdconnection';
import { YOUNHA } from './younha';

export const ARTISTS: Artist[] = [HANRORO, SILICAGEL, WAVETOEARTH, CHOIYUREE, JANNABI, DAY6, NERDCONNECTION, YOUNHA];

export const ALL_SONGS: Song[] = ARTISTS.flatMap((a) => a.songs);

export const SONG_MAP: Record<string, Song> = Object.fromEntries(ALL_SONGS.map((s) => [s.id, s]));

export const ARTIST_OF: Record<string, Artist> = Object.fromEntries(ARTISTS.flatMap((a) => a.songs.map((s) => [s.id, a])));
