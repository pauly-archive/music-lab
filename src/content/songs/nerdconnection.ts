/**
 * 너드커넥션 곡 분석
 * 2026년 12월 조사. 키는 채보와 SongBPM이 맞는 값을 적고, 템포는 SongBPM 값을 적었다.
 * 채보가 카포를 쓰면 실제로 소리 나는 높이로 옮겼다. 멜로디는 싣지 않고, 가사는 구간 위치를 찾기 위한 첫머리 몇 단어만 적는다.
 */
import type { Artist } from './types';
import { songBpm, ugChart, wiki, chordU } from './sources';

const KOWIKI = wiki('너드커넥션', 'ko', '너드커넥션');
const ENWIKI = wiki('Nerd Connection', 'en', 'Nerd_Connection');

export const NERDCONNECTION: Artist = {
  id: 'nerd-connection',
  name: '너드커넥션',
  nameEn: 'Nerd Connection',
  kind: 'band',
  summary: '서영주, 최승원, 박재현, 신연태로 이루어진 4인조 밴드입니다. 2018년 싱글 Hymn of the Birds로 데뷔했고, 영어 위키백과는 장르를 얼터너티브 록으로 적습니다. 소속사는 유어썸머입니다.',
  sources: [KOWIKI, ENWIKI],
  songs: [
    {
      id: 'good-night-good-dream',
      title: '좋은 밤 좋은 꿈',
      titleEn: 'Good Night Good Dream',
      artist: '너드커넥션',
      release: '2020년 발표',
      key: 'D',
      mode: 'major',
      bpm: 130,
      bpmNote: 'SongBPM은 130, ChordU는 절반인 65로 잡아 자동 분석 값끼리 두 배 차이가 납니다. 여기서는 130으로 재생합니다. 너무 빠르게 들리면 빠르기를 65로 낮춰 보세요.',
      keyNote: 'Ultimate Guitar 채보(카포 2, C 모양)와 SongBPM 모두 D',
      capo: '출처 채보는 2프렛에 카포를 끼우고 C 모양으로 칩니다. 여기서는 실제로 소리 나는 D 장조로 옮겨 적었습니다. 카포 2를 고르면 채보의 모양이 보입니다.',
      dataNote: 'Ultimate Guitar 사용자 채보(투표 20개)를 실제 음높이로 옮겼습니다. 채보가 한 줄에 네 마디씩 적어 코드 하나를 한 마디로 재생합니다.',
      sections: [
        {
          name: '1절과 후렴',
          words: ['많은', '다', '보아도', null, '마음은', '없어요', null, null],
          cue: '저 많은 별을',
          bars: [['D'], ['F#'], ['Bm'], ['Bm'], ['G'], ['Gm'], ['D'], ['D']],
        },
        {
          name: '브리지',
          words: ['까만', '다', '지나고', null, '사라질', '테지만', null, null],
          cue: '까만 밤이',
          bars: [['Bm'], ['Bm(maj7)'], ['Bm7'], ['Esus2'], ['G'], ['Gm'], ['D'], ['D']],
        },
      ],
      points: [
        {
          title: '세컨더리 도미넌트 F#',
          chords: ['F#', 'Bm'],
          text: 'D 장조의 3도 화음은 원래 F#m입니다. 이 곡은 A#을 가진 F# 장화음을 써서 다음 Bm으로 강하게 끌고 갑니다. vi로 향하는 V/vi입니다.',
        },
        {
          title: 'IV에서 iv로',
          chords: ['G', 'Gm', 'D'],
          text: 'G, Gm, D는 버금딸림에서 같은 근음의 단화음을 거쳐 으뜸으로 돌아갑니다. B, Bb, A로 이어지는 반음 하행이 곡 전체에서 반복됩니다.',
        },
        {
          title: '한 음만 내려가는 Bm, Bm(maj7), Bm7',
          chords: ['Bm', 'Bm(maj7)', 'Bm7'],
          text: '브리지는 Bm을 유지한 채 근음 B 위의 한 음만 B, A#, A로 내려갑니다. 화음 이름은 바뀌지만 다른 음은 그대로라 같은 자리에서 색만 천천히 변합니다.',
        },
      ],
      sources: [ugChart('좋은 밤 좋은 꿈', '4255321', '카포 2'), songBpm('Good Night Good Dream', '@nerd-connection/good-night-good-dream-fpGDlaCP8D'), chordU('좋은 밤 좋은 꿈 음원', 'audio-nerd-connection-너드커넥션-좋은-밤-좋은-꿈-gngd--id_H2ncCtw2YxA'), KOWIKI, ENWIKI],
    },
  ],
};
