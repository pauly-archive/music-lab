import { test, expect } from 'vitest';
import { mergeList } from '@/sync/mergeList';
test('리프 이름이 충돌하면 중단하고 독립 변경과 삭제만 합칩니다',()=>{
  const a={name:'a',date:'2026-01-01'}, b={name:'b',date:'2026-02-01'};
  const merge=(base:typeof a[],l:typeof a[],r:typeof a[])=>mergeList(base,l,r,x=>x.name,x=>x.date,30);
  expect(merge([],[a],[b])).toEqual([b,a]);
  expect(merge([a],[],[a,b])).toEqual([b]);
  expect(()=>merge([],[a],[{...a,date:b.date}])).toThrow();
});
