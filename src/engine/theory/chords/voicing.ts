/**
 * 전위(Inversion)와 보이싱(Voicing)
 *
 * 이론적 구성음(어떤 음이 들어 있는가)과 실제 연주음(어느 높이에 어떤 순서로 놓는가)은 다르다.
 * 같은 Cmaj7 이라도 음의 배치에 따라 소리가 크게 달라지며, 일부 음을 생략하기도 한다.
 */
import { midiOf, pcOf, placeAbove, placeBelow, shiftOctave } from '../notes';
import { tokenNumber, tokenSemitones } from '../intervals';
import { roleOf, type Chord, type Role } from './build';

export type VoicingId = 'stack' | 'close' | 'open' | 'drop2' | 'shell' | 'rootless' | 'practical';

export interface VoicedNote {
  pitch: string;
  midi: number;
  token: string | null;
  role: Role | 'bass';
}

export interface Voicing {
  id: VoicingId;
  notes: VoicedNote[];
  omitted: string[];
}

export const VOICING_INFO: Record<VoicingId, { name: string; desc: string }> = {
  stack: {
    name: '3도 쌓기 (이론형)',
    desc: '근음부터 3도씩 차례로 쌓은 배치입니다. 9, 11, 13도가 옥타브 위에 놓여 구성 원리가 잘 보입니다.',
  },
  close: {
    name: '밀집 배치 (Close)',
    desc: '모든 구성음을 한 옥타브 안에 모은 배치입니다. 확장 화음에서는 음이 빽빽하게 붙어 탁하게 들릴 수 있습니다.',
  },
  open: {
    name: '개방 배치 (Open)',
    desc: '근음과 5음을 아래에 두고 3음과 나머지를 위로 벌린 배치입니다. 넓고 맑은 소리가 납니다.',
  },
  drop2: {
    name: 'Drop 2',
    desc: '밀집 배치에서 위에서 두 번째 음을 한 옥타브 내린 배치입니다. 기타와 재즈 피아노에서 많이 씁니다.',
  },
  shell: {
    name: '셸 보이싱 (Shell)',
    desc: '근음, 3음, 7음만 남긴 배치입니다. 화음의 성격을 결정하는 최소한의 음입니다.',
  },
  rootless: {
    name: '루트리스 (Rootless)',
    desc: '근음을 빼고 3, 5(또는 13), 7, 9음으로 만든 배치입니다. 베이스 연주자가 근음을 맡는 합주에서 씁니다.',
  },
  practical: {
    name: '연주용 (생략 반영)',
    desc: '왼손 근음 위에 오른손으로 3음부터 모아 쌓고, 부딪히는 음이나 생략 가능한 5음을 뺀 배치입니다.',
  },
};

function toNotes(pitches: { pitch: string; token: string | null }[]): VoicedNote[] {
  return pitches
    .map((p) => ({
      pitch: p.pitch,
      midi: midiOf(p.pitch),
      token: p.token,
      role: (p.token ? roleOf(p.token) : 'bass') as Role | 'bass',
    }))
    .sort((a, b) => a.midi - b.midi);
}

export function availableVoicings(chord: Chord): VoicingId[] {
  const nums = chord.tones.map((t) => tokenNumber(t.token));
  const hasSeventh = nums.includes(7) || nums.includes(6);
  const hasThird = nums.includes(3);
  const list: VoicingId[] = ['stack', 'close'];
  if (chord.tones.length >= 3) list.push('open');
  if (chord.tones.length === 4) list.push('drop2');
  if (hasSeventh && hasThird) list.push('shell');
  if (nums.includes(7) && chord.tones.length >= 4) list.push('rootless');
  if (chord.tones.length >= 5 || chord.type.practical) list.push('practical');
  return list;
}

/** 아래에서부터 n개의 음을 한 옥타브씩 올린다. */
function invert(pitches: { pitch: string; token: string | null }[], n: number) {
  let arr = [...pitches].sort((a, b) => midiOf(a.pitch) - midiOf(b.pitch));
  for (let i = 0; i < n; i++) {
    const [low, ...rest] = arr;
    const top = Math.max(...arr.map((p) => midiOf(p.pitch)));
    let raised = shiftOctave(low.pitch, 1);
    if (arr.length <= 4) while (midiOf(raised) <= top) raised = shiftOctave(raised, 1);
    arr = [...rest, { pitch: raised, token: low.token }].sort((a, b) => midiOf(a.pitch) - midiOf(b.pitch));
  }
  return arr;
}

export interface VoicingOptions {
  inversion?: number;
  bass?: string;
  octave?: number;
}

export function voiceChord(chord: Chord, id: VoicingId, opts: VoicingOptions = {}): Voicing {
  const octave = opts.octave ?? (chord.tones.length >= 5 ? 3 : 4);
  const inversion = opts.inversion ?? 0;
  const shift = octave - 4;
  const base = chord.tones.map((t) => ({ pitch: shiftOctave(t.pitch, shift), token: t.token }));
  const rootMidi = midiOf(base[0].pitch);
  let pitches: { pitch: string; token: string | null }[] = base;
  let omitted: string[] = [];

  switch (id) {
    case 'stack':
      pitches = invert(base, inversion);
      break;
    case 'close': {
      const closed = chord.tones.map((t) => ({
        pitch: placeAbove(t.pc, rootMidi, true),
        token: t.token,
      }));
      pitches = invert(closed, inversion);
      break;
    }
    case 'open': {
      const root = base[0];
      const fifth = base.find((t) => tokenNumber(t.token!) === 5);
      const rest = base.filter((t) => t !== root && t !== fifth);
      const out = [root];
      let floor = rootMidi;
      if (fifth) {
        out.push(fifth);
        floor = midiOf(fifth.pitch);
      }
      for (const t of rest) {
        const p = placeAbove(pcOf(t.pitch), floor);
        out.push({ pitch: p, token: t.token });
        floor = midiOf(p);
      }
      pitches = out;
      break;
    }
    case 'drop2': {
      const closed = invert(
        chord.tones.map((t) => ({ pitch: placeAbove(t.pc, rootMidi + 12, true), token: t.token })),
        inversion,
      );
      const second = closed[closed.length - 2];
      pitches = closed.map((p) => (p === second ? { pitch: shiftOctave(p.pitch, -1), token: p.token } : p));
      break;
    }
    case 'shell': {
      const root = base[0];
      const third = chord.tones.find((t) => tokenNumber(t.token) === 3);
      const seventh = chord.tones.find((t) => tokenNumber(t.token) === 7) ?? chord.tones.find((t) => tokenNumber(t.token) === 6);
      const bassRoot = { pitch: shiftOctave(root.pitch, -1), token: root.token };
      const floor = midiOf(bassRoot.pitch) + 12;
      const tp = third ? placeAbove(third.pc, floor - 1) : null;
      const sp = seventh ? placeAbove(seventh.pc, tp ? midiOf(tp) : floor - 1) : null;
      pitches = [bassRoot];
      if (tp && third) pitches.push({ pitch: tp, token: third.token });
      if (sp && seventh) pitches.push({ pitch: sp, token: seventh.token });
      omitted = chord.tones.filter((t) => t !== third && t !== seventh && t.token !== '1').map((t) => t.token);
      break;
    }
    case 'rootless': {
      const pick = (nums: number[]) => chord.tones.find((t) => nums.includes(tokenNumber(t.token)));
      const third = pick([3, 4, 2]);
      const fifthOr13 = pick([13]) ?? pick([5]);
      const seventh = pick([7]);
      const ninth = pick([9]);
      const chosen = [third, fifthOr13, seventh, ninth].filter((x): x is NonNullable<typeof x> => Boolean(x));
      let floor = midiOf('C4');
      const out: { pitch: string; token: string | null }[] = [];
      for (const t of chosen) {
        const p = placeAbove(t.pc, floor - 1, true);
        out.push({ pitch: p, token: t.token });
        floor = midiOf(p) + 1;
      }
      pitches = out;
      omitted = chord.tones.filter((t) => !chosen.includes(t)).map((t) => t.token);
      break;
    }
    case 'practical': {
      const drop = new Set<string>(chord.type.practical?.omit ?? []);
      if (chord.tones.length >= 5) {
        const fifth = chord.tones.find((t) => t.token === '5');
        if (fifth) drop.add('5');
      }
      const keep = chord.tones.filter((t) => !drop.has(t.token) && t.token !== '1');
      const root = chord.tones[0];
      const bassRoot = { pitch: `${root.pc}3`, token: '1' };
      const guide = keep.find((t) => [3, 2, 4].includes(tokenNumber(t.token))) ?? keep[0];
      const g = guide ? tokenSemitones(guide.token) : 0;
      const ordered = [...keep].sort(
        (a, b) => (((tokenSemitones(a.token) - g) % 12) + 12) % 12 - ((((tokenSemitones(b.token) - g) % 12) + 12) % 12),
      );
      let floor = midiOf('D4') - 1;
      const out = [bassRoot];
      for (const t of ordered) {
        const p = placeAbove(t.pc, floor);
        out.push({ pitch: p, token: t.token });
        floor = midiOf(p);
      }
      pitches = out;
      omitted = [...drop].filter((tok) => chord.tones.some((t) => t.token === tok));
      break;
    }
  }

  let notes = toNotes(pitches);
  if (opts.bass) {
    const lowest = notes[0]?.midi ?? 48;
    const bassPitch = placeBelow(opts.bass, lowest);
    const lowBass = midiOf(bassPitch) < 28 ? shiftOctave(bassPitch, 1) : bassPitch;
    notes = [{ pitch: lowBass, midi: midiOf(lowBass), token: null, role: 'bass' as const }, ...notes].sort(
      (a, b) => a.midi - b.midi,
    );
  }
  return { id, notes, omitted };
}

export type RootlessForm = 'A' | 'B';

/**
 * 루트리스 보이싱의 A형과 B형.
 * A형은 아래에서 3음, 5음(코드에 13음이 있으면 13음), 7음, 9음 순서이고, B형은 7음, 9음, 3음, 5음(또는 13음) 순서입니다.
 * A형의 아래 두 음을 한 옥타브 올리면 B형이 됩니다. 가장 낮은 음은 floor(기본 D3) 이상에 둡니다.
 * 3음, 7음, 9음 가운데 하나라도 없는 코드는 null 을 돌려줍니다.
 */
export function rootlessForm(chord: Chord, form: RootlessForm, floor = 'D3'): VoicedNote[] | null {
  const pick = (n: number) => chord.tones.find((t) => tokenNumber(t.token) === n);
  const third = pick(3);
  const seventh = pick(7);
  const ninth = pick(9);
  const color = pick(13) ?? pick(5);
  if (!third || !seventh || !ninth || !color) return null;
  const order = form === 'A' ? [third, color, seventh, ninth] : [seventh, ninth, third, color];
  let low = midiOf(floor);
  const out: { pitch: string; token: string | null }[] = [];
  for (const t of order) {
    const p = placeAbove(t.pc, low, true);
    out.push({ pitch: p, token: t.token });
    low = midiOf(p) + 1;
  }
  return toNotes(out);
}

export function inversionName(n: number): string {
  return ['기본형 (근음이 가장 아래)', '1전위 (3음이 가장 아래)', '2전위 (5음이 가장 아래)', '3전위 (7음이 가장 아래)'][n] ?? `${n}전위`;
}
