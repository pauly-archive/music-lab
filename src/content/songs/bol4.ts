/**
 * 볼빨간사춘기 공개 코드 자료, 앨범 소개, 템포 자료를 참고한 학습용 편곡.
 * 코드 길이와 반복 횟수는 연습을 위한 추정값이며 원곡 채보가 아니다.
 */
import type { Artist, SongSection } from './types';
import type { FullSong, FullPart } from './full';

const galaxyAlbum = { label: '벅스, RED PLANET 앨범 소개', url: 'https://music.bugs.co.kr/album/585591' };
const travelAlbum = { label: '벅스, Red Diary Page.2 앨범 소개', url: 'https://music.bugs.co.kr/album/20168753' };
const galaxyChart = { label: 'Chords Easy, Galaxy 사용자 코드 채보', url: 'https://chordseasy.com/song/9661/galaxy/' };
const travelChart = { label: 'ChordYes, Travel 사용자 코드 채보', url: 'https://chordyes.com/chord/bol4-travel' };

function part(name: string, progression: string[], repeats: number, beats = 4): FullPart & { beats: number[] } {
  const chords = Array.from({length:repeats},()=>progression).flat();
  return {name, bars:chords.map((symbol)=>[symbol]), beats:chords.map(()=>beats)};
}
const galaxyVerse = ['Fmaj7','G','Em7','Am7'];
const galaxyPre = ['Dm7','G','Cmaj7','Am7'];
const galaxyChorus = ['Dm7','G','Cmaj7','A7'];
const travelVerse = ['Db','Gb'];
const travelPre = ['Ebm7','Db','Ab','Gb'];
const travelChorus = ['Gb','Ab','Db','Bbm'];
const travelBridge = ['Gb','Ab','Fm','Bbm'];
const galaxyParts = [
  part('전주',galaxyVerse,1,2),
  part('1절',galaxyVerse,4,2),
  part('후렴 직전',galaxyPre,4,2),
  part('후렴',galaxyChorus,4,2),
  part('2절',galaxyPre,4,2),
  part('후렴 직전',galaxyPre,4,2),
  part('후렴',galaxyChorus,4,2),
  part('브리지',galaxyVerse,2,2),
  part('후렴',galaxyChorus,4,2),
  part('후주',galaxyVerse,2,2),
];
const travelParts = [
  part('전주',travelVerse,2),
  part('1절',travelVerse,4),
  part('후렴 직전',travelPre,4,2),
  part('후렴',travelChorus,4),
  part('2절',travelVerse,4),
  part('후렴 직전',travelPre,4,2),
  part('후렴',travelChorus,4),
  part('브리지',travelBridge,2),
  part('후렴',travelChorus,4),
  part('후주',travelChorus,2),
];

const notice = (chart: { label: string }) =>
  `코드 진행은 공식 악보가 아닌 ${chart.label}를 바탕으로 간략화했습니다. 사용자가 올린 자료라 원곡과 다를 수 있으니 음원을 들으며 직접 확인해 주세요.`;
const section = (p: FullPart): SongSection => ({name:p.name,bars:p.bars,beats:p.beats});
export const BOL4: Artist = {
  id: 'bol4',
  name: '볼빨간사춘기',
  nameEn: 'BOL4',
  kind: 'solo',
  summary: '싱어송라이터 안지영의 음악을 중심으로 활동하는 볼빨간사춘기입니다. 우주를 줄게와 여행의 코드 진행 및 서로 다른 반주 리듬을 연습합니다.',
  sources: [galaxyAlbum,travelAlbum],
  songs: [
    {
      id: 'bol4-galaxy', title: '우주를 줄게', titleEn: 'Galaxy', artist: '볼빨간사춘기',
      release: '2016년 RED PLANET 수록', key: 'C', mode: 'major', bpm: 83, meter: '4/4',
      bpmNote: 'SongBPM과 ChordU 자동 분석의 약 83 BPM을 사용합니다.',
      keyNote: '공개 코드 자료와 SongBPM에서 C 장조를 확인했습니다.',
      dataNote: '공개 코드 자료의 화음 진행을 간략화했습니다. 코드 길이와 반복 수는 학습용 추정값이며 실제 연주를 채보한 것이 아닙니다.',
      sourceNotice: notice(galaxyChart),
      sections: [section(galaxyParts[1]),section(galaxyParts[2]),section(galaxyParts[3])],
      points: [
        {title:'7화음의 색채',chords:['Fmaj7','Em7','Am7'],text:'Fmaj7, Em7, Am7처럼 7음을 더한 화음을 사용해 부드러운 색채를 만듭니다.'},
        {title:'투 파이브 원',chords:['Dm7','G','Cmaj7'],text:'Dm7에서 G를 거쳐 Cmaj7로 돌아가는 ii, V, I 진행을 연습합니다.'},
      ],
      sources: [galaxyAlbum,galaxyChart,{label:'SongBPM, Galaxy',url:'https://songbpm.com/%40bol4/galaxy-ujureul-julge-8f3003ed-ed9e-4a73-9940-ee22d689098d'},{label:'ChordU, Galaxy 음원 분석',url:'https://chordu.com/chords-tabs-%EB%B3%BC%EB%B9%A8%EA%B0%84%EC%82%AC%EC%B6%98%EA%B8%B0-bolbbalgan4-%EC%9A%B0%EC%A3%BC%EB%A5%BC-%EC%A4%84%EA%B2%8C-galaxy-mp3-audio--id_ww9iuC2wXJM'}],
    },
    {
      id: 'bol4-travel', title: '여행', titleEn: 'Travel', artist: '볼빨간사춘기',
      release: '2018년 Red Diary Page.2 수록', key: 'Db', mode: 'major', bpm: 128, meter: '4/4',
      bpmNote: 'SongBPM의 128 BPM을 사용합니다.',
      keyNote: '공개 코드 자료와 SongBPM에서 Db 장조를 확인했습니다.',
      dataNote: 'C 장조 모양으로 적힌 공개 코드 자료를 Db로 옮겼습니다. 코드 길이와 반복 수는 학습용 추정값입니다. 댄스 팝과 록의 대비를 참고한 독립 편곡입니다.',
      sourceNotice: notice(travelChart),
      sections: [section(travelParts[1]),section(travelParts[2]),section(travelParts[3]),section(travelParts[7])],
      points: [
        {title:'으뜸과 버금딸림',chords:['Db','Gb'],text:'Db와 Gb를 반복하면서 장조의 밝은 진행을 익힙니다.'},
        {title:'후렴의 순환',chords:['Gb','Ab','Db','Bbm'],text:'IV, V, I, vi를 반복하면서 코드와 리듬의 변화를 함께 들어 봅니다.'},
      ],
      sources: [travelAlbum,travelChart,{label:'SongBPM, Travel',url:'https://songbpm.com/%40bol4/travel-AHxUTKr-3k'},{label:'iMBC, 앨범 소개',url:'https://enews.imbc.com/Tpl/View/234433'}],
    },
  ],
};

export const BOL4_FULL: Record<string,FullSong> = {
  'bol4-galaxy': {votes:0,parts:galaxyParts},
  'bol4-travel': {votes:0,parts:travelParts},
};
export const BOL4_SECTION_BEATS: Record<string,number[][]> = Object.fromEntries(BOL4.songs.map(s=>[s.id,s.sections.map(sec=>sec.beats ?? [])]));
export const BOL4_FULL_BEATS: Record<string,number[][]> = Object.fromEntries(Object.entries(BOL4_FULL).map(([id,song])=>[id,song.parts.map(p=>p.beats ?? [])]));
