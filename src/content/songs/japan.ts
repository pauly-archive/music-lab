/**
 * 일본 밴드 곡 분석
 *
 * 2026년 12월 조사. 결성 연도, 지역, 발매일은 MusicBrainz 기록으로 확인했다.
 * 코드는 Ultimate Guitar 사용자 채보를 실제 소리 높이로 옮겼고, 코드 길이는 ChordU 음원 자동 분석을 채보 줄에 맞춰 손으로 정리했다.
 * 가사는 싣지 않는다.
 */
import type { Source } from '@/content/metal/types';
import type { FullSong } from './full';
import type { Artist } from './types';
import { chordU, songBpm, ugChart } from './sources';

const mbArtist = (name: string, id: string): Source => ({ label: `MusicBrainz: ${name}`, url: `https://musicbrainz.org/artist/${id}` });
const mbRelease = (title: string, id: string): Source => ({ label: `MusicBrainz: ${title} (발매 정보)`, url: `https://musicbrainz.org/release-group/${id}` });
const OUDOU: Source = { label: '일본어 위키백과: 王道進行 (왕도 진행)', url: 'https://ja.wikipedia.org/wiki/%E7%8E%8B%E9%81%93%E9%80%B2%E8%A1%8C' };

export const OFFICIALHIGE: Artist = {
  id: 'officialhige',
  name: 'Official髭男dism',
  nameEn: 'Official HIGE DANdism',
  kind: 'band',
  summary: '2012년 6월 일본 시마네현에서 결성된 밴드입니다.',
  sources: [mbArtist('Official髭男dism', '6dddd7a2-5583-49d0-a8b2-9ee46d04f27e')],
  songs: [
    {
      id: 'pretender',
      title: 'Pretender',
      artist: 'Official髭男dism',
      release: '2019년 싱글',
      key: 'Ab',
      mode: 'major',
      bpm: 92,
      bpmNote: 'SongBPM(Spotify 분석) 92, ChordU 공식 영상 분석 92.1, 가사 영상 분석 92.05입니다.',
      keyNote: 'SongBPM과 ChordU 모두 A♭ 장조입니다.',
      capo: '출처 채보는 1프렛에 카포를 끼우고 G 장조 모양으로 칩니다. 여기서는 실제로 소리 나는 A♭ 장조로 옮겨 적었습니다.',
      dataNote: 'Ultimate Guitar 사용자 채보 하나(투표 132개)를 옮겼습니다. 다른 공개 채보로 교차 확인하지 못했으므로 실제 음원과 다를 수 있습니다. 같은 이름의 구간은 처음 나오는 것만 실었고, 곡 전체는 전곡 모드에 있습니다.',
      sections: [
        { name: '전주', bars: [['Ab', 'Eb', 'C7'], ['Fm', 'Bbm', 'Eb']] },
        { name: '1절', bars: [['Ab', 'Eb'], ['C7', 'Fm'], ['Bb'], ['Bbm'], ['Db', 'Eb'], ['Ab', 'Eb'], ['C7', 'Fm'], ['Bb'], ['Bbm', 'Eb'], ['Ab']] },
        { name: '후렴 직전', bars: [['Dbmaj7', 'C7', 'Fm'], ['Fm', 'Ebm7', 'Ab'], ['Dbmaj7', 'C7', 'Fm'], ['Fm', 'Ebm7', 'Ab'], ['Dbmaj7', 'C7', 'Fm'], ['Fm', 'Ebm7', 'Ab'], ['Dbmaj7', 'C7', 'Fm', 'Ab'], ['Bbm', 'Eb']] },
        { name: '후렴', bars: [['Ab', 'Eb', 'C7'], ['Fm'], ['Ebm7', 'Ab', 'Dbmaj7'], ['Cm7'], ['Bbm7'], ['Eb', 'Edim'], ['Ab', 'Eb', 'C7'], ['Fm'], ['Ebm7', 'Ab', 'Dbmaj7'], ['Cm7', 'Bbm', 'Eb'], ['Ab']] },
        { name: '2절', bars: [['Ab', 'Eb'], ['C7', 'Fm'], ['Bb'], ['Bbm', 'Eb'], ['Ab']] },
        { name: '간주', bars: [['Dbm', 'Cm7', 'Fm', 'Bb', 'Bbsus4', 'Bb', 'Ebsus4', 'Eb']] },
        { name: '후주', bars: [['Eb', 'C7', 'Fm', 'Bb', 'Bbm', 'Eb7', 'Ab']] },
      ],
      points: [
        { title: 'V7/vi로 들어가는 후렴', chords: ['Ab', 'Eb', 'C7', 'Fm'], text: '후렴 첫머리 Ab, Eb, C7, Fm은 I, V 다음에 V7/vi인 C7을 거쳐 vi로 갑니다. C7의 E는 A♭ 장조에 없는 음이고, 다음 Fm의 F로 반음 올라가며 해결합니다.' },
        { title: '왕도 진행의 변형', chords: ['Dbmaj7', 'C7', 'Fm'], text: '일본 대중음악에서 왕도 진행이라고 부르는 진행은 IVmaj7, V7, iii7, vi입니다. 후렴 직전의 Dbmaj7, C7, Fm은 여기서 V7을 건너뛰고 iii 자리에 3음을 올린 C7을 두어, vi인 Fm으로 더 강하게 끌리게 합니다.' },
        { title: 'IV를 잠깐 중심으로 만드는 v7', chords: ['Ebm7', 'Ab', 'Dbmaj7'], text: 'Ebm7은 A♭ 장조의 v7로 조 밖의 G♭을 가집니다. Ebm7, Ab은 D♭ 장조의 ii7, V처럼 움직여서 다음 Dbmaj7이 잠깐 중심처럼 들립니다.' },
      ],
      sources: [ugChart('Pretender', '2852537', '카포 1'), songBpm('Pretender', '@official-hige-dandism/pretender'), mbRelease('Pretender', '929cc416-289a-450c-84f9-39e559bd5304'), OUDOU],
    },
  ],
};

export const SPITZ: Artist = {
  id: 'spitz',
  name: '스피츠',
  nameEn: 'Spitz',
  kind: 'band',
  summary: '1987년 일본 도쿄에서 결성된 밴드입니다. 일본어 이름은 スピッツ입니다.',
  sources: [mbArtist('스피츠', '0550993e-ddec-468e-b05f-da81bf6f7694')],
  songs: [
    {
      id: 'robinson',
      title: 'ロビンソン',
      titleEn: 'Robinson',
      artist: '스피츠',
      release: '1995년 싱글',
      key: 'A',
      mode: 'major',
      bpm: 111,
      bpmNote: 'SongBPM과 Tunebat이 111, ChordU 공식 뮤직비디오 자동 분석이 111.05입니다.',
      keyNote: 'ChordU 자동 분석이 A이고, 채보도 1절이 A로 시작하는 A 장조 코드로 이루어져 있습니다.',
      dataNote: 'Ultimate Guitar 사용자 채보 하나(투표 47개)를 옮겼습니다. 다른 공개 채보로 교차 확인하지 못했으므로 실제 음원과 다를 수 있습니다. 같은 이름의 구간은 처음 나오는 것만 실었고, 곡 전체는 전곡 모드에 있습니다.',
      sections: [
        { name: '전주', bars: [['Dmaj7', 'C#m7', 'F#sus4', 'F#m'], ['Dmaj7', 'C#m7', 'F#sus4', 'F#m'], ['Dmaj7', 'C#m7', 'F#sus4', 'F#m'], ['Dmaj7', 'C#m7', 'F#sus4', 'F#m']] },
        { name: '1절', bars: [['A', 'Bm', 'E', 'F#m'], ['D', 'A', 'D', 'Esus4', 'E'], ['A', 'Bm', 'E', 'F#m'], ['D', 'A', 'D', 'Esus4', 'E']] },
        { name: '후렴 직전', bars: [['C#m7', 'F#m', 'Bm7', 'E', 'C#m7'], ['C#m7', 'F#7', 'Bm7', 'Esus4', 'E', 'C#sus4', 'C#']] },
        { name: '후렴', bars: [['D', 'E/D', 'C#7', 'F#m', 'D', 'E', 'C#m7', 'C#7'], ['D', 'E/D', 'C#7', 'F#m', 'D', 'E', 'F#m']] },
        { name: '간주', bars: [['Dmaj7', 'C#m7', 'F#sus4', 'F#m'], ['Dmaj7', 'C#m7', 'F#sus4', 'F#m']] },
      ],
      points: [
        { title: '으뜸화음 없이 시작하는 전주', chords: ['Dmaj7', 'C#m7', 'F#sus4', 'F#m'], text: '전주는 Dmaj7, C#m7, F#sus4, F#m을 되풀이하고 으뜸화음 A가 나오지 않습니다. IVmaj7, iii7을 지나 vi인 F#m에 머물러서 장조 곡인데도 처음에는 단조처럼 들립니다. IVmaj7, iii7, vi는 왕도 진행에서 V7을 뺀 모양입니다.' },
        { title: 'vi로 해결하는 C#7', chords: ['C#7', 'F#m'], text: '후렴의 C#7은 A 장조에 없는 E#을 가진 V7/vi이고 다음 F#m으로 해결합니다. 1절이 밝게 흐르다가 후렴에서 단조 쪽으로 기우는 힘이 여기서 나옵니다.' },
        { title: '베이스는 두고 위만 바꾸는 E/D', chords: ['D', 'E/D', 'C#7'], text: '후렴 첫머리 D 다음 E/D는 베이스 D를 그대로 두고 위의 화음만 E로 올립니다. 베이스가 머문 채 화음이 밝아졌다가 C#7로 넘어갑니다.' },
      ],
      sources: [ugChart('ロビンソン', '1514461'), songBpm('ロビンソン', '@spitz/robinson-29ucnBlJDA'), mbRelease('ロビンソン', '03c69165-ec72-427a-be4f-fa1bea93b433'), OUDOU],
    },
  ],
};

export const BACKNUMBER: Artist = {
  id: 'backnumber',
  name: 'back number',
  nameEn: 'back number',
  kind: 'band',
  summary: '2004년 일본 군마현에서 결성된 밴드입니다.',
  sources: [mbArtist('back number', 'f35bfbe2-d30e-402c-9ac1-fa5f90b72ec2')],
  songs: [
    {
      id: 'takane-no-hanako-san',
      title: '高嶺の花子さん',
      titleEn: 'Takane no Hanako-san',
      artist: 'back number',
      release: '2013년 싱글',
      key: 'A',
      mode: 'major',
      bpm: 138,
      bpmNote: 'SongBPM과 Tunebat이 138, ChordU의 두 영상 자동 분석이 모두 138.1입니다.',
      keyNote: 'ChordU 자동 분석은 한 영상에서 A, 다른 영상에서 같은 조표의 F#m입니다. 채보가 A 장조 코드로 끝나서 A 장조로 적었습니다.',
      capo: '출처 채보는 2프렛에 카포를 끼우고 G 장조 모양으로 칩니다. 여기서는 실제로 소리 나는 A 장조로 옮겨 적었습니다.',
      dataNote: 'Ultimate Guitar 사용자 채보 하나(투표 34개)를 옮겼습니다. 다른 공개 채보로 교차 확인하지 못했으므로 실제 음원과 다를 수 있습니다. 같은 이름의 구간은 처음 나오는 것만 실었고, 곡 전체는 전곡 모드에 있습니다.',
      sections: [
        { name: '전주', bars: [['Dmaj7', 'Eadd9', 'C#m7', 'F#m', 'Bm7', 'E', 'C#m7', 'F#7'], ['Dmaj7', 'E', 'C#m7', 'F#m', 'Bm7', 'E6', 'C#m7', 'F#sus4'], ['F#sus4', 'Dmaj7', 'A', 'B', 'C#sus4', 'E']] },
        { name: '1절', bars: [['Dmaj7', 'A'], ['Bm7', 'Esus4', 'A'], ['Dmaj7', 'A'], ['Bm7', 'Esus4', 'A']] },
        { name: '후렴 직전', bars: [['Bm7', 'F#7'], ['D', 'E', 'A'], ['Bm', 'F#m'], ['Dmaj7', 'E', 'A'], ['C#']] },
        { name: '후렴', bars: [['Dmaj7', 'E'], ['C#m7', 'F#'], ['Bm7', 'E', 'A'], ['Dm7', 'E'], ['C#m', 'F#m', 'Bm7'], ['E', 'A', 'C#']] },
        { name: '간주', bars: [['Dmaj7', 'E', 'C#m7', 'F#m', 'Bm', 'E', 'C#m7', 'F#m'], ['Dmaj7', 'E', 'C#m7', 'F#m', 'Bm', 'E', 'C#m7', 'F#m']] },
        { name: '브리지', bars: [['Bm7', 'E', 'A', 'F#m'], ['Bm7', 'C#'], ['F#m', 'F#'], ['Bm7', 'E', 'A', 'F#'], ['Dmaj7', 'E'], ['A', 'C#'], ['Dmaj7', 'E', 'C#m7'], ['F#'], ['Bm7', 'E', 'A']] },
        { name: '후주', bars: [['Dmaj7', 'E', 'C#m7', 'F#m', 'Bm', 'E', 'C#m7', 'F#m'], ['Dmaj7', 'E', 'C#m7', 'F#m', 'Bm', 'E', 'C#m7', 'F#m']] },
      ],
      points: [
        { title: '왕도 진행', chords: ['Dmaj7', 'Eadd9', 'C#m7', 'F#m'], text: '전주 첫 네 코드 Dmaj7, Eadd9, C#m7, F#m은 IVmaj7, V, iii7, vi입니다. 일본 대중음악에서 왕도 진행이라고 부를 만큼 자주 쓰는 진행입니다.' },
        { title: 'vi 자리의 장화음 F#', chords: ['F#', 'Bm7'], text: '후렴은 Dmaj7, E, C#m7까지 왕도 진행처럼 가다가 vi 자리에 F#m 대신 F# 장화음을 둡니다. F#은 V/ii라서 다음 Bm7로 강하게 이끕니다.' },
        { title: '빌려 온 iv7', chords: ['Dm7', 'E'], text: '후렴 중간의 Dm7은 IV인 D를 A 단조에서 빌려 온 iv7로 바꾼 것입니다. 3음 F#이 F로 반음 내려가 잠깐 그늘이 진 뒤 E로 넘어갑니다.' },
      ],
      sources: [ugChart('高嶺の花子さん', '1958265', '카포 2'), songBpm('高嶺の花子さん', '@back-number/gao-ling-nohua-zi-san-d61743db-c536-4870-a219-f643a04481da'), chordU('高嶺の花子さん 다른 영상', 'x-id_LgLMA1MR7iE'), mbRelease('高嶺の花子さん', 'bccbd6cf-9712-4066-bd26-bf3713150507'), OUDOU],
    },
  ],
};

/** 전곡 모드 데이터. 채보의 구간 순서와 줄을 그대로 옮겼다 */
export const JAPAN_FULL: Record<string, FullSong> = {
  'pretender': {
    votes: 132,
    parts: [
      { name: '전주', bars: [['Ab', 'Eb', 'C7'], ['Fm', 'Bbm', 'Eb']] },
      { name: '1절', bars: [['Ab', 'Eb'], ['C7', 'Fm'], ['Bb'], ['Bbm'], ['Db', 'Eb'], ['Ab', 'Eb'], ['C7', 'Fm'], ['Bb'], ['Bbm', 'Eb'], ['Ab']] },
      { name: '후렴 직전', bars: [['Dbmaj7', 'C7', 'Fm'], ['Fm', 'Ebm7', 'Ab'], ['Dbmaj7', 'C7', 'Fm'], ['Fm', 'Ebm7', 'Ab'], ['Dbmaj7', 'C7', 'Fm'], ['Fm', 'Ebm7', 'Ab'], ['Dbmaj7', 'C7', 'Fm', 'Ab'], ['Bbm', 'Eb']] },
      { name: '후렴', bars: [['Ab', 'Eb', 'C7'], ['Fm'], ['Ebm7', 'Ab', 'Dbmaj7'], ['Cm7'], ['Bbm7'], ['Eb', 'Edim'], ['Ab', 'Eb', 'C7'], ['Fm'], ['Ebm7', 'Ab', 'Dbmaj7'], ['Cm7', 'Bbm', 'Eb'], ['Ab']] },
      { name: '2절', bars: [['Ab', 'Eb'], ['C7', 'Fm'], ['Bb'], ['Bbm', 'Eb'], ['Ab']] },
      { name: '후렴 직전', bars: [['Dbmaj7', 'C7', 'Fm'], ['Fm', 'Ebm7', 'Ab'], ['Dbmaj7', 'C7', 'Fm'], ['Fm', 'Ebm7', 'Ab'], ['Dbmaj7', 'C7', 'Fm'], ['Fm', 'Ebm7', 'Ab'], ['Dbmaj7', 'C7', 'Fm', 'Ab'], ['Bbm', 'Eb']] },
      { name: '후렴', bars: [['Ab', 'Eb', 'C7'], ['Fm'], ['Ebm7', 'Ab', 'Dbmaj7'], ['Cm7'], ['Bbm7', 'Eb'], ['Dbmaj7']] },
      { name: '간주', bars: [['Dbm', 'Cm7', 'Fm', 'Bb', 'Bbsus4', 'Bb', 'Ebsus4', 'Eb']] },
      { name: '후렴', bars: [['Ab', 'Eb', 'C7'], ['Fm'], ['Ebm7', 'Ab', 'Dbmaj7'], ['Cm7'], ['Bbm7'], ['Eb', 'Edim'], ['Ab', 'Eb', 'C7'], ['Fm'], ['Ebm7', 'Ab', 'Dbmaj7'], ['Cm7', 'Bbm', 'Eb'], ['Dbmaj7', 'Cm7', 'Bbm', 'C7', 'Fm'], ['Eb', 'Dbmaj7', 'Cm7', 'Bbm', 'Eb'], ['Ab']] },
      { name: '후주', bars: [['Eb', 'C7', 'Fm', 'Bb', 'Bbm', 'Eb7', 'Ab']] },
    ],
  },
  'robinson': {
    votes: 47,
    parts: [
      { name: '전주', bars: [['Dmaj7', 'C#m7', 'F#sus4', 'F#m'], ['Dmaj7', 'C#m7', 'F#sus4', 'F#m'], ['Dmaj7', 'C#m7', 'F#sus4', 'F#m'], ['Dmaj7', 'C#m7', 'F#sus4', 'F#m']] },
      { name: '1절', bars: [['A', 'Bm', 'E', 'F#m'], ['D', 'A', 'D', 'Esus4', 'E'], ['A', 'Bm', 'E', 'F#m'], ['D', 'A', 'D', 'Esus4', 'E']] },
      { name: '후렴 직전', bars: [['C#m7', 'F#m', 'Bm7', 'E', 'C#m7'], ['C#m7', 'F#7', 'Bm7', 'Esus4', 'E', 'C#sus4', 'C#']] },
      { name: '후렴', bars: [['D', 'E/D', 'C#7', 'F#m', 'D', 'E', 'C#m7', 'C#7'], ['D', 'E/D', 'C#7', 'F#m', 'D', 'E', 'F#m']] },
      { name: '간주', bars: [['Dmaj7', 'C#m7', 'F#sus4', 'F#m'], ['Dmaj7', 'C#m7', 'F#sus4', 'F#m']] },
      { name: '2절', bars: [['A', 'Bm', 'E', 'F#m'], ['D', 'A', 'D', 'Esus4', 'E'], ['A', 'Bm', 'E', 'F#m'], ['D', 'A', 'D', 'Esus4', 'E']] },
      { name: '후렴 직전', bars: [['C#m7', 'F#m', 'Bm7', 'E', 'C#m7'], ['C#m7', 'F#7', 'Bm', 'E7', 'C#7']] },
      { name: '후렴', bars: [['D', 'E/D', 'C#7', 'F#m', 'D', 'E', 'C#m7', 'C#7'], ['D', 'E/D', 'C#7', 'F#m', 'D', 'E', 'F#m'], ['D', 'E/D', 'C#7', 'F#m', 'D', 'E', 'F#m'], ['Bm', 'E', 'F#m', 'F#']] },
    ],
  },
  'takane-no-hanako-san': {
    votes: 34,
    parts: [
      { name: '전주', bars: [['Dmaj7', 'Eadd9', 'C#m7', 'F#m', 'Bm7', 'E', 'C#m7', 'F#7'], ['Dmaj7', 'E', 'C#m7', 'F#m', 'Bm7', 'E6', 'C#m7', 'F#sus4'], ['F#sus4', 'Dmaj7', 'A', 'B', 'C#sus4', 'E']] },
      { name: '1절', bars: [['Dmaj7', 'A'], ['Bm7', 'Esus4', 'A'], ['Dmaj7', 'A'], ['Bm7', 'Esus4', 'A']] },
      { name: '후렴 직전', bars: [['Bm7', 'F#7'], ['D', 'E', 'A'], ['Bm', 'F#m'], ['Dmaj7', 'E', 'A'], ['C#']] },
      { name: '후렴', bars: [['Dmaj7', 'E'], ['C#m7', 'F#'], ['Bm7', 'E', 'A'], ['Dm7', 'E'], ['C#m', 'F#m', 'Bm7'], ['E', 'A', 'C#']] },
      { name: '간주', bars: [['Dmaj7', 'E', 'C#m7', 'F#m', 'Bm', 'E', 'C#m7', 'F#m'], ['Dmaj7', 'E', 'C#m7', 'F#m', 'Bm', 'E', 'C#m7', 'F#m']] },
      { name: '2절', bars: [['Dmaj7', 'A'], ['Bm7', 'Esus4', 'A'], ['Dmaj7', 'A'], ['Bm7', 'Esus4', 'A']] },
      { name: '후렴 직전', bars: [['Bm7', 'F#m'], ['D', 'E', 'A'], ['Bm7', 'F#m'], ['Dm7', 'E', 'A'], ['C#']] },
      { name: '후렴', bars: [['Dmaj7', 'E'], ['C#m7', 'F#'], ['Bm7', 'E', 'A'], ['Dm7', 'E'], ['C#m', 'F#m', 'Bm7'], ['E', 'A', 'C#']] },
      { name: '브리지', bars: [['Bm7', 'E', 'A', 'F#m'], ['Bm7', 'C#'], ['F#m', 'F#'], ['Bm7', 'E', 'A', 'F#'], ['Dmaj7', 'E'], ['A', 'C#'], ['Dmaj7', 'E', 'C#m7'], ['F#'], ['Bm7', 'E', 'A']] },
      { name: '후렴', bars: [['Dmaj7', 'E'], ['C#m7', 'F#'], ['Bm7', 'E', 'A'], ['Dm7', 'E'], ['C#m', 'F#m', 'Bm7'], ['E', 'A', 'C#']] },
      { name: '후주', bars: [['Dmaj7', 'E', 'C#m7', 'F#m', 'Bm', 'E', 'C#m7', 'F#m'], ['Dmaj7', 'E', 'C#m7', 'F#m', 'Bm', 'E', 'C#m7', 'F#m']] },
    ],
  },
};
