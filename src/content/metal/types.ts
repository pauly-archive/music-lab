/**
 * Metal & Guitar 콘텐츠 타입
 *
 * 사실 정보(결성 연도, 국가, 멤버, 앨범 등)는 sources 에 적은 출처에서 확인한 것만 적는다.
 * 확인하지 못한 항목은 비워 두고 화면에서 '확인된 자료 없음'으로 표시한다.
 */

import type { TabPhrase } from '@/engine/theory/tab';

export type { TabNote, TabStep, TabPhrase } from '@/engine/theory/tab';

export interface Source {
  label: string;
  url: string;
}

export type ArtistKind = 'band' | 'guitarist' | 'indie';

export interface Member {
  name: string;
  role: string;
  note?: string;
}

export interface Album {
  title: string;
  year: number;
}

export interface Artist {
  id: string;
  /** 원어 이름 */
  name: string;
  nameKo: string;
  kind: ArtistKind;
  country: string;
  /** 결성 지역 또는 출신 */
  origin?: string;
  /** 밴드: 결성 연도, 솔로: 출생 연도 */
  start: number;
  startLabel: string;
  /** 해체 등 활동 종료 */
  end?: string;
  /** GENRES 의 id */
  genres: string[];
  /** 한두 문장 요약 */
  summary: string;
  /** 음악적 특징 */
  traits: string[];
  members?: Member[];
  membersNote?: string;
  /** 대표 앨범 (전체 목록이 아니라 출처에서 대표작으로 언급되거나 초기 주요 작품) */
  albums: Album[];
  /** 대표곡 제목 (가사, 악보는 싣지 않는다) */
  songs?: string[];
  /** TECHNIQUES 의 id. 출처에서 해당 연주자의 기법으로 언급된 것만 */
  techniques?: string[];
  influence?: string;
  related?: string[];
  site?: string;
  siteNote?: string;
  wikidata: string;
  sources: Source[];
}

export interface Genre {
  id: string;
  name: string;
  nameKo: string;
  /** 메탈 하위 장르인지, 관련 록 장르인지 */
  group: 'metal' | 'rock';
  period: string;
  region: string;
  definition: string;
  background: string;
  development: string;
  traits: string[];
  /** 자주 쓰이는 연주 기법 (TECHNIQUES id) */
  techniques: string[];
  rhythm: string;
  scales: string;
  /** 이 사이트의 아티스트 id */
  artists: string[];
  /** 아티스트 항목이 없는 밴드 이름 (출처에 언급된 이름만) */
  otherBands: string[];
  differences: string;
  /** 출처에서 대표작으로 언급된 앨범만 */
  albums: { artist: string; title: string; year?: number }[];
  /** 영향을 준 장르 (확정된 계보가 아니라 출처에 언급된 관계) */
  influences: string[];
  sources: Source[];
}

export type TechniqueLevel = 'basic' | 'advanced';

export interface Technique {
  id: string;
  name: string;
  nameKo: string;
  level: TechniqueLevel;
  definition: string;
  purpose: string;
  how: string[];
  sound: string;
  mistakes: string[];
  practice: string[];
  /** GENRES id */
  genres: string[];
  /** ARTISTS id. 출처에서 해당 기법이 언급된 연주자만 */
  players: string[];
  tab?: TabPhrase;
  related?: string[];
}
