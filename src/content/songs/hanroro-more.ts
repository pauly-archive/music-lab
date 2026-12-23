/**
 * 한로로 곡 분석 2
 *
 * 2026년 12월 조사. 한로로가 직접 부른 공식 발매곡 가운데 hanroro.ts 의 세 곡을 뺀 나머지다.
 * 발매 정보는 MusicBrainz의 공식 디지털 발매 기록으로 확인했다. 리메이크 잔혹한 천사의 테제, 드라마 OST 안녕, Like My Groove, Do What You Like, So Nice는 넣지 않았고,
 * 마루는 강쥐 OST의 Cutie Pie는 츄가 불러 넣지 않았다.
 * 코드는 Ultimate Guitar 사용자 채보를 h2 변환기로 옮겼다. 카포 채보는 실제 소리 높이로 옮겼다. 공개 채보를 찾지 못한 곡은 코드를 지어내지 않고 HANRORO_UNCHARTED 에 목록만 둔다.
 */
import type { Source } from '@/content/metal/types';
import type { FullSong } from './full';
import type { Song } from './types';
import { ugChart } from './sources';

const KOWIKI: Source = { label: '한국어 위키백과: 한로로', url: 'https://ko.wikipedia.org/wiki/%ED%95%9C%EB%A1%9C%EB%A1%9C' };
const mb = (title: string, id: string): Source => ({ label: `MusicBrainz: ${title} (발매 정보)`, url: `https://musicbrainz.org/release/${id}` });

export const HANRORO_MORE: Song[] = [
  {
    id: 'mirror',
    title: '거울',
    titleEn: 'MIRROR',
    artist: '한로로',
    release: '2022년 디지털 싱글',
    key: 'A',
    mode: 'major',
    bpm: 158,
    bpmNote: 'Shazam 157, Chordify 158, ChordU 자동 분석 157.9입니다.',
    keyNote: 'Ultimate Guitar 채보의 조 정보는 Am, ChordU 자동 분석은 A입니다. 채보가 A로 끝나고 E7 다음에 A와 Am이 차례로 나오는 진행을 되풀이해서 A 장조로 적었습니다.',
    dataNote: '채보 제목이 가을 Mirror로 올라와 있지만 영어 제목 Mirror와 가사 첫머리가 거울과 같습니다. 아직 투표가 없는 Ultimate Guitar 사용자 채보 하나를 옮겼습니다. 다른 공개 채보가 없어 교차 확인하지 못했으므로 실제 음원과 다를 수 있습니다. 같은 이름의 구간은 처음 나오는 것만 실었고, 곡 전체는 전곡 모드에 있습니다.',
    sections: [
      { name: '전주', bars: [['E', 'E7', 'A', 'Am']] },
      { name: '1절', bars: [['E', 'E7'], ['A', 'Am'], ['E', 'E7'], ['A', 'Am']] },
      { name: '2절', bars: [['E', 'E7'], ['A', 'Am'], ['E', 'E7'], ['A', 'Am'], ['E', 'E7', 'A', 'Am'], ['E', 'E7', 'A', 'Am']] },
      { name: '후렴', bars: [['E', 'E7'], ['Amaj7', 'Am'], ['E', 'E7'], ['Amaj7', 'Am'], ['E', 'E7'], ['Amaj7', 'Am'], ['E', 'E7'], ['Amaj7', 'Am'], ['E', 'E7', 'Amaj7', 'Am'], ['E', 'E7', 'Amaj7', 'Am']] },
      { name: '후주', bars: [['E', 'E7'], ['A', 'Am'], ['E', 'E7'], ['A']] },
    ],
    points: [
      { title: '딸림7화음 다음의 같은 으뜸음 단화음', chords: ['E7', 'A', 'Am'], text: 'E7은 A 장조의 딸림7화음 V7이라 A로 해결합니다. 곧바로 A가 Am으로 바뀌며 3음 C#이 C로 반음 내려갑니다. Am은 같은 으뜸음의 A 단조에서 빌려 온 i 화음이라, 밝게 해결한 직후에 그늘이 지는 소리가 납니다.' },
      { title: '후렴의 Amaj7', chords: ['E', 'Amaj7', 'Am'], text: '후렴에서는 A 대신 Amaj7을 씁니다. Amaj7의 장7음 G#은 앞의 E에 있던 3음 G#과 같은 음이라 화음이 바뀌어도 G#이 남아 있다가, 다음 Am에서 A로 올라갑니다.' },
    ],
    sources: [ugChart('거울', '6701075'), { label: 'Shazam: MIRROR (BPM 157)', url: 'https://www.shazam.com/song/1629843992/mirror' }, mb('거울', '7a3e5ef1-2605-45cd-b970-c85c7b5ebdcb'), KOWIKI],
  },
  {
    id: 'even-if-you-leave',
    title: '자처',
    titleEn: 'Even if you leave,',
    artist: '한로로',
    release: '2023년 디지털 싱글, EP 이상비행 수록',
    key: 'F',
    mode: 'major',
    bpm: 81,
    bpmNote: 'Shazam 81, ChordU 자동 분석 81.15입니다.',
    keyNote: '채보는 3프렛 카포에 D 장조 모양이고 실제 소리는 F 장조입니다. ChordU 자동 분석은 같은 조표를 쓰는 D 단조로 봅니다. 전주가 F로 시작하고 C 다음에 F로 돌아와서 F 장조로 적었습니다.',
    capo: '출처 채보는 3프렛에 카포를 끼우고 D, F#, Bm, GM7, A 모양으로 칩니다. 여기서는 실제로 소리 나는 높이로 옮겨 적었습니다.',
    dataNote: '아직 투표가 없는 Ultimate Guitar 사용자 채보 하나를 옮겼습니다. 다른 공개 채보가 없어 교차 확인하지 못했으므로 실제 음원과 다를 수 있습니다. 같은 이름의 구간은 처음 나오는 것만 실었고, 곡 전체는 전곡 모드에 있습니다.',
    sections: [
      { name: '전주', bars: [['F', 'A', 'Dm', 'Bbmaj7']] },
      { name: '1절', bars: [['F'], ['A'], ['Dm', 'Bbmaj7']] },
      { name: '2절', bars: [['F'], ['A'], ['Dm'], ['Bbmaj7', 'C']] },
      { name: '후렴', bars: [['F'], ['A'], ['Dm', 'Bbmaj7']] },
      { name: '간주', bars: [['F', 'A', 'Dm', 'Bbmaj7']] },
      { name: '브리지', bars: [['Dm'], ['A', 'Bbmaj7'], ['Dm', 'A'], ['Bbmaj7', 'C']] },
      { name: '후주', bars: [['F'], ['A'], ['Dm', 'Bbmaj7']] },
    ],
    points: [
      { title: '이름 그대로 해결하는 V/vi', chords: ['A', 'Dm'], text: 'F 다음의 A는 F 장조에 없는 C#을 가진 화음입니다. 엔진은 vi로 향하는 V/vi로 분류하고, 실제로 다음 코드가 vi인 Dm이라 이름 그대로 해결합니다.' },
      { title: 'I, V/vi, vi, IVmaj7', chords: ['F', 'A', 'Dm', 'Bbmaj7'], text: '곡 전체가 F, A, Dm, Bbmaj7 네 코드를 되풀이합니다. 절의 끝과 브리지 끝에만 V인 C가 붙어 다음 F로 돌아가는 힘을 더합니다.' },
    ],
    sources: [ugChart('자처', '6681836', '카포 3'), { label: 'Shazam: Even if you leave, (BPM 81)', url: 'https://www.shazam.com/en-us/song/1683092569/even-if-you-leave' }, mb('자처', 'cc149ae2-2eec-45aa-865a-42cb129dd43a'), KOWIKI],
  },
  {
    id: 'goldfish',
    title: '금붕어',
    titleEn: 'Goldfish',
    artist: '한로로',
    release: '2023년 EP 이상비행 수록',
    key: 'F',
    mode: 'major',
    bpm: 94,
    bpmNote: 'Shazam 93입니다. ChordU 자동 분석은 두 배인 188로 잡아, 코드 길이와 맞도록 그 절반인 94로 재생합니다.',
    keyNote: '채보에 조 정보가 없고 ChordU 자동 분석은 Bb입니다. 채보가 F로 시작해 F, A7, Bb을 되풀이하므로 여기서는 F 장조로 적었습니다. Bb 장조로 보면 F가 딸림화음이 됩니다.',
    dataNote: '아직 투표가 없는 Ultimate Guitar 사용자 채보 하나를 옮겼습니다. 다른 공개 채보가 없어 교차 확인하지 못했으므로 실제 음원과 다를 수 있습니다. 같은 이름의 구간은 처음 나오는 것만 실었고, 곡 전체는 전곡 모드에 있습니다.',
    sections: [
      { name: '전주', bars: [['F', 'A7', 'Bb', 'Bb'], ['F', 'A7', 'Bb', 'Bb']] },
      { name: '1절', bars: [['F', 'A7', 'Bb'], ['F', 'A7', 'Bb', 'Bb']] },
      { name: '후렴 직전', bars: [['Bb', 'A7'], ['Dm', 'G'], ['Bb', 'A7', 'Dm'], ['Bb', 'A7'], ['Dm', 'G', 'Bb'], ['Eb7']] },
      { name: '후렴', bars: [['F', 'A7', 'Bb'], ['F', 'A7', 'Bb'], ['Bb', 'A7'], ['Dm', 'G', 'Bb', 'Eb7']] },
      { name: '간주', bars: [['F', 'A7', 'Bb', 'Bb'], ['F', 'A7', 'Bb', 'Bb']] },
      { name: '2절', bars: [['F', 'A7'], ['Bb', 'Bb'], ['F', 'A7'], ['Bb']] },
      { name: '후주', bars: [['F', 'A7', 'Bb', 'Bb'], ['F', 'A7', 'Bb', 'Bb']] },
    ],
    points: [
      { title: '해결을 피하는 A7', chords: ['A7', 'Bb'], text: 'A7은 F 장조에 없는 C#을 가진 V7/vi입니다. 보통은 Dm으로 가지만 이 곡은 F, A7 다음에 Bb으로 갑니다. 기대한 해결을 피하는 진행이라 소리가 한 번 꺾입니다.' },
      { title: '후렴 끝의 Eb7', chords: ['Eb7'], text: 'Eb7은 F 장조 밖의 Eb을 근음으로 하는 화음입니다. F에서 보면 온음 아래의 ♭VII7이고, 엔진은 Dm 앞의 대리 딸림화음 subV7/vi로 분류합니다. 이 곡에서는 다음 구간의 F로 이어집니다.' },
    ],
    sources: [ugChart('금붕어', '6568595'), { label: 'Shazam: Goldfish (BPM 93)', url: 'https://www.shazam.com/song/1703196823/goldfish' }, mb('금붕어', '80be3f58-c0f7-4cbf-94d6-0d04e9157d54'), KOWIKI],
  },
  {
    id: 'home',
    title: 'ㅈㅣㅂ',
    titleEn: 'H O M E',
    artist: '한로로',
    release: '2024년 EP 집 수록',
    key: 'D',
    mode: 'minor',
    bpm: 90,
    bpmNote: 'Shazam 89입니다. ChordU 가사 영상 자동 분석은 두 배인 180으로 잡아, 코드 길이와 맞도록 그 절반인 90으로 재생합니다.',
    keyNote: '채보에 조 정보가 없고 ChordU 자동 분석은 C입니다. 채보의 Gm, F, A, Dm이 Dm으로 돌아와서 D 단조로 적었습니다. 자동 분석과 다르므로 들으면서 확인해 주세요.',
    dataNote: '아직 투표가 없는 Ultimate Guitar 사용자 채보 하나를 옮겼습니다. 다른 공개 채보가 없어 교차 확인하지 못했으므로 실제 음원과 다를 수 있습니다. 같은 이름의 구간은 처음 나오는 것만 실었고, 곡 전체는 전곡 모드에 있습니다.',
    sections: [
      { name: '전주', bars: [['Gm', 'F', 'A', 'Dm']] },
      { name: '간주', bars: [['Gm', 'F', 'A', 'Dm']] },
      { name: '1절', bars: [['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm']] },
      { name: '후렴 직전', bars: [['Gm', 'F'], ['A', 'A']] },
      { name: '후렴', bars: [['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm', 'Gm', 'F', 'A', 'Dm']] },
    ],
    points: [
      { title: 'iv, ♭III, V, i 되풀이', chords: ['Gm', 'F', 'A', 'Dm'], text: '곡 전체가 Gm, F, A, Dm 네 코드를 되풀이합니다. D 단조의 iv, ♭III, V, i입니다. A는 자연단음계라면 Am이지만 C#을 넣은 장화음이라 Dm으로 강하게 끌립니다.' },
    ],
    sources: [ugChart('ㅈㅣㅂ', '6681863'), { label: 'Shazam: H O M E (BPM 89)', url: 'https://www.shazam.com/en-us/song/1747512698/h-o-m-e' }, mb('ㅈㅣㅂ', '3cd061ef-8738-4ab7-bb60-fe4be85f666a'), KOWIKI],
  },
  {
    id: 'the-compass',
    title: '나침반',
    titleEn: 'The Compass',
    artist: '한로로',
    release: '2024년 디지털 싱글',
    key: 'D',
    mode: 'minor',
    bpm: 135,
    bpmNote: 'Shazam 134, ChordU 자동 분석 134.8입니다.',
    keyNote: '채보는 5프렛 카포에 A 단조 모양이고 실제 소리는 D 단조입니다. ChordU 자동 분석의 으뜸음도 D입니다.',
    capo: '출처 채보는 5프렛에 카포를 끼우고 Am 모양으로 칩니다. 여기서는 실제로 소리 나는 높이로 옮겨 적었습니다.',
    dataNote: 'Ultimate Guitar 사용자 채보 하나(투표 3개)를 옮겼습니다. 다른 공개 채보가 없어 교차 확인하지 못했으므로 실제 음원과 다를 수 있습니다. 같은 이름의 구간은 처음 나오는 것만 실었고, 곡 전체는 전곡 모드에 있습니다.',
    sections: [
      { name: '전주', bars: [['Gm', 'A', 'Dm', 'Gm', 'A', 'Dm'], ['Gm', 'A', 'Dm', 'Gm', 'A', 'Dm']] },
      { name: '1절', bars: [['Gm', 'A', 'Dm', 'Gm', 'A', 'Dm'], ['Gm', 'A', 'Dm', 'Gm', 'A', 'Dm']] },
      { name: '후렴 직전', bars: [['Gm', 'C7', 'A', 'Dm'], ['Gm', 'E7', 'A']] },
      { name: '후렴', bars: [['Bbmaj7', 'A', 'Dm', 'F'], ['Bbmaj7', 'A', 'Dm', 'F'], ['Bbmaj7', 'C', 'Dm', 'E7', 'A'], ['Bbmaj7', 'A', 'Dm', 'F'], ['Bbmaj7', 'A', 'Dm', 'F'], ['Bbmaj7', 'C', 'Dm', 'E7', 'A']] },
    ],
    points: [
      { title: '단조의 장3화음 V', chords: ['Gm', 'A', 'Dm'], text: 'Gm, A, Dm은 D 단조의 iv, V, i입니다. 자연단음계의 v는 Am이지만 C#을 넣은 A 장화음을 써서 Dm으로 가는 힘이 강해집니다.' },
      { title: 'V를 다시 꾸미는 E7', chords: ['E7', 'A'], text: '후렴 직전과 후렴 끝의 E7은 D 단조에 없는 G#을 가진 화음으로, 다음 A로 이끄는 딸림의 딸림입니다. 엔진은 v로 향하는 V7/v로 분류합니다.' },
    ],
    sources: [ugChart('나침반', '5663751', '카포 5'), { label: 'Shazam: The Compass (BPM 134)', url: 'https://www.shazam.com/en-us/song/1775646562/the-compass' }, mb('나침반', '99ded24c-96dd-437f-bdfa-19160569676d'), KOWIKI],
  },
];

/** 공개 채보를 찾지 못했거나 코드 길이와 원곡 템포 자료가 부족한 곡. 코드는 지어내지 않고 발매 정보만 적는다 */
export interface UnchartedSong {
  title: string;
  titleEn?: string;
  release: string;
  sources: Source[];
}

export const HANRORO_UNCHARTED: UnchartedSong[] = [
  { title: '화해', titleEn: 'I\'m Happy', release: '2023년 EP 이상비행 수록', sources: [mb('화해', '80be3f58-c0f7-4cbf-94d6-0d04e9157d54')] },
  { title: '하루살이', titleEn: 'Mayfly', release: '2023년 디지털 싱글', sources: [mb('하루살이', '8cf2fca7-0702-4ac8-9cad-0c6442539874')] },
  { title: '생존법', titleEn: 'How to Go On', release: '2024년 디지털 싱글, EP 집 수록', sources: [mb('생존법', 'cf45e9eb-a543-425f-83d7-7dad394eac0b')] },
  { title: '갈림길', titleEn: 'Light Or Rain', release: '2025년 EP 자몽살구클럽 수록', sources: [mb('갈림길', 'd7741ccd-a702-47e1-a3d5-23bd5ae2259a')] },
  { title: '시간을 달리네', titleEn: 'Goodbye My Summer', release: '2025년 EP 자몽살구클럽 수록', sources: [mb('시간을 달리네', 'd7741ccd-a702-47e1-a3d5-23bd5ae2259a')] },
  { title: '게임 오버 ?', titleEn: 'Game Over ?', release: '2026년 싱글 애증 수록', sources: [mb('게임 오버 ?', 'a34e699f-e4cf-4343-9bf3-cd788cc6bca2')] },
  { title: '1111', release: '2026년 싱글 애증 수록', sources: [mb('1111', 'a34e699f-e4cf-4343-9bf3-cd788cc6bca2')] },
  { title: '비틀비틀 짝짜꿍', titleEn: 'Don\'t Be Afraid to Fall', release: '2022년 디지털 싱글', sources: [mb('비틀비틀 짝짜꿍', '13152bca-a08e-4ea0-b0c5-d79b99c1be0d')] },
  { title: '당신의 밤은 나의 밤과 같습니까', titleEn: 'Questions From Our Night', release: '2022년 디지털 싱글, 숨비 피처링', sources: [mb('당신의 밤은 나의 밤과 같습니까', '658256aa-1e13-4ed6-a52d-de088c125cc0')] },
  { title: '정류장', titleEn: 'The last stop of our pain', release: '2023년 디지털 싱글', sources: [mb('정류장', 'd1381dae-67d8-4f99-8f54-011fc8bc8b5a'), { label: 'ChordU: 정류장 (자동 분석, 채보 아님)', url: 'https://chordu.com/chords-tabs--mv-%ED%95%9C%EB%A1%9C%EB%A1%9C-hanroro-%EC%A0%95%EB%A5%98%EC%9E%A5-the-last-stop-of-our-pain--id_4SrrieLwsOI' }] },
  { title: '이상비행', titleEn: 'Take-off', release: '2023년 EP 이상비행 수록', sources: [mb('이상비행', '80be3f58-c0f7-4cbf-94d6-0d04e9157d54')] },
  { title: '해초', titleEn: 'Seaweed', release: '2023년 EP 이상비행 수록', sources: [mb('해초', '80be3f58-c0f7-4cbf-94d6-0d04e9157d54')] },
  { title: '먹이사슬', titleEn: 'System Error', release: '2024년 디지털 싱글, EP 집 수록', sources: [mb('먹이사슬', 'd1b28ea7-c8b5-4ea8-b697-5139f7fef76e')] },
  { title: '귀가', titleEn: 'After Landing', release: '2024년 EP 집 수록', sources: [mb('귀가', '3cd061ef-8738-4ab7-bb60-fe4be85f666a')] },
  { title: '놀이터', titleEn: 'Playground', release: '2024년 EP 집 수록', sources: [mb('놀이터', '3cd061ef-8738-4ab7-bb60-fe4be85f666a')] },
  { title: '재', titleEn: 'Ashes', release: '2024년 EP 집 수록', sources: [mb('재', '3cd061ef-8738-4ab7-bb60-fe4be85f666a')] },
  { title: '보수공사', titleEn: 'Restart!', release: '2024년 EP 집 수록', sources: [mb('보수공사', '3cd061ef-8738-4ab7-bb60-fe4be85f666a'), { label: 'ChordU: 보수공사 (자동 분석, 채보 아님)', url: 'https://chordu.com/chords-tabs--x-id_RWMIDk2e2U4' }] },
  { title: '도망', release: '2025년 디지털 싱글, EP 자몽살구클럽 수록', sources: [mb('도망', '8ad42c13-7c11-452f-9015-2fd710fb187e')] },
  { title: '내일에서 온 티켓', release: '2025년 EP 자몽살구클럽 수록', sources: [mb('내일에서 온 티켓', 'd7741ccd-a702-47e1-a3d5-23bd5ae2259a')] },
  { title: '용의자', release: '2025년 EP 자몽살구클럽 수록', sources: [mb('용의자', 'd7741ccd-a702-47e1-a3d5-23bd5ae2259a')] },
  { title: '__에게', release: '2025년 EP 자몽살구클럽 수록', sources: [mb('__에게', 'd7741ccd-a702-47e1-a3d5-23bd5ae2259a')] },
  { title: '뛰어!', release: '2025년 애니메이션 마루는 강쥐 OST', sources: [mb('뛰어!', 'a4374cfc-7e45-43d1-9ab6-818726707ee0')] },
  { title: '너와 나', titleEn: 'You and I', release: '2026년 디지털 싱글', sources: [mb('너와 나', '33e0b30a-7a3c-4de9-a202-aeca0359097e')] },
  { title: '물음표', titleEn: 'Question Mark', release: '2026년 디지털 싱글', sources: [mb('물음표', 'a27f3b84-20b5-4911-8078-49ae736b49f1')] },
];

/** 전곡 모드 데이터. 채보의 구간 순서와 줄을 그대로 옮겼다 */
export const HANRORO_MORE_FULL: Record<string, FullSong> = {
  'mirror': {
    votes: 0,
    parts: [
      { name: '전주', bars: [['E', 'E7', 'A', 'Am']] },
      { name: '1절', bars: [['E', 'E7'], ['A', 'Am'], ['E', 'E7'], ['A', 'Am']] },
      { name: '2절', bars: [['E', 'E7'], ['A', 'Am'], ['E', 'E7'], ['A', 'Am'], ['E', 'E7', 'A', 'Am'], ['E', 'E7', 'A', 'Am']] },
      { name: '3절', bars: [['E', 'E7'], ['A', 'Am', 'Am6'], ['E', 'E7'], ['A', 'Am', 'Am6'], ['E', 'E7'], ['A', 'Am', 'Am6'], ['E', 'E7'], ['A', 'Am', 'Am6'], ['E', 'E7', 'Amaj7', 'Am'], ['E', 'E7', 'Amaj7', 'Am']] },
      { name: '후렴', bars: [['E', 'E7'], ['Amaj7', 'Am'], ['E', 'E7'], ['Amaj7', 'Am'], ['E', 'E7'], ['Amaj7', 'Am'], ['E', 'E7'], ['Amaj7', 'Am'], ['E', 'E7', 'Amaj7', 'Am'], ['E', 'E7', 'Amaj7', 'Am']] },
      { name: '후주', bars: [['E', 'E7'], ['A', 'Am'], ['E', 'E7'], ['A']] },
    ],
  },
  'even-if-you-leave': {
    votes: 0,
    parts: [
      { name: '전주', bars: [['F', 'A', 'Dm', 'Bbmaj7']] },
      { name: '1절', bars: [['F'], ['A'], ['Dm', 'Bbmaj7']] },
      { name: '2절', bars: [['F'], ['A'], ['Dm'], ['Bbmaj7', 'C']] },
      { name: '후렴', bars: [['F'], ['A'], ['Dm', 'Bbmaj7']] },
      { name: '간주', bars: [['F', 'A', 'Dm', 'Bbmaj7']] },
      { name: '3절', bars: [['F'], ['A'], ['Dm'], ['Bbmaj7', 'C']] },
      { name: '후렴', bars: [['F'], ['A'], ['Dm', 'Bbmaj7'], ['F'], ['A'], ['Dm', 'Bbmaj7']] },
      { name: '브리지', bars: [['Dm'], ['A', 'Bbmaj7'], ['Dm', 'A'], ['Bbmaj7', 'C']] },
      { name: '간주', bars: [['F', 'A', 'Dm', 'Bbmaj7']] },
      { name: '후주', bars: [['F'], ['A'], ['Dm', 'Bbmaj7']] },
    ],
  },
  'goldfish': {
    votes: 0,
    parts: [
      { name: '전주', bars: [['F', 'A7', 'Bb', 'Bb'], ['F', 'A7', 'Bb', 'Bb']] },
      { name: '1절', bars: [['F', 'A7', 'Bb'], ['F', 'A7', 'Bb', 'Bb']] },
      { name: '후렴 직전', bars: [['Bb', 'A7'], ['Dm', 'G'], ['Bb', 'A7', 'Dm'], ['Bb', 'A7'], ['Dm', 'G', 'Bb'], ['Eb7']] },
      { name: '후렴', bars: [['F', 'A7', 'Bb'], ['F', 'A7', 'Bb'], ['Bb', 'A7'], ['Dm', 'G', 'Bb', 'Eb7']] },
      { name: '간주', bars: [['F', 'A7', 'Bb', 'Bb'], ['F', 'A7', 'Bb', 'Bb']] },
      { name: '2절', bars: [['F', 'A7'], ['Bb', 'Bb'], ['F', 'A7'], ['Bb']] },
      { name: '후렴 직전', bars: [['Bb', 'A7'], ['Dm', 'G'], ['Bb', 'A7', 'Dm'], ['Bb', 'A7'], ['Dm', 'G', 'Bb'], ['Eb7']] },
      { name: '후렴', bars: [['F', 'A7', 'Bb'], ['F', 'A7', 'Bb'], ['Bb', 'A7'], ['Dm', 'G', 'Bb'], ['F', 'A7', 'Bb'], ['F', 'A7', 'Bb'], ['Bb', 'A7'], ['Dm', 'G', 'Bb']] },
      { name: '후주', bars: [['F', 'A7', 'Bb', 'Bb'], ['F', 'A7', 'Bb', 'Bb']] },
    ],
  },
  'home': {
    votes: 0,
    parts: [
      { name: '전주', bars: [['Gm', 'F', 'A', 'Dm']] },
      { name: '간주', bars: [['Gm', 'F', 'A', 'Dm']] },
      { name: '1절', bars: [['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm']] },
      { name: '후렴 직전', bars: [['Gm', 'F'], ['A', 'A']] },
      { name: '후렴', bars: [['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm', 'Gm', 'F', 'A', 'Dm']] },
      { name: '후렴', bars: [['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm']] },
      { name: '2절', bars: [['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm']] },
      { name: '후렴 직전', bars: [['Gm', 'F'], ['A', 'A']] },
      { name: '후렴', bars: [['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm', 'Gm', 'F', 'A', 'Dm']] },
      { name: '간주', bars: [['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'A']] },
      { name: '후렴', bars: [['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm', 'Gm', 'F', 'A', 'Dm']] },
      { name: '후렴', bars: [['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm'], ['Gm', 'F', 'A', 'Dm']] },
    ],
  },
  'the-compass': {
    votes: 3,
    parts: [
      { name: '전주', bars: [['Gm', 'A', 'Dm', 'Gm', 'A', 'Dm'], ['Gm', 'A', 'Dm', 'Gm', 'A', 'Dm']] },
      { name: '1절', bars: [['Gm', 'A', 'Dm', 'Gm', 'A', 'Dm'], ['Gm', 'A', 'Dm', 'Gm', 'A', 'Dm']] },
      { name: '후렴 직전', bars: [['Gm', 'C7', 'A', 'Dm'], ['Gm', 'E7', 'A']] },
      { name: '후렴', bars: [['Bbmaj7', 'A', 'Dm', 'F'], ['Bbmaj7', 'A', 'Dm', 'F'], ['Bbmaj7', 'C', 'Dm', 'E7', 'A'], ['Bbmaj7', 'A', 'Dm', 'F'], ['Bbmaj7', 'A', 'Dm', 'F'], ['Bbmaj7', 'C', 'Dm', 'E7', 'A']] },
      { name: '후렴', bars: [['Gm', 'C', 'A', 'Dm'], ['Gm', 'C', 'D']] },
      { name: '2절', bars: [['Gm', 'A', 'Dm', 'Gm', 'A', 'Dm'], ['Gm', 'A', 'Dm', 'Gm', 'A', 'Dm']] },
      { name: '후렴 직전', bars: [['Gm', 'C7'], ['A', 'Dm'], ['Gm', 'E7', 'A']] },
      { name: '후렴', bars: [['Bbmaj7', 'A', 'Dm', 'F'], ['Bbmaj7', 'A', 'Dm', 'F'], ['Bbmaj7', 'C', 'Dm', 'E7', 'A'], ['Bbmaj7', 'A', 'Dm', 'F'], ['Bbmaj7', 'A', 'Dm', 'F'], ['Bbmaj7', 'C', 'Dm', 'E7', 'A']] },
      { name: '후렴', bars: [['Gm', 'C', 'A', 'Dm'], ['Gm', 'C', 'D'], ['Gm', 'C', 'D']] },
    ],
  },
};
