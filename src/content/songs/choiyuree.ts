/**
 * 최유리 곡 분석
 * 2026년 12월 조사. 키는 채보와 SongBPM이 맞는 값을 적고, 템포는 SongBPM 값을 적었다.
 * 멜로디는 싣지 않고, 가사는 구간 위치를 찾기 위한 첫머리 몇 단어만 적는다.
 */
import type { Artist } from './types';
import { AUTO_BPM, songBpm, ugChart, wiki, chordU } from './sources';

const KOWIKI = wiki('최유리 (가수)', 'ko', '최유리_(가수)');
const ENWIKI = wiki('Choi Yu-ree', 'en', 'Choi_Yu-ree');

export const CHOIYUREE: Artist = {
  id: 'choi-yu-ree',
  name: '최유리',
  nameEn: 'Choi Yu-ree',
  kind: 'solo',
  summary:
    '2020년 2월 EP 동그라미로 데뷔한 싱어송라이터입니다. 밴드가 아닌 솔로 가수이며, 한국어 위키백과는 장르를 포크, 블루스, 발라드로 적습니다. 숲과 바다는 2022년 8월 앨범 유영에 함께 실렸습니다.',
  sources: [KOWIKI, ENWIKI],
  songs: [
    {
      id: 'forest',
      title: '숲',
      titleEn: 'Forest',
      artist: '최유리',
      release: '2022년 앨범 유영 수록',
      key: 'D',
      mode: 'major',
      bpm: 114,
      bpmNote: 'SongBPM과 ChordU 자동 분석이 모두 114입니다.',
      keyNote: 'Ultimate Guitar 채보와 SongBPM 모두 D',
      dataNote: 'Ultimate Guitar 사용자 채보를 옮겼습니다. 투표가 아직 없는 채보라 실제 음원과 다를 수 있습니다. 마디 길이가 출처에 없어 코드 하나를 한 마디로 재생합니다.',
      sections: [
        {
          name: '1절',
          cue: '난 저기',
          bars: [['D'], ['D9/C'], ['G'], ['D/F#'], ['Em7'], ['Asus4']],
        },
        {
          name: '후렴 직전',
          words: ['터', '돼', null, '지나치~', '날', null, '널', '돼', null, '보며', null, null],
          cue: '길을 터',
          bars: [['Gmaj7'], ['D/F#'], ['Bm7'], ['Em7'], ['A'], ['Dmaj7'], ['Gmaj7'], ['D/F#'], ['B7'], ['Em7'], ['Asus4'], ['A7']],
        },
        {
          name: '후렴',
          words: ['숲이', null, '높은', null, null, '하나라~', null, '이제', '가라앉~', null],
          cue: '아, 숲이',
          bars: [['Gmaj7'], ['F#m7'], ['Gmaj7'], ['F#m7'], ['D7'], ['Gmaj7'], ['D/F#'], ['Bm7'], ['Em7'], ['Gm6']],
        },
      ],
      points: [
        {
          title: '내려가는 베이스',
          chords: ['D', 'D9/C', 'D/F#', 'Em7'],
          text: '1절는 D, D9/C, G, D/F#, Em7로 이어집니다. 베이스가 D, C로 내려간 뒤 G를 지나 F#, E로 다시 내려갑니다. D9/C는 D7의 7음 C를 베이스에 둔 자리바꿈이라 G로 가려는 힘이 있습니다.',
        },
        {
          title: 'sus4에서 7화음으로',
          chords: ['Asus4', 'A7'],
          text: 'Asus4의 4음 D가 3음 C#으로 내려가며 A7이 됩니다. 기대를 한 번 늦춘 뒤 딸림7화음으로 후렴를 엽니다.',
        },
        {
          title: '세컨더리 도미넌트 B7',
          chords: ['B7', 'Em7'],
          text: 'D 장조의 vi는 Bm인데 후렴 직전 뒷부분에는 B7이 나옵니다. 조 밖의 D#이 E로 끌려 올라가므로 다음 Em7이 해결처럼 들립니다. 앞에서 Bm7로 갔던 자리를 B7로 바꿔 긴장을 키운 것입니다.',
        },
        {
          title: '후렴 끝의 iv',
          chords: ['Gm6'],
          text: '후렴는 Gm6로 끝납니다. D 단조에서 빌린 iv이며, G 장화음의 B가 Bb으로 내려가 한 번 그늘을 만든 뒤 다시 D로 돌아갑니다.',
        },
      ],
      sources: [ugChart('숲 Forest', '6291527'), songBpm('Forest', '@choi-yuree/forest-trQUooup63'), chordU('숲 가사 영상', 'lyric-video-최유리-숲--id_7ihLv8_Vd-4'), KOWIKI, ENWIKI],
    },
    {
      id: 'ocean',
      title: '바다',
      titleEn: 'Ocean',
      artist: '최유리',
      release: '2022년 앨범 유영 수록',
      key: 'Db',
      mode: 'major',
      bpm: 44,
      bpmNote: `SongBPM 값은 44입니다. ${AUTO_BPM}`,
      keyNote: 'Ultimate Guitar 채보는 Db, SongBPM은 C#/Db로 같은 조',
      dataNote:
        'Ultimate Guitar 사용자 채보를 옮겼습니다. 투표가 아직 없는 채보라 실제 음원과 다를 수 있습니다. 마디 길이가 출처에 없어 코드 하나를 한 마디로 재생합니다. 채보의 B는 Db 장조에 맞게 Cb으로 적었습니다.',
      sections: [
        { name: '전주', bars: [['Db'], ['Gb'], ['Bbm'], ['Ab'], ['Gb']] },
        {
          name: '1절',
          cue: '오늘도 그댄',
          bars: [['Db'], ['Gb'], ['Db'], ['Gb'], ['Db'], ['Gb'], ['Db'], ['Ab'], ['Gb']],
        },
        {
          name: '후렴 직전',
          cue: '네가 그',
          bars: [['Fm'], ['Bbm'], ['Ebm'], ['Ab'], ['Fm'], ['Bbm'], ['Ebm'], ['Ab']],
        },
        {
          name: '후렴',
          cue: '우리 한',
          bars: [['Db'], ['Fm'], ['Gb'], ['Ab'], ['Db'], ['Fm'], ['Gb'], ['Ab'], ['Fm'], ['Bbm'], ['Ebm'], ['Ab']],
        },
        {
          name: '2절',
          cue: '언젠가 우리',
          bars: [['Db'], ['Gb'], ['Db'], ['Gb'], ['Db'], ['Cb'], ['Bbm'], ['Gbm'], ['Ab'], ['Fm'], ['Gb']],
        },
        {
          name: '2절 후렴 직전',
          cue: '네가 그',
          bars: [['Fm'], ['Bbm'], ['Ebm'], ['Ab'], ['Fm'], ['Bb7'], ['Ebm'], ['Ab']],
        },
      ],
      points: [
        {
          title: '5도씩 내려가는 iii, vi, ii, V',
          chords: ['Fm', 'Bbm', 'Ebm', 'Ab'],
          text: '후렴 직전의 Fm, Bbm, Ebm, Ab은 근음이 완전5도씩 내려갑니다. 5도권을 따라 한 칸씩 으뜸음 쪽으로 다가가므로 마지막 Ab 다음의 Db이 자연스러운 도착점이 됩니다.',
        },
        {
          title: 'I, iii, IV, V',
          chords: ['Db', 'Fm', 'Gb', 'Ab'],
          text: '후렴는 Db, Fm, Gb, Ab을 반복합니다. 으뜸에서 시작해 버금딸림과 딸림을 거쳐 다시 으뜸으로 돌아오는 단순한 순환입니다.',
        },
        {
          title: '2절에서 빌려 온 화음',
          chords: ['Cb', 'Gbm', 'Bb7'],
          text: '2절에는 1절에 없던 화음이 나옵니다. Cb은 Db 단조에서 빌린 ♭VII, Gbm은 iv입니다. 2절 후렴 직전의 Bb7은 Ebm으로 향하는 세컨더리 도미넌트 V7/ii입니다. 같은 자리라도 2절에서 색을 더 짙게 바꿉니다.',
        },
      ],
      sources: [ugChart('바다 Ocean', '6061550'), songBpm('Ocean', '@choi-yuree/ocean-CKssMptza-'), KOWIKI, ENWIKI],
    },
  ],
};
