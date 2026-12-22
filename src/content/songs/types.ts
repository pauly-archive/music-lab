/**
 * 곡 분석 데이터
 *
 * 멜로디는 싣지 않고, 가사는 구간 위치를 찾기 위한 첫머리 몇 단어만 적는다. 코드 진행, 키, 템포처럼 화성 학습에 필요한 정보만 적고
 * 각 값을 어디서 확인했는지 sources 에 남긴다. 코드는 대부분 사용자 채보이므로 공식 악보가 아니다.
 */
import type { Source } from '@/content/metal/types';
import type { KeyMode } from '@/engine/theory/progression';

export interface SongSection {
  name: string;
  /** 마디별 코드. 한 마디에 코드가 여럿이면 마디를 똑같이 나눈다고 가정한다 */
  bars: string[][];
  /** 구간 위치를 찾기 위한 가사 첫 몇 단어. 가사 전체는 싣지 않는다 */
  cue?: string;
  /** 코드마다 그 자리에서 부르는 낱말 하나. 세 글자가 넘으면 앞 세 글자와 ~ 로 줄인다. 노래가 없으면 null */
  words?: (string | null)[];
  /** 코드마다 몇 박을 끄는지. beats.ts 에서 채운다. 없으면 코드 하나를 한 마디로 본다 */
  beats?: number[];
  /** 이 구간만 조가 다를 때 */
  key?: string;
  note?: string;
}

export interface SongPoint {
  title: string;
  text: string;
  /** 설명과 관련된 코드. 화면에서 강조한다 */
  chords?: string[];
}

export interface Song {
  id: string;
  title: string;
  titleEn?: string;
  artist: string;
  release: string;
  key: string;
  mode: KeyMode;
  /** 확인된 템포. 없으면 null */
  bpm: number | null;
  bpmNote: string;
  /** 박자. 없으면 4/4. 6/8이면 bpm은 점4분음표 기준이다 */
  meter?: '4/4' | '6/8';
  keyNote: string;
  capo?: string;
  /** 코드 데이터가 어떤 자료에서 왔는지 */
  dataNote: string;
  /** 코드 출처가 공식 악보가 아니어서 곡 화면 위에 바로 보여 줄 안내 */
  sourceNotice?: string;
  sections: SongSection[];
  points: SongPoint[];
  sources: Source[];
}

export interface Artist {
  id: string;
  name: string;
  nameEn: string;
  /** 밴드인지 솔로인지 */
  kind: 'band' | 'solo';
  summary: string;
  sources: Source[];
  songs: Song[];
  /** 곡이 많을 때 목록 위에 먼저 보일 곡 id. 나머지는 더보기 안에 둔다 */
  featured?: string[];
  /** 공식 발매곡이지만 공개 채보를 찾지 못해 코드 없이 목록만 두는 곡 */
  uncharted?: { title: string; titleEn?: string; release: string; sources: Source[] }[];
}
