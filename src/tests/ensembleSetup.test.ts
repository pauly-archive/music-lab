import { expect, test } from 'vitest';
import { ALL_TRACKS, DEFAULT_PATTERNS, FULL_LEVELS, defaultTones, drumGridOf } from '@/engine/theory/ensemble';
import { chords, readSetup, presets } from '@/features/metal/ensembleSetup';
test('합주 설정을 복원하고 손상된 구간과 편집 값은 거릅니다',()=>{
  const part={presetId:presets[0].id,tonic:'C',label:'인트로',from:0,to:0};
  const setup={version:1,...part,tracks:ALL_TRACKS,patterns:DEFAULT_PATTERNS,levels:FULL_LEVELS,bpm:96,tones:defaultTones(),grid:drumGridOf('rock'),parts:[part],range:null,riffId:''};
  expect(readSetup(JSON.stringify(setup))).toEqual(setup);
  expect(chords(part)).toHaveLength(1);
  for(const patch of [{version:2},{bpm:300},{tones:{}},{parts:[{...part,to:20}]},{range:{from:-1,to:2}},{parts:Array(25).fill(part)}]){
    expect(readSetup(JSON.stringify({...setup,...patch}))).toBeNull();
  }
});
