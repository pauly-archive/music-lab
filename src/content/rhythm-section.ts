/**
 * 베이스와 드럼 기초 콘텐츠
 *
 * 사실 정보는 아래 출처의 본문에서 확인한 내용만 적었다(2026-12-18 확인).
 * 베이스 라인과 드럼 패턴은 모두 이 프로젝트에서 직접 만든 연습용 패턴이며 실제 곡을 옮기지 않았다.
 */
import type { Tuning } from '@/engine/theory/guitar';
import { drumLine, type DrumPattern } from '@/engine/theory/riff';
import type { Source } from '@/content/metal/types';

const wp = (title: string): Source => ({ label: `Wikipedia, ${title.replace(/_/g, ' ')}`, url: `https://en.wikipedia.org/wiki/${title}` });

export const SOURCES = {
  bass: wp('Bass_guitar'),
  slap: wp('Slapping_(music)'),
  bassline: wp('Bassline'),
  rhythmSection: wp('Rhythm_section'),
  kit: wp('Drum_kit'),
  bassDrum: wp('Bass_drum'),
  blast: wp('Blast_beat'),
  rudiment: wp('Drum_rudiment'),
  beat: wp('Beat_(music)'),
};

// ───────── 베이스 ─────────

export const BASS_TUNINGS: Tuning[] = [
  {
    id: 'bass-4',
    name: '4현 표준',
    strings: ['E1', 'A1', 'D2', 'G2'],
    desc: '낮은 줄부터 E, A, D, G로 맞추며, 기타의 낮은 네 줄보다 한 옥타브 낮습니다.',
  },
  {
    id: 'bass-5',
    name: '5현',
    strings: ['B0', 'E1', 'A1', 'D2', 'G2'],
    desc: '4현 아래에 낮은 B 줄을 하나 더 둔 형태가 흔합니다.',
  },
];

export interface BassTechnique {
  name: string;
  how: string;
  source: Source;
}

export const BASS_TECHNIQUES: BassTechnique[] = [
  { name: '손가락으로 치기', how: '피크 없이 오른손 손가락으로 줄을 뜯습니다. 엄지로 치기도 합니다.', source: SOURCES.bass },
  { name: '피크로 치기', how: '기타처럼 피크로 줄을 칩니다.', source: SOURCES.bass },
  { name: '슬랩', how: '엄지로 줄을 내리쳐 줄이 프렛에 부딪히게 합니다. 타악기처럼 울리는 소리가 납니다.', source: SOURCES.slap },
  { name: '팝', how: '검지나 중지로 줄을 지판에서 잡아당겼다가 놓아, 줄이 지판에 부딪히며 튀는 소리를 냅니다. 보통 슬랩과 번갈아 씁니다.', source: SOURCES.slap },
];

/** 베이스 라인 패턴. 한 코드가 한 마디이고 칸은 8분음표다. 숫자는 근음에서 몇 반음 위인지, null 은 쉼이다. */
export interface BassPattern {
  id: string;
  name: string;
  desc: string;
  /** 한 마디 8칸 */
  steps: (number | null)[];
  /** 워킹 베이스처럼 다음 코드를 향해 움직이는 패턴 */
  walking?: boolean;
}

export const BASS_PATTERNS: BassPattern[] = [
  { id: 'root8', name: '근음 8분음표', desc: '근음을 8분음표로 고르게 칩니다. 가장 단순하면서 박을 단단하게 받치는 패턴입니다.', steps: [0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'root-fifth', name: '근음과 5음', desc: '1박과 3박에 근음, 그 사이에 완전5도 위 음을 칩니다. 코드의 뼈대를 그대로 따라갑니다.', steps: [0, null, 7, null, 0, null, 7, null] },
  { id: 'octave', name: '옥타브', desc: '근음과 한 옥타브 위 근음을 번갈아 칩니다. 같은 음이름을 오가므로 화음과 부딪히지 않습니다.', steps: [0, 12, 0, 12, 0, 12, 0, 12] },
  {
    id: 'walking',
    name: '워킹 베이스',
    desc: '4분음표를 고르게 치면서 다음 코드의 근음을 향해 한 걸음씩 움직입니다. 재즈와 블루스에서 가장 흔히 씁니다.',
    steps: [0, null, 4, null, 7, null, null, null],
    walking: true,
  },
];

export const BASS_PROGRESSIONS = [
  { id: 'pop', name: 'C - Am - F - G', chords: [{ root: 'C', minor: false }, { root: 'A', minor: true }, { root: 'F', minor: false }, { root: 'G', minor: false }] },
  { id: 'minor', name: 'Em - C - D - Em', chords: [{ root: 'E', minor: true }, { root: 'C', minor: false }, { root: 'D', minor: false }, { root: 'E', minor: true }] },
  { id: 'blues', name: 'A7 - D7 - A7 - E7', chords: [{ root: 'A', minor: false }, { root: 'D', minor: false }, { root: 'A', minor: false }, { root: 'E', minor: false }] },
];

// ───────── 드럼 ─────────

export interface KitPiece {
  name: string;
  en: string;
  how: string;
}

export const KIT_PIECES: KitPiece[] = [
  { name: '베이스 드럼', en: 'Bass drum, kick drum', how: '발 페달로 비터를 움직여 칩니다. 가장 낮은 소리를 내며 킥 드럼이라고도 부릅니다.' },
  { name: '스네어 드럼', en: 'Snare drum', how: '스탠드에 올려 두고 스틱으로 칩니다.' },
  { name: '하이햇', en: 'Hi-hat', how: '심벌 두 장을 마주 붙인 악기로, 발 페달로 여닫거나 스틱으로 칩니다.' },
  { name: '탐탐', en: 'Tom-tom', how: '보통 두 개 이상을 둡니다.' },
  { name: '라이드 심벌', en: 'Ride cymbal', how: '드럼 세트에 보통 들어가는 심벌 가운데 하나입니다.' },
  { name: '크래시 심벌', en: 'Crash cymbal', how: '라이드 심벌과 함께 드럼 세트에 보통 들어가는 심벌입니다.' },
];

const drum = (kick: string, snare: string, hat: string): DrumPattern => ({ kick: drumLine(kick), snare: drumLine(snare), hat: drumLine(hat) });

export interface DrumGroove {
  id: string;
  name: string;
  desc: string;
  bpm: number;
  pattern: DrumPattern;
  source?: Source;
}

/** 16칸이 한 마디이며 칸은 16분음표다. */
export const DRUM_GROOVES: DrumGroove[] = [
  {
    id: 'backbeat',
    name: '기본 8비트',
    desc: '스네어가 2박과 4박을 강조합니다. 이렇게 2박과 4박에 오는 강세를 백비트라고 부릅니다.',
    bpm: 100,
    pattern: drum('x... .... x.x. ....', '.... x... .... x...', 'x.x. x.x. x.x. x.x.'),
    source: SOURCES.beat,
  },
  {
    id: 'sixteen',
    name: '16비트',
    desc: '하이햇을 16분음표로 쳐서 촘촘한 느낌을 만듭니다. 킥이 엇박에도 들어갑니다.',
    bpm: 90,
    pattern: drum('x... ..x. x... .x..', '.... x... .... x...', 'xxxx xxxx xxxx xxxx'),
  },
  {
    id: 'half',
    name: '하프 타임',
    desc: '스네어가 마디의 3박에만 와서 같은 템포에서도 절반 속도처럼 무겁게 들립니다.',
    bpm: 120,
    pattern: drum('x... .... .... ..x.', '.... .... x... ....', 'x.x. x.x. x.x. x.x.'),
  },
  {
    id: 'double',
    name: '더블 킥',
    desc: '킥을 16분음표로 계속 밟습니다. 베이스 드럼 두 대나 더블 페달을 써서 두 발로 번갈아 칩니다.',
    bpm: 140,
    pattern: drum('xxxx xxxx xxxx xxxx', '.... x... .... x...', 'x... x... x... x...'),
    source: SOURCES.bassDrum,
  },
  {
    id: 'blast',
    name: '블래스트 비트',
    desc: '킥과 스네어를 아주 빠르게 번갈아 치고 심벌을 함께 칩니다. 하드코어 펑크와 그라인드코어에서 시작해 익스트림 메탈에서 많이 씁니다.',
    bpm: 180,
    pattern: drum('x.x. x.x. x.x. x.x.', '.x.x .x.x .x.x .x.x', 'x.x. x.x. x.x. x.x.'),
    source: SOURCES.blast,
  },
];

export interface Rudiment {
  id: string;
  name: string;
  en: string;
  /** R 오른손, L 왼손. 대문자 다음의 > 는 강세 */
  sticking: string;
  desc: string;
}

export const RUDIMENTS: Rudiment[] = [
  { id: 'single', name: '싱글 스트로크 롤', en: 'Single stroke roll', sticking: 'R L R L R L R L', desc: '양손을 한 번씩 번갈아 칩니다. 속도와 길이는 정해져 있지 않습니다.' },
  { id: 'double', name: '더블 스트로크 롤', en: 'Double stroke roll', sticking: 'R R L L R R L L', desc: '한 손으로 두 번씩 친 뒤 다른 손으로 넘어갑니다.' },
  { id: 'paradiddle', name: '패러디들', en: 'Paradiddle', sticking: 'R> L R R L> R L L', desc: '싱글 스트로크 두 번 뒤에 더블 스트로크 한 번을 칩니다. 그래서 한 묶음마다 시작하는 손이 바뀝니다.' },
];
