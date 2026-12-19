/**
 * 한로로 곡 분석
 *
 * 2026년 12월 조사. 키와 템포는 두 곳 이상에서 일치한 값만 적었다.
 * 코드 진행은 사용자 채보 사이트의 자료를 옮긴 것이며, 멜로디는 싣지 않고, 가사는 구간 첫머리 몇 단어만 적었다.
 * 마디 길이가 출처에 없을 때는 출처의 한 줄을 한 마디로 보았다.
 */
import type { Source } from '@/content/metal/types';
import type { Artist, Song } from './types';
import { HANRORO_MORE, HANRORO_UNCHARTED } from './hanroro-more';

const KOWIKI: Source = { label: '한국어 위키백과: 한로로', url: 'https://ko.wikipedia.org/wiki/%ED%95%9C%EB%A1%9C%EB%A1%9C' };
const ENWIKI: Source = { label: 'Wikipedia: Hanroro', url: 'https://en.wikipedia.org/wiki/Hanroro' };

const INFO = {
  id: 'hanroro',
  name: '한로로',
  nameEn: 'HANRORO',
  kind: 'solo' as const,
  summary:
    '2022년 3월 싱글 입춘으로 데뷔한 대한민국의 싱어송라이터입니다. 인디 록, 팝 록, 얼터너티브 록을 바탕으로 청춘의 불안과 성장을 다룬 노랫말로 알려져 있습니다. EP로 이상비행(2023), 집(2024), 자몽살구클럽(2025)을 발표했습니다.',
  sources: [KOWIKI, ENWIKI],
};

const SONGS: Song[] = [
  {
    id: 'ipchun',
    title: '입춘',
    titleEn: 'Let Me Love My Youth',
    artist: '한로로',
    release: '2022년 데뷔 싱글',
    key: 'F',
    mode: 'major',
    bpm: 80,
    bpmNote: 'Shazam 80, Chordify 81',
    keyNote: 'Ultimate Guitar와 Chordify 모두 F',
    dataNote: 'Ultimate Guitar에 올라온 사용자 채보 하나(투표 6개)를 옮겼습니다. 다른 공개 채보가 없어 교차 확인하지 못했으므로 실제 음원과 다를 수 있습니다.',
    sections: [
      { name: '전주', words: [null, '얼어붙~', null, '말', '근거가', null], cue: '얼어붙은 마음에', bars: [['F'], ['F'], ['G'], ['Am'], ['Bb', 'C']] },
      { name: '후렴 직전', words: ['바삐', null, '봄', '이번엔', null], cue: '바삐 오가던', bars: [['F'], ['G'], ['Am'], ['Bb', 'C']] },
      { name: '후렴', words: ['아슬히', null, '피울', null, '이', null, null, '초라한', null, null, null, null, null], cue: '아슬히 고개', bars: [['F', 'Am'], ['Bb', 'Bbm'], ['F', 'Am', 'A'], ['Bb', 'Bbm'], ['F', 'Am', 'Bb', 'Bbm']] },
      { name: '브리지', words: ['아슬히', null, '피울', null], cue: '아슬히 고개', bars: [['F', 'Am'], ['Bb', 'Bbm']] },
      {
        name: '마지막 후렴', words: ['아슬히', null, '피울', null, '이', null, null, '선물할~', null], cue: '아슬히 고개',
        key: 'F#',
        bars: [['F#', 'A#m'], ['B', 'Bm'], ['F#', 'A#m', 'A#7'], ['B', 'Bm']],
        note: '출처는 Gb, Bbm, B, Bm, Bb7처럼 두 표기를 섞어 적었습니다. 같은 음이므로 여기서는 F# 장조 표기로 통일했습니다.',
      },
      { name: '후주', words: ['시들', '돌아봐~'], cue: '이 벅찬', key: 'F#', bars: [['B'], ['Bm']], note: '출처 채보는 IV에서 iv로 바뀌며 끝납니다.' },
    ],
    points: [
      {
        title: '장조 안의 단조 화음 iv',
        chords: ['Bbm'],
        text: 'F 장조의 IV는 Bb인데 후렴에서 곧바로 Bbm으로 바뀝니다. Bbm은 같은 으뜸음의 F 단조에서 빌려 온 차용화음입니다. Bb의 3음 D가 Db로 반음 내려가고, 다음 F 화음의 C로 다시 반음 내려가며 안쪽 성부가 D, Db, C로 미끄러집니다. 밝은 장조 안에 잠깐 그늘이 지는 소리가 여기서 나옵니다.',
      },
      {
        title: 'I, iii, IV, iv',
        chords: ['F', 'Am', 'Bb', 'Bbm'],
        text: '후렴의 뼈대는 F, Am, Bb, Bbm입니다. Am은 F와 두 음을 공유하는 으뜸 대리 화음이라 F의 느낌을 이어 가고, Bb에서 버금딸림으로 넘어간 뒤 Bbm이 색을 바꿉니다.',
      },
      {
        title: '조 밖의 장화음 G와 A',
        chords: ['G', 'A'],
        text: 'G는 F 장조에 없는 B음을, A는 C#음을 가집니다. 엔진은 각각 V/V와 V/vi로 분류합니다. 다만 G는 C가 아니라 Am으로, A는 Dm이 아니라 Bb로 이어지므로 해결을 위한 도미넌트라기보다 밝은 색을 잠깐 더하는 역할에 가깝습니다. 분류 이름과 실제 쓰임이 다를 수 있다는 좋은 예입니다.',
      },
      {
        title: '반음 위로 올리는 전조',
        chords: ['F#', 'A#7'],
        text: '마지막 후렴는 F에서 반음 위 F#으로 조를 옮깁니다. 진행의 모양은 그대로 두고 전체를 반음 올려 마지막 후렴에 힘을 싣는 흔한 방법입니다. 새 조에서 A#7은 vi로 향하는 V7/vi입니다.',
      },
    ],
    sources: [
      { label: 'Ultimate Guitar: 입춘 Chords (사용자 채보)', url: 'https://tabs.ultimate-guitar.com/tab/5948060' },
      { label: 'Shazam: Let Me Love My Youth', url: 'https://www.shazam.com/song/1613687889/let-me-love-my-youth' },
      { label: 'Chordify: 입춘 (자동 분석)', url: 'https://chordify.net/chords/mv-hanlolo-hanroro-ibchun-let-me-love-my-youth-official-music-video-poclanos' },
      KOWIKI,
    ],
  },
  {
    id: 'landing-in-love',
    title: '사랑하게 될 거야',
    titleEn: 'Landing in Love',
    artist: '한로로',
    release: '2023년 첫 EP 이상비행 수록',
    key: 'G',
    mode: 'major',
    bpm: 93,
    bpmNote: 'Shazam 93, ChordU 93.2, Chordify 94',
    keyNote: 'Chordify와 UkuTabs 모두 G',
    dataNote:
      'Ultimate Guitar 사용자 채보(투표 27개)의 구간 이름과 코드를 옮겼습니다. UkuTabs도 같은 자리에 B7을 적습니다. 채보의 한 줄을 한 마디로 보되 1절 끝의 일곱 코드 줄은 다른 줄과 같은 모양으로 둘로 나누었고, 한 줄로만 적힌 간주와 반복되는 마지막 후렴은 줄였습니다.',
    sections: [
      { name: '1절', words: ['영원을', '꿈꾸던', null, '슬퍼하~', '날까지~', null, '오늘의', '나에게', '피하지', '자라난', '무던함~', null, null], cue: '영원을 꿈꾸던', bars: [['G', 'B7', 'Em'], ['C', 'D', 'G'], ['G', 'B7', 'Em', 'B7'], ['C', 'D', 'G']] },
      { name: '후렴', words: ['그곳의', '울었는~', null, '이곳의', '알기에', '후회로', '유리잔~', null, null, '아아아', '뭐가', '났길래', null, '그토록', '휘몰아~', null, '그럼에~', '불구하~', '용서하~', null, '사랑하~', '거야', null], cue: '그곳의 나는', bars: [['B7', 'Em', 'B7'], ['B7', 'Em'], ['B7', 'Em', 'C', 'D'], ['G', 'B7', 'Em', 'G7'], ['C', 'D', 'G'], ['G', 'B7', 'Em', 'B7'], ['C', 'D', 'G']] },
      { name: '2절', words: ['아파했~', '되는', null, '불안한', '쥐여주~', '깨진', '눈물', null, null], cue: '아파했지만 또', bars: [['B7', 'Em', 'B7'], ['B7', 'Em'], ['B7', 'Em', 'C', 'D']] },
      { name: '마지막 후렴', words: ['아아아', '뭐가', '났길래', null, '그토록', '휘몰아~', null, '그럼에~', '불구하~', '용서하~', null, '사랑하~', '거야', null, '사랑하~', '거야', null], cue: '아아아, 뭐가', bars: [['G', 'B7', 'Em', 'G7'], ['C', 'D', 'G'], ['G', 'B7', 'Em', 'B7'], ['C', 'D', 'G'], ['C', 'D', 'G']] },
    ],
    points: [
      {
        title: '세컨더리 도미넌트 B7',
        chords: ['B7', 'Em'],
        text: 'G 장조의 3도 화음은 원래 Bm입니다. 이 곡은 3음을 반음 올린 B7을 써서 G 장조 밖의 D#음을 만듭니다. D#은 바로 위 E로 끌려 올라가므로 B7 다음에 오는 Em이 해결처럼 들립니다. 이런 화음을 vi로 향하는 세컨더리 도미넌트, V7/vi라고 부릅니다.',
      },
      {
        title: 'B7과 Em을 오가는 후렴 시작',
        chords: ['B7', 'Em'],
        text: '후렴과 2절은 B7과 Em을 몇 번 오간 뒤에야 C, D로 넘어갑니다. 곡의 중심은 G인데 이 동안은 Em이 잠시 중심처럼 들려서 분위기가 어두워집니다.',
      },
      {
        title: 'IV로 가는 G7',
        chords: ['G7', 'C'],
        text: '후렴의 G, B7, Em 다음에 G7이 나옵니다. 으뜸화음에 단7음 F를 더하면 C의 딸림7화음처럼 들려서 다음 C로 자연스럽게 넘어갑니다.',
      },
      {
        title: 'IV, V, I로 닫기',
        chords: ['C', 'D', 'G'],
        text: '줄마다 C, D, G로 끝납니다. 버금딸림, 딸림, 으뜸 순서로 가는 가장 기본적인 마침입니다.',
      },
    ],
    sources: [
      { label: 'Ultimate Guitar: 사랑하게 될 거야 Chords (사용자 채보)', url: 'https://tabs.ultimate-guitar.com/tab/5734544' },
      { label: 'ChordU: 사랑하게 될 거야 (템포)', url: 'https://chordu.com/chords-tabs--mv-%ED%95%9C%EB%A1%9C%EB%A1%9C-hanroro-%EC%82%AC%EB%9E%91%ED%95%98%EA%B2%8C-%EB%90%A0-%EA%B1%B0%EC%95%BC-landing-in-love--id_h0KIWaUEIgQ' },
      { label: 'UkuTabs: Landing in Love (G 장조 편곡)', url: 'https://ukutabs.com/h/hanroro/landing-in-love-%EC%82%AC%EB%9E%91%ED%95%98%EA%B2%8C-%EB%90%A0-%EA%B1%B0%EC%95%BC/' },
      { label: 'Shazam: 사랑하게 될 거야', url: 'https://www.shazam.com/ko-kr/song/1703196825/%EC%82%AC%EB%9E%91%ED%95%98%EA%B2%8C-%EB%90%A0-%EA%B1%B0%EC%95%BC' },
      { label: '벅스: 사랑하게 될 거야', url: 'https://music.bugs.co.kr/track/32944687' },
      KOWIKI,
    ],
  },
  {
    id: 'zero-plus-zero',
    title: '0+0',
    artist: '한로로',
    release: '2025년 EP 자몽살구클럽 수록',
    key: 'A',
    mode: 'major',
    bpm: 68,
    bpmNote: 'Shazam 68입니다. ChordU 자동 분석은 두 배인 135.8과 135.7로 잡았습니다.',
    keyNote: 'Ultimate Guitar, UkuTabs, 악보바다 모두 A',
    capo: '출처 채보는 2프렛에 카포를 끼우고 G 모양으로 칩니다. 여기서는 실제로 소리 나는 A 장조로 옮겨 적었습니다.',
    dataNote: 'Ultimate Guitar 사용자 채보를 실제 음높이로 옮겼습니다. UkuTabs의 코드 목록과 일치합니다. 채보에 1절, 후렴 같은 구간 이름이 없어서, 곡 안의 위치에 따라 앞부분, 중간 부분, 뒷부분, 끝으로 나누었습니다.',
    sections: [
      { name: '앞부분', words: ['검은', '눈동자~', '사각지~', null, '겨울', '파라다~'], cue: '검은 눈동자의', bars: [['A', 'Amaj7', 'F#sus4', 'F#'], ['Bm7'], ['E']] },
      { name: '중간 부분', words: ['앞서가~', null, '머리가', null, null, '간지럽~', '내일이'], bars: [['D', 'E', 'A', 'G', 'F#'], ['Bm7'], ['Dm7']] },
      { name: '뒷부분', words: ['난', null, '같은', '생각이~', null, '저', '우리는', '우리가', null, null], bars: [['A', 'C#m7'], ['Em', 'F#', 'Bm7'], ['Dm7', 'C#m7'], ['Bm7', 'Dm7', 'E']] },
      { name: '끝', bars: [['D', 'E', 'A', 'G'], ['F#', 'Bm7', 'E', 'A']] },
    ],
    points: [
      {
        title: 'sus4에서 장화음으로',
        chords: ['F#sus4', 'F#'],
        text: 'F#sus4의 4음 B가 3음 A#으로 반음 내려가며 F# 장화음이 됩니다. F#은 A 장조 밖의 A#을 가진 V/ii라서 다음 Bm7로 강하게 이끕니다. sus4가 기대를 만들고 장화음이 그 기대를 방향으로 바꾸는 두 단계입니다.',
      },
      {
        title: '빌려 온 iv7과 반음 하행',
        chords: ['Dm7', 'C#m7'],
        text: 'A 장조의 IV는 D인데 이 곡은 Dm7을 씁니다. A 단조에서 빌린 iv7입니다. 이어지는 Dm7, C#m7은 근음이 반음 내려가며 차용화음에서 조 안의 iii7로 돌아옵니다.',
      },
      {
        title: 'ii로 잠깐 가는 조바꿈 느낌',
        chords: ['Em', 'F#', 'Bm7'],
        text: 'Em, F#, Bm7을 B 단조의 눈으로 보면 iv, V, i입니다. 곡 전체는 A 장조지만 이 세 코드 동안은 Bm이 임시 으뜸음처럼 들립니다. 이것을 일시적 조성화, 토니시제이션이라고 합니다.',
      },
      {
        title: '근음이 한 음씩 내려가는 A, G, F#',
        chords: ['G'],
        text: 'D, E, A 다음에 G와 F#이 이어져 근음이 A, G, F#으로 내려갑니다. G는 A 장조 밖의 ♭VII로, 단조나 믹솔리디안에서 빌려 온 화음입니다.',
      },
    ],
    sources: [
      { label: 'Ultimate Guitar: 0 Plus 0 Chords (사용자 채보, 카포 2)', url: 'https://tabs.ultimate-guitar.com/tab/6001217' },
      { label: 'Shazam: 0+0 (BPM 68)', url: 'https://www.shazam.com/en-us/song/1828393595/0plus0' },
      { label: 'ChordU: 0+0 가사 영상 (자동 분석 템포)', url: 'https://chordu.com/chords-tabs--x-id_AXx3pu6YQmQ' },
      { label: 'ChordU: 0+0 다른 가사 영상 (자동 분석 템포)', url: 'https://chordu.com/chords-tabs--x-id_xMx3R4HHrME' },
      { label: 'UkuTabs: 0+0 (A 장조 코드 목록)', url: 'https://ukutabs.com/h/hanroro/00-0-plus-0-zero-plus-zero/' },
      { label: '악보바다: 0+0', url: 'https://www.akbobada.com/musicDetail.html?musicID=96956&partTabGubun=M' },
      { label: '벅스: 0+0', url: 'https://music.bugs.co.kr/track/33625951' },
      KOWIKI,
    ],
  },
];

// 위의 세 곡을 목록 위에 두고, 나머지 곡은 더보기 안에 둔다
export const HANRORO: Artist = { ...INFO, songs: [...SONGS, ...HANRORO_MORE], featured: ['landing-in-love', 'ipchun'], uncharted: HANRORO_UNCHARTED };
