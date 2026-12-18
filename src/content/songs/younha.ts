/**
 * 윤하 곡 분석
 * 2026년 12월 조사. 키는 채보와 SongBPM을 함께 적고, 다르면 그 사실을 적었다. 템포는 SongBPM 값이다.
 * 멜로디는 싣지 않고, 가사는 구간 위치를 찾기 위한 첫머리 몇 단어만 적는다.
 */
import type { Artist } from './types';
import { AUTO_BPM, songBpm, ugChart, wiki } from './sources';

const KOWIKI = wiki('윤하', 'ko', '윤하');
const ENWIKI = wiki('Younha', 'en', 'Younha');

export const YOUNHA: Artist = {
  id: 'younha',
  name: '윤하',
  nameEn: 'Younha',
  kind: 'solo',
  summary: '2004년 9월 일본에서 싱글 유비키리로 데뷔한 가수입니다. 밴드가 아닌 솔로 가수이며 장르는 팝 록과 발라드로 분류됩니다. 2022년 사건의 지평선이 써클 디지털 차트 1위에 올랐습니다.',
  sources: [KOWIKI, ENWIKI],
  songs: [
    {
      id: 'event-horizon',
      title: '사건의 지평선',
      titleEn: 'Event Horizon',
      artist: '윤하',
      release: '2022년 리패키지 앨범 END THEORY : Final Edition 타이틀곡',
      key: 'A',
      mode: 'major',
      bpm: 98,
      bpmNote: `SongBPM 값은 98입니다. ${AUTO_BPM}`,
      keyNote: 'Ultimate Guitar 채보 두 개는 모두 A, SongBPM은 B로 서로 다릅니다. 여기서는 채보를 따라 A로 분석합니다',
      dataNote: 'Ultimate Guitar 사용자 채보 두 개(투표 3개, 0개)를 맞춰 보고 둘이 같은 부분만 실었습니다. 두 채보는 이 사이의 화음을 서로 다르게 적었습니다. 채보의 한 줄을 한 마디로 재생합니다.',
      sections: [
        {
          name: '후렴 앞부분',
          cue: '저기, 사라진',
          bars: [['A', 'C#'], ['F#m'], ['Em', 'A'], ['D']],
        },
        {
          name: '후렴 끝',
          bars: [['B', 'E']],
          note: '두 채보 모두 B 계열 화음을 거쳐 E로 갑니다. 앞 마디는 C#m과 A로 서로 다르게 적혀 있어 뺐습니다.',
        },
      ],
      points: [
        {
          title: '세컨더리 도미넌트 C#',
          chords: ['C#', 'F#m'],
          text: 'A 장조의 3도 화음은 원래 C#m입니다. 이 곡은 E#을 가진 C# 장화음을 써서 다음 F#m으로 끌고 갑니다. vi로 향하는 V/vi입니다.',
        },
        {
          title: 'IV로 잠깐 옮겨 가기',
          chords: ['Em', 'A', 'D'],
          text: 'Em, A, D를 D 장조의 눈으로 보면 ii, V, I입니다. A 장조 밖의 G를 가진 Em이 나오면서 잠시 D가 으뜸처럼 들립니다. 원래 조에서 D는 IV이므로, 버금딸림 쪽으로 잠깐 조성을 옮긴 것입니다.',
        },
        {
          title: 'V/V에서 V로',
          chords: ['B', 'E'],
          text: '후렴 끝의 B는 A 장조 밖의 D#을 가진 V/V입니다. D#이 E로 끌려 올라가 딸림화음 E에 닿고, 다음 후렴의 A로 돌아갑니다.',
        },
      ],
      sources: [
        ugChart('사건의 지평선 Event Horizon', '4205752'),
        ugChart('사건의 지평선 Event Horizon', '6618083', '카포 2'),
        songBpm('Event Horizon', '@younha/event-horizon-ZmWblphSrI'),
        KOWIKI,
        ENWIKI,
      ],
    },
  ],
};
