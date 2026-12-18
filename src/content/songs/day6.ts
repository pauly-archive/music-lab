/**
 * DAY6 곡 분석
 * 2026년 12월 조사. 키는 채보와 SongBPM을 함께 적고, 다르면 그 사실을 적었다. 템포는 SongBPM 값이다.
 * 채보가 카포를 쓰면 실제로 소리 나는 높이로 옮겼다. 멜로디는 싣지 않고, 가사는 구간 위치를 찾기 위한 첫머리 몇 단어만 적는다.
 */
import type { Artist } from './types';
import { songBpm, ugChart, wiki, karaokeVersion, chordU } from './sources';

const KOWIKI = wiki('DAY6', 'ko', 'DAY6');
const ENWIKI = wiki('Day6', 'en', 'Day6');

export const DAY6: Artist = {
  id: 'day6',
  name: '데이식스',
  nameEn: 'DAY6',
  kind: 'band',
  summary: 'JYP엔터테인먼트 소속 밴드로 2015년 9월 7일 EP The Day로 데뷔했습니다. 현재 구성원은 성진, Young K, 원필, 도운 네 명이며 팝 록과 모던 록으로 분류됩니다.',
  sources: [KOWIKI, ENWIKI],
  songs: [
    {
      id: 'congratulations',
      title: 'Congratulations',
      artist: '데이식스',
      release: '2015년 데뷔 EP The Day 타이틀곡',
      key: 'Eb',
      mode: 'major',
      bpm: 90,
      bpmNote: 'Karaoke Version의 원곡 템포 반주 음원이 90이고, ChordU 자동 분석도 89.85입니다. SongBPM은 두 배인 180으로 잡았습니다.',
      keyNote: 'Ultimate Guitar 채보(카포 1, D 모양)와 SongBPM 모두 Eb',
      capo: '출처 채보는 1프렛에 카포를 끼우고 D 모양으로 칩니다. 여기서는 실제로 소리 나는 Eb 장조로 옮겨 적었습니다.',
      dataNote: 'Ultimate Guitar 사용자 채보(투표 103개)를 실제 음높이로 옮겼습니다. 채보의 한 줄을 한 마디로 재생합니다.',
      sections: [
        {
          name: '1절',
          cue: '이제는 연락조차',
          bars: [['Eb'], ['Cm'], ['Ab'], ['Ebsus4'], ['Bb'], ['Ab', 'Bb'], ['Cm', 'Cm/Bb'], ['Ab', 'Bb'], ['Ab', 'Bb']],
        },
        {
          name: '후렴',
          cue: 'Congratulations 넌',
          bars: [['Eb', 'Bb'], ['Cm', 'Gm'], ['Ab'], ['Eb/G'], ['Ab', 'Bb'], ['Eb'], ['Bb'], ['Cm', 'Gm'], ['Ab'], ['Eb/G'], ['Ab', 'Bb']],
        },
        {
          name: '2절',
          cue: '어때 그 남잔',
          bars: [['Eb', 'Bbm7'], ['Ab'], ['Eb/G'], ['Cm', 'Cm/Bb'], ['Ab', 'Bb'], ['Ab', 'Bb']],
        },
      ],
      points: [
        {
          title: '캐논 진행',
          chords: ['Eb', 'Bb', 'Cm', 'Gm', 'Ab', 'Eb/G'],
          text: '후렴는 Eb, Bb, Cm, Gm, Ab, Eb/G, Ab, Bb입니다. 도수로는 I, V, vi, iii, IV, I, IV, V이며 파헬벨의 캐논과 같은 순서라 캐논 진행이라고 부릅니다. Eb/G로 베이스를 G에 두어 Ab, G, Ab으로 베이스가 한 음씩 움직입니다.',
        },
        {
          title: '내려가는 베이스 Cm, Cm/Bb, Ab',
          chords: ['Cm', 'Cm/Bb', 'Ab'],
          text: 'Cm/Bb은 Cm 화음 아래에 Bb을 둔 것입니다. 베이스가 C, Bb, Ab으로 한 음씩 내려가며 Ab, Bb으로 이어집니다.',
        },
        {
          title: '2절의 v7',
          chords: ['Bbm7'],
          text: '2절 첫 마디는 Eb 다음에 Bb이 아니라 Bbm7이 옵니다. 딸림화음의 3음 D가 Db으로 내려간 단조 v7입니다. 이끔음이 사라져 같은 진행이 덜 밝고 차분하게 들립니다.',
        },
      ],
      sources: [ugChart('Congratulations', 'day6/congratulations-chords-1769598', '카포 1'), songBpm('Congratulations', '@day6/congratulations-4qxrRXIfz1'), karaokeVersion('Congratulations', 'day6/congratulations'), chordU('Congratulations 노래방 반주', 'tj노래방-congratulations-데이식스-congratulations-day6-tj-karaoke-id_qaGWsZje0Fc'), KOWIKI, ENWIKI],
    },
    {
      id: 'time-of-our-life',
      title: '한 페이지가 될 수 있게',
      titleEn: 'Time of Our Life',
      artist: '데이식스',
      release: '2019년 EP The Book of Us : Gravity 수록',
      key: 'Eb',
      mode: 'major',
      bpm: 175,
      bpmNote: 'SongBPM과 ChordU 자동 분석이 모두 175입니다.',
      keyNote: 'Ultimate Guitar 채보(카포 1, D 모양)는 Eb, SongBPM은 Ab로 서로 다릅니다. 여기서는 채보를 따라 Eb으로 분석합니다',
      capo: '출처 채보는 1프렛에 카포를 끼우고 D 모양으로 칩니다. 여기서는 실제로 소리 나는 Eb 장조로 옮겨 적었습니다.',
      dataNote: 'Ultimate Guitar 사용자 채보(투표 33개)를 실제 음높이로 옮겼습니다. 채보의 한 줄을 한 마디로 재생합니다. 1절 끝의 파워코드 연결은 뺐습니다. 채보의 Bb 모양은 Eb 장조에 맞게 Cb으로 적었습니다.',
      sections: [
        {
          name: '전주',
          bars: [
            ['Ab', 'Bb', 'Cm', 'Eb'],
            ['Ab', 'Bb', 'Eb'],
          ],
        },
        {
          name: '1절',
          cue: '솔직히 말할게',
          bars: [['Ab'], ['Gm'], ['Fm'], ['Eb'], ['Ab'], ['Gm'], ['Fm'], ['Bb', 'Eb']],
        },
        {
          name: '후렴 직전',
          cue: 'All about you',
          bars: [['Cb', 'Db'], ['Eb'], ['Cb', 'Db'], ['Ab', 'Bb']],
        },
        {
          name: '후렴',
          cue: '아름다운 청춘의',
          bars: [['Gm', 'Cm'], ['Fm', 'G', 'Cm'], ['Eb'], ['Ab', 'Bb'], ['Gm', 'Cm'], ['Fm', 'G', 'Cm'], ['Bb'], ['Ab', 'Gm'], ['Fm', 'Bb', 'Ab']],
        },
      ],
      points: [
        {
          title: 'IV, V, vi, I',
          chords: ['Ab', 'Bb', 'Cm', 'Eb'],
          text: '전주는 Ab, Bb, Cm, Eb입니다. 버금딸림에서 출발해 딸림을 지나 vi로 갔다가 으뜸에 닿습니다. 으뜸화음이 마지막에 와서 시작부터 앞으로 밀고 나가는 느낌이 납니다.',
        },
        {
          title: '내려가는 IV, iii, ii, I',
          chords: ['Ab', 'Gm', 'Fm', 'Eb'],
          text: '1절는 Ab, Gm, Fm, Eb으로 근음이 한 음씩 내려갑니다. 같은 조 안의 화음만 쓰면서 베이스가 음계를 따라 걷는 진행입니다.',
        },
        {
          title: '단조에서 빌린 ♭VI, ♭VII',
          chords: ['Cb', 'Db', 'Eb'],
          text: '후렴 직전의 Cb, Db, Eb은 Eb 단조에서 빌린 ♭VI, ♭VII에서 으뜸으로 오릅니다. 조 밖의 음 Gb, Cb, Db이 들어와 장조 안에서 크게 열리는 소리가 납니다.',
        },
        {
          title: '후렴는 vi 중심',
          chords: ['G', 'Cm'],
          text: '후렴는 Cm 쪽으로 자주 돌아갑니다. G는 Eb 장조 밖의 B를 가진 V/vi라서 다음 Cm을 잠시 으뜸처럼 들리게 합니다. 이 때문에 후렴는 같은 조인데도 단조처럼 들립니다.',
        },
      ],
      sources: [ugChart('Time Of Our Life', 'day6/time-of-our-life-chords-2765686', '카포 1'), songBpm('Time of Our Life', '@day6/time-of-our-life-rkPaD1_Gh4'), chordU('한 페이지가 될 수 있게 반주', 'clean-instrumental-day6-데이식스-time-of-our-life-한-페이지가-될-수-있게--id_MOFlOIScLi4'), KOWIKI, ENWIKI],
    },
  ],
};
