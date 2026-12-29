import { describe, expect, it } from 'vitest';
import {
  ALL_TRACKS,
  DEFAULT_PATTERNS,
  DRUM_VOICES,
  FULL_LEVELS,
  PATTERNS,
  RAMP_MAX_BARS,
  STEPS,
  TRACKS,
  arpeggioOrder,
  bandEvents,
  clampRange,
  drumGridOf,
  emptyDrumGrid,
  patternInfo,
  rampBarCount,
  rampTempos,
  tempoRampEvents,
  toggleDrumStep,
  type TrackId,
  type TrackSet,
} from '@/engine/theory/ensemble';
import { parseChordSymbol } from '@/engine/theory/chords/parse';
import { buildChord } from '@/engine/theory/chords/build';
import { chromaOf } from '@/engine/theory/notes';
import type { ScheduledEvent } from '@/engine/audio/engine';

const SYMBOLS = ['C', 'G', 'Am', 'F'];
const BPM = 120;
const SIX = 60 / BPM / 4;
const BAR = SIX * 16;
const only = (id: TrackId): TrackSet => ({ drums: false, bass: false, rhythm: false, keys: false, lead: false, [id]: true });
const ofBar = (events: ScheduledEvent[], index: number) => events.filter((e) => e.index === index && (e.midis.length > 0 || e.instrument));
const stepOf = (e: ScheduledEvent, bar: number) => Math.round((e.time - bar * BAR) / SIX);
const chromas = (symbol: string) => {
  const p = parseChordSymbol(symbol)!;
  return new Set(buildChord(p.root, p.type).tones.map((t) => chromaOf(t.pc)));
};

describe('합주 패턴 목록', () => {
  it('트랙마다 패턴 id 가 겹치지 않고 첫 패턴이 기본 패턴이다', () => {
    for (const t of TRACKS) {
      const ids = PATTERNS[t.id].map((p) => p.id);
      expect(new Set(ids).size, t.id).toBe(ids.length);
      expect(ids[0], t.id).toBe(DEFAULT_PATTERNS[t.id]);
      expect(t.plays, t.id).toBe(PATTERNS[t.id][0].plays);
      for (const p of PATTERNS[t.id]) expect(p.label.length * p.plays.length, `${t.id} ${p.id}`).toBeGreaterThan(0);
    }
    expect(patternInfo('bass', 'nothing').id).toBe('root');
  });

  it('기본 패턴과 전체 음량을 직접 넘겨도 결과가 같다', () => {
    const a = bandEvents(SYMBOLS, BPM, ALL_TRACKS);
    const b = bandEvents(SYMBOLS, BPM, ALL_TRACKS, { patterns: DEFAULT_PATTERNS, levels: FULL_LEVELS, from: 0, to: 3 });
    expect(b).toEqual(a);
  });
});

describe('드럼 칸', () => {
  it('미리 만든 패턴을 16칸으로 바꾼다', () => {
    const rock = drumGridOf('rock');
    const on = (row: boolean[]) => row.flatMap((v, i) => (v ? [i] : []));
    expect(on(rock.kick)).toEqual([0, 8, 10]);
    expect(on(rock.snare)).toEqual([4, 12]);
    expect(on(rock.hat)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
    expect(on(drumGridOf('half').snare)).toEqual([8]);
    expect(on(drumGridOf('four').kick)).toEqual([0, 4, 8, 12]);
    expect(on(drumGridOf('sixteen').hat)).toHaveLength(STEPS);
    expect(drumGridOf('unknown')).toEqual(rock);
  });

  it('칸을 뒤집으면 새 칸을 돌려주고 원래 칸은 그대로 둔다', () => {
    const empty = emptyDrumGrid();
    const next = toggleDrumStep(empty, 'snare', 4);
    expect(next.snare[4]).toBe(true);
    expect(empty.snare[4]).toBe(false);
    expect(toggleDrumStep(next, 'snare', 4).snare[4]).toBe(false);
  });

  it('직접 편집 패턴은 켠 칸에서만 친다', () => {
    let grid = emptyDrumGrid();
    grid = toggleDrumStep(grid, 'kick', 0);
    grid = toggleDrumStep(grid, 'snare', 6);
    grid = toggleDrumStep(grid, 'hat', 15);
    const { events } = bandEvents(SYMBOLS, BPM, only('drums'), { patterns: { drums: 'custom' }, grid });
    const bar0 = ofBar(events, 0);
    expect(bar0.map((e) => [e.instrument, stepOf(e, 0)])).toEqual([
      ['kick', 0],
      ['snare', 6],
      ['hat', 15],
    ]);
    const none = bandEvents(SYMBOLS, BPM, only('drums'), { patterns: { drums: 'custom' }, grid: emptyDrumGrid() }).events;
    expect(none.filter((e) => e.instrument)).toHaveLength(0);
  });

  it('하프타임은 스네어를 3박에만, 포 온 더 플로어는 킥을 매 박에 친다', () => {
    const half = ofBar(bandEvents(SYMBOLS, BPM, only('drums'), { patterns: { drums: 'half' } }).events, 1);
    expect(half.filter((e) => e.instrument === 'snare').map((e) => stepOf(e, 1))).toEqual([8]);
    const four = ofBar(bandEvents(SYMBOLS, BPM, only('drums'), { patterns: { drums: 'four' } }).events, 2);
    expect(four.filter((e) => e.instrument === 'kick').map((e) => stepOf(e, 2))).toEqual([0, 4, 8, 12]);
  });

  it('드럼 음량은 velocity 에 곱하고 0과 1 사이로 맞춘다', () => {
    const full = bandEvents(SYMBOLS, BPM, only('drums')).events.filter((e) => e.instrument);
    const half = bandEvents(SYMBOLS, BPM, only('drums'), { levels: { drums: 0.5 } }).events.filter((e) => e.instrument);
    half.forEach((e, i) => expect(e.velocity).toBeCloseTo((full[i].velocity ?? 0) * 0.5, 10));
    const over = bandEvents(SYMBOLS, BPM, only('drums'), { levels: { drums: 3 } }).events.filter((e) => e.instrument);
    expect(over.map((e) => e.velocity)).toEqual(full.map((e) => e.velocity));
    const zero = bandEvents(SYMBOLS, BPM, only('drums'), { levels: { drums: -1 } }).events.filter((e) => e.instrument);
    expect(zero.every((e) => e.velocity === 0)).toBe(true);
    expect(DRUM_VOICES.map((v) => v.id)).toEqual(['kick', 'snare', 'hat']);
  });
});

describe('베이스, 기타, 건반, 리드 패턴', () => {
  it('8분 근음은 마디마다 근음 8개, 근음과 5음은 2개를 친다', () => {
    const e8 = ofBar(bandEvents(SYMBOLS, BPM, only('bass'), { patterns: { bass: 'eighths' } }).events, 1);
    expect(e8).toHaveLength(8);
    expect(new Set(e8.map((e) => e.midis[0] % 12))).toEqual(new Set([7]));
    const rf = ofBar(bandEvents(SYMBOLS, BPM, only('bass'), { patterns: { bass: 'root-fifth' } }).events, 0);
    expect(rf.map((e) => stepOf(e, 0))).toEqual([0, 8]);
    expect(rf[1].midis[0] - rf[0].midis[0]).toBe(7);
  });

  it('워킹 베이스는 4분음표 네 개이고, 넷째 음이 다음 마디 첫 음과 반음 차이다', () => {
    const progressions = [SYMBOLS, ['Dm7', 'G7', 'Cmaj7', 'A7'], ['C', 'C/E', 'F', 'G7/B'], ['E'], ['C', 'Db', 'C', 'B']];
    for (const symbols of progressions) {
      const { events } = bandEvents(symbols, BPM, only('bass'), { patterns: { bass: 'walk' } });
      const bars = symbols.map((_, i) => ofBar(events, i));
      bars.forEach((notes, i) => {
        expect(notes.map((e) => stepOf(e, i)), symbols.join(' ')).toEqual([0, 4, 8, 12]);
        const p = parseChordSymbol(symbols[i])!;
        expect(notes[0].midis[0] % 12, `${symbols[i]} 첫 음`).toBe(chromaOf(p.bass ?? p.root));
        for (const e of notes.slice(1, 3)) expect(chromas(symbols[i]).has(e.midis[0] % 12), `${symbols[i]} 가운데 음`).toBe(true);
        const next = bars[(i + 1) % bars.length][0].midis[0];
        expect(Math.abs(notes[3].midis[0] - next), `${symbols.join(' ')} ${i}마디 넷째 음`).toBe(1);
        for (const e of notes) {
          expect(e.midis[0]).toBeGreaterThanOrEqual(35);
          expect(e.midis[0]).toBeLessThanOrEqual(67);
        }
      });
    }
  });

  it('워킹 베이스는 구간 반복에서도 구간 처음으로 반음 이어진다', () => {
    const { events } = bandEvents(['C', 'F', 'G', 'Am'], BPM, only('bass'), { patterns: { bass: 'walk' }, from: 1, to: 2 });
    const f = ofBar(events, 1);
    const g = ofBar(events, 2);
    expect(Math.abs(f[3].midis[0] - g[0].midis[0])).toBe(1);
    expect(Math.abs(g[3].midis[0] - f[0].midis[0])).toBe(1);
  });

  it('리듬 기타 8분 팜 뮤트는 1박만 열고, 엇박 끊어 치기는 엇박 네 번만 친다', () => {
    const e8 = ofBar(bandEvents(SYMBOLS, BPM, only('rhythm'), { patterns: { rhythm: 'eighths' } }).events, 0);
    expect(e8.map((e) => e.instrument)).toEqual(['guitar', ...Array(7).fill('guitar-mute')]);
    const off = ofBar(bandEvents(SYMBOLS, BPM, only('rhythm'), { patterns: { rhythm: 'offbeat' } }).events, 0);
    expect(off.map((e) => stepOf(e, 0))).toEqual([2, 6, 10, 14]);
  });

  it('건반 4분 컴핑은 박마다 같은 화음, 분산화음은 화음 음을 하나씩 친다', () => {
    const q = ofBar(bandEvents(SYMBOLS, BPM, only('keys'), { patterns: { keys: 'quarters' } }).events, 0);
    expect(q.map((e) => stepOf(e, 0))).toEqual([0, 4, 8, 12]);
    expect(new Set(q.map((e) => e.midis.join()))).toHaveProperty('size', 1);
    const pad = ofBar(bandEvents(SYMBOLS, BPM, only('keys')).events, 0);
    const arp = ofBar(bandEvents(SYMBOLS, BPM, only('keys'), { patterns: { keys: 'arpeggio' } }).events, 0);
    expect(arp).toHaveLength(8);
    for (const e of arp) {
      expect(e.midis).toHaveLength(1);
      expect(pad[0].midis).toContain(e.midis[0]);
    }
    expect(arpeggioOrder(4)).toEqual([0, 1, 2, 3, 2, 1]);
    expect(arpeggioOrder(3)).toEqual([0, 1, 2, 1]);
    expect(arpeggioOrder(1)).toEqual([0]);
  });

  it('리드 긴 음은 마디마다 3음 하나, 주고받기는 마디 뒤 절반에서 시작한다', () => {
    const long = ofBar(bandEvents(SYMBOLS, BPM, only('lead'), { patterns: { lead: 'long' } }).events, 2);
    expect(long).toHaveLength(1);
    expect(long[0].midis[0] % 12).toBe(0); // Am 의 3음 C
    expect(long[0].duration).toBeCloseTo(16 * SIX * 0.9, 10);
    const answer = ofBar(bandEvents(SYMBOLS, BPM, only('lead'), { patterns: { lead: 'answer' } }).events, 0);
    expect(Math.min(...answer.map((e) => stepOf(e, 0)))).toBe(8);
  });
});

describe('구간 반복', () => {
  it('구간 안의 마디만 치고 index 는 원래 마디 번호다', () => {
    const { events, length } = bandEvents(SYMBOLS, BPM, ALL_TRACKS, { from: 1, to: 2 });
    expect(length).toBeCloseTo(2 * BAR, 10);
    expect([...new Set(events.map((e) => e.index))]).toEqual([1, 2]);
    expect(Math.min(...events.map((e) => e.time))).toBe(0);
    const bassG = events.find((e) => e.instrument === 'bass' && e.index === 1)!;
    expect(bassG.midis[0] % 12).toBe(7);
  });

  it('구간을 진행 길이 안으로 맞춘다', () => {
    expect(clampRange(4)).toEqual({ from: 0, to: 3 });
    expect(clampRange(4, 2, 1)).toEqual({ from: 2, to: 2 });
    expect(clampRange(4, -3, 9)).toEqual({ from: 0, to: 3 });
    expect(clampRange(4, 7, 7)).toEqual({ from: 3, to: 3 });
    expect(bandEvents([], BPM, ALL_TRACKS)).toEqual({ events: [], length: 0 });
  });
});

describe('템포 변화 연습', () => {
  it('시작 템포에서 목표 템포까지 정한 폭으로 바꾼다', () => {
    expect(rampTempos({ start: 70, target: 100, step: 5, repeats: 2 })).toEqual([70, 75, 80, 85, 90, 95, 100]);
    expect(rampTempos({ start: 100, target: 88, step: 5, repeats: 1 })).toEqual([100, 95, 90, 88]);
    expect(rampTempos({ start: 80, target: 80, step: 5, repeats: 1 })).toEqual([80]);
    expect(rampTempos({ start: 20, target: 300, step: 100, repeats: 1 })).toEqual([50, 150, 200]);
    expect(rampTempos({ start: 60, target: 63, step: 0, repeats: 1 })).toEqual([60, 61, 62, 63]);
    expect(rampBarCount({ start: 70, target: 100, step: 5, repeats: 2 }, 4)).toBe(56);
    expect(rampBarCount({ start: 70, target: 100, step: 5, repeats: 99 }, 4)).toBe(7 * 8 * 4);
  });

  it('구간을 템포마다 반복하며 이어 치고, 마디마다 원래 마디와 템포를 알려 준다', () => {
    const ramp = tempoRampEvents(SYMBOLS, ALL_TRACKS, { start: 60, target: 90, step: 15, repeats: 2 }, { from: 1, to: 2 })!;
    expect(ramp.tempos).toEqual([60, 75, 90]);
    expect(ramp.bars).toHaveLength(3 * 2 * 2);
    expect(ramp.bars.slice(0, 4).map((b) => b.bar)).toEqual([1, 2, 1, 2]);
    expect(ramp.bars.map((b) => b.bpm)).toEqual([60, 60, 60, 60, 75, 75, 75, 75, 90, 90, 90, 90]);
    expect(ramp.bars[11].stage).toBe(2);
    const expected = ramp.bars.reduce((sum, b) => sum + (60 / b.bpm) * 4, 0);
    expect(ramp.length).toBeCloseTo(expected, 9);
    // 마디 표시용 이벤트는 마디마다 하나씩이고 시각이 점점 늦어진다
    const markers = ramp.events.filter((e) => e.midis.length === 0 && !e.instrument);
    expect(markers.map((e) => e.index)).toEqual(ramp.bars.map((_, i) => i));
    for (let i = 1; i < markers.length; i++) expect(markers[i].time).toBeGreaterThan(markers[i - 1].time);
    // 60 BPM 한 마디는 4초이므로 다섯째 마디는 16초에 시작하고, 그다음은 75 BPM 한 마디 3.2초 뒤다
    expect(markers[4].time).toBeCloseTo(16, 9);
    expect(markers[5].time).toBeCloseTo(19.2, 9);
  });

  it('마디 수가 상한을 넘으면 만들지 않는다', () => {
    const big = { start: 50, target: 200, step: 1, repeats: 8 };
    expect(rampBarCount(big, 4)).toBeGreaterThan(RAMP_MAX_BARS);
    expect(tempoRampEvents(SYMBOLS, ALL_TRACKS, big)).toBeNull();
    expect(tempoRampEvents([], ALL_TRACKS, { start: 60, target: 70, step: 5, repeats: 1 })).toBeNull();
  });
});

describe('직접 편집한 합주',()=>{
  it('베이스와 건반의 선택한 칸만 울립니다',()=>{
    const tones={bass:[1,0,3],keys:[0,2]};
    const {events}=bandEvents(['C'],120,{...ALL_TRACKS,lead:false},{tones,patterns:{bass:'custom',keys:'custom'}});
    const bass=events.filter(e=>e.instrument==='bass');
    expect(bass.map(e=>e.time)).toEqual([0,0.25]);
    expect(bass[1].midis[0]-bass[0].midis[0]).toBe(12);
    expect(events.filter(e=>e.instrument==='piano').map(e=>e.time)).toEqual([0.125]);
  });
  it('첫 구간부터 리프를 반복하고 기타를 끄면 출력하지 않습니다',()=>{
    const guitar=Array.from({length:32},(_,i)=>({midis:i===0?[48]:[],mute:true,accent:true}));
    const options={from:1,guitar};
    const output=bandEvents(['C','F','C','G'],120,only('rhythm'),options);
    expect(output.events.filter(e=>e.instrument==='guitar-mute').map(e=>e.index)).toEqual([1,3]);
    expect(bandEvents(['C','F'],120,only('keys'),options).events.some(e=>e.instrument==='guitar-mute')).toBe(false);
  });
});
