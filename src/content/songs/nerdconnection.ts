/**
 * 너드커넥션 곡 분석
 * 2026년 12월 조사. 키는 채보와 SongBPM이 맞는 값을 적고, 템포는 SongBPM 값을 적었다.
 * 채보가 카포를 쓰면 실제로 소리 나는 높이로 옮겼다. 멜로디는 싣지 않고, 가사는 구간 위치를 찾기 위한 첫머리 몇 단어만 적는다.
 */
import type { Artist } from './types';
import { AUTO_BPM, songBpm, ugChart, wiki, chordU } from './sources';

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
    {
      id: 'if-i-have-you-only',
      title: '그대만 있다면',
      titleEn: 'If I Have You Only',
      artist: '너드커넥션',
      release: '2023년 8월 싱글 / 영화 여름날 우리와 함께 낸 곡',
      key: 'A',
      mode: 'major',
      bpm: 138,
      bpmNote: `SongBPM 값은 138입니다. ${AUTO_BPM}`,
      keyNote: 'Ultimate Guitar 채보와 SongBPM 모두 A',
      dataNote: 'Ultimate Guitar 사용자 채보(투표 3개)를 옮겼습니다. 마디 길이가 출처에 없어 코드 하나를 한 마디로 재생합니다. 채보 후반에 다른 조로 옮겨 가는 간주와 후주는 싣지 않았습니다.',
      sections: [
        {
          name: '전주',
          bars: [['A'], ['E'], ['F#m'], ['A'], ['D'], ['Dm'], ['A'], ['E']],
        },
        {
          name: '1절',
          words: ['사랑해~', '떠난다~', '그대의', '수', null, null, null],
          cue: '날 사랑해서',
          bars: [['A'], ['C#m'], ['F#m'], ['A'], ['D'], ['E'], ['A']],
        },
        { name: '후렴 직전', words: ['너와의', '조금씩', '날', null], cue: '온통 너와의', bars: [['Bm'], ['C#m'], ['D'], ['Dm']] },
        {
          name: '후렴',
          words: ['이대로', '나를', '안돼요', null, null, '세상의', '잃어도', '괜찮아~', '있다면', '그대만', null],
          cue: '이대로 내',
          bars: [['A'], ['C#m'], ['F#m'], ['F#'], ['Bm'], ['D'], ['Dm'], ['A'], ['F#m'], ['Bm'], ['E']],
        },
      ],
      points: [
        {
          title: 'IV에서 iv로',
          chords: ['D', 'Dm', 'A'],
          text: '전주와 후렴에서 D 다음에 Dm이 오고 A로 돌아갑니다. F#이 F로 내려갔다가 E로 다시 내려가는 반음 하행으로, A 단조에서 빌린 iv입니다.',
        },
        {
          title: '단화음을 장화음으로 바꾸기',
          chords: ['F#m', 'F#', 'Bm'],
          text: '후렴에서 F#m이 F#으로 바뀝니다. 3음 A가 A#으로 반음 올라 Bm으로 향하는 V/ii가 됩니다. 같은 근음에서 3음만 바꿔 다음 화음으로 가는 힘을 만듭니다.',
        },
        {
          title: '한 음씩 오르는 ii, iii, IV',
          chords: ['Bm', 'C#m', 'D'],
          text: '후렴 직전는 Bm, C#m, D로 근음이 B, C#, D로 오릅니다. 마지막 Dm이 후렴 직전에 그늘을 한 번 더 만듭니다.',
        },
      ],
      sources: [ugChart('그대만 있다면', '5319192'), songBpm('If I Have You Only', '@nerd-connection/if-i-have-you-only-my-love-x-nerd-connection-MCejKZlf6O'), KOWIKI, ENWIKI],
    },
  ],
};
