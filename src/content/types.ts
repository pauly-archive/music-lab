/**
 * 학습 콘텐츠 스키마
 *
 * 콘텐츠는 컴포넌트와 분리된 TypeScript 데이터로 관리한다.
 * 새 레슨은 블록 배열만 작성하면 되며, 인터랙티브 블록(chord, interval, scale, notes, voicings)은
 * 기존 이론 엔진과 도구 컴포넌트를 그대로 사용한다.
 *
 * 인라인 문법 (p, list, note, table 셀에서 사용)
 *  **굵게**
 *  [[/explore/chords?c=Cmaj7|Cmaj7]]  내부 링크
 *  [[term:tension|텐션]]               사전 용어 링크
 *  [[lesson:l4-triads|3화음]]          다른 레슨 링크
 */
export type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'note'; text: string; tone?: 'info' | 'warn' }
  | { type: 'table'; head: string[]; rows: string[][]; caption?: string }
  | { type: 'chord'; symbol: string; caption?: string; voicing?: string }
  | { type: 'chords'; symbols: string[]; caption?: string }
  | { type: 'interval'; from: string; to: string; caption?: string }
  | { type: 'scale'; root: string; scale: string; caption?: string }
  | { type: 'notes'; notes: string[]; caption?: string; together?: boolean }
  /** 정해 둔 높이의 보이싱 여러 개를 차례로 비교한다. notes 는 옥타브까지 적은 음 이름이다 */
  | { type: 'voicings'; items: { label: string; notes: string[] }[]; caption?: string }
  | { type: 'more'; summary: string; blocks: Block[] }
  | { type: 'tools'; links: { to: string; label: string }[] };

export interface QuizItem {
  q: string;
  choices: string[];
  answer: number;
  explain: string;
}

export interface Lesson {
  id: string;
  level: number;
  title: string;
  titleEn?: string;
  difficulty: 1 | 2 | 3;
  summary: string;
  blocks: Block[];
  keyPoints: string[];
  quiz?: QuizItem[];
  terms?: string[];
}
