/** 밴드가 공개 라이선스로 배포한 원곡과 악기별 녹음. */
export type StemId = 'drums' | 'guitar' | 'bass' | 'piano' | 'vocals' | 'marimba' | 'sax';

export const STEM_LABELS: Record<StemId, string> = {
  drums: '드럼', guitar: '기타', bass: '베이스', piano: '건반', vocals: '보컬', marimba: '마림바', sax: '색소폰',
};
export interface BandRecording {
  id: string;
  title: string;
  album: string;
  albumYear: number;
  genre: string;
  duration: number;
  stemDuration: number;
  bpm: number;
  stemSlug: string;
  stems: StemId[];
  kitUrl: string;
  audioUrl: string;
  recordingSource: string;
  albumSource: string;
  trackSource: string;
  points: { title: string; body: string }[];
}

export const BAND_ARTIST = "Lorenzo's Music";
export const BAND_ARTIST_SOURCE = 'https://www.lorenzosmusic.com/about/';
export const BAND_LICENSE = 'CC BY-SA 4.0';
export const BAND_LICENSE_URL = 'https://creativecommons.org/licenses/by-sa/4.0/';
export const BAND_REMIX_SOURCE = 'https://lorenzosmusic.blocsonic.com/';

export const BAND_RECORDINGS: BandRecording[] = [
  {
    id: 'lorenzos-music-if-i-was-alone',
    title: 'If I was alone',
    album: 'If I was alone EP',
    albumYear: 2024,
    genre: '인디 록, 포스트 록',
    duration: 192,
    stemDuration: 191.771020,
    bpm: 125.775,
    stemSlug: 'if-i-was-alone',
    stems: ['drums', 'guitar', 'bass', 'piano', 'vocals', 'marimba'],
    kitUrl: 'https://s3.wasabisys.com/blocsonic/remix-kits/2024-lorenzosmusic/LorenzosMusic-IfIwasalone-RemixKit-blocSonic.zip',
    audioUrl: 'https://faircamp.lorenzosmusic.com/if-i-was-alone-ep-if-i-was-alone/mp3-v7/UML6I9pkznk/Lorenzo%27s%20Music%20-%20If%20I%20was%20alone.mp3',
    recordingSource: 'https://faircamp.lorenzosmusic.com/if-i-was-alone-ep-if-i-was-alone/index.html',
    albumSource: 'https://faircamp.lorenzosmusic.com/if-i-was-alone-ep/',
    trackSource: 'https://freemusicarchive.org/music/Lorenzos_Music/single/if-i-was-alone/',
    points: [
      { title: '기타와 베이스', body: '기타와 베이스가 서로 다른 음역에서 움직이는 부분을 골라 듣습니다. 베이스의 낮은 음을 따라가며 기타가 어떻게 공간을 채우는지 비교합니다.' },
      { title: '보컬과 드럼', body: '보컬이 노래할 때 뒤에서 드럼이 박을 유지하는 방식에 집중합니다. 건반과 마림바가 더해지는 소리도 구분해 봅니다.' },
    ],
  },
  {
    id: 'lorenzos-music-friction-called-quest',
    title: 'Friction called quest',
    album: 'Friction',
    albumYear: 2025,
    genre: '로파이 록, 펑크 블루스',
    duration: 154,
    stemDuration: 154.285714,
    bpm: 98,
    stemSlug: 'friction-called-quest',
    stems: ['drums', 'guitar', 'bass', 'piano', 'vocals', 'sax'],
    kitUrl: 'https://s3.wasabisys.com/blocsonic/remix-kits/2024-lorenzosmusic/LorenzosMusic-Frictioncalledquest-RemixKit-blocSonic.zip',
    audioUrl: 'https://faircamp.lorenzosmusic.com/friction-friction-called-quest/mp3-v7/SB-sbO8hrMc/12%20Lorenzo%27s%20Music%20-%20Friction%20called%20quest.mp3',
    recordingSource: 'https://faircamp.lorenzosmusic.com/friction-friction-called-quest/index.html',
    albumSource: 'https://faircamp.lorenzosmusic.com/friction/index.html',
    trackSource: 'https://freemusicarchive.org/music/Lorenzos_Music/single/friction-called-quest/',
    points: [
      { title: '셔플 리듬', body: '드럼과 베이스의 셔플 그루브에 맞춰 박을 세어 봅니다. 균등한 8분음표 리듬과 어떻게 다르게 들리는지 비교합니다.' },
      { title: '합주와 음색', body: '기타, 피아노, 바리톤 색소폰과 보컬이 겹치는 부분을 듣습니다. 악기별 음색이 합주에서 어떻게 대비되는지 확인합니다.' },
    ],
  },
];
