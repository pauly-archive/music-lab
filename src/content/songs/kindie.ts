/**
 * 한국 인디 밴드 곡 분석
 *
 * 2026년 12월 조사. 활동 시작 연도와 지역은 MusicBrainz 기록으로, 발매 정보는 Shazam 곡 페이지로 확인했다.
 * 코드는 Ultimate Guitar 사용자 채보를 실제 소리 높이로 옮겼고, 코드 길이는 ChordU 음원 자동 분석을 채보 줄에 맞춰 손으로 정리했다.
 * 템포는 SongBPM, Shazam, ChordU 세 곳을 비교해 둘 이상이 같은 값을 골랐다. 가사는 싣지 않는다.
 */
import type { Source } from '@/content/metal/types';
import type { FullSong } from './full';
import type { Artist } from './types';
import { songBpm, ugChart } from './sources';

const mbArtist = (name: string, id: string): Source => ({ label: `MusicBrainz: ${name}`, url: `https://musicbrainz.org/artist/${id}` });
const shazam = (title: string, path: string): Source => ({ label: `Shazam: ${title} (발매 정보와 템포)`, url: `https://www.shazam.com/${path}` });

const EVERYTHING_LOOP = ['F#', 'A#7', 'D#m7', 'C#m7', 'B', 'C#', 'F#'];
const EVERYTHING_HOOK = [['F#', 'A#7', 'D#m7'], ['C#m7', 'B'], ['C#', 'F#']];
const EVERYTHING_BRIDGE = ['B', 'C#', 'Ddim', 'D#m7', 'B', 'Bm'];
const GONDRY_LOOP = ['A', 'Amaj7', 'A7', 'D', 'E'];
const GONDRY_VERSE = [['A', 'Amaj7'], ['A7', 'D', 'E']];
const GONDRY_CHORUS_TAIL = [['A'], ['Amaj7'], ['A7'], ['D'], ['A'], ['Amaj7'], ['A7'], ['D']];

const EVERYTHING_PARTS = {
  intro: { name: '전주', bars: [EVERYTHING_LOOP, EVERYTHING_LOOP] },
  hook: { name: '후렴', bars: [...EVERYTHING_HOOK, ...EVERYTHING_HOOK] },
  verse: { name: '1절', bars: [['F#', 'A#7', 'D#m7'], ['C#m7', 'B', 'C#', 'F#'], EVERYTHING_LOOP] },
  bridge: { name: '브리지', bars: [EVERYTHING_BRIDGE, EVERYTHING_BRIDGE] },
  inter: { name: '간주', bars: [EVERYTHING_LOOP, EVERYTHING_LOOP] },
  outro: { name: '후주', bars: [...EVERYTHING_HOOK, ...EVERYTHING_HOOK, EVERYTHING_LOOP] },
};

const GONDRY_PARTS = {
  intro: { name: '전주', bars: [GONDRY_LOOP, GONDRY_LOOP] },
  verse: { name: '1절', bars: [...GONDRY_VERSE, ...GONDRY_VERSE, ...GONDRY_VERSE, ...GONDRY_VERSE] },
  inter: { name: '간주', bars: [GONDRY_LOOP, GONDRY_LOOP] },
  verse2: { name: '2절', bars: [['A'], ['Amaj7'], ['A7', 'D', 'E'], ['A'], ['Amaj7'], ['A7', 'D', 'E'], ['A'], ['Amaj7', 'A7', 'D', 'E'], ['A'], ['Amaj7'], ['A7', 'D']] },
  chorus: { name: '후렴', bars: [['E', 'A', 'Amaj7'], ['A7'], ['D'], ['A', 'Amaj7'], ['A7'], ['D'], ...GONDRY_CHORUS_TAIL] },
  bridge: { name: '브리지', bars: [['A', 'Amaj7', 'A7', 'D'], ['A', 'Amaj7', 'A7']] },
  chorus2: { name: '후렴', bars: [['A', 'Amaj7'], ['A7'], ['D'], ['A', 'Amaj7'], ['A7'], ['D'], ...GONDRY_CHORUS_TAIL] },
  outro: { name: '후주', bars: [GONDRY_LOOP, GONDRY_LOOP, ['A']] },
};

export const BLACKSKIRTS: Artist = {
  id: 'blackskirts',
  name: '검정치마',
  nameEn: 'The Black Skirts',
  kind: 'solo',
  summary: '서울에서 활동을 시작한 한 사람의 활동명입니다. MusicBrainz에는 밴드가 아닌 개인으로 올라 있습니다.',
  sources: [mbArtist('검정치마', 'a697464c-69b1-4bbc-88cc-570c025a25e5')],
  songs: [
    {
      id: 'everything',
      title: 'Everything',
      artist: '검정치마',
      release: '2017년 앨범 TEAM BABY',
      key: 'F#',
      mode: 'major',
      bpm: 120,
      bpmNote: 'SongBPM(Spotify 분석) 120, Shazam 119입니다. ChordU 자동 분석은 절반인 60으로 잡아, 코드 길이도 두 배로 늘려 적었습니다.',
      keyNote: 'ChordU 자동 분석이 F#이고, 채보도 F#에서 시작해 F#으로 끝나는 F# 장조 코드로 이루어져 있습니다.',
      capo: '출처 채보는 2프렛에 카포를 끼우고 E 장조 모양으로 칩니다. 여기서는 실제로 소리 나는 F# 장조로 옮겨 적었습니다.',
      dataNote: 'Ultimate Guitar 사용자 채보 하나(투표 41개)를 옮겼습니다. 다른 공개 채보로 교차 확인하지 못했으므로 실제 음원과 다를 수 있습니다. 같은 이름의 구간은 처음 나오는 것만 실었고, 곡 전체는 전곡 모드에 있습니다.',
      sections: [EVERYTHING_PARTS.intro, EVERYTHING_PARTS.hook, EVERYTHING_PARTS.verse, EVERYTHING_PARTS.bridge, EVERYTHING_PARTS.inter, EVERYTHING_PARTS.outro],
      points: [
        { title: 'vi로 끌고 가는 A#7', chords: ['F#', 'A#7', 'D#m7'], text: 'F# 장조에서 iii 자리의 화음은 원래 A#m입니다. 여기서는 3음을 올린 A#7을 써서 vi인 D#m7의 딸림화음, 곧 V7/vi로 만들었습니다. A#7의 3음 C𝄪(건반으로는 D)이 다음 화음의 D#으로 반음 올라가며 풀립니다.' },
        { title: '반음씩 오르는 베이스', chords: ['C#', 'Ddim', 'D#m7'], text: '브리지의 C#, Ddim, D#m7은 베이스가 C#, D, D#으로 반음씩 올라갑니다. 가운데 Ddim은 조 밖의 화음이지만 두 화음 사이를 잇는 경과 화음이라 길게 머물지 않습니다.' },
        { title: '단조에서 빌려 온 iv', chords: ['B', 'Bm'], text: '브리지 끝의 B 다음 Bm은 같은 으뜸음의 F# 단조에서 빌려 온 iv입니다. B 화음의 D#이 D로 반음 내려가면서 밝던 소리가 잠깐 어두워집니다.' },
      ],
      sources: [ugChart('Everything', '1996167', '카포 2'), songBpm('Everything', '@the-black-skirts/everything'), shazam('Everything', 'en-us/song/1242155576/everything')],
    },
  ],
};

export const HYUKOH: Artist = {
  id: 'hyukoh',
  name: '혁오',
  nameEn: 'HYUKOH',
  kind: 'band',
  summary: '2014년 5월 서울에서 결성된 밴드입니다.',
  sources: [mbArtist('혁오', '8b64a68f-eb63-48dd-80d9-1c2abcdf1970')],
  songs: [
    {
      id: 'gondry',
      title: '공드리',
      titleEn: 'Gondry',
      artist: '혁오',
      release: '2015년 EP 22',
      key: 'A',
      mode: 'major',
      bpm: 80,
      bpmNote: 'SongBPM(Spotify 분석) 80, ChordU 자동 분석 80입니다. Shazam은 두 배인 160으로 적고 있습니다.',
      keyNote: 'ChordU 자동 분석이 A이고, 채보도 A에서 시작하는 A 장조 코드로 이루어져 있습니다.',
      dataNote: 'Ultimate Guitar 사용자 채보 하나(투표 53개)를 옮겼습니다. 다른 공개 채보로 교차 확인하지 못했으므로 실제 음원과 다를 수 있습니다. 후주 마지막의 A 한 마디는 채보에 없고, ChordU 음원 분석에서 곡이 A로 길게 끝나는 것을 보고 붙였습니다. 같은 이름의 구간은 처음 나오는 것만 실었고, 곡 전체는 전곡 모드에 있습니다.',
      sections: [GONDRY_PARTS.intro, GONDRY_PARTS.verse, GONDRY_PARTS.inter, GONDRY_PARTS.verse2, GONDRY_PARTS.chorus, GONDRY_PARTS.bridge, GONDRY_PARTS.outro],
      points: [
        { title: '반음씩 내려가는 안쪽 성부', chords: ['A', 'Amaj7', 'A7', 'D'], text: 'A, Amaj7, A7은 베이스가 A에 머문 채로 위쪽 음만 A, G#, G로 반음씩 내려갑니다. 이 선은 다음 D 화음의 F#까지 이어집니다.' },
        { title: 'IV로 가는 딸림화음', chords: ['A7', 'D'], text: 'A7의 G는 A 장조에 없는 음입니다. A7은 D 장조의 딸림7화음처럼 들려서 IV인 D로 자연스럽게 넘어가고, 이런 화음을 V7/IV라고 부릅니다.' },
        { title: '마디 끝에 잠깐 나오는 V', chords: ['D', 'E', 'A'], text: '반복 끝에 E가 한 박만 나와 다시 A로 돌아갑니다. 짧지만 V에서 I로 가는 움직임이라 반복의 끝을 분명하게 알려 줍니다.' },
      ],
      sources: [ugChart('공드리', 'hyukoh/gondry-chords-1768614'), songBpm('Gondry', '@hyukoh/gondry'), shazam('Gondry', 'song/1450779937/gondry')],
    },
  ],
};

export const KINDIE_FULL: Record<string, FullSong> = {
  'everything': {
    votes: 41,
    parts: [EVERYTHING_PARTS.intro, EVERYTHING_PARTS.hook, EVERYTHING_PARTS.verse, EVERYTHING_PARTS.bridge, EVERYTHING_PARTS.hook, EVERYTHING_PARTS.inter, EVERYTHING_PARTS.outro],
  },
  'gondry': {
    votes: 53,
    parts: [GONDRY_PARTS.intro, GONDRY_PARTS.verse, GONDRY_PARTS.inter, GONDRY_PARTS.verse2, GONDRY_PARTS.chorus, GONDRY_PARTS.bridge, GONDRY_PARTS.chorus2, GONDRY_PARTS.outro],
  },
};
