import {useEffect,useRef,useState} from 'react';

export function TakeRecorder({stop}:{stop:()=>void}) {
  const recorder=useRef<MediaRecorder|null>(null);
  const generation=useRef(0);
  const [url,setUrl]=useState('');
  const [note,setNote]=useState('');
  const [busy,setBusy]=useState(false);
  const [recording,setRecording]=useState(false);
  const audio=useRef<HTMLAudioElement>(null);
  useEffect(()=>()=>{ if(url) URL.revokeObjectURL(url); },[url]);
  useEffect(()=>{
    const leave=()=>{
      generation.current++;
      recorder.current?.stream.getTracks().forEach(t=>t.stop());
      recorder.current=null;
    };
    const hide=()=>{if(document.hidden && recorder.current?.state==='recording') recorder.current.stop();};
    document.addEventListener('visibilitychange',hide);
    return ()=>{leave();document.removeEventListener('visibilitychange',hide);};
  },[]);
  const begin=async()=>{
    if(!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder==='undefined'){
      setNote('이 브라우저에서는 녹음할 수 없습니다.');return;
    }
    const id=++generation.current;
    setBusy(true);
    setNote('마이크 사용 권한을 확인합니다.');
    let stream: MediaStream|undefined;
    try {
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(id!==generation.current || document.hidden){
        stream.getTracks().forEach(t=>t.stop());
        if(id===generation.current){setBusy(false);setNote('다시 녹음해 주세요.');}
        return;
      }
      audio.current?.pause();
      const r=new MediaRecorder(stream);
      recorder.current=r;
      const chunks:Blob[]=[];
      r.ondataavailable=e=>{if(e.data.size) chunks.push(e.data);};
      r.onstop=()=>{
        r.stream.getTracks().forEach(t=>t.stop());
        if(id!==generation.current)return;
        recorder.current=null;
        setBusy(false);setRecording(false);
        if(!chunks.length){setNote('녹음된 소리가 없습니다.');return;}
        setUrl(URL.createObjectURL(new Blob(chunks,{type:r.mimeType || chunks[0].type})));
        setNote('녹음과 반주를 번갈아 들으며 박자를 비교합니다.');
      };
      r.onerror=()=>{r.stream.getTracks().forEach(t=>t.stop());};
      r.start(1000);
      setRecording(true);setNote('녹음하고 있습니다. 반주를 재생하고 연주해 보세요.');
    }catch{
      stream?.getTracks().forEach(t=>t.stop());
      if(id===generation.current){setBusy(false);setRecording(false);setNote('녹음을 시작할 수 없습니다. 마이크 권한을 확인해 주세요.');}
    }
  };
  return <div className="mt-4 space-y-2">
    <h3 className="font-medium">내 연주 비교</h3>
    <p className="muted text-sm">이어폰으로 반주를 듣고 마이크로 연주를 녹음합니다. 화면을 나가면 녹음이 사라지며 서버로 보내지 않습니다.</p>
    <div className="flex flex-wrap gap-2">
      <button className="btn" disabled={busy} onClick={()=>void begin()}>녹음 시작</button>
      <button className="btn" disabled={!recording} onClick={()=>{if(recorder.current?.state==='recording') recorder.current.stop();stop();}}>녹음 정지</button>
      {url && <button className="btn" disabled={busy} onClick={()=>setUrl('')}>녹음 지우기</button>}
    </div>
    <p role="status">{note}</p>
    {url && !busy && <audio key={url} ref={audio} controls className="max-w-full" src={url} onPlay={stop} aria-label="내 연주 듣기"/>}
  </div>;
}
