/**
 * 전곡 모드 데이터
 *
 * Ultimate Guitar 사용자 채보에 적힌 구간 순서와 줄을 처음부터 끝까지 그대로 옮겼다. 반복도 채보에 적힌 만큼 넣었다.
 * 카포를 쓴 채보는 실제로 소리 나는 높이로 옮겼고, 표기는 곡 분석 구간과 같은 철자를 쓴다. 가사는 싣지 않는다.
 * 채보의 한 줄을 한 마디로 재생하며, 코드 하나를 한 마디로 적은 채보는 코드마다 한 마디로 나누었다.
 */
import { HANRORO_MORE_FULL } from './hanroro-more';
import { JAPAN_FULL } from './japan';

export interface FullPart {
  name: string;
  key?: string;
  bars: string[][];
  /** 코드마다 몇 박을 끄는지. beats.ts 의 FULL_BEATS 에서 채운다 */
  beats?: number[];
}

export interface FullSong {
  /** 채보의 투표 수 */
  votes: number;
  parts: FullPart[];
}

export const FULL_SONGS: Record<string, FullSong> = {
  ...HANRORO_MORE_FULL,
  ...JAPAN_FULL,
  'ipchun': {
    votes: 6,
    parts: [
      { name: '전주', bars: [['F'], ['F'], ['G'], ['Am'], ['Bb', 'C']] },
      { name: '후렴 직전', bars: [['F'], ['G'], ['Am'], ['Bb', 'C']] },
      { name: '후렴', bars: [['F', 'Am'], ['Bb', 'Bbm'], ['F', 'Am', 'A'], ['Bb', 'Bbm'], ['F', 'Am', 'Bb', 'Bbm']] },
      { name: '브리지', bars: [['F', 'Am'], ['Bb', 'Bbm']] },
      { name: '후렴', key: 'F#', bars: [['F#', 'A#m'], ['B', 'Bm'], ['F#', 'A#m', 'A#7'], ['B', 'Bm']] },
      { name: '후주', key: 'F#', bars: [['B'], ['Bm']] },
    ],
  },
  'landing-in-love': {
    votes: 27,
    parts: [
      { name: '1절', bars: [['G', 'B7', 'Em'], ['C', 'D', 'G'], ['G', 'B7', 'Em', 'B7', 'C', 'D', 'G']] },
      { name: '후렴', bars: [['B7', 'Em', 'B7'], ['B7', 'Em'], ['B7', 'Em', 'C', 'D'], ['G', 'B7', 'Em', 'G7'], ['C', 'D', 'G'], ['G', 'B7', 'Em', 'B7'], ['C', 'D', 'G']] },
      { name: '간주', bars: [['G', 'B7', 'Em', 'G7', 'C', 'D', 'G', 'G', 'B7', 'Em', 'B7', 'C', 'D', 'G']] },
      { name: '2절', bars: [['B7', 'Em', 'B7'], ['B7', 'Em'], ['B7', 'Em', 'C', 'D']] },
      { name: '후렴', bars: [['G', 'B7', 'Em', 'G7'], ['C', 'D', 'G'], ['G', 'B7', 'Em', 'B7'], ['C', 'D', 'G'], ['G', 'B7', 'Em', 'G7'], ['C', 'D', 'G'], ['G', 'B7', 'Em', 'B7'], ['C', 'D', 'G'], ['C', 'D', 'G']] },
    ],
  },
  'zero-plus-zero': {
    votes: 14,
    parts: [
      { name: '처음부터 끝까지', bars: [['A', 'Amaj7', 'F#sus4', 'F#'], ['Bm7'], ['E'], ['D', 'E', 'A', 'G', 'F#'], ['Bm7'], ['Dm7'], ['A', 'C#m7'], ['Em', 'F#', 'Bm7'], ['Dm7', 'C#m7'], ['Bm7', 'Dm7', 'E'], ['A', 'Amaj7', 'F#sus4', 'F#'], ['Bm7'], ['Dm7', 'E'], ['A', 'C#m7'], ['Em', 'F#', 'Bm7'], ['Dm7', 'C#m7'], ['Bm7', 'Dm7', 'E'], ['A', 'C#m7'], ['Em', 'F#', 'Bm7'], ['Dm7', 'C#m7'], ['Bm7', 'E'], ['D', 'E', 'A', 'G', 'F#', 'Bm7', 'E', 'A']] },
    ],
  },
  'no-pain': {
    votes: 6,
    parts: [
      { name: '전주', bars: [['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Cm'], ['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Cm']] },
      { name: '1절', bars: [['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Fm'], ['Bbm7'], ['Cm7'], ['Db'], ['Db'], ['Bbm7'], ['Cm7'], ['Db']] },
      { name: '후렴', bars: [['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Bbm7'], ['Eb']] },
      { name: '간주', bars: [['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Cm'], ['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Cm']] },
      { name: '2절', bars: [['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Fm'], ['Bbm7'], ['Cm7'], ['Db'], ['Db'], ['Bbm7'], ['Cm7'], ['Db']] },
      { name: '후렴', bars: [['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Fm'], ['Bbm7'], ['A'], ['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Bbm7'], ['Eb']] },
      { name: '후주', bars: [['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Cm'], ['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Cm']] },
    ],
  },
  'seasons': {
    votes: 307,
    parts: [
      { name: '전주', bars: [['Dmaj7', 'D7', 'Gmaj7', 'Gm6']] },
      { name: '1절', bars: [['Dmaj7', 'D7'], ['Gmaj7', 'Gm6'], ['Dmaj7', 'D7'], ['Gmaj7', 'Gm', 'Am', 'Bb', 'C']] },
      { name: '후렴', bars: [['Dmaj7', 'D7', 'Gmaj7', 'Gm6'], ['Dmaj7', 'D7'], ['Gmaj7', 'Gm6']] },
      { name: '기타 솔로', bars: [['Dmaj7', 'D7', 'Gmaj7', 'Gm6'], ['Dmaj7', 'D7', 'Gmaj7', 'Gm6']] },
      { name: '2절', bars: [['Dmaj7', 'D7'], ['Gmaj7', 'Gm6'], ['Am7', 'D7sus4', 'D7'], ['Gmaj7'], ['E+', 'E7'], ['Am7', 'D7sus4'], ['Gmaj7', 'Asus4/G', 'A7/G']] },
      { name: '후렴', bars: [['Dmaj7', 'D7', 'Gmaj7', 'Gm6'], ['Dmaj7', 'D7'], ['Gmaj7', 'Gm6'], ['F#m7', 'Fdim7'], ['Em7', 'A7add13']] },
      { name: '기타 솔로', bars: [['Dmaj7', 'D7', 'Gmaj7', 'Gm6'], ['Dmaj7', 'D7', 'Gmaj7', 'Gm6'], ['Gm', 'Am', 'Bb', 'C', 'Dmaj7']] },
    ],
  },
  'love': {
    votes: 159,
    parts: [
      { name: '전주', bars: [['A', 'Aaug', 'Dmaj7', 'Dm'], ['A', 'Aaug', 'Dmaj7', 'Dm']] },
      { name: '1절', bars: [['A'], ['Aaug'], ['Dmaj7', 'Dm7', 'C#m7', 'Cm7', 'F#7b13', 'Bm9'], ['Dm']] },
      { name: '브리지', bars: [['Gmaj7/A'], ['Dmaj7'], ['Gmaj7/A'], ['Dmaj7', 'G7add13', 'F#m7', 'E']] },
      { name: '후렴', bars: [['A', 'Aaug'], ['F#m7', 'B9'], ['Dmaj7', 'Dm'], ['A', 'B7'], ['Dmaj7', 'Dm']] },
      { name: '간주', bars: [['A', 'Aaug', 'Dmaj7', 'Dm'], ['A', 'Aaug', 'Dmaj7', 'Dm']] },
      { name: '2절', bars: [['Gmaj7/A'], ['Dmaj7', 'G7add13', 'G7'], ['Gmaj7/A'], ['Dmaj7', 'G7add13', 'G7']] },
      { name: '브리지', bars: [['F#m7', 'A/E', 'E', 'Dm', 'G7add13', 'F#m7'], ['E'], ['E']] },
      { name: '후렴', bars: [['A', 'Aaug'], ['F#m7', 'B9'], ['Dmaj7', 'Dm'], ['A', 'B7'], ['Dmaj7', 'Dm']] },
      { name: '후주', bars: [['A', 'Aaug', 'Dmaj7', 'Dm'], ['A', 'Aaug', 'Dmaj7', 'Dm'], ['A']] },
    ],
  },
  'forest': {
    votes: 0,
    parts: [
      { name: '전주', bars: [['D', 'D9/C', 'G', 'D/F#', 'Em7', 'Asus4']] },
      { name: '1절', bars: [['D'], ['D9/C', 'G', 'D/F#', 'Em7', 'Asus4'], ['D'], ['D9/C', 'G', 'D/F#', 'Em7', 'Asus4']] },
      { name: '후렴 직전', bars: [['Gmaj7', 'D/F#', 'Bm7'], ['Em7', 'A', 'Dmaj7'], ['Gmaj7', 'D/F#', 'B7'], ['Em7', 'Asus4', 'A7']] },
      { name: '후렴', bars: [['Gmaj7', 'F#m7'], ['Gmaj7', 'F#m7', 'D7'], ['Gmaj7', 'D/F#'], ['Bm7', 'Em7', 'Gm6']] },
      { name: '간주', bars: [['Asus4', 'A'], ['D', 'D9/C', 'G', 'D/F#', 'Em7', 'Asus4']] },
      { name: '2절', bars: [['D'], ['D9/C', 'G', 'D/F#', 'Em7', 'Asus4'], ['D'], ['D9/C', 'G', 'D/F#', 'Em7', 'Asus4']] },
      { name: '후렴 직전', bars: [['Gmaj7', 'D/F#', 'Bm7'], ['Em7', 'A', 'Dmaj7'], ['Gmaj7', 'D/F#', 'B7'], ['Em7', 'Asus4', 'A7']] },
      { name: '후렴', bars: [['Gmaj7', 'F#m7'], ['Gmaj7', 'F#m7', 'D7'], ['Gmaj7', 'D/F#'], ['Bm7', 'Em7', 'Gm6'], ['Gmaj7', 'F#m'], ['Em7', 'F#m7b5', 'D7'], ['Gmaj7', 'G/A', 'Bm7', 'E7'], ['Em7', 'Gm6']] },
      { name: '후주', bars: [['Em7', 'A7'], ['D', 'D9/C', 'G', 'D/F#', 'Em7', 'Asus4']] },
    ],
  },
  'ocean': {
    votes: 0,
    parts: [
      { name: '전주', bars: [['Db', 'Gb', 'Bbm', 'Ab', 'Gb']] },
      { name: '1절', bars: [['Db', 'Gb'], ['Db'], ['Gb'], ['Db'], ['Gb'], ['Db', 'Ab', 'Gb']] },
      { name: '후렴 직전', bars: [['Fm', 'Bbm'], ['Ebm', 'Ab'], ['Fm', 'Bbm', 'Ebm'], ['Ab']] },
      { name: '후렴', bars: [['Db', 'Fm'], ['Gb', 'Ab'], ['Db', 'Fm'], ['Gb', 'Ab'], ['Db', 'Fm'], ['Gb', 'Ab'], ['Fm', 'Bbm', 'Ebm'], ['Ab']] },
      { name: '2절', bars: [['Db', 'Gb'], ['Db'], ['Gb'], ['Db', 'Cb'], ['Bbm', 'Gbm'], ['Ab', 'Fm', 'Gb']] },
      { name: '후렴 직전', bars: [['Fm', 'Bbm'], ['Ebm', 'Ab'], ['Fm', 'Bb7', 'Ebm'], ['Ab']] },
      { name: '후렴', bars: [['Db', 'Fm'], ['Gb', 'Ab'], ['Db', 'Fm'], ['Gb', 'Ab'], ['Db', 'Fm'], ['Gb', 'Ab'], ['Fm', 'Bb7', 'Ebm', 'Ab'], ['F7', 'Bbm', 'Ab', 'Gb']] },
      { name: '후주', bars: [['Bbm', 'Ab', 'Gb'], ['Fm', 'Gb', 'Ab', 'F7', 'Bbm', 'Eb'], ['Ebm', 'Ab']] },
    ],
  },
  'for-lovers-who-hesitate': {
    votes: 40,
    parts: [
      { name: '1절', bars: [['Bb', 'Dm'], ['Eb', 'Bb'], ['Ebm', 'Dm'], ['Cm', 'F']] },
      { name: '2절', bars: [['Bb', 'Dm'], ['Eb', 'Bb'], ['Ebm', 'Dm'], ['Cm', 'F']] },
      { name: '후렴', bars: [['Bb', 'Gm'], ['Eb', 'Bb'], ['Eb', 'Dm'], ['Eb', 'Bb']] },
      { name: '3절', bars: [['Bb', 'Dm'], ['Eb', 'Bb'], ['Ebm', 'Dm'], ['Cm', 'F']] },
      { name: '후렴', bars: [['Bb', 'Gm'], ['Eb', 'Bb'], ['Eb', 'Dm'], ['Eb', 'F'], ['Bb', 'Gm'], ['Eb', 'Bb'], ['Eb', 'Dm'], ['Eb', 'Bb']] },
      { name: '브리지', bars: [['Bb', 'Gm'], ['Eb', 'F'], ['Bb', 'Gm', 'Eb'], ['F'], ['Bb', 'Gm', 'Eb'], ['F', 'Bb', 'Gm'], ['Eb'], ['F']] },
      { name: '후주', bars: [['Bb', 'Gm', 'Eb', 'F'], ['Bb']] },
    ],
  },
  'autumn-night': {
    votes: 9,
    parts: [
      { name: '전주', bars: [['Bb', 'Gm7', 'Cm9', 'F7']] },
      { name: '1절', bars: [['Bb', 'Gm7', 'Cm7', 'F7'], ['Bb', 'Gm7', 'Dm7', 'Bb7'], ['Eb', 'Bb'], ['Cm7', 'Gm7'], ['Cm7', 'F7', 'Bb']] },
      { name: '후렴', bars: [['F7', 'Bbsus4', 'Bb'], ['Gm7', 'Bdim'], ['Cm7', 'F', 'Bb', 'Bb7'], ['Eb', 'Ebm'], ['Bb', 'C'], ['Bb/F', 'Fsus4', 'F']] },
      { name: '간주', bars: [['Bb', 'Gm7', 'Cm9', 'F7']] },
      { name: '2절', bars: [['Bb', 'Gm7', 'Cm7', 'F7'], ['Bb', 'Gm7', 'Dm7', 'Bb7'], ['Eb', 'Bb'], ['Cm7', 'Gm7'], ['Cm7', 'F7', 'Bb']] },
      { name: '브리지', bars: [['Gm7', 'Cm9'], ['F7', 'Bb'], ['Gm7', 'Cm9', 'F7']] },
      { name: '후렴', bars: [['Bbsus4', 'Bb'], ['Gm7', 'Bdim'], ['Cm7', 'F', 'Bb', 'Bb7'], ['Eb', 'Ebm'], ['Bb', 'C'], ['Bb/F', 'F'], ['Bbsus4', 'Bb', 'Gm7', 'Bdim'], ['Cm7', 'F', 'Bb', 'Bb7'], ['Eb', 'Ebm', 'Bb', 'C'], ['Bb/F', 'F']] },
      { name: '후주', bars: [['Bb', 'Gm7', 'Cm9', 'F7'], ['Bb', 'Gm7', 'Cm7', 'F7', 'Bb']] },
    ],
  },
  'congratulations': {
    votes: 103,
    parts: [
      { name: '1절', bars: [['Eb'], ['Cm'], ['Ab'], ['Ebsus4'], ['Bb'], ['Ab', 'Bb'], ['Cm', 'Cm/Bb'], ['Ab', 'Bb'], ['Ab', 'Bb']] },
      { name: '후렴', bars: [['Eb', 'Bb'], ['Cm', 'Gm'], ['Ab'], ['Eb/G'], ['Ab', 'Bb'], ['Eb'], ['Bb'], ['Cm', 'Gm'], ['Ab'], ['Eb/G'], ['Ab', 'Bb']] },
      { name: '2절', bars: [['Eb', 'Bbm7'], ['Ab'], ['Eb/G'], ['Cm', 'Cm/Bb'], ['Ab', 'Bb'], ['Ab', 'Bb']] },
      { name: '후렴', bars: [['Eb', 'Bb'], ['Cm', 'Gm'], ['Ab'], ['Eb/G'], ['Ab', 'Bb'], ['Eb'], ['Bb'], ['Cm', 'Gm'], ['Ab'], ['Eb/G'], ['Ab', 'Bb'], ['Eb']] },
    ],
  },
  'time-of-our-life': {
    votes: 33,
    parts: [
      { name: '전주', bars: [['Ab', 'Bb', 'Cm', 'Eb'], ['Ab', 'Bb', 'Eb'], ['Ab', 'Bb', 'Cm', 'Eb'], ['Ab', 'Bb', 'Eb']] },
      { name: '1절', bars: [['Ab'], ['Gm'], ['Fm'], ['Eb', 'Eb5', 'F5', 'G5'], ['Ab'], ['Gm'], ['Fm'], ['Bb', 'Eb', 'Eb5', 'F5', 'G5']] },
      { name: '후렴 직전', bars: [['Cb', 'Db'], ['Eb'], ['Cb', 'Db'], ['Ab', 'Bb']] },
      { name: '후렴', bars: [['Gm', 'Cm'], ['Fm', 'G', 'Cm'], ['Eb'], ['Ab', 'Bb'], ['Gm', 'Cm'], ['Fm', 'G', 'Cm'], ['Bb'], ['Ab', 'Gm'], ['Fm', 'Bb', 'Ab']] },
      { name: '간주', bars: [['Ab', 'Bb', 'Cm', 'Eb'], ['Ab', 'Bb', 'Eb'], ['Ab', 'Bb', 'Cm', 'Eb'], ['Ab', 'Bb', 'Eb']] },
      { name: '2절', bars: [['Ab'], ['Gm'], ['Fm'], ['Eb', 'Eb5', 'F5', 'G5'], ['Ab'], ['Gm'], ['Fm'], ['Bb', 'Eb', 'Eb5', 'F5', 'G5']] },
      { name: '후렴 직전', bars: [['Cb', 'Db'], ['Eb'], ['Cb', 'Db'], ['Ab', 'Bb']] },
      { name: '후렴', bars: [['Gm', 'Cm'], ['Fm', 'G', 'Cm'], ['Gm'], ['Ab', 'Bb'], ['Gm', 'Cm'], ['Fm', 'G', 'Cm'], ['Bb'], ['Ab', 'Gm'], ['Fm', 'Bb', 'Ab']] },
      { name: '브리지', bars: [['Ab', 'Bb', 'Eb'], ['Ab', 'Bb', 'Eb'], ['Ab', 'Bb', 'Cm', 'Eb'], ['Ab', 'Bb', 'Eb']] },
      { name: '간주', bars: [['Gm', 'Cm', 'Fm', 'G', 'Cm']] },
      { name: '후렴', bars: [['Gm'], ['Ab', 'Bb'], ['Gm', 'Cm'], ['Fm', 'G', 'Cm'], ['Bb'], ['Ab', 'Gm'], ['Fm', 'Bb', 'Ab']] },
      { name: '후주', bars: [['Ab', 'Bb', 'Cm', 'Eb'], ['Ab', 'Bb', 'Eb'], ['Ab', 'Bb', 'Cm', 'Eb'], ['Ab', 'Bb', 'Eb']] },
    ],
  },
  'good-night-good-dream': {
    votes: 20,
    parts: [
      { name: '1절', bars: [['D'], ['F#'], ['Bm'], ['Bm'], ['G'], ['Gm'], ['D'], ['D'], ['D'], ['F#'], ['Bm'], ['Bm'], ['G'], ['Gm'], ['D'], ['D']] },
      { name: '후렴', bars: [['D'], ['F#'], ['Bm'], ['Bm'], ['G'], ['Gm'], ['D'], ['D'], ['D'], ['F#'], ['Bm'], ['Bm'], ['G'], ['Gm'], ['D'], ['D'], ['G'], ['Gm'], ['D'], ['D']] },
      { name: '2절', bars: [['D'], ['F#'], ['Bm'], ['Bm'], ['G'], ['Gm'], ['D'], ['D'], ['D'], ['F#'], ['Bm'], ['Bm'], ['G'], ['Gm'], ['D'], ['D']] },
      { name: '후렴', bars: [['D'], ['F#'], ['Bm'], ['Bm'], ['G'], ['Gm'], ['D'], ['D'], ['D'], ['F#'], ['Bm'], ['Bm'], ['G'], ['Gm'], ['D'], ['D']] },
      { name: '브리지', bars: [['Bm'], ['Bm(maj7)'], ['Bm7'], ['Esus2'], ['G'], ['Gm'], ['D'], ['D'], ['Bm'], ['Bm(maj7)'], ['Bm7'], ['Esus2'], ['G'], ['Gm'], ['D'], ['D']] },
      { name: '후렴', bars: [['D'], ['F#'], ['Bm'], ['Bm'], ['G'], ['Gm'], ['D'], ['D'], ['D'], ['F#'], ['Bm'], ['Bm'], ['G'], ['Gm'], ['D'], ['D']] },
    ],
  },
  'if-i-have-you-only': {
    votes: 3,
    parts: [
      { name: '전주', bars: [['A'], ['E'], ['F#m'], ['A'], ['D'], ['Dm'], ['A'], ['E']] },
      { name: '1절', bars: [['A'], ['C#m'], ['F#m'], ['A'], ['D'], ['E'], ['A'], ['A'], ['C#m'], ['F#m'], ['A'], ['D'], ['E'], ['A']] },
      { name: '후렴 직전', bars: [['Bm'], ['C#m'], ['D'], ['Dm']] },
      { name: '후렴', bars: [['A'], ['C#m'], ['F#m'], ['F#'], ['Bm'], ['D'], ['Dm'], ['A'], ['F#m'], ['Bm'], ['E']] },
      { name: '2절', bars: [['A'], ['C#m'], ['F#m'], ['A'], ['D'], ['A'], ['Bm'], ['E'], ['A'], ['C#m'], ['F#m'], ['D'], ['Bm'], ['E'], ['A']] },
      { name: '후렴', bars: [['A'], ['C#m'], ['F#m'], ['F#'], ['Bm'], ['D'], ['Dm'], ['A'], ['F#m'], ['Bm'], ['E']] },
      { name: '간주', bars: [['C'], ['Am'], ['C'], ['F'], ['G'], ['C'], ['E']] },
      { name: '후렴 직전', bars: [['Bm'], ['C#m'], ['D'], ['Dm']] },
      { name: '후렴', key: 'Bb', bars: [['Bb'], ['Dm'], ['Gm'], ['G'], ['Cm'], ['Eb'], ['Ebm'], ['Bb'], ['Gm'], ['C'], ['F'], ['Bb'], ['Dm'], ['Gm'], ['G'], ['Cm'], ['Eb'], ['Ebm'], ['Bb'], ['Gm'], ['C'], ['F']] },
      { name: '후주', key: 'Bb', bars: [['Bb'], ['D'], ['Gm'], ['F'], ['Bb'], ['Eb'], ['Ebm'], ['Bb']] },
    ],
  },
  'event-horizon': {
    votes: 3,
    parts: [
      { name: '전주', bars: [['A', 'C#', 'F#m', 'Em', 'A', 'D', 'C#m', 'B', 'D#', 'E']] },
      { name: '1절', bars: [['A'], ['C#'], ['F#m', 'Em', 'A'], ['D', 'C#m'], ['B', 'E'], ['A'], ['C#'], ['F#m', 'Em', 'A'], ['D'], ['C#m'], ['B', 'E']] },
      { name: '후렴 직전', bars: [['A#', 'A'], ['A#', 'A'], ['Bm', 'C#m', 'D', 'E']] },
      { name: '후렴', bars: [['A', 'C#'], ['F#m'], ['Em', 'A'], ['D'], ['C#m'], ['B', 'D#', 'E'], ['A', 'C#'], ['F#m'], ['Em', 'A'], ['D'], ['C#m'], ['B', 'D#', 'E'], ['E']] },
      { name: '간주', bars: [['A', 'C#', 'F#m', 'Em', 'A', 'D', 'C#m', 'B', 'D#', 'E']] },
      { name: '후렴 직전', bars: [['A#', 'A'], ['A#', 'A'], ['Bm', 'C#m', 'D', 'E']] },
      { name: '후렴', bars: [['A', 'C#'], ['F#m'], ['Em', 'A'], ['D'], ['C#m'], ['B', 'D#', 'E'], ['A', 'C#'], ['F#m'], ['Em', 'A'], ['D'], ['C#m'], ['B', 'D#', 'E'], ['E']] },
      { name: '간주', bars: [['A', 'C#', 'F#m', 'Em', 'A', 'D', 'C#m', 'B', 'D#', 'E']] },
      { name: '후렴', bars: [['A', 'C#'], ['F#m'], ['Em', 'A'], ['D'], ['C#m'], ['B', 'D#', 'E'], ['A', 'C#'], ['F#m'], ['Em', 'A'], ['D'], ['C#m'], ['B', 'D#', 'E'], ['E']] },
      { name: '간주', bars: [['A', 'C#', 'F#m', 'Em', 'A', 'D', 'C#m', 'B', 'D#', 'E']] },
      { name: '후주', bars: [['A'], ['C#', 'F#m', 'Em', 'A', 'D', 'C#m', 'B', 'D#', 'E']] },
    ],
  },
};
