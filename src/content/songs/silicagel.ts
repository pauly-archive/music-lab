/**
 * 실리카겔 곡 분석
 * 2026년 12월 조사. 키는 채보와 SongBPM이 맞는 값을 적고, 템포는 SongBPM 값을 적었다.
 * 멜로디는 싣지 않고, 가사는 구간 위치를 찾기 위한 첫머리 몇 단어만 적는다.
 */
import type { Artist } from './types';
import { AUTO_BPM, songBpm, ugChart, wiki } from './sources';

const KOWIKI = wiki('실리카겔 (밴드)', 'ko', '실리카겔_(밴드)');
const ENWIKI = wiki('Silica Gel (band)', 'en', 'Silica_Gel_(band)');

export const SILICAGEL: Artist = {
  id: 'silica-gel',
  name: '실리카겔',
  nameEn: 'Silica Gel',
  kind: 'band',
  summary:
    '2013년 안산에서 결성한 4인조 밴드입니다. 김한주, 김춘추, 김건재, 최웅희가 활동하며 인디 록, 사이키델릭 록, 아트 록을 바탕으로 합니다. 2022년 싱글 NO PAIN으로 제20회 한국대중음악상 최우수 모던록 노래를 받았습니다.',
  sources: [KOWIKI, ENWIKI],
  songs: [
    {
      id: 'no-pain',
      title: 'NO PAIN',
      artist: '실리카겔',
      release: '2022년 싱글',
      key: 'Ab',
      mode: 'major',
      bpm: 94,
      bpmNote: `SongBPM 값은 94입니다. ${AUTO_BPM}`,
      keyNote: 'SongBPM은 Ab로 봅니다. 채보에는 키 표기가 없지만 코드가 모두 Ab 장조 안의 화음입니다',
      dataNote: 'Ultimate Guitar 사용자 채보(투표 6개)를 옮겼습니다. 마디 길이가 출처에 없어 코드 하나를 한 마디로 재생합니다. 채보의 2절 뒤 반복은 줄였습니다.',
      sections: [
        {
          name: '전주',
          bars: [['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Eb'], ['Cm'], ['Cm']],
        },
        {
          name: '1절',
          cue: '내가 만든',
          bars: [['Db'], ['Eb'], ['Cm'], ['Fm'], ['Bbm7'], ['Cm7'], ['Db'], ['Db']],
        },
        {
          name: '후렴',
          cue: 'No pain, no',
          bars: [['Db'], ['Eb'], ['Cm'], ['Fm'], ['Db'], ['Bbm7'], ['Eb']],
        },
      ],
      points: [
        {
          title: 'IV, V, iii, vi',
          chords: ['Db', 'Eb', 'Cm', 'Fm'],
          text: '곡 대부분이 Db, Eb, Cm, Fm 네 코드를 돕니다. Ab 장조로 보면 IV, V, iii, vi입니다. 채보에는 으뜸화음 Ab이 나오지 않아서 해결되지 않은 채 계속 맴도는 느낌이 납니다.',
        },
        {
          title: '나란한조의 애매함',
          chords: ['Fm'],
          text: 'Fm은 Ab 장조의 vi이면서 F 단조의 으뜸화음입니다. 두 조는 같은 음을 쓰는 나란한조라서, 진행이 Fm에 머물 때는 단조처럼, Db에서 다시 시작할 때는 장조처럼 들립니다. 자동 분석은 Ab 장조로 보았습니다.',
        },
        {
          title: '근음이 한 음씩 오르는 ii7, iii7, IV',
          chords: ['Bbm7', 'Cm7', 'Db'],
          text: '1절 끝은 Bbm7, Cm7, Db으로 근음이 Bb, C, Db 순서로 한 음씩 올라갑니다. 같은 진행 안에서 단7화음이 이어져 부드럽게 쌓이다가 Db에서 다시 네 코드 순환으로 돌아갑니다.',
        },
      ],
      sources: [ugChart('No Pain', '4360790'), songBpm('NO PAIN', '@silica-gel/no-pain-zvee5'), KOWIKI, ENWIKI],
    },
  ],
};
