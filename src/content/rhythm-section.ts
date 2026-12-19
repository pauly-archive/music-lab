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
  snare: wp('Snare_drum'),
  hihat: wp('Hi-hat'),
  tom: wp('Tom-tom_drum'),
  crash: wp('Crash_cymbal'),
  ride: wp('Ride_cymbal'),
  bassDrum: wp('Bass_drum'),
  blast: wp('Blast_beat'),
  rudiment: wp('Drum_rudiment'),
  pasRudiments: { label: 'Percussive Arts Society, International Drum Rudiments (PDF)', url: 'https://pas.org/wp-content/uploads/2024/04/pas-rudiments.pdf' } as Source,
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


/** 드럼 세트 그림에서 고르는 부품. 오른손잡이 드러머가 앉은 자리에서 본 배치 기준 */
export interface DrumPart {
  id: 'crash' | 'ride' | 'hihat' | 'hihat-pedal' | 'tom-high' | 'tom-mid' | 'snare' | 'kick' | 'kick-pedal' | 'tom-floor';
  name: string;
  en: string;
  /** 북, 심벌, 페달 */
  kind: '북' | '심벌' | '페달';
  where: string;
  how: string;
  sound: string;
  role: string;
  /** 기본 리듬 표에서 이 부품이 해당하는 줄 */
  row?: string;
  /** 소리 듣기에 쓰는 합성음 */
  play: { instrument: 'kick' | 'snare' | 'hat' | 'hat-open' | 'tom-high' | 'tom-mid' | 'tom-floor' | 'crash' | 'ride'; label: string }[];
  source: Source;
}

export const DRUM_PARTS: DrumPart[] = [
  {
    id: 'kick',
    name: '베이스 드럼',
    en: 'Bass drum, kick drum',
    kind: '북',
    where: '드러머 앞 바닥에 옆으로 눕혀 세워 둔 가장 큰 북입니다.',
    how: '손으로 치지 않고 오른발로 아래의 킥 페달을 밟아서 칩니다. 그래서 킥 드럼이라고도 부릅니다.',
    sound: '쿵 하고 울리는, 드럼 세트에서 가장 낮은 소리입니다.',
    role: '리듬의 바닥을 받칩니다. 기본 8비트에서는 보통 1박과 3박 근처에 들어가고, 베이스 기타와 함께 곡의 무게를 만듭니다.',
    row: '킥',
    play: [{ instrument: 'kick', label: '듣기' }],
    source: SOURCES.bassDrum,
  },
  {
    id: 'kick-pedal',
    name: '킥 페달',
    en: 'Bass drum pedal',
    kind: '페달',
    where: '베이스 드럼 바로 앞, 오른발 아래에 있습니다.',
    how: '발판을 밟으면 체인이나 벨트로 이어진 비터가 앞으로 넘어가 베이스 드럼의 북면을 칩니다. 비터는 끝에 둥근 머리가 달린 작은 망치입니다.',
    sound: '페달 자체는 소리를 내지 않고, 베이스 드럼 소리를 내게 하는 장치입니다.',
    role: '발로 치기 때문에 손이 다른 악기를 치는 동안에도 베이스 드럼을 함께 칠 수 있습니다.',
    row: '킥',
    play: [{ instrument: 'kick', label: '밟은 소리 듣기' }],
    source: SOURCES.bassDrum,
  },
  {
    id: 'snare',
    name: '스네어 드럼',
    en: 'Snare drum',
    kind: '북',
    where: '드러머의 두 무릎 사이, 스탠드 위에 올려 둔 얇고 납작한 북입니다.',
    how: '두 손의 스틱으로 칩니다. 아래쪽 북면에 가는 쇠줄 다발이 붙어 있는데, 이 쇠줄을 스네어라고 부르고 악기 이름도 여기서 왔습니다.',
    sound: '쇠줄이 함께 떨려서 착 하고 짧고 날카로운 소리가 납니다. 레버로 쇠줄을 떼면 둔탁한 북소리로 바뀝니다.',
    role: '기본 8비트에서 2박과 4박을 칩니다. 이 강세를 백비트라고 하며, 손뼉 치는 자리와 비슷합니다.',
    row: '스네어',
    play: [{ instrument: 'snare', label: '듣기' }],
    source: SOURCES.snare,
  },
  {
    id: 'hihat',
    name: '하이햇',
    en: 'Hi-hat',
    kind: '심벌',
    where: '드러머 왼쪽, 스탠드에 심벌 두 장을 위아래로 마주 보게 달아 둔 악기입니다.',
    how: '보통 오른손 스틱으로 칩니다. 왼발 하이햇 페달로 위 심벌을 내려 두 장을 닫거나 올려서 엽니다.',
    sound: '닫고 치면 칙 하고 짧게, 열고 치면 치이 하고 길게 울립니다.',
    role: '박을 잘게 나눠 세는 역할입니다. 기본 8비트에서는 8분음표마다, 16비트에서는 16분음표마다 칩니다. 기본 리듬 표의 하이햇 줄은 닫고 친 소리입니다.',
    row: '하이햇',
    play: [
      { instrument: 'hat', label: '닫고 친 소리' },
      { instrument: 'hat-open', label: '열고 친 소리' },
    ],
    source: SOURCES.hihat,
  },
  {
    id: 'hihat-pedal',
    name: '하이햇 페달',
    en: 'Hi-hat pedal',
    kind: '페달',
    where: '하이햇 스탠드 맨 아래, 왼발 아래에 있습니다.',
    how: '밟으면 위 심벌이 내려와 하이햇이 닫히고, 발을 떼면 스프링 힘으로 다시 열립니다.',
    sound: '스틱으로 치지 않고 페달만 밟아도 두 심벌이 부딪혀 칙 하는 짧은 소리가 납니다.',
    role: '하이햇을 열고 닫는 정도로 소리 길이를 조절합니다. 손이 다른 북을 치는 동안 발로 박을 세기도 합니다.',
    play: [{ instrument: 'hat', label: '밟은 소리 듣기' }],
    source: SOURCES.hihat,
  },
  {
    id: 'tom-high',
    name: '하이 탐',
    en: 'Rack tom, high tom',
    kind: '북',
    where: '베이스 드럼 위 왼쪽에 달린 작은 북입니다.',
    how: '스틱으로 칩니다.',
    sound: '탐 가운데 가장 작아서 가장 높은 소리가 납니다.',
    role: '탐은 구간이 바뀌기 직전에 짧게 채워 넣는 연주인 필인에 많이 씁니다. 보통 높은 탐에서 낮은 탐으로 내려가며 칩니다.',
    play: [{ instrument: 'tom-high', label: '듣기' }],
    source: SOURCES.tom,
  },
  {
    id: 'tom-mid',
    name: '미드 탐',
    en: 'Rack tom, mid tom',
    kind: '북',
    where: '베이스 드럼 위 오른쪽에 달린, 하이 탐보다 조금 큰 북입니다.',
    how: '스틱으로 칩니다.',
    sound: '하이 탐보다 조금 낮은 소리가 납니다.',
    role: '하이 탐, 플로어 탐과 함께 필인에 씁니다. 세트에 따라 탐 수는 다릅니다.',
    play: [{ instrument: 'tom-mid', label: '듣기' }],
    source: SOURCES.tom,
  },
  {
    id: 'tom-floor',
    name: '플로어 탐',
    en: 'Floor tom',
    kind: '북',
    where: '드러머 오른쪽 바닥에 다리 세 개로 서 있는 큰 탐입니다.',
    how: '스틱으로 칩니다.',
    sound: '탐 가운데 가장 크고 낮으며 깊게 울립니다.',
    role: '필인의 마지막에 자주 오고, 무거운 리듬에서 하이햇 대신 쳐서 묵직한 느낌을 내기도 합니다.',
    play: [{ instrument: 'tom-floor', label: '듣기' }],
    source: SOURCES.tom,
  },
  {
    id: 'crash',
    name: '크래시 심벌',
    en: 'Crash cymbal',
    kind: '심벌',
    where: '드러머 왼쪽 위, 높은 스탠드에 달린 심벌입니다.',
    how: '스틱으로 가장자리를 세게 내려칩니다.',
    sound: '촤아 하고 크게 터진 뒤 길게 퍼지며 사라집니다.',
    role: '강조할 때 씁니다. 후렴이 시작하는 첫 박처럼 구간이 바뀌는 순간에 베이스 드럼과 함께 치는 일이 많습니다.',
    play: [{ instrument: 'crash', label: '듣기' }],
    source: SOURCES.crash,
  },
  {
    id: 'ride',
    name: '라이드 심벌',
    en: 'Ride cymbal',
    kind: '심벌',
    where: '드러머 오른쪽 위에 있는 크고 두꺼운 심벌입니다.',
    how: '스틱 끝으로 위쪽 면을 일정하게 두드립니다. 가운데 볼록 솟은 부분은 벨이라고 하며, 여기를 치면 더 맑고 단단한 소리가 납니다.',
    sound: '팅 하는 맑은 소리 뒤로 낮은 울림이 깔립니다.',
    role: '하이햇 대신 박을 일정하게 세는 데 씁니다. 하이햇보다 넓게 울려서 후렴처럼 소리를 키우고 싶은 구간에서 자주 바꿔 칩니다.',
    play: [{ instrument: 'ride', label: '듣기' }],
    source: SOURCES.ride,
  },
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
  /** 롤 또는 디들 */
  group: '롤' | '디들';
  /** R 오른손, L 왼손. 대문자 다음의 > 는 강세 */
  sticking: string;
  /** 한 박에 치는 수. 16분음표는 4, 16분음표 셋잇단은 6 */
  perBeat: number;
  desc: string;
}

/**
 * 손 순서와 강세는 PAS 국제 드럼 루디먼트 악보(PDF)에 적힌 R, L 표시를 그대로 옮겼다(2026-12-19 확인).
 * 장식음(플램, 드래그)이나 버즈가 들어가는 루디먼트는 이 사이트의 소리로 정확히 낼 수 없어 넣지 않았다.
 */
export const RUDIMENTS: Rudiment[] = [
  { id: 'single', group: '롤', name: '싱글 스트로크 롤', en: 'Single stroke roll', perBeat: 4, sticking: 'R L R L R L R L', desc: '양손을 한 번씩 번갈아 칩니다. 속도와 길이는 정해져 있지 않습니다.' },
  { id: 'double', group: '롤', name: '더블 스트로크 롤', en: 'Double stroke open roll', perBeat: 4, sticking: 'R R L L R R L L', desc: '한 손으로 두 번씩 친 뒤 다른 손으로 넘어갑니다.' },
  { id: 'triple', group: '롤', name: '트리플 스트로크 롤', en: 'Triple stroke roll', perBeat: 6, sticking: 'R R R L L L R R R L L L', desc: '한 손으로 세 번씩 친 뒤 다른 손으로 넘어갑니다. 16분음표 셋잇단으로 칩니다.' },
  { id: 'paradiddle', group: '디들', name: '패러디들', en: 'Single paradiddle', perBeat: 4, sticking: 'R> L R R L> R L L', desc: '싱글 스트로크 두 번 뒤에 더블 스트로크 한 번을 칩니다. 그래서 한 묶음마다 시작하는 손이 바뀝니다.' },
  { id: 'double-paradiddle', group: '디들', name: '더블 패러디들', en: 'Double paradiddle', perBeat: 4, sticking: 'R> L R L R R L> R L R L L', desc: '싱글 스트로크 네 번 뒤에 더블 스트로크 한 번을 칩니다. 한 묶음이 여섯 타라 강세가 1박 반마다 옵니다.' },
  { id: 'triple-paradiddle', group: '디들', name: '트리플 패러디들', en: 'Triple paradiddle', perBeat: 4, sticking: 'R> L R L R L R R L> R L R L R L L', desc: '싱글 스트로크 여섯 번 뒤에 더블 스트로크 한 번을 칩니다. 한 묶음이 여덟 타라 두 박마다 손이 바뀝니다.' },
  { id: 'paradiddle-diddle', group: '디들', name: '패러디들디들', en: 'Single paradiddle-diddle', perBeat: 4, sticking: 'R> L R R L L R> L R R L L', desc: '싱글 스트로크 두 번 뒤에 더블 스트로크 두 번을 칩니다. 같은 손으로 다시 시작하므로 손이 바뀌지 않습니다.' },
];

/** 루디먼트를 칠 곳. 손마다 부품을 정한다 */
export const RUDIMENT_VOICES = [
  { id: 'snare', name: '스네어만', rh: 'snare', lh: 'snare', desc: '4번 스네어 드럼 하나로 칩니다.' },
  { id: 'around', name: '박마다 북 옮기기', rh: 'snare', lh: 'snare', desc: '한 박마다 스네어, 하이 탐, 미드 탐, 플로어 탐 순서로 옮겨 가며 같은 손 순서를 칩니다.' },
  { id: 'ride-snare', name: '오른손 라이드, 왼손 스네어', rh: 'ride', lh: 'snare', desc: '오른손을 라이드 심벌로 옮깁니다.' },
  { id: 'hat-snare', name: '오른손 하이햇, 왼손 스네어', rh: 'hihat', lh: 'snare', desc: '오른손을 하이햇으로 옮기면 같은 손 순서가 리듬 패턴처럼 들립니다.' },
  { id: 'tom-snare', name: '오른손 플로어 탐, 왼손 스네어', rh: 'tom-floor', lh: 'snare', desc: '두 손이 다른 북을 치면 어느 손이 치는지 소리로 구별됩니다.' },
  { id: 'toms', name: '오른손 미드 탐, 왼손 하이 탐', rh: 'tom-mid', lh: 'tom-high', desc: '필인처럼 탐 두 개를 오가며 칩니다.' },
] as const satisfies readonly { id: string; name: string; rh: DrumPart['id']; lh: DrumPart['id']; desc: string }[];
export type RudimentVoice = (typeof RUDIMENT_VOICES)[number]['id'];

/** 세트 연습 한 칸. part.limb 꼴이고 + 로 동시에 치는 것을 잇는다. > 는 강세, - 는 쉼 */
export interface KitExercise {
  id: string;
  /** 박자를 이어 가는 그루브인지, 구간을 넘길 때 치는 필인인지 */
  kind: '그루브' | '필인';
  name: string;
  perBeat: number;
  bpm: number;
  steps: string[];
  desc: string;
}

const groove8 = (beat1 = 'hh.rh+kp.rf') => [beat1, 'hh.rh', 'hh.rh+sn.lh', 'hh.rh', 'hh.rh+kp.rf', 'hh.rh', 'hh.rh+sn.lh', 'hh.rh'];

/** 세트 전체를 쓰는 연습. 모두 이 사이트에서 만든 연습 패턴이며 실제 곡을 옮기지 않았다 */
export const KIT_EXERCISES: KitExercise[] = [
  {
    id: 'fill-down',
    kind: '필인',
    name: '탐 내려오기 필인',
    perBeat: 4,
    bpm: 90,
    steps: [
      'cr.rh>+kp.rf', '-', 'hh.rh', '-', 'hh.rh+sn.lh', '-', 'hh.rh', '-',
      'th.rh', 'th.lh', 'th.rh', 'th.lh', 'tm.rh', 'tm.lh', 'tf.rh', 'tf.lh',
    ],
    desc: '앞의 두 박은 크래시와 8비트로 치고, 뒤의 두 박은 하이 탐, 미드 탐, 플로어 탐 순서로 손을 번갈아 내려옵니다. 반복하면 필인 다음 첫 박에 다시 크래시가 옵니다.',
  },
  {
    id: 'ride',
    kind: '그루브',
    name: '라이드 8비트',
    perBeat: 2,
    bpm: 100,
    steps: ['rd.rh+kp.rf', 'rd.rh', 'rd.rh+sn.lh+hp.lf', 'rd.rh', 'rd.rh+kp.rf', 'rd.rh', 'rd.rh+sn.lh+hp.lf', 'rd.rh'],
    desc: '오른손을 하이햇 대신 라이드 심벌에 둡니다. 왼발은 2박과 4박에 하이햇 페달을 밟아 칙 소리를 냅니다.',
  },
  {
    id: 'open-hat',
    kind: '그루브',
    name: '하이햇 열고 닫기',
    perBeat: 2,
    bpm: 100,
    steps: ['hh.rh+kp.rf+hp.lf', 'hh.rh', 'hh.rh+sn.lh', 'hh.rh', 'hh.rh+kp.rf', 'hh.rh', 'hh.rh+sn.lh', 'ho.rh>'],
    desc: '마지막 8분음표에서 왼발을 떼어 하이햇을 열고 치면 쉬익 하고 길게 울립니다. 다음 첫 박에 왼발로 페달을 밟아 닫습니다.',
  },
  {
    id: 'floor-groove',
    kind: '그루브',
    name: '플로어 탐 그루브',
    perBeat: 2,
    bpm: 90,
    steps: ['tf.rh+kp.rf', 'tf.rh', 'tf.rh+sn.lh', 'tf.rh', 'tf.rh+kp.rf', 'tf.rh', 'tf.rh+sn.lh', 'tf.rh'],
    desc: '오른손을 플로어 탐에 두고 8비트를 칩니다. 하이햇보다 낮고 둥근 소리가 계속 깔립니다.',
  },
  {
    id: 'crash-accent',
    kind: '그루브',
    name: '크래시로 마디 시작',
    perBeat: 2,
    bpm: 110,
    steps: groove8('cr.rh>+kp.rf'),
    desc: '마디 첫 박에 하이햇 대신 크래시를 킥과 함께 칩니다. 곡에서 새 구간이 시작될 때 자주 쓰는 강조입니다.',
  },
  {
    id: 'hand-foot',
    kind: '필인',
    name: '손발 셋잇단',
    perBeat: 6,
    bpm: 70,
    steps: ['th.rh', 'th.lh', 'kp.rf', 'tm.rh', 'tm.lh', 'kp.rf', 'tf.rh', 'tf.lh', 'kp.rf', 'sn.rh', 'sn.lh', 'kp.rf'],
    desc: '오른손, 왼손, 오른발 순서를 셋잇단으로 돌며 탐에서 스네어까지 옮겨 갑니다. 손과 발을 섞는 필인 연습입니다.',
  },
  {
    id: 'fill-up',
    kind: '필인',
    name: '탐 올라가기',
    perBeat: 4,
    bpm: 90,
    steps: [
      'hh.rh+kp.rf', '-', 'hh.rh', '-', 'hh.rh+sn.lh', '-', 'hh.rh', '-',
      'tf.rh', 'tf.lh', 'tf.rh', 'tf.lh', 'tm.rh', 'tm.lh', 'th.rh', 'th.lh>',
    ],
    desc: '탐 내려오기를 거꾸로 칩니다. 플로어 탐에서 시작해 미드 탐, 하이 탐으로 올라가므로 소리가 점점 높아집니다.',
  },
  {
    id: 'snare-accent',
    kind: '필인',
    name: '스네어 강세 필인',
    perBeat: 4,
    bpm: 90,
    steps: [
      'hh.rh+kp.rf', '-', 'hh.rh', '-', 'hh.rh+sn.lh', '-', 'hh.rh', '-',
      'sn.rh>', 'sn.lh', 'sn.rh', 'sn.lh', 'sn.rh>', 'sn.lh', 'sn.rh', 'sn.lh',
    ],
    desc: '뒤의 두 박을 스네어 하나로 채우고 박의 첫 타만 세게 칩니다. 탐 없이도 다음 마디로 넘어가는 신호가 됩니다.',
  },
  {
    id: 'triplet-toms',
    kind: '필인',
    name: '셋잇단 탐 필인',
    perBeat: 3,
    bpm: 80,
    steps: ['sn.rh>', 'sn.lh', 'sn.rh', 'th.lh>', 'th.rh', 'th.lh', 'tm.rh>', 'tm.lh', 'tm.rh', 'tf.lh>', 'tf.rh', 'tf.lh'],
    desc: '한 박을 셋으로 나누어 스네어, 하이 탐, 미드 탐, 플로어 탐을 한 박씩 칩니다. 손을 번갈아 치므로 박마다 시작하는 손이 바뀝니다.',
  },
  {
    id: 'sixteen-hands',
    kind: '그루브',
    name: '양손 16비트',
    perBeat: 4,
    bpm: 90,
    steps: [
      'hh.rh+kp.rf', 'hh.lh', 'hh.rh', 'hh.lh', 'sn.rh', 'hh.lh', 'hh.rh', 'hh.lh',
      'hh.rh+kp.rf', 'hh.lh', 'hh.rh+kp.rf', 'hh.lh', 'sn.rh', 'hh.lh', 'hh.rh', 'hh.lh',
    ],
    desc: '하이햇을 두 손으로 번갈아 16분음표로 칩니다. 2박과 4박에는 오른손이 하이햇 대신 스네어로 내려옵니다.',
  },
  {
    id: 'syncopated-kick',
    kind: '그루브',
    name: '엇박 킥',
    perBeat: 4,
    bpm: 95,
    steps: [
      'hh.rh+kp.rf', '-', 'hh.rh', '-', 'hh.rh+sn.lh', '-', 'hh.rh', 'kp.rf',
      'hh.rh', '-', 'hh.rh+kp.rf', '-', 'hh.rh+sn.lh', '-', 'hh.rh', '-',
    ],
    desc: '킥이 박과 박 사이에도 들어갑니다. 2박의 마지막 16분음표와 3박의 뒤쪽 8분음표에서 킥이 나와 리듬이 앞으로 당겨지는 느낌이 듭니다.',
  },
  {
    id: 'ride-feet',
    kind: '그루브',
    name: '라이드와 양발',
    perBeat: 2,
    bpm: 100,
    steps: ['rd.rh+kp.rf+hp.lf', 'rd.rh', 'rd.rh+sn.lh+hp.lf', 'rd.rh', 'rd.rh+kp.rf+hp.lf', 'rd.rh+kp.rf', 'rd.rh+sn.lh+hp.lf', 'rd.rh'],
    desc: '오른손은 라이드, 왼손은 스네어를 치고, 왼발은 매 박 하이햇 페달을 밟습니다. 두 손과 두 발을 모두 쓰는 연습입니다.',
  },
];

