import { DRUM_VOICES, PATTERNS, TRACKS, type DrumGrid, type TrackSet, type LevelSet, type PatternSet, type ToneGrid } from '@/engine/theory/ensemble';
import { PROGRESSION_PRESETS, presetSymbols } from '@/engine/theory/progression';

export const sections = ['인트로','벌스','코러스','브리지','아웃트로'];
export const tonics = ['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
export const presets = PROGRESSION_PRESETS.filter(p=>p.romans.length<=8);
export interface Segment { label:string; presetId:string; tonic:string; from:number; to:number }
export interface Setup {
  version:1; presetId:string; tonic:string; bpm:number; tracks:TrackSet; levels:LevelSet;
  patterns:PatternSet; grid:DrumGrid; tones:ToneGrid; parts:Segment[]; riffId:string;
  range:{from:number;to:number}|null;
}
export function chords(part:Segment) {
  const preset=presets.find(p=>p.id===part.presetId);
  return preset ? presetSymbols(preset,part.tonic).slice(part.from,part.to+1) : [];
}

export function readSetup(raw:string|null):Setup|null {
  if (!raw) return null;
  try {
    const s=JSON.parse(raw) as Setup;
    const valid=(p:Segment)=>sections.includes(p.label) && tonics.includes(p.tonic) &&
      Number.isInteger(p.from) && Number.isInteger(p.to) && p.from>=0 && p.to>=p.from &&
      presets.some(x=>x.id===p.presetId && p.to<x.romans.length);
    if (s.version!==1 || !Number.isInteger(s.bpm) || s.bpm<50 || s.bpm>200 || typeof s.riffId!=='string' ||
      !valid({presetId:s.presetId,tonic:s.tonic,label:sections[0],from:s.range===null?0:s.range.from,to:s.range===null?0:s.range.to}) ||
      !Array.isArray(s.parts) || s.parts.length>24 || !s.parts.every(valid)) return null;
    if (!TRACKS.every(({id})=>typeof s.tracks[id]==='boolean' && [1,0.75,0.5,0.25].includes(s.levels[id]) &&
      PATTERNS[id].some(p=>p.id===s.patterns[id]))) return null;
    if (!DRUM_VOICES.every(({id})=>Array.isArray(s.grid[id]) && s.grid[id].length===16 && s.grid[id].every(v=>typeof v==='boolean'))) return null;
    if (![s.tones.keys,s.tones.bass].every(row=>Array.isArray(row) && row.length===16 && row.every(v=>[0,1,2,3].includes(v)))) return null;
    return s;
  } catch { return null; }
}
