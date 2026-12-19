#!/usr/bin/env python3
"""Approximate educational note transcription of the licensed isolated band tracks.
Requires ffmpeg, numpy and scipy. Input is the ORIGINAL remix-kit ZIP directory.
The output is adapted musical data under CC BY-SA 4.0, not an official score.
"""
import argparse, hashlib, json, subprocess, zipfile
from pathlib import Path
import numpy as np
from scipy.signal import find_peaks
from scipy.ndimage import median_filter

SR = 22050
NFFT = 16384
SOURCES = {
    'if-i-was-alone': (125.775, 191.771020, '96f72f3e15f63dc8703d3d719e24ae72ca6644d83a2ef6ffcd668d13481f9bb2', ['drums','guitar','bass','piano','vocals','marimba']),
    'friction-called-quest': (98, 154.285714, 'b8a88ee016531e90e5a7f948cf1a11840e803b4479ca081f9dff89aea2c46352', ['drums','guitar','bass','piano','vocals','sax']),
}
# MIDI ranges restrain subharmonics and upper partials of the actual instrument.
RANGES = {'bass': (28, 60, 1), 'guitar': (40, 84, 4), 'piano': (36, 88, 5), 'vocals': (45, 84, 1), 'marimba': (45, 89, 2), 'sax': (34, 78, 1)}

def decode(archive, part):
    name = next(n for n in archive.namelist() if n.lower().endswith(f'({part}).wav'))
    raw = subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-ac','1','-ar',str(SR),'-f','f32le','pipe:1'], input=archive.read(name), stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(raw, dtype='<f4')

def frames(x, centers, width):
    half = width//2
    padded = np.pad(x, (half,half+1))
    ids = np.clip((centers*SR).astype(int),0,len(x)-1)
    return padded[ids[:,None]+np.arange(width)]

def pitched(x, part, step, total):
    lo,hi,poly = RANGES[part]
    midis=np.arange(lo,hi+1)
    # 16th-note samples, overlapping analysis windows; bass needs more periods.
    width=round(SR*(0.22 if part=='bass' else max(.12,step*1.25)))
    f=frames(x,(np.arange(total)+.50)*step,width)
    rms=np.sqrt(np.mean(f*f,axis=1))
    mag=np.abs(np.fft.rfft(f*np.hanning(width),n=NFFT,axis=1))
    del f
    freq=np.fft.rfftfreq(NFFT,1/SR)
    fundamentals=440*2**((midis-69)/12)
    # Harmonic templates, sparse nonnegative matching; frequency tolerance includes window width/tuning.
    mask=(freq>=35)&(freq<=min(5200,SR/2))
    freq=freq[mask]; spec=mag[:,mask].astype('float32'); del mag
    templates=[]
    for fundamental in fundamentals:
        t=np.zeros_like(freq)
        for h in range(1,9):
            center=h*fundamental
            if center>5200: break
            sigma=max(SR/width*.52,center*.009)
            t+=np.exp(-.5*((freq-center)/sigma)**2)/(h**.85)
        templates.append(t/np.linalg.norm(t))
    t=np.array(templates,dtype='float32')
    # Give high harmonics reduced influence and downweight persistent noise.
    spec*=np.minimum(1,(1500/np.maximum(freq,1))**.45)
    norm=np.linalg.norm(spec,axis=1)
    active=rms>max(np.percentile(rms,95)*.037, 0.00012)
    chosen=np.zeros((total,len(midis)),dtype='float32')
    residual=spec.copy()
    first=None
    # Batch matching pursuit. Pitched tracks are mono or small polyphony.
    for i in range(poly):
        scores=residual@t.T
        scores[chosen>0]=0
        idx=np.argmax(scores,axis=1)
        if poly==1:
            # Prefer the fundamental over its octave when the lower template is also supported.
            for row in range(total):
                j=idx[row]
                if j>=12 and scores[row,j-12] >= scores[row,j]*(.78 if part=='bass' else .89):
                    idx[row]=j-12
        score=scores[np.arange(total),idx]
        if first is None: first=score.copy()
        ok=active&(score>norm*(.29 if poly==1 else .17))&(score>first*(.29 if poly>1 else .0))
        # Require actual spectral presence around fundamental or two low harmonics.
        for row in np.flatnonzero(ok):
            m=idx[row]; hz=fundamentals[m]
            def peak(h):
                where=np.abs(freq-hz*h)<max(SR/width*1.3,hz*h*.018)
                return float(np.max(residual[row,where],initial=0))
            maxmag=float(np.max(residual[row],initial=0))
            if peak(1)<maxmag*.065 and (peak(2)<maxmag*.20 or peak(3)<maxmag*.12): ok[row]=False
        chosen[np.arange(total)[ok],idx[ok]]=score[ok]
        residual[ok]=np.maximum(0,residual[ok]-score[ok,None]*t[idx[ok]]*.98)
    # Drop isolated polyphonic guesses, but retain genuine quick bass/lead notes.
    for j in range(len(midis)):
        flags=chosen[:,j]>0
        if poly>1:
            flags=median_filter(flags.astype('uint8'),size=3,mode='constant').astype(bool)
        if poly==1:
            # Remove one-cell octave jumps / isolated fundamental estimates inside a sustained note.
            neigh=np.r_[False,flags[:-1]]|np.r_[flags[1:],False]
            flags &= neigh | (chosen[:,j] > norm*.52)
        chosen[:,j]=np.where(flags,np.maximum(chosen[:,j],np.maximum(np.r_[0,chosen[:-1,j]],np.r_[chosen[1:,j],0])*.45),0)
    # Encode runs. Velocity follows stem dynamics, with sane limits for instrument synthesis.
    events=[]
    scale=max(np.percentile(rms[active],90) if active.any() else 1,1e-5)
    for j,m in enumerate(midis):
        present=chosen[:,j]>0
        edges=np.flatnonzero(np.diff(np.r_[False,present,False].astype(int)))
        for a,b in zip(edges[::2],edges[1::2]):
            vel=round(42+42*min(1,np.sqrt(float(np.median(rms[a:b]))/scale)))
            events.append([int(a),int(b-a),int(m),vel])
    return sorted(events)

def drums(x, step, total):
    # Onset energy in low, mid and high bands: a reduced kick/snare/hat chart.
    width=1024
    f=frames(x,np.arange(0,len(x)/SR,.01),width)
    spectrum=np.abs(np.fft.rfft(f*np.hanning(width),axis=1))
    freqs=np.fft.rfftfreq(width,1/SR)
    events=[]
    for low,hi,midi,rel in [(35,115,36,.34),(170,1800,38,.40),(4200,9500,42,.28)]:
        e=np.sqrt(np.mean(spectrum[:,(freqs>=low)&(freqs<hi)]**2,axis=1))
        flux=np.maximum(0,e-np.r_[e[0],e[:-1]])
        ref=np.percentile(flux,99.5)
        if ref<1e-5: continue
        peaks,_=find_peaks(flux,height=ref*rel,prominence=ref*rel*.7,distance=max(5,round(step*.50/.01)))
        hits={}
        for p in peaks:
            # Align the detected transient, allowing the analysis window's half width.
            s=round((p*.01+.012)/step)
            if 0<=s<total:
                v=round(45+50*min(1,float(flux[p]/ref)**.5))
                hits[s]=max(hits.get(s,0),v)
        events.extend([s,1,midi,v] for s,v in hits.items())
    # Kick and snare have overlapping spectra. Where both fire, retain
    # the stronger normalized transient; hat can accompany either.
    by_step={}
    for s,d,m,v in events:
        by_step.setdefault(s,[]).append([s,d,m,v])
    reduced=[]
    for hits in by_step.values():
        low=[h for h in hits if h[2]!=42]
        if low: reduced.append(max(low,key=lambda h:h[3]))
        reduced.extend(h for h in hits if h[2]==42)
    return sorted(reduced)

def main():
    p=argparse.ArgumentParser();p.add_argument('input',type=Path);p.add_argument('output',type=Path);args=p.parse_args()
    result={}
    for slug,(bpm,duration,sha,parts) in SOURCES.items():
        path=args.input/(slug+'.zip')
        if hashlib.file_digest(path.open('rb'),'sha256').hexdigest()!=sha: raise ValueError(f'Checksum mismatch: {slug}')
        step=60/bpm/4; total=round(duration/step)
        tracks={}
        with zipfile.ZipFile(path) as archive:
            for part in parts:
                x=decode(archive,part)
                tracks[part]=drums(x,step,total) if part=='drums' else pitched(x,part,step,total)
                print(slug,part,len(tracks[part]),flush=True)
        result[slug]={'steps':total,'tracks':tracks}
    if args.output.suffix == '.json':
        args.output.write_text(json.dumps(result,separators=(',',':'))+'\n')
    else:
        lines = [
            '/**',
            " * Lorenzo's Music의 공식 리믹스 키트에서 자동 채보한 학습용 음표 데이터입니다.",
            ' * 편곡 데이터: CC BY-SA 4.0. 원본: https://lorenzosmusic.blocsonic.com/',
            ' * scripts/transcribe-band-notes.py 로 생성합니다. 공식 악보는 아닙니다.',
            ' */',
            "import type { BandNoteScore } from '@/engine/theory/bandNotes';",
            '',
            'export const BAND_NOTE_SCORES: Record<string, BandNoteScore> = {',
        ]
        for slug, score in result.items():
            lines.extend([f"  '{slug}': {{", f"    steps: {score['steps']},", '    tracks: {'])
            for part, events in score['tracks'].items():
                lines.append(f'      {part}: [')
                for i in range(0, len(events), 8):
                    lines.append('        '+', '.join(json.dumps(event,separators=(',',':')) for event in events[i:i+8])+',')
                lines.append('      ],')
            lines.extend(['    },', '  },'])
        lines.append('};')
        args.output.write_text('\n'.join(lines)+'\n')
if __name__=='__main__':main()
