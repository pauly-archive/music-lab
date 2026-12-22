/**
 * 곡마다 다른 학습용 반주. 코드와 보이싱은 기존 엔진을 따르고 리듬만 새로 편곡한다.
 * 박 안의 위치를 사용하므로 코드가 바뀌어도 리듬의 마디 위상이 유지된다.
 */
import type { ScheduledEvent } from '../audio/engine';
import { analyzeChordInKey, bassMidi, voiceLead, type KeyMode } from './progression';
import { chordBeats, drumBarKind, meterSub, strumNotes, type Accomp, type ChordSlot, type DrumBarKind, type DrumHit, type Meter } from './song';

export type GrooveAccomp = Accomp | 'bass';
export type GrooveName = 'finger' | 'ballad' | 'acoustic' | 'bounce' | 'jazz' | 'half' | 'indie' | 'rock' | 'drive' | 'dance' | 'space' | 'compoundSoft' | 'compoundFull';

interface Groove {
  label: string;
  guitar: number[];
  piano: number[];
  bass: number[];
  kick: number[];
  snare: number[];
  hat: number[];
  arpeggio: boolean;
  gate: number;
  strength: number;
  fill: boolean;
}

export const GROOVES: Record<GrooveName, Groove> = {
  finger: { label: '잔잔한 분산화음', guitar: [0,.5,1.5,2,3,3.5], piano: [0,2.5], bass: [0,2], kick: [0,2.5], snare: [3], hat: [0,1.5,2,3.5], arpeggio: true, gate:.95, strength:.64, fill:false },
  ballad: { label: '여유 있는 발라드', guitar: [0,1.5,3], piano: [0,2,3.5], bass: [0,3], kick: [0,2.5], snare: [1,3], hat: [0,1,2,3], arpeggio: false, gate:.96, strength:.73, fill:false },
  acoustic: { label: '엇박 통기타', guitar: [0,.75,1.5,2.5,3,3.5], piano: [0,1.5,3], bass: [0,1.5,2.5,3.5], kick: [0,1.5,2.5], snare: [1,3], hat: [0,.5,1.5,2,2.5,3.5], arpeggio: false, gate:.8, strength:.79, fill:false },
  bounce: { label: '가벼운 당김음', guitar: [0,.5,1.5,2.25,3.5], piano: [.5,1.5,2.75,3.5], bass: [0,.75,2,2.75,3.5], kick: [0,.75,2,2.75], snare: [1,3], hat: [.5,1,1.5,2.5,3,3.5], arpeggio: false, gate:.62, strength:.79, fill:true },
  jazz: { label: '느슨한 스윙풍', guitar: [0,2/3,1+2/3,2.5,3+2/3], piano: [0,1+2/3,3], bass: [0,1.5,2,3+2/3], kick: [0,2.5], snare: [1,3+2/3], hat: [0,2/3,1,1+2/3,2,2+2/3,3,3+2/3], arpeggio: true, gate:.88, strength:.64, fill:false },
  half: { label: '하프타임', guitar: [0,1.5,2.5], piano: [0,2.75], bass: [0,1.5,3], kick: [0,1.5,3.5], snare: [2], hat: [0,1,2,3,3.5], arpeggio: false, gate:.94, strength:.72, fill:false },
  indie: { label: '인디 록 엇박', guitar: [0,.5,1.5,2,2.75,3.5], piano: [0,1.5,2.5], bass: [0,.5,1.5,2.5,3], kick: [0,.5,2,3.5], snare: [1,3], hat: [0,.5,1,1.5,2,2.5,3,3.5], arpeggio: false, gate:.73, strength:.82, fill:true },
  rock: { label: '넓게 울리는 록', guitar: [0,1,1.5,2.5,3,3.5], piano: [0,2,3.5], bass: [0,1,1.5,2.5,3.5], kick: [0,1.5,2,3.5], snare: [1,3], hat: [0,.5,1,1.5,2,2.5,3,3.5], arpeggio: false, gate:.9, strength:.91, fill:true },
  drive: { label: '강한 8분음표 록', guitar: [0,.5,1,1.5,2,2.5,3,3.5], piano: [0,.5,1.5,2,3], bass: [0,.5,1.5,2,2.5,3.5], kick: [0,.5,1.5,2,2.5], snare: [1,3], hat: [0,.5,1,1.5,2,2.5,3,3.5], arpeggio: false, gate:.65, strength:1, fill:true },
  dance: { label: '댄스 팝 오프비트', guitar: [.5,1.5,2.5,3.5], piano: [0,.75,1.5,2.5,3.25], bass: [0,.5,1.5,2,2.5,3.5], kick: [0,1,2,3], snare: [1,3], hat: [.5,1.5,2.5,3.5], arpeggio: false, gate:.48, strength:.87, fill:true },
  space: { label: '길게 울리는 여백', guitar: [0,2.5], piano: [0,3.5], bass: [0,2.5], kick: [0], snare: [2], hat: [1.5,3.5], arpeggio: false, gate:.99, strength:.58, fill:false },
  compoundSoft: { label: '6/8 분산화음', guitar: [0,1/3,2/3,1,5/3], piano: [0,1], bass: [0,1+2/3], kick: [0], snare: [1], hat: [0,2/3,1,5/3], arpeggio: true, gate:.95, strength:.65, fill:false },
  compoundFull: { label: '6/8 큰 두 박', guitar: [0,1/3,2/3,1,4/3,5/3], piano: [0,2/3,1,5/3], bass: [0,2/3,1,5/3], kick: [0,2/3,5/3], snare: [1], hat: [0,1/3,2/3,1,4/3,5/3], arpeggio: false, gate:.85, strength:.9, fill:true },
};

/** 6/8에서는 점4분음표 두 박을 기준으로 한다. */
export function patternFor(name: GrooveName, meter: Meter): Groove {
  if (meter === '6/8') return GROOVES[name === 'compoundFull' || GROOVES[name].strength >= .8 ? 'compoundFull' : 'compoundSoft'];
  return GROOVES[name === 'compoundSoft' || name === 'compoundFull' ? 'ballad' : name];
}

/** 홀수 마디는 한 타격을 바꾸어 두 마디짜리 독립 학습 패턴을 만든다. */
function alternate(beats: number[], bpb: number, division: number, dense: boolean): number[] {
  if (beats.length < 2) return [...beats];
  const last = beats[beats.length - 1];
  if (dense && beats.length >= 5) return beats.slice(0, -1);
  const step = 1 / division;
  // 마지막 타격을 빈 세분으로 옮긴다. 마디 길이나 화음은 바꾸지 않는다.
  const next = [last + step, last - step].find(b => b > 0 && b < bpb && !beats.some(v => Math.abs(v - b) < 1e-6));
  return next === undefined ? [...beats] : [...beats.slice(0, -1), next].sort((a,b) => a-b);
}

function beatDivision(name: GrooveName, meter: Meter): number {
  return meter === '6/8' ? 3 : name === 'jazz' ? 6 : 4;
}

export function grooveDrumBar(meter: Meter, name: GrooveName, kind: DrumBarKind, bar = 0): DrumHit[] {
  const p = patternFor(name, meter);
  const sub = meterSub(meter);
  const bpb = chordBeats(meter);
  const hits: DrumHit[] = [];
  const add = (beats: number[], part: DrumHit['part'], velocity: number) => {
    for (const b of beats) {
      if (kind === 'fill' && p.fill && (part === 'snare' || part === 'hat') && b >= bpb - 1) continue;
      if (kind === 'first' && p.fill && part === 'hat' && b === 0) continue;
      hits.push({ pos: b * sub, part, velocity: velocity * p.strength * (part === 'hat' && b % 1 !== 0 ? .7 : 1) });
    }
  };
  const vary = (kind === 'normal' || !p.fill) && bar % 2 === 1;
  const division = beatDivision(name,meter);
  add(vary ? alternate(p.kick,bpb,division,false) : p.kick, 'kick', .94);
  add(p.snare, 'snare', .86);
  add(vary ? alternate(p.hat,bpb,division,true) : p.hat, 'hat', .62);
  if (kind === 'first' && p.fill) add([0], 'crash', .8);
  if (kind === 'fill' && p.fill) {
    const steps = meter === '6/8' ? 3 : 4;
    for (let i = 0; i < steps; i++) {
      const tom: DrumHit['part'] = i === 0 ? 'tom-high' : i === 1 ? 'tom-mid' : 'tom-floor';
      add([bpb - 1 + i / steps], tom, .76);
    }
  }
  // 필인의 탐은 마지막 박에서 실제로 소리 나야 한다.
  return hits.sort((a,b) => a.pos - b.pos);
}

function positions(start: number, end: number, bpb: number, pattern: number[], division: number): number[] {
  const out = [start];
  for (let bar = Math.floor(start / bpb) * bpb; bar < end; bar += bpb)
    for (const pos of (Math.round(bar / bpb) % 2 === 1 ? alternate(pattern,bpb,division,true) : pattern)) {
      const at = bar + pos;
      if (at > start + 1e-6 && at < end - 1e-6) out.push(at);
    }
  return out.sort((a,b) => a-b);
}

/** 코드 길이, 전조, 카포, 보이싱을 유지하면서 새 음의 시작, 길이, 세기만 생성한다. */
export function grooveAccompEvents(kind: GrooveAccomp, slots: ChordSlot[], key: string, mode: KeyMode, bpm: number, click = false, meter: Meter = '4/4', name: GrooveName = 'acoustic', capo = 0): { events: ScheduledEvent[]; length: number } {
  if (!Number.isFinite(bpm) || bpm <= 0) return { events: [], length: 0 };
  const p = patternFor(name, meter);
  const bpb = chordBeats(meter);
  const beat = 60 / bpm;
  const events: ScheduledEvent[] = [];
  let start = 0;
  let prev: number[] | null = null;
  let prevGuitar: number[] | null = null;
  const band = kind === 'band';
  const make = (part: 'guitar-acoustic' | 'piano' | 'bass', notes: number[], pattern: number[], end: number, velocity: number, arp = false) => {
    const hits = positions(start, end, bpb, pattern, beatDivision(name,meter));
    hits.forEach((at, i) => {
      const gap = (hits[i+1] ?? end) - at;
      // 짧은 코드에서는 모든 구성음이 울리도록 화음을 함께 낸다.
      const midis = arp && hits.length >= notes.length && notes.length > 0 ? [notes[i % notes.length]] : notes;
      const accent = i === 0 || Math.abs(at % bpb) < 1e-6 ? 1 : i % 2 === 0 ? .87 : .68;
      events.push({ time: at*beat, midis, duration: gap*beat*p.gate, instrument: part, velocity: velocity*p.strength*accent });
    });
  };
  slots.forEach((slot,i) => {
    const end = start + slot.beats;
    events.push({ time: start*beat, midis: [], duration: 0, index: i });
    const a = analyzeChordInKey(slot.symbol,key,mode);
    if (a && kind !== 'drums') {
      const upper = voiceLead(a.chord,prev);
      prev = upper;
      let low = bassMidi(a.chord,a.bass);
      while (low >= 48) low -= 12;
      if (kind === 'guitar' || band) {
        const notes = strumNotes(slot.symbol,capo,() => {
          const u = voiceLead(a.chord,prevGuitar,{floor:52,maxNotes:4});
          prevGuitar = u;
          const b = bassMidi(a.chord,a.bass);
          return [b,...u.filter((m)=>m>b)];
        });
        make('guitar-acoustic',notes,p.guitar,end,band ? .62:.85,p.arpeggio);
      }
      if (kind === 'piano' || band) {
        make('piano',upper,p.piano,end,band ? .38:.65,p.arpeggio);
        events.push({time:start*beat,midis:[low,low+12],duration:slot.beats*beat*.96,instrument:'piano',velocity:(band ? .22 : .58)*p.strength});
      }
      if (kind === 'bass' || band) {
        make('bass',[low],p.bass,end,band ? .72:.85);
      }
    }
    start = end;
  });
  if (band || kind === 'drums') {
    const bars = Math.ceil(start/bpb);
    for (let bar = 0; bar < bars; bar++) {
      const shape = drumBarKind(bar,Math.floor(start/bpb));
      for (const hit of grooveDrumBar(meter,name,shape,bar)) {
        const at = bar*bpb + hit.pos/meterSub(meter);
        if (at >= start-1e-6) continue;
        events.push({time:at*beat,midis:[],duration:Math.min(.3,(start-at)*beat),instrument:hit.part,velocity:hit.velocity*(band ? .85:1)});
      }
    }
  }
  if (click) for (let b=0;b<start-1e-6;b++) events.push({time:b*beat,midis:[],duration:.04,instrument:b%bpb===0?'click-accent':'click',velocity:.6});
  return { events:events.sort((a,b)=>a.time-b.time),length:start*beat };
}
