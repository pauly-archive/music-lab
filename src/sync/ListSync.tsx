import { useEffect, useState } from 'react';
import { mergeList } from './mergeList';
import { API_BASE, session, currentToken, useCloud } from './pauly';
import { APP, owner, recordPrefix } from '@/store/recordScope';
import { DRUM_PRESETS, RIFF_SCALES } from '@/content/metal/riffs';
import { parseSavedRiffs, MAX_SAVED_RIFFS as limit, type SavedRiff as Row } from '@/engine/theory/riff';

const name='riffs', remoteKey='riffs-v1';
const keyOf=(x:Row)=>x.name;
const dateOf=(x:Row)=>x.savedAt;
function decode(value:unknown):Row[] {
  const rows=parseSavedRiffs(JSON.stringify(value),RIFF_SCALES,DRUM_PRESETS.map(d=>d.id));
  if (!Array.isArray(value) || rows.length!==value.length || rows.some(x=>!Number.isFinite(Date.parse(x.savedAt)))) throw new Error('리프 형식을 확인해 주세요.');
  return rows;
}

const enabledKey = (id:string) => recordPrefix(id) + name + ':enabled';
const event = name + ':changed';

async function sync(id:string) {
  const token = currentToken();
  const k = recordPrefix(id) + name;
  const before = localStorage.getItem(k);
  const baseRaw = localStorage.getItem(k+':baseline');
  const active = () => owner()===id && localStorage.getItem(enabledKey(id))==='1' && currentToken() && localStorage.getItem(k)===before && localStorage.getItem(k+':baseline')===baseRaw;
  if (!token || !active()) throw new Error('로그인 연결을 확인해 주세요.');
  const url = API_BASE+'/api/v1/projects/'+APP+'/records/'+remoteKey;
  const headers:Record<string,string> = {Authorization:'Bearer '+token};
  const response=await session.request(token,url,{headers},fetch);
  if (!response.ok && response.status!==404) throw new Error('서버에서 목록을 읽지 못했습니다.');
  const data=response.ok ? (await response.json()).data : null;
  if (response.ok && (!Number.isSafeInteger(data?.version) || data.version<1 || data.value?.schema!==1)) throw new Error('지원하지 않는 기록 형식입니다.');
  if (!data && baseRaw) throw new Error('서버 기록이 사라져 자동 저장을 중단했습니다.');
  const local=decode(JSON.parse(before ?? '[]'));
  const remote=decode(data ? data.value.items : []);
  const base=decode(JSON.parse(baseRaw ?? '[]'));
  const items=mergeList(base,local,remote,keyOf,dateOf,limit);
  const raw=JSON.stringify(items);
  if (!active()) throw new Error('기록이 바뀌었습니다. 다시 시도해 주세요.');
  if (raw!==JSON.stringify(remote)) {
    if (data) headers['If-Match']='"'+data.version+'"';
    else headers['If-None-Match']='*';
    headers['Content-Type']='application/json';
    const put=await session.request(token,url,{method:'PUT',headers,body:JSON.stringify({schema:1,items})},fetch);
    if (!put.ok) throw new Error(put.status===409 ? '다른 기기에서 변경했습니다. 다시 시도해 주세요.' : '목록을 저장하지 못했습니다.');
  }
  if (!active()) throw new Error('기록이 바뀌었습니다. 다시 시도해 주세요.');
  if (before!==raw && (before || items.length)) localStorage.setItem(k,raw);
  if (data || items.length) localStorage.setItem(k+':baseline',raw);
  return items;
}

export default function ListSync({onUpdate}:{onUpdate:(rows:Row[])=>void}) {
  const id=owner();
  const cloud=useCloud();
  const [enabled,setEnabled]=useState(()=>!!id && localStorage.getItem(enabledKey(id))==='1');
  const [status,setStatus]=useState('');
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    if (!id || !enabled || !cloud.enabled) return;
    let stale=false;
    const run=()=>retry(n=>n+1);
    const storage=(e:StorageEvent)=>{
      if (e.key===enabledKey(id)) setEnabled(e.newValue==='1');
      if (e.key===recordPrefix(id)+name) run();
    };
    window.addEventListener('online',run);
    window.addEventListener('focus',run);
    window.addEventListener(event,run);
    window.addEventListener('storage',storage);
    const timer=setTimeout(()=>{
      setStatus('연결하고 있습니다.');
      void sync(id).then(items=>{
        if (!stale && owner()===id) { onUpdate(items); setStatus('계정에 저장했습니다.'); }
      }).catch((err:unknown)=>{
        if (!stale && owner()===id) setStatus(err instanceof Error && /^[가-힣]/.test(err.message) ? err.message : '연결하지 못했습니다. 이 기기 기록은 유지됩니다.');
      });
    },350);
    return ()=>{
      stale=true;clearTimeout(timer);
      window.removeEventListener('online',run);
      window.removeEventListener('focus',run);
      window.removeEventListener(event,run);
      window.removeEventListener('storage',storage);
    };
  },[id,enabled,cloud.enabled,cloud.status,attempt,onUpdate]);
  if (!id || !cloud.enabled) return null;
  return <div className="my-3 text-sm">
    <label><input type="checkbox" checked={enabled} onChange={e=>{
      if (owner()!==id) return;
      const checked=e.target.checked;
      try { localStorage.setItem(enabledKey(id),checked?'1':'0'); setEnabled(checked); setStatus(''); }
      catch { setStatus('저장 공간을 확인해 주세요.'); }
    }}/> 리프 계정 동기화</label>
    {enabled && <button type="button" className="btn btn-sm" onClick={()=>retry(n=>n+1)}>지금 동기화</button>}
    <p role="status">{status}</p>
  </div>;
}
