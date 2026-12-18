/**
 * 리프 실험실 프리셋
 *
 * 모두 이 프로젝트에서 직접 만든 학습용 패턴이다. 실제 곡의 리프를 옮기지 않았다.
 * 칸 표기는 engine/theory/riff.ts 의 parseSteps 를 따른다.
 * '-' 쉼, 숫자 = 음계 행 번호(0 = 근음), P = 파워코드, m = 팜 뮤트, > = 강세
 */
import { drumLine, parseSteps, type DrumPattern, type RiffStep } from '@/engine/theory/riff';

export interface DrumPreset {
  id: string;
  name: string;
  desc: string;
  pattern: DrumPattern;
}

const drum = (kick: string, snare: string, hat: string): DrumPattern => ({ kick: drumLine(kick), snare: drumLine(snare), hat: drumLine(hat) });

export const DRUM_PRESETS: DrumPreset[] = [
  { id: 'rock', name: '기본 8비트', desc: '킥 1, 3박, 스네어 2, 4박, 하이햇 8분음표', pattern: drum('x... .... x.x. ....', '.... x... .... x...', 'x.x. x.x. x.x. x.x.') },
  { id: 'gallop', name: '갤럽 킥', desc: '킥이 8분음표 + 16분음표 둘 리듬을 따라갑니다', pattern: drum('x.xx x.xx x.xx x.xx', '.... x... .... x...', 'x... x... x... x...') },
  { id: 'double', name: '16분 더블 킥', desc: '킥을 16분음표로 계속 밟습니다', pattern: drum('xxxx xxxx xxxx xxxx', '.... x... .... x...', 'x... x... x... x...') },
  { id: 'half', name: '하프 타임', desc: '스네어가 마디의 3박에만 와서 느리게 들립니다', pattern: drum('x... .... .... ..x.', '.... .... x... ....', 'x.x. x.x. x.x. x.x.') },
  { id: 'none', name: '드럼 없음', desc: '리프만 듣습니다', pattern: drum('.... .... .... ....', '.... .... .... ....', '.... .... .... ....') },
];

export const DRUM_MAP: Record<string, DrumPreset> = Object.fromEntries(DRUM_PRESETS.map((d) => [d.id, d]));

export interface RiffPreset {
  id: string;
  name: string;
  root: string;
  scale: string;
  bpm: number;
  drums: string;
  steps: RiffStep[];
  note: string;
}

export const RIFF_PRESETS: RiffPreset[] = [
  {
    id: 'power-chord',
    name: '파워코드 리프',
    root: 'E',
    scale: 'natural-minor',
    bpm: 110,
    drums: 'rock',
    steps: parseSteps('0P> - - 0Pm 0Pm - 2P> - - 3P> - - 5P - 6P -'),
    note: 'E5에서 G5, A5로 올라갔다가 C5, D5로 이어집니다. 모두 자연단음계 위의 파워코드라 3음 없이도 단조 느낌이 납니다.',
  },
  {
    id: 'palm-mute',
    name: '팜 뮤트 리프',
    root: 'E',
    scale: 'natural-minor',
    bpm: 120,
    drums: 'rock',
    steps: parseSteps('0m 0m 0m 0m 2P> - 0m 0m 0m 0m 3P> - 0m 0m 6P 5P'),
    note: '개방현 E를 뮤트로 짧게 끊고, 사이사이 울리는 파워코드로 강세를 줍니다. 뮤트한 음과 울리는 음의 대비가 핵심입니다.',
  },
  {
    id: 'gallop',
    name: '갤럽 리프',
    root: 'E',
    scale: 'natural-minor',
    bpm: 150,
    drums: 'gallop',
    steps: parseSteps('0m - 0m 0m 0m - 0m 0m 0m - 0m 0m 5P> - 6P 6P'),
    note: '한 박을 8분음표 하나와 16분음표 둘(다-다다)로 나눕니다. 말이 달리는 소리처럼 들려 갤럽이라고 부릅니다.',
  },
  {
    id: 'chromatic',
    name: '크로매틱 리프',
    root: 'E',
    scale: 'chromatic',
    bpm: 120,
    drums: 'rock',
    steps: parseSteps('0m 0m 1> 0m 0m 2> 0m 0m 3 2 1 0 - 0m 0m 0m'),
    note: 'E 다음에 반음 위 F, 온음 위 F#을 끼웁니다. 반음 이동은 조성 밖의 음이라 긴장감이 큽니다.',
  },
  {
    id: 'tremolo',
    name: '트레몰로 리프',
    root: 'E',
    scale: 'natural-minor',
    bpm: 160,
    drums: 'double',
    steps: parseSteps('0 0 0 0 0 0 0 0 2 2 2 2 1 1 1 1'),
    note: '한 음을 16분음표로 빠르게 반복해 지속음처럼 들리게 합니다. 음이 바뀌는 순간이 선율이 됩니다.',
  },
  {
    id: 'natural-minor',
    name: '자연단음계 리프',
    root: 'E',
    scale: 'natural-minor',
    bpm: 100,
    drums: 'rock',
    steps: parseSteps('0m 0m 4 0m 0m 5 0m 0m 4 3 2 - 3 2 0 -'),
    note: '뮤트한 근음 사이에 5음 B와 ♭6음 C를 끼웁니다. ♭6에서 5로 반음 내려가는 움직임이 단조의 어두운 색을 만듭니다.',
  },
  {
    id: 'harmonic-minor',
    name: '화성단음계 리프',
    root: 'E',
    scale: 'harmonic-minor',
    bpm: 90,
    drums: 'half',
    steps: parseSteps('0m 0m 5 0m 0m 6 7 - 5 - 4 - 6 - 0 -'),
    note: 'C에서 D#으로 가는 증2도(반음 3개)와 D#에서 E로 가는 이끎음이 들립니다. 클래식 화성단음계의 색입니다.',
  },
  {
    id: 'phrygian',
    name: '프리지안 리프',
    root: 'E',
    scale: 'phrygian',
    bpm: 110,
    drums: 'half',
    steps: parseSteps('0m 0m 1> 0m 0m 0m 2 0m 1 - 0m 0m 4P - 1P -'),
    note: '근음 E 바로 위의 F(♭2)를 강조합니다. 근음과 반음 차이라 긴장이 크고, 해결할 때 E로 떨어지는 느낌이 강합니다.',
  },
];

export const RIFF_PRESET_MAP: Record<string, RiffPreset> = Object.fromEntries(RIFF_PRESETS.map((r) => [r.id, r]));

/** 리프 실험실에서 고를 수 있는 음계 */
export const RIFF_SCALES = ['natural-minor', 'harmonic-minor', 'phrygian', 'phrygian-dominant', 'minor-pentatonic', 'blues', 'dorian', 'chromatic'];
