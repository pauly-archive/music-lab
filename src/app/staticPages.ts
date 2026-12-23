/**
 * 빌드할 때 vite.config.ts 가 이 목록의 주소마다 index.html 과 같은 내용의 html 을 만든다.
 * GitHub Pages 는 /music-lab/explore/chords 요청에 explore/chords.html 을 200 으로 돌려주므로 깊은 주소로 바로 들어와도 404.html 대신 200 응답으로 앱이 열린다.
 * 목록에 없는 주소는 지금처럼 404.html 이 받고 라우터가 없는 화면을 보여 준다.
 */
import { CURRICULUM } from '@/content/curriculum';
import { TERMS } from '@/content/dictionary';
import { LESSONS } from '@/content/lessons';
import { ARTISTS } from '@/content/metal/artists';
import { GENRES } from '@/content/metal/genres';
import { TECHNIQUES } from '@/content/metal/techniques';
import { SONG_MAP } from '@/content/songs';
import { BAND_RECORDINGS } from '@/content/songs/bandRecordings';
import { CLASSICAL_PIECES } from '@/content/songs/classical';
import { TABS } from '@/features/my/tabs';

/** App.tsx 에서 매개변수 없이 적은 경로 */
const FIXED = [
  'learn',
  'explore/piano',
  'explore/intervals',
  'explore/scales',
  'explore/chords',
  'explore/chord-finder',
  'explore/circle-of-fifths',
  'practice/ear-training',
  'practice/quiz',
  'practice/rhythm',
  'practice/reading',
  'lab/progression',
  'lab/metronome',
  'lab/composition',
  'library/dictionary',
  'library/chords',
  'library/scales',
  'library/songs',
  'metal',
  'metal/genres',
  'metal/artists',
  'metal/guitar',
  'metal/techniques',
  'metal/gear',
  'metal/bass',
  'metal/drums',
  'metal/riff-lab',
  'metal/ensemble',
  'metal/history',
  'metal/harmony',
  'login',
  'my',
];

const under = (base: string, ids: (string | number)[]) => ids.map((id) => `${base}/${id}`);

/** App.tsx 의 경로마다 미리 만들 주소. 매개변수가 있는 경로는 콘텐츠 자료의 ID 로 주소를 만든다 */
export function routePages(): Record<string, string[]> {
  return {
    ...Object.fromEntries(FIXED.map((p) => [p, [p]])),
    'learn/level/:level': under('learn/level', CURRICULUM.map((l) => l.level)),
    'learn/:lessonId': under('learn', LESSONS.map((l) => l.id)),
    'library/dictionary/:termId': under('library/dictionary', TERMS.map((t) => t.id)),
    'library/songs/:songId': under('library/songs', [...BAND_RECORDINGS.map((s) => s.id), ...CLASSICAL_PIECES.map((s) => s.id), ...Object.keys(SONG_MAP)]),
    'metal/genres/:genreId': under('metal/genres', GENRES.map((g) => g.id)),
    'metal/artists/:artistId': under('metal/artists', ARTISTS.map((a) => a.id)),
    'metal/techniques/:techId': under('metal/techniques', TECHNIQUES.map((t) => t.id)),
    'my/:tab': under('my', TABS.map((t) => t.value)),
  };
}

/** 주소 조각은 영문자, 숫자, 밑줄, 붙임표로 시작하고 점까지만 쓴다. 다른 글자가 있으면 빌드를 멈춘다 */
const SAFE = /^[A-Za-z0-9_-][A-Za-z0-9._-]*(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/;

export function staticPages(): string[] {
  const pages = [...new Set(Object.values(routePages()).flat())].sort();
  const bad = pages.filter((p) => !SAFE.test(p));
  if (bad.length) throw new Error(`주소로 쓸 수 없는 이름이 있습니다: ${bad.join(', ')}`);
  return pages;
}
