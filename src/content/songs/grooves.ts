/** 곡의 장르, 확인된 BPM, 박자와 코드 길이를 참고해 만든 독립적인 학습용 편곡 규칙 */
import type { GrooveAccomp, GrooveName } from '@/engine/theory/songGroove';

interface Profile {
  verse: GrooveName;
  chorus: GrooveName;
  intro: GrooveName;
  bridge: GrooveName;
  outro: GrooveName;
  defaultAccomp: GrooveAccomp;
}
const profile = (verse: GrooveName, chorus: GrooveName, intro: GrooveName, bridge: GrooveName, outro: GrooveName, defaultAccomp: GrooveAccomp = 'band'): Profile => ({verse, chorus, intro, bridge, outro, defaultAccomp});

export const SONG_GROOVES: Record<string, Profile> = {
  'ipchun': profile('finger','rock','finger','ballad','space'),
  'landing-in-love': profile('acoustic','indie','bounce','ballad','acoustic'),
  'zero-plus-zero': profile('space','bounce','finger','half','space'),
  'no-pain': profile('indie','drive','half','rock','drive'),
  'seasons': profile('jazz','ballad','finger','space','jazz'),
  'love': profile('finger','jazz','jazz','bounce','space'),
  'forest': profile('finger','acoustic','space','ballad','finger'),
  'for-lovers-who-hesitate': profile('compoundSoft','compoundFull','compoundSoft','compoundFull','compoundSoft'),
  'autumn-night': profile('ballad','acoustic','finger','space','finger'),
  'congratulations': profile('half','rock','ballad','space','rock'),
  'time-of-our-life': profile('rock','drive','bounce','half','drive'),
  'good-night-good-dream': profile('half','acoustic','finger','ballad','space'),
  'event-horizon': profile('indie','drive','finger','rock','rock'),
  'mirror': profile('drive','rock','indie','half','drive'),
  'even-if-you-leave': profile('ballad','rock','space','finger','space'),
  'goldfish': profile('bounce','indie','acoustic','finger','bounce'),
  'home': profile('half','space','space','ballad','half'),
  'the-compass': profile('indie','drive','rock','half','drive'),
  'pretender': profile('acoustic','rock','finger','half','ballad'),
  'robinson': profile('finger','rock','finger','indie','acoustic'),
  'takane-no-hanako-san': profile('indie','drive','dance','bounce','rock'),
  'everything': profile('space','half','finger','ballad','space'),
  'gondry': profile('jazz','bounce','finger','acoustic','jazz'),
  'bol4-galaxy': profile('bounce','acoustic','finger','jazz','bounce'),
  'bol4-travel': profile('dance','drive','bounce','half','rock'),
};

export function songGroove(id: string, section: string): GrooveName {
  const p = SONG_GROOVES[id] ?? profile('acoustic','rock','finger','ballad','space');
  if (/후렴 직전|프리|고조|중간 부분/.test(section)) return p.bridge;
  if (/후렴|코러스|클라이맥스|뒷부분/.test(section)) return p.chorus;
  if (/전주|인트로|^앞부분$/.test(section)) return p.intro;
  if (/후주|아웃트로|^끝$/.test(section)) return p.outro;
  if (/브리지|간주|솔로/.test(section)) return p.bridge;
  return p.verse;
}

/** 실제 연주의 타격이나 리프를 옮긴 자료가 아니라 곡의 편곡과 분위기를 설명하는 참고 자료다. */
export const GROOVE_SOURCES: Record<string, {label: string; url: string}> = {
  'no-pain': {label:'한국대중음악상, NO PAIN 곡 소개',url:'https://koreanmusicawards.com/project/%EC%8B%A4%EB%A6%AC%EC%B9%B4%EA%B2%94silica-gel-no-pain/'},
  'seasons': {label:'The Fader, wave to earth 인터뷰',url:'https://www.thefader.com/2024/11/14/wave-to-earth-daniel-kim-john-cha-dongkyu-band-seasons-interview'},
  'mirror': {label:'POCLANOS, 거울 앨범 소개',url:'https://poclanos.com/album/%EA%B1%B0%EC%9A%B8-2/'},
  'everything': {label:'한국대중음악상, EVERYTHING 곡 소개',url:'https://koreanmusicawards.com/project/%EA%B2%80%EC%A0%95%EC%B9%98%EB%A7%88-everything/'},
  'time-of-our-life': {label:'The Bias List, 한 페이지가 될 수 있게 편곡 리뷰',url:'https://thebiaslist.com/2019/07/15/song-review-day6-time-of-our-life/'},
};
