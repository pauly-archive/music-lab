/**
 * 잔나비 곡 분석
 * 2026년 12월 조사. 키는 채보와 SongBPM이 맞는 값을 적고, 템포는 SongBPM 값을 적었다.
 * 채보가 카포를 쓰면 실제로 소리 나는 높이로 옮겼다. 멜로디는 싣지 않고, 가사는 구간 위치를 찾기 위한 첫머리 몇 단어만 적는다.
 */
import type { Artist } from './types';
import { AUTO_BPM, songBpm, ugChart, wiki, chordU } from './sources';

const KOWIKI = wiki('잔나비 (밴드)', 'ko', '잔나비_(밴드)');
const ENWIKI = wiki('Jannabi (band)', 'en', 'Jannabi_(band)');

export const JANNABI: Artist = {
  id: 'jannabi',
  name: '잔나비',
  nameEn: 'Jannabi',
  kind: 'band',
  summary:
    '2012년 결성해 2014년 공식 데뷔한 밴드입니다. 현재 구성원은 최정훈과 김도형이며 인디 록과 모던 록으로 분류됩니다. 2019년 정규 2집 전설의 타이틀곡 주저하는 연인들을 위해가 써클 디지털 차트 1위에 올랐습니다.',
  sources: [KOWIKI, ENWIKI],
  songs: [
    {
      id: 'for-lovers-who-hesitate',
      title: '주저하는 연인들을 위해',
      titleEn: 'For Lovers Who Hesitate',
      artist: '잔나비',
      release: '2019년 정규 2집 전설 타이틀곡',
      key: 'Bb',
      mode: 'major',
      bpm: 74,
      meter: '6/8',
      bpmNote: '6/8박자 곡이라 한 마디를 점4분음표 두 박으로 셉니다. SongBPM은 74, UkuTabs는 6/8박자에 약 68로 안내합니다. ChordU 자동 분석은 두 배인 148로 잡았습니다.',
      keyNote: 'Ultimate Guitar 채보(카포 3, G 모양)와 SongBPM 모두 Bb',
      capo: '출처 채보는 3프렛에 카포를 끼우고 G 모양으로 칩니다. 여기서는 실제로 소리 나는 Bb 장조로 옮겨 적었습니다. 카포 3을 고르면 채보의 모양이 보입니다.',
      dataNote: 'Ultimate Guitar 사용자 채보(투표 40개)를 실제 음높이로 옮겼습니다. 채보의 한 줄을 한 마디로 재생합니다.',
      sections: [
        {
          name: '1절',
          cue: '나는 읽기',
          bars: [
            ['Bb', 'Dm'],
            ['Eb', 'Bb'],
            ['Ebm', 'Dm'],
            ['Cm', 'F'],
          ],
        },
        {
          name: '후렴',
          cue: '그러다 밤이',
          bars: [
            ['Bb', 'Gm'],
            ['Eb', 'Bb'],
            ['Eb', 'Dm'],
            ['Eb', 'Bb'],
          ],
        },
        {
          name: '브리지',
          cue: '피고 지는',
          bars: [['Bb', 'Gm'], ['Eb', 'F'], ['Bb', 'Gm', 'Eb'], ['F']],
        },
      ],
      points: [
        {
          title: 'IV 대신 iv',
          chords: ['Ebm', 'Dm'],
          text: '1절 셋째 마디는 Eb이 아니라 Ebm으로 시작합니다. Bb 단조에서 빌린 iv입니다. 앞 마디 Eb의 G가 Ebm에서 Gb으로, 다음 Dm에서 F로 반음씩 내려갑니다.',
        },
        {
          title: 'I, iii, IV, I',
          chords: ['Bb', 'Dm', 'Eb'],
          text: '1절는 Bb, Dm, Eb, Bb으로 시작합니다. Dm은 Bb과 두 음을 공유해 으뜸의 느낌을 이어 가고, Eb에서 버금딸림으로 넘어갔다가 다시 Bb으로 돌아옵니다.',
        },
        {
          title: 'ii, V로 다음 구간 열기',
          chords: ['Cm', 'F'],
          text: '1절 끝의 Cm, F는 ii에서 V로 가는 진행입니다. 딸림화음 F가 다음 구간 첫 Bb으로 이끕니다.',
        },
      ],
      sources: [ugChart('For Lovers Who Hesitate', '2845853', '카포 3'), songBpm('For Lovers Who Hesitate', '@jannabi/for-lovers-who-hesitate'), { label: 'UkuTabs: For Lovers Who Hesitate (6/8박자 안내)', url: 'https://ukutabs.com/pt/j/jannabi/for-lovers-who-hesitate-%EC%A3%BC%EC%A0%80%ED%95%98%EB%8A%94-%EC%97%B0%EC%9D%B8%EB%93%A4%EC%9D%84-%EC%9C%84%ED%95%B4/' }, chordU('주저하는 연인들을 위해 MV', 'mv-jannabi-잔나비-for-lovers-who-hesitate-주저하는-연인들을-위해--id_GdoNGNe5CSg'), KOWIKI, ENWIKI],
    },
    {
      id: 'autumn-night',
      title: '가을밤에 든 생각',
      titleEn: 'A Thought on an Autumn Night',
      artist: '잔나비',
      release: '2020년 11월 EP 잔나비 소곡집 I 수록',
      key: 'Bb',
      mode: 'major',
      bpm: 74,
      bpmNote: `SongBPM 값은 74입니다. ${AUTO_BPM}`,
      keyNote: 'Ultimate Guitar 채보(카포 1, A 모양)와 SongBPM 모두 Bb',
      capo: '출처 채보는 1프렛에 카포를 끼우고 A 모양으로 칩니다. 여기서는 실제로 소리 나는 Bb 장조로 옮겨 적었습니다.',
      dataNote: 'Ultimate Guitar 사용자 채보(투표 9개)를 실제 음높이로 옮겼습니다. 채보의 한 줄을 한 마디로 재생합니다. 채보의 A#dim은 Bb 장조에 맞게 Bdim으로 적었습니다.',
      sections: [
        { name: '전주', bars: [['Bb', 'Gm7', 'Cm9', 'F7']] },
        {
          name: '1절',
          cue: '머나먼 별빛',
          bars: [
            ['Bb', 'Gm7', 'Cm7', 'F7'],
            ['Bb', 'Gm7', 'Dm7', 'Bb7'],
            ['Eb', 'Bb'],
            ['Cm7', 'Gm7'],
            ['Cm7', 'F7', 'Bb'],
          ],
        },
        {
          name: '후렴',
          cue: '새까만 밤하늘을',
          bars: [
            ['F7', 'Bbsus4', 'Bb'],
            ['Gm7', 'Bdim'],
            ['Cm7', 'F', 'Bb', 'Bb7'],
            ['Eb', 'Ebm'],
            ['Bb', 'C'],
            ['Bb/F', 'Fsus4', 'F'],
          ],
        },
      ],
      points: [
        {
          title: 'I, vi, ii, V',
          chords: ['Bb', 'Gm7', 'Cm7', 'F7'],
          text: '전주와 1절는 Bb, Gm7, Cm7, F7을 돕니다. 근음이 5도씩 내려가며 으뜸으로 돌아오는, 오래된 팝과 재즈에서 흔한 순환입니다.',
        },
        {
          title: 'IV로 가는 Bb7',
          chords: ['Bb7', 'Eb'],
          text: '1절 둘째 마디 끝의 Bb7은 으뜸화음에 단7음 Ab을 더한 것입니다. 이 Ab 때문에 Bb7이 Eb의 딸림7화음처럼 들려서 다음 Eb으로 자연스럽게 넘어갑니다.',
        },
        {
          title: '경과 화음 Bdim',
          chords: ['Gm7', 'Bdim', 'Cm7'],
          text: '후렴의 Gm7, Bdim, Cm7은 베이스가 G, B, C로 올라갑니다. Bdim은 Cm으로 이끄는 이끔음 화음이라 짧게 지나가며 Cm7을 강조합니다.',
        },
        {
          title: 'IV, iv, I',
          chords: ['Eb', 'Ebm', 'Bb'],
          text: '후렴 뒷부분은 Eb, Ebm을 거쳐 Bb으로 돌아옵니다. 장조의 IV에서 단조의 iv로 바뀌며 G가 Gb으로, 다시 F로 내려갑니다. 이어지는 C는 F로 가는 V/V이고, Bb/F와 Fsus4를 지나 F에서 마무리합니다.',
        },
      ],
      sources: [ugChart('A Thought On An Autumn Night', '4402055', '카포 1'), songBpm('A Thought on an Autumn Night', '@jannabi/a-thought-on-an-autumn-night'), KOWIKI, ENWIKI],
    },
  ],
};
