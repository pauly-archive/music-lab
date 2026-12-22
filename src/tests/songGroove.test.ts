import { describe, expect, it } from 'vitest';
import { ALL_SONGS } from '@/content/songs';
import { SONG_GROOVES, songGroove } from '@/content/songs/grooves';
import { FULL_SONGS } from '@/content/songs/full';
import { FULL_BEATS } from '@/content/songs/beats';
import { chordBeats, flattenBars, meterSub, songEvents, strumEvents, drumBarKind } from '@/engine/theory/song';
import { grooveAccompEvents, grooveDrumBar } from '@/engine/theory/songGroove';

describe('곡별 및 구간별 반주 리듬', () => {
  it('모든 대중음악 곡에 독립적인 편곡 설정이 있다',()=>{
    expect(Object.keys(SONG_GROOVES).sort()).toEqual(ALL_SONGS.map(s=>s.id).sort());
    for(const s of ALL_SONGS) expect(songGroove(s.id,'1절'),s.id).not.toBe(songGroove(s.id,'후렴'));
    expect(new Set(Object.values(SONG_GROOVES).map(p=>JSON.stringify(p))).size).toBe(ALL_SONGS.length);
  });
  it('코드 음높이와 구간 전체 길이는 그대로 유지한다',()=>{
    for(const song of ALL_SONGS) for(const sec of song.sections) {
      const slots=flattenBars(sec.bars,chordBeats(song.meter),sec.beats);
      const key=sec.key??song.key;
      const bpm=song.bpm??80;
      const oldP=songEvents(slots,key,song.mode,bpm);
      const oldG=strumEvents(slots,key,song.mode,bpm,false,song.meter);
      const result=grooveAccompEvents('band',slots,key,song.mode,bpm,true,song.meter,songGroove(song.id,sec.name));
      const pitches=(events:typeof result.events, inst:string)=>[...new Set(events.filter(e=>e.instrument===inst).flatMap(e=>e.midis))].sort((a,b)=>a-b);
      expect(result.length,song.id).toBeCloseTo(oldP.length,5);
      expect(pitches(result.events,'piano'),song.id).toEqual(pitches(oldP.events,'piano'));
      expect(pitches(result.events,'guitar-acoustic'),song.id).toEqual(pitches(oldG.events,'guitar-acoustic'));
      expect(result.events.filter(e=>e.index!==undefined)).toHaveLength(slots.length);
      expect(result.events.every(e=>e.time>=0 && e.time<result.length)).toBe(true);
      expect(result.events.some(e=>e.instrument==='bass')).toBe(true);
    }
  });
  it('드럼 타격과 기타 음 수가 스타일마다 달라진다',()=>{
    const slots=flattenBars([['C'],['C'],['C'],['C']]);
    const soft=grooveAccompEvents('band',slots,'C','major',100,false,'4/4','space');
    const loud=grooveAccompEvents('band',slots,'C','major',100,false,'4/4','drive');
    expect(loud.events.filter(e=>e.instrument==='guitar-acoustic').length).toBeGreaterThan(soft.events.filter(e=>e.instrument==='guitar-acoustic').length);
    expect(loud.events.filter(e=>e.instrument==='kick').length).toBeGreaterThan(soft.events.filter(e=>e.instrument==='kick').length);
    expect(loud.events.some(e=>e.instrument==='tom-high')).toBe(true);
    expect(soft.events.some(e=>e.instrument==='tom-high')).toBe(false);
  });
  it('6/8의 점4분음표 두 박과 드럼 표의 위치를 유지한다',()=>{
    const song=ALL_SONGS.find(s=>s.meter==='6/8')!;
    const meter=song.meter!;
    const groove=songGroove(song.id,'후렴');
    const slots=flattenBars([['C'],['C'],['C'],['C']],chordBeats(meter));
    const result=grooveAccompEvents('drums',slots,'C','major',60,false,meter,groove);
    const expected=Array.from({length:4},(_,i)=>grooveDrumBar(meter,groove,drumBarKind(i,4),i).map(h=>({time:i*2+h.pos/meterSub(meter),instrument:h.part}))).flat();
    const played=result.events.filter(e=>e.instrument).map(e=>({time:e.time,instrument:e.instrument}));
    expect(played).toEqual(expected);
    expect(result.length).toBe(8);
  });
  it('같은 화음이 이어져도 두 마디 안의 반주와 드럼 위치가 달라진다',()=>{
    const slots=flattenBars([['C'],['C'],['C'],['C']]);
    for (const style of ['acoustic','dance','jazz','space','rock'] as const) {
      const result=grooveAccompEvents('band',slots,'C','major',60,false,'4/4',style);
      const times=(bar:number, instrument:string)=>result.events.filter(e=>e.instrument===instrument&&e.time>=4*bar&&e.time<4*(bar+1)).map(e=>e.time-4*bar);
      expect(times(0,'guitar-acoustic'),style).not.toEqual(times(1,'guitar-acoustic'));
      expect(grooveDrumBar('4/4',style,'normal',0),style).not.toEqual(grooveDrumBar('4/4',style,'normal',1));
    }
  });
  it('전곡 모드에서도 각 파트가 원래 길이를 유지한다',()=>{
    for(const s of ALL_SONGS) for(const [i,p] of FULL_SONGS[s.id].parts.entries()) {
      const slots=flattenBars(p.bars,chordBeats(s.meter),FULL_BEATS[s.id]?.[i]);
      const bpm=s.bpm??80;
      const result=grooveAccompEvents('bass',slots,p.key??s.key,s.mode,bpm,false,s.meter,songGroove(s.id,p.name));
      expect(result.length).toBeCloseTo(slots.reduce((n,x)=>n+x.beats,0)*60/bpm,5);
      expect(result.events.every(e=>!e.midis.length||e.instrument==='bass')).toBe(true);
    }
  });
});
