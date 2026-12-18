/**
 * wave to earth 곡 분석
 * 2026년 12월 조사. 키는 채보와 SongBPM을 함께 적고, 다르면 그 사실을 적었다. 템포는 SongBPM 값이다.
 * 멜로디는 싣지 않고, 가사는 구간 위치를 찾기 위한 첫머리 몇 단어만 적는다.
 */
import type { Artist } from './types';
import { AUTO_BPM, songBpm, ugChart, wiki, karaokeVersion } from './sources';

const KOWIKI = wiki('웨이브 투 어스', 'ko', '웨이브_투_어스');
const ENWIKI = wiki('Wave to Earth', 'en', 'Wave_to_Earth');

export const WAVETOEARTH: Artist = {
  id: 'wave-to-earth',
  name: '웨이브 투 어스',
  nameEn: 'wave to earth',
  kind: 'band',
  summary: '2019년 결성한 3인조 밴드입니다. 김다니엘, 신동규, 차순종이 활동하며 인디 록과 소프트 록으로 분류됩니다. 2019년 8월 싱글 Wave를 냈고 레이블은 Wavy입니다.',
  sources: [KOWIKI, ENWIKI],
  songs: [
    {
      id: 'seasons',
      title: 'seasons',
      artist: '웨이브 투 어스',
      release: '발매 정보 확인 안 됨',
      key: 'D',
      mode: 'major',
      bpm: 61,
      bpmNote: 'Karaoke Version의 원곡 템포 반주 음원이 61이고, SongBPM 자동 분석은 60입니다.',
      keyNote: 'Ultimate Guitar 채보와 Karaoke Version의 원곡 조는 D이고, SongBPM만 G로 봅니다',
      dataNote: 'Ultimate Guitar 사용자 채보(투표 307개)를 옮겼습니다. 채보의 한 줄을 한 마디로 재생합니다.',
      sections: [
        {
          name: '전주',
          bars: [
            ['Dmaj7', 'D7'],
            ['Gmaj7', 'Gm6'],
          ],
        },
        {
          name: '1절',
          cue: "I can't be",
          bars: [
            ['Dmaj7', 'D7'],
            ['Gmaj7', 'Gm6'],
            ['Dmaj7', 'D7'],
            ['Gmaj7', 'Gm', 'Am', 'Bb', 'C'],
          ],
        },
        {
          name: '2절',
          cue: "I can't be",
          bars: [['Dmaj7', 'D7'], ['Gmaj7', 'Gm6'], ['Am7', 'D7sus4', 'D7'], ['Gmaj7'], ['E+', 'E7'], ['Am7', 'D7sus4'], ['Gmaj7', 'Asus4/G', 'A7/G']],
        },
        {
          name: '후렴 끝',
          cue: "But I'll pray",
          bars: [
            ['Dmaj7', 'D7'],
            ['Gmaj7', 'Gm6'],
            ['F#m7', 'Fdim7'],
            ['Em7', 'A7add13'],
          ],
        },
      ],
      points: [
        {
          title: '7음 하나로 방향 바꾸기',
          chords: ['Dmaj7', 'D7'],
          text: 'Dmaj7의 7음 C#이 반음 내려가 C가 되면 D7이 됩니다. D7은 G로 가려는 딸림7화음이라 다음 Gmaj7이 잠깐 으뜸처럼 들립니다. 자동 분석이 이 곡을 G로 본 것도 이 움직임 때문일 수 있습니다.',
        },
        {
          title: 'IV에서 iv로',
          chords: ['Gmaj7', 'Gm6'],
          text: 'Gmaj7 다음에 Gm6가 옵니다. G의 3음 B가 Bb으로 반음 내려가며 D 단조에서 빌린 iv가 됩니다. 매 마디 반복되는 이 반음 하나가 곡의 나른한 색을 만듭니다.',
        },
        {
          title: '단조에서 빌린 화음으로 오르기',
          chords: ['Gm', 'Am', 'Bb', 'C'],
          text: '1절 끝은 Gm, Am, Bb, C로 한 음씩 올라 다시 Dmaj7에 닿습니다. 네 화음 모두 D 단조의 음으로 이루어진 차용화음입니다. 특히 Bb과 C는 ♭VI과 ♭VII이며, ♭VII에서 I로 가는 마침은 록과 팝에서 자주 들립니다.',
        },
        {
          title: '반음씩 내려가는 F#m7, Fdim7, Em7',
          chords: ['F#m7', 'Fdim7', 'Em7'],
          text: '후렴 끝에서 근음이 F#, F, E로 반음씩 내려갑니다. 가운데 Fdim7은 두 화음을 잇는 경과 화음입니다. 그다음 A7add13이 딸림 역할을 하며 처음의 Dmaj7로 돌아갑니다.',
        },
      ],
      sources: [ugChart('Seasons', 'wave-to-earth/seasons-chords-4149694'), songBpm('seasons', '@wave-to-earth/seasons'), karaokeVersion('seasons', 'wave-to-earth/seasons'), KOWIKI, ENWIKI],
    },
    {
      id: 'love',
      title: 'love.',
      artist: '웨이브 투 어스',
      release: '발매 정보 확인 안 됨',
      key: 'D',
      mode: 'major',
      bpm: 62,
      bpmNote: `SongBPM 값은 62입니다. ${AUTO_BPM}`,
      keyNote: 'Ultimate Guitar 채보와 SongBPM은 모두 D로 봅니다. 다만 진행이 A로 시작해 A로 끝나 A 장조로 들을 수도 있습니다',
      dataNote: 'Ultimate Guitar 사용자 채보(투표 158개)를 옮겼습니다. 채보의 한 줄을 한 마디로 재생합니다. 반복되는 구간은 한 번만 적었습니다.',
      sections: [
        {
          name: '전주',
          bars: [
            ['A', 'Aaug', 'Dmaj7', 'Dm'],
            ['A', 'Aaug', 'Dmaj7', 'Dm'],
          ],
        },
        {
          name: '1절',
          cue: '사람 사이',
          bars: [['A'], ['Aaug'], ['Dmaj7', 'Dm7', 'C#m7', 'Cm7', 'F#7b13', 'Bm9'], ['Dm']],
        },
        {
          name: '브리지',
          bars: [['Gmaj7/A'], ['Dmaj7'], ['Gmaj7/A'], ['Dmaj7', 'G7add13', 'F#m7', 'E']],
        },
        {
          name: '후렴',
          cue: '나의 작은',
          bars: [
            ['A', 'Aaug'],
            ['F#m7', 'B9'],
            ['Dmaj7', 'Dm'],
            ['A', 'B7'],
            ['Dmaj7', 'Dm'],
          ],
        },
      ],
      points: [
        {
          title: '증화음이 길을 엽니다',
          chords: ['A', 'Aaug', 'Dmaj7'],
          text: 'A에서 Aaug로 가면 5음 E가 반음 올라 E#이 됩니다. E#은 다음 Dmaj7의 3음 F#으로 다시 반음 올라갑니다. 한 음이 E, E#, F#으로 오르며 두 화음 사이를 매끄럽게 잇습니다.',
        },
        {
          title: '장화음 바로 뒤의 단화음',
          chords: ['Dmaj7', 'Dm'],
          text: 'Dmaj7 다음에 같은 근음의 Dm이 옵니다. 3음 F#이 F로 반음 내려가며 밝은 소리가 순간 어두워집니다. 이 곡을 A 장조로 들으면 IV에서 iv로 가는 움직임이라 seasons의 Gmaj7, Gm6과 같은 장치입니다.',
        },
        {
          title: '베이스만 딸림음에 두기',
          chords: ['Gmaj7/A', 'Dmaj7'],
          text: 'Gmaj7/A는 위의 화음은 Gmaj7이고 베이스만 D 장조의 딸림음 A입니다. 이끔음이 없어 V7보다 부드럽게 Dmaj7로 갑니다.',
        },
      ],
      sources: [ugChart('Love', 'wave-to-earth/love-chords-4750850'), songBpm('love.', '@wave-to-earth/love-ktcs3'), KOWIKI, ENWIKI],
    },
  ],
};
