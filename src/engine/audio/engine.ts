/**
 * 오디오 엔진 (Web Audio API, 외부 음원 없음)
 *
 * - 피아노 외의 소리는 브라우저에서 직접 합성한다.
 * - 브라우저 자동재생 정책 때문에 사용자의 첫 클릭/터치/키 입력 이후에 AudioContext 를 시작한다.
 * - 페이지 이동, 탭 숨김 시 stopAll() 로 남은 소리와 예약된 재생을 모두 정리한다.
 * - 재생 중인 음(MIDI)을 구독할 수 있어 건반/지판에 현재 소리 나는 음을 표시한다.
 *
 * 피아노는 퍼블릭 도메인 그랜드 피아노 녹음 샘플을 쓴다. 기타, 베이스, 가이드 멜로디의 플루트는 FluidR3_GM 사운드폰트의
 * 악기 샘플(CC BY 3.0)을 쓴다. 샘플은 smplr 라이브러리가 불러오며, 불러오는 동안이나 불러오지 못하면
 * 합성음으로 대신 재생한다. 드럼은 LinnDrum 드럼 머신(Linn Electronics, 1982~1985)의 디지털 샘플을 쓴다.
 * 이 샘플은 smpldsnds/drum-machines 저장소가 퍼블릭 도메인으로 공개한 것이다. 받는 동안이나 받지 못하면 합성음으로 재생한다.
 * 클릭은 학습용 합성음이다.
 */
import type { NoteHandle } from 'smplr';

export type PianoSampleState = 'idle' | 'loading' | 'ready' | 'failed';

interface SampledPiano {
  start(event: { note: number; velocity: number; time: number; duration: number | null }): NoteHandle;
  stop(): void;
}

export type Instrument =
  | 'piano'
  | 'guitar'
  | 'guitar-mute'
  | 'guitar-acoustic'
  | 'bass'
  | 'lead'
  | 'marimba'
  | 'sax'
  | 'click'
  | 'click-accent'
  | 'kick'
  | 'snare'
  | 'hat'
  | 'hat-open'
  | 'tom-high'
  | 'tom-mid'
  | 'tom-floor'
  | 'crash'
  | 'ride';

/** 기타 소리 종류. 'guitar' 와 'guitar-mute' 는 지금 고른 종류의 샘플로 재생된다. */
export type GuitarTone = 'distortion' | 'overdrive' | 'clean' | 'acoustic' | 'nylon';
export type BassTone = 'finger' | 'pick' | 'acoustic';

/** FluidR3_GM 사운드폰트의 General MIDI 악기 이름 */
export const GUITAR_TONE_SAMPLE: Record<GuitarTone, string> = {
  distortion: 'distortion_guitar',
  overdrive: 'overdriven_guitar',
  clean: 'electric_guitar_clean',
  acoustic: 'acoustic_guitar_steel',
  nylon: 'acoustic_guitar_nylon',
};
export const BASS_TONE_SAMPLE: Record<BassTone, string> = {
  finger: 'electric_bass_finger',
  pick: 'electric_bass_pick',
  acoustic: 'acoustic_bass',
};

type SampledKey = string;

/** 가이드 멜로디에 쓰는 FluidR3_GM 플루트 샘플 */
const LEAD_SAMPLE = 'flute';

/** 드럼 악기 이름과 LinnDrum 샘플 파일 이름 */
const DRUM_SAMPLE: Partial<Record<Instrument, string>> = {
  kick: 'kick',
  snare: 'snare-m',
  hat: 'hhclosed',
  'hat-open': 'hhopen',
  'tom-high': 'tom-h',
  'tom-mid': 'tom-m',
  'tom-floor': 'tom-l',
  crash: 'crash',
  ride: 'ride',
};
const DRUM_BASE = 'https://smpldsnds.github.io/drum-machines/LM-2/';
export const DRUM_SAMPLE_SOURCE = { label: 'smpldsnds/drum-machines, LM-2 (퍼블릭 도메인)', url: 'https://smpldsnds.github.io/drum-machines/' };

export interface PlayOptions {
  /** 지금부터 몇 초 뒤에 시작할지 */
  at?: number;
  /** 음 길이(초) */
  duration?: number;
  velocity?: number;
  instrument?: Instrument;
}

export interface ScheduledEvent {
  /** 패턴 시작 기준 시각(초) */
  time: number;
  midis: number[];
  duration: number;
  instrument?: Instrument;
  velocity?: number;
  /** UI 콜백에 넘길 값 */
  index?: number;
}

export interface LoopHandle {
  stop(): void;
  /** 패턴의 0초가 오디오 시계로 몇 초인지 (따라 치기 채점에 쓴다) */
  start?: number;
}

interface Voice {
  stop(at?: number): void;
  midis: number[];
  endAt: number;
}

type Listener = () => void;

const AC: typeof AudioContext | undefined =
  typeof window !== 'undefined'
    ? window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    : undefined;

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private shaper: Float32Array | null = null;
  private voices = new Set<Voice>();
  private held = new Map<string, Voice>();
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private loops = new Set<{ stop(): void }>();
  private active = new Map<number, number>();
  private listeners = new Set<Listener>();
  private snapshot: ReadonlySet<number> = new Set();
  private piano: SampledPiano | null = null;
  private pianoBus: GainNode | null = null;
  private pianoState: PianoSampleState = 'idle';
  private pianoListeners = new Set<Listener>();
  private sampled = new Map<SampledKey, { state: PianoSampleState; inst: SampledPiano | null }>();
  private sampleBus: GainNode | null = null;
  private muteBus: BiquadFilterNode | null = null;
  private drumState: PianoSampleState = 'idle';
  private drumBuffers = new Map<string, AudioBuffer>();
  private guitarTone: GuitarTone = 'distortion';
  private bassTone: BassTone = 'finger';
  private volume = 0.8;
  private muted = false;

  get supported(): boolean {
    return Boolean(AC);
  }

  get running(): boolean {
    return this.ctx?.state === 'running';
  }

  /** 사용자 입력 이벤트 안에서 호출해야 모바일 브라우저에서 소리가 난다. */
  async unlock(): Promise<boolean> {
    if (!AC) return false;
    if (!this.ctx) {
      this.ctx = new AC({ latencyHint: 'interactive' });
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.2;
      this.master = this.ctx.createGain();
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
      this.applyVolume();
      this.loadPianoSamples();
      // iOS 에서 오디오 출력을 확실히 열기 위해 무음 버퍼를 한 번 재생한다.
      const buf = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.ctx.destination);
      src.start(0);
    }
    if (this.ctx.state !== 'running') {
      try {
        await this.ctx.resume();
      } catch {
        return false;
      }
    }
    return this.ctx.state === 'running';
  }

  /** 녹음 피아노 샘플을 한 번만 불러온다. 라이브러리도 필요할 때만 내려받는다. */
  private loadPianoSamples() {
    if (this.pianoState !== 'idle' || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    this.pianoBus = ctx.createGain();
    this.pianoBus.gain.value = 0.9;
    this.pianoBus.connect(this.master);
    this.setPianoState('loading');
    import('smplr')
      .then(async ({ SplendidGrandPiano, CacheStorage }) => {
        // 한 번 받은 샘플은 브라우저 Cache Storage에 두어 다음 방문 때 다시 내려받지 않는다. https에서만 된다.
        const storage = window.isSecureContext && 'caches' in window ? CacheStorage('music-lab-piano') : undefined;
        const p = SplendidGrandPiano(ctx, { destination: this.pianoBus!, decayTime: 0.6, ...(storage ? { storage } : {}) });
        await p.ready;
        this.piano = p as unknown as SampledPiano;
        this.setPianoState('ready');
      })
      .catch(() => this.setPianoState('failed'));
  }

  /** FluidR3_GM 악기 샘플을 필요할 때 한 번만 불러온다. */
  private loadSoundfont(name: SampledKey) {
    if (!this.ctx || !this.master || this.sampled.has(name)) return;
    const ctx = this.ctx;
    if (!this.sampleBus) {
      this.sampleBus = ctx.createGain();
      this.sampleBus.gain.value = 1;
      this.sampleBus.connect(this.master);
      // 팜 뮤트는 같은 샘플을 짧게 끊고 고음을 깎아 흉내 낸다.
      this.muteBus = ctx.createBiquadFilter();
      this.muteBus.type = 'lowpass';
      this.muteBus.frequency.value = 1100;
      this.muteBus.Q.value = 0.8;
      this.muteBus.connect(this.sampleBus);
    }
    const entry: { state: PianoSampleState; inst: SampledPiano | null } = { state: 'loading', inst: null };
    this.sampled.set(name, entry);
    this.emitPiano();
    import('smplr')
      .then(async ({ Soundfont, CacheStorage }) => {
        const storage = window.isSecureContext && 'caches' in window ? CacheStorage('music-lab-soundfont') : undefined;
        const make = (dest: AudioNode) =>
          Soundfont(ctx, { kit: 'FluidR3_GM', instrument: name, destination: dest, ...(storage ? { storage } : {}) });
        const main = make(this.sampleBus!);
        await main.ready;
        entry.inst = main as unknown as SampledPiano;
        if (name.includes('guitar')) {
          const muted = make(this.muteBus!);
          await muted.ready;
          this.sampled.set(name + ':mute', { state: 'ready', inst: muted as unknown as SampledPiano });
        }
        entry.state = 'ready';
        this.emitPiano();
      })
      .catch(() => {
        entry.state = 'failed';
        this.emitPiano();
      });
  }

  private emitPiano() {
    for (const l of this.pianoListeners) l();
  }

  setGuitarTone(t: GuitarTone) {
    this.guitarTone = t;
    if (this.ctx) this.loadSoundfont(GUITAR_TONE_SAMPLE[t]);
  }

  setBassTone(t: BassTone) {
    this.bassTone = t;
    if (this.ctx) this.loadSoundfont(BASS_TONE_SAMPLE[t]);
  }

  /** 기타나 베이스 샘플을 미리 불러온다. 소리를 켠 뒤에만 동작한다. */
  preload(kind: 'guitar' | 'bass') {
    if (!this.ctx) return;
    this.loadSoundfont(kind === 'guitar' ? GUITAR_TONE_SAMPLE[this.guitarTone] : BASS_TONE_SAMPLE[this.bassTone]);
  }

  /** 기타나 베이스의 지금 고른 샘플 상태 */
  getSampleState(kind: 'guitar' | 'bass'): PianoSampleState {
    const name = kind === 'guitar' ? GUITAR_TONE_SAMPLE[this.guitarTone] : BASS_TONE_SAMPLE[this.bassTone];
    return this.sampled.get(name)?.state ?? 'idle';
  }

  /**
   * 재생할 악기의 샘플이 준비될 때까지 기다린다. 오래 걸리면 기다리지 않고 합성음으로 재생한다.
   */
  async prepare(instruments: Iterable<Instrument>, timeoutMs = 8000): Promise<void> {
    if (!this.ctx) return;
    const names = new Set<string>();
    for (const i of instruments) {
      if (i === 'guitar' || i === 'guitar-mute') names.add(GUITAR_TONE_SAMPLE[this.guitarTone]);
      else if (i === 'guitar-acoustic') names.add(GUITAR_TONE_SAMPLE.acoustic);
      else if (i === 'bass') names.add(BASS_TONE_SAMPLE[this.bassTone]);
      else if (i === 'lead') names.add(LEAD_SAMPLE);
      else if (i === 'marimba') names.add('marimba');
      else if (i === 'sax') names.add('baritone_sax');
      else if (DRUM_SAMPLE[i]) this.loadDrums();
    }
    const drums = this.drumState === 'loading';
    if (!names.size && !drums) return;
    for (const n of names) this.loadSoundfont(n);
    const done = () => [...names].every((n) => this.sampled.get(n)?.state !== 'loading') && this.drumState !== 'loading';
    if (done()) return;
    await new Promise<void>((resolve) => {
      const timer = setTimeout(finish, timeoutMs);
      const off = this.subscribePiano(() => done() && finish());
      function finish() {
        clearTimeout(timer);
        off();
        resolve();
      }
    });
  }

  /** LinnDrum 샘플을 한 번만 받아 둔다 */
  private loadDrums() {
    if (this.drumState !== 'idle' || !this.ctx) return;
    const ctx = this.ctx;
    this.drumState = 'loading';
    const ogg = typeof Audio !== 'undefined' && new Audio().canPlayType('audio/ogg; codecs="vorbis"') !== '';
    const ext = ogg ? 'ogg' : 'm4a';
    const names = [...new Set(Object.values(DRUM_SAMPLE))] as string[];
    void Promise.all(
      names.map(async (n) => {
        const res = await fetch(`${DRUM_BASE}${n}.${ext}`);
        if (!res.ok) throw new Error(String(res.status));
        this.drumBuffers.set(n, await ctx.decodeAudioData(await res.arrayBuffer()));
      }),
    )
      .then(() => {
        this.drumState = 'ready';
      })
      .catch(() => {
        this.drumState = 'failed';
      })
      .finally(() => {
        for (const l of this.pianoListeners) l();
      });
  }

  private sampleFor(instrument: Instrument): SampledPiano | null {
    let name: string | null = null;
    if (instrument === 'guitar') name = GUITAR_TONE_SAMPLE[this.guitarTone];
    else if (instrument === 'guitar-mute') name = GUITAR_TONE_SAMPLE[this.guitarTone];
    else if (instrument === 'guitar-acoustic') name = GUITAR_TONE_SAMPLE.acoustic;
    else if (instrument === 'bass') name = BASS_TONE_SAMPLE[this.bassTone];
    else if (instrument === 'lead') name = LEAD_SAMPLE;
    else if (instrument === 'marimba') name = 'marimba';
    else if (instrument === 'sax') name = 'baritone_sax';
    if (!name) return null;
    const e = this.sampled.get(name);
    if (!e) {
      this.loadSoundfont(name);
      return null;
    }
    if (e.state !== 'ready') return null;
    if (instrument === 'guitar-mute') return this.sampled.get(name + ':mute')?.inst ?? e.inst;
    return e.inst;
  }

  private setPianoState(s: PianoSampleState) {
    this.pianoState = s;
    for (const l of this.pianoListeners) l();
  }

  getPianoState(): PianoSampleState {
    return this.pianoState;
  }

  subscribePiano(l: Listener): () => void {
    this.pianoListeners.add(l);
    return () => this.pianoListeners.delete(l);
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    this.applyVolume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.applyVolume();
  }

  private applyVolume() {
    if (!this.master || !this.ctx) return;
    const target = this.muted ? 0 : this.volume * this.volume * 0.9;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
  }

  get now(): number {
    return this.ctx?.currentTime ?? 0;
  }

  // ---- 재생 중인 음 구독 (useSyncExternalStore) ----
  subscribe = (fn: Listener) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  getActive = (): ReadonlySet<number> => this.snapshot;

  private emit() {
    this.snapshot = new Set([...this.active.entries()].filter(([, c]) => c > 0).map(([m]) => m));
    for (const l of this.listeners) l();
  }

  private markOn(midis: number[]) {
    for (const m of midis) this.active.set(m, (this.active.get(m) ?? 0) + 1);
    this.emit();
  }

  private markOff(midis: number[]) {
    for (const m of midis) {
      const c = (this.active.get(m) ?? 1) - 1;
      if (c <= 0) this.active.delete(m);
      else this.active.set(m, c);
    }
    this.emit();
  }

  private later(fn: () => void, ms: number) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, Math.max(0, ms));
    this.timers.add(id);
  }

  // ---- 음색 ----
  private getNoise(): AudioBuffer {
    const ctx = this.ctx!;
    if (!this.noise) {
      const len = ctx.sampleRate;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }

  private getShaper(): Float32Array {
    if (!this.shaper) {
      const n = 2048;
      const curve = new Float32Array(n);
      const k = 60;
      for (let i = 0; i < n; i++) {
        const x = (i * 2) / n - 1;
        curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
      }
      this.shaper = curve;
    }
    return this.shaper;
  }

  private createVoice(
    midis: number[],
    start: number,
    instrument: Instrument,
    velocity: number,
    duration?: number,
    track = true,
  ): Voice {
    const ctx = this.ctx!;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.master!);
    const nodes: AudioScheduledSourceNode[] = [];
    const end = duration !== undefined ? start + duration : Infinity;
    let release = 0.25;

    if (instrument === 'piano' && this.piano && midis.length) {
      // 녹음 샘플. 화음 때문에 낮춘 velocity를 그대로 쓰면 음색이 너무 여려지므로 범위를 좁혀 옮긴다.
      const vel = Math.round(40 + Math.min(1, Math.max(0, velocity)) * 80);
      const handles = midis.map((m) => this.piano!.start({ note: m, velocity: vel, time: start, duration: duration ?? null }));
      return this.finishVoice(out, nodes, track ? midis : [], start, end, 0.3, midis, (t) => {
        for (const h of handles) h.stop(t);
      });
    }

    const drumName = DRUM_SAMPLE[instrument];
    if (drumName) {
      const buf = this.drumBuffers.get(drumName);
      if (!buf) this.loadDrums();
      else {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(out);
        out.gain.setValueAtTime(Math.min(1.2, 0.25 + velocity * 0.85), start);
        src.start(start);
        nodes.push(src);
        return this.finishVoice(out, nodes, [], start, start + buf.duration, 0.02);
      }
    }

    const sample = midis.length ? this.sampleFor(instrument) : null;
    if (sample) {
      const mute = instrument === 'guitar-mute';
      const dur = mute ? Math.min(duration ?? 0.15, 0.15) : duration ?? null;
      const vel = Math.round(50 + Math.min(1, Math.max(0, velocity)) * 70);
      // 코드는 아래 줄부터 아주 조금씩 늦게 쳐서 실제 스트로크처럼 들리게 한다.
      const handles = midis.map((m, i) =>
        sample.start({ note: m, velocity: vel, time: start + (instrument === 'bass' ? 0 : i * 0.008), duration: dur }),
      );
      const stopAt = dur === null ? end : start + dur;
      return this.finishVoice(out, nodes, track ? midis : [], start, stopAt, 0.1, midis, (t) => {
        for (const h of handles) h.stop(t);
      });
    }

    // 플루트 샘플을 받지 못하면 합성음으로 재생한다.
    if (instrument === 'piano' || instrument === 'lead' || instrument === 'marimba' || instrument === 'sax') {
      const n = midis.length;
      const level = (0.32 * velocity) / Math.sqrt(Math.max(1, n));
      for (const m of midis) {
        const f = midiToFreq(m);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = 0.7;
        filter.frequency.setValueAtTime(Math.min(9000, f * 9), start);
        filter.frequency.setTargetAtTime(Math.min(4000, f * 3), start + 0.01, 0.35);
        filter.connect(out);
        const partials: [OscillatorType, number, number][] = [
          ['triangle', 1, 1],
          ['sine', 2, 0.35],
          ['sawtooth', 1, 0.08],
        ];
        for (const [type, mult, g] of partials) {
          const o = ctx.createOscillator();
          o.type = type;
          o.frequency.value = f * mult;
          const og = ctx.createGain();
          og.gain.value = g;
          o.connect(og);
          og.connect(filter);
          o.start(start);
          nodes.push(o);
        }
      }
      const decay = midis.length ? Math.max(0.35, 1.4 - (midis[0] - 48) * 0.015) : 1;
      out.gain.setValueAtTime(0, start);
      out.gain.linearRampToValueAtTime(level, start + 0.006);
      out.gain.setTargetAtTime(level * 0.22, start + 0.006, decay);
      release = 0.12;
    } else if (instrument === 'guitar-acoustic') {
      // 통기타 샘플을 아직 받지 못했을 때만 쓰는 대체음. 일렉기타처럼 찌그러뜨리지 않고 줄을 퉁기듯 빨리 줄어드는 소리로 낸다.
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(5000, start);
      lp.frequency.setTargetAtTime(1800, start + 0.005, 0.25);
      lp.connect(out);
      midis.forEach((m, i) => {
        for (const [type, g] of [['triangle', 1], ['sine', 0.4]] as [OscillatorType, number][]) {
          const o = ctx.createOscillator();
          o.type = type;
          o.frequency.value = midiToFreq(m) * (g < 1 ? 2 : 1);
          const og = ctx.createGain();
          og.gain.value = g;
          o.connect(og);
          og.connect(lp);
          o.start(start + i * 0.008);
          nodes.push(o);
        }
      });
      const level = (0.3 * velocity) / Math.sqrt(Math.max(1, midis.length));
      out.gain.setValueAtTime(0, start);
      out.gain.linearRampToValueAtTime(level, start + 0.004);
      out.gain.setTargetAtTime(level * 0.15, start + 0.01, 0.5);
      release = 0.08;
    } else if (instrument === 'guitar' || instrument === 'guitar-mute') {
      const muted = instrument === 'guitar-mute';
      const pre = ctx.createGain();
      pre.gain.value = 0.9 / Math.sqrt(Math.max(1, midis.length));
      const shaper = ctx.createWaveShaper();
      shaper.curve = this.getShaper() as Float32Array<ArrayBuffer>;
      shaper.oversample = '2x';
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 90;
      const cab = ctx.createBiquadFilter();
      cab.type = 'lowpass';
      cab.frequency.value = muted ? 900 : 3200;
      cab.Q.value = 0.9;
      const mid = ctx.createBiquadFilter();
      mid.type = 'peaking';
      mid.frequency.value = 700;
      mid.gain.value = -4;
      pre.connect(shaper);
      shaper.connect(hp);
      hp.connect(mid);
      mid.connect(cab);
      cab.connect(out);
      for (const m of midis) {
        for (const detune of [-7, 7]) {
          const o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = midiToFreq(m);
          o.detune.value = detune;
          o.connect(pre);
          o.start(start);
          nodes.push(o);
        }
      }
      const level = 0.16 * velocity;
      out.gain.setValueAtTime(0, start);
      out.gain.linearRampToValueAtTime(level, start + 0.004);
      if (muted) out.gain.setTargetAtTime(0.0001, start + 0.01, 0.07);
      else out.gain.setTargetAtTime(level * 0.7, start + 0.01, 0.6);
      release = muted ? 0.03 : 0.06;
    } else if (instrument === 'bass') {
      // 일렉트릭 베이스 근사: 삼각파 + 사인파를 낮은 대역만 통과시킨다
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, start);
      lp.frequency.setTargetAtTime(500, start + 0.01, 0.12);
      lp.Q.value = 1.2;
      lp.connect(out);
      for (const m of midis) {
        for (const [type, mult, g] of [['triangle', 1, 1], ['sine', 1, 0.6], ['sawtooth', 2, 0.08]] as [OscillatorType, number, number][]) {
          const o = ctx.createOscillator();
          o.type = type;
          o.frequency.value = midiToFreq(m) * mult;
          const og = ctx.createGain();
          og.gain.value = g;
          o.connect(og);
          og.connect(lp);
          o.start(start);
          nodes.push(o);
        }
      }
      const level = 0.3 * velocity;
      out.gain.setValueAtTime(0, start);
      out.gain.linearRampToValueAtTime(level, start + 0.006);
      out.gain.setTargetAtTime(level * 0.55, start + 0.01, 0.35);
      release = 0.05;
    } else if (instrument === 'click' || instrument === 'click-accent') {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = instrument === 'click-accent' ? 1760 : 1175;
      o.connect(out);
      o.start(start);
      nodes.push(o);
      const level = 0.4 * velocity;
      out.gain.setValueAtTime(level, start);
      out.gain.exponentialRampToValueAtTime(0.0001, start + 0.045);
      return this.finishVoice(out, nodes, [], start, start + 0.06, 0.01);
    } else if (instrument === 'kick') {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(140, start);
      o.frequency.exponentialRampToValueAtTime(42, start + 0.12);
      o.connect(out);
      o.start(start);
      nodes.push(o);
      out.gain.setValueAtTime(0.9 * velocity, start);
      out.gain.exponentialRampToValueAtTime(0.0001, start + 0.32);
      return this.finishVoice(out, nodes, [], start, start + 0.35, 0.01);
    } else if (instrument === 'tom-high' || instrument === 'tom-mid' || instrument === 'tom-floor') {
      // 탐: 킥처럼 음높이가 조금 떨어지는 북소리. 클수록 낮고 길게 울린다
      const f0 = instrument === 'tom-high' ? 260 : instrument === 'tom-mid' ? 190 : 120;
      const len = instrument === 'tom-floor' ? 0.7 : 0.5;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(f0 * 1.5, start);
      o.frequency.exponentialRampToValueAtTime(f0, start + 0.05);
      o.frequency.exponentialRampToValueAtTime(f0 * 0.8, start + len);
      o.connect(out);
      o.start(start);
      nodes.push(o);
      out.gain.setValueAtTime(0.75 * velocity, start);
      out.gain.exponentialRampToValueAtTime(0.0001, start + len);
      return this.finishVoice(out, nodes, [], start, start + len + 0.02, 0.01);
    } else if (instrument === 'crash' || instrument === 'ride' || instrument === 'hat-open') {
      // 심벌: 걸러 낸 잡음을 길게 울린다. 라이드는 맑은 울림을 조금 더한다
      const src = ctx.createBufferSource();
      src.buffer = this.getNoise();
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = instrument === 'crash' ? 3000 : instrument === 'ride' ? 6000 : 6500;
      src.connect(f);
      f.connect(out);
      src.start(start);
      nodes.push(src);
      const len = instrument === 'crash' ? 2 : instrument === 'ride' ? 1.2 : 0.45;
      const level = (instrument === 'crash' ? 0.3 : instrument === 'ride' ? 0.1 : 0.16) * velocity;
      out.gain.setValueAtTime(level, start);
      out.gain.exponentialRampToValueAtTime(0.0001, start + len);
      if (instrument === 'ride') {
        for (const [freq, g] of [
          [620, 0.08],
          [1480, 0.05],
        ] as const) {
          const o = ctx.createOscillator();
          o.type = 'sine';
          o.frequency.value = freq;
          const og = ctx.createGain();
          og.gain.setValueAtTime(g * velocity, start);
          og.gain.exponentialRampToValueAtTime(0.0001, start + len);
          o.connect(og);
          og.connect(out);
          o.start(start);
          nodes.push(o);
        }
        out.gain.setValueAtTime(1, start);
        out.gain.exponentialRampToValueAtTime(0.0001, start + len);
        f.disconnect();
        const ng = ctx.createGain();
        ng.gain.value = level;
        f.connect(ng);
        ng.connect(out);
      }
      return this.finishVoice(out, nodes, [], start, start + len + 0.02, 0.01);
    } else if (instrument === 'snare' || instrument === 'hat') {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoise();
      const f = ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = instrument === 'hat' ? 7000 : 1200;
      src.connect(f);
      f.connect(out);
      src.start(start);
      nodes.push(src);
      const len = instrument === 'hat' ? 0.045 : 0.16;
      const level = (instrument === 'hat' ? 0.18 : 0.45) * velocity;
      out.gain.setValueAtTime(level, start);
      out.gain.exponentialRampToValueAtTime(0.0001, start + len);
      if (instrument === 'snare') {
        const body = ctx.createOscillator();
        body.type = 'triangle';
        body.frequency.value = 190;
        const bg = ctx.createGain();
        bg.gain.setValueAtTime(0.5 * velocity, start);
        bg.gain.exponentialRampToValueAtTime(0.0001, start + 0.08);
        body.connect(bg);
        bg.connect(this.master!);
        body.start(start);
        body.stop(start + 0.1);
      }
      return this.finishVoice(out, nodes, [], start, start + len + 0.02, 0.01);
    }

    return this.finishVoice(out, nodes, track ? midis : [], start, end, release, midis);
  }

  private finishVoice(
    out: GainNode,
    nodes: AudioScheduledSourceNode[],
    tracked: number[],
    start: number,
    end: number,
    release: number,
    midis: number[] = tracked,
    onStop?: (t: number) => void,
  ): Voice {
    const ctx = this.ctx!;
    let stopped = false;
    let marked = false;
    let unmarked = false;
    let onTimer: ReturnType<typeof setTimeout> | undefined;
    let offTimer: ReturnType<typeof setTimeout> | undefined;
    const unmark = () => {
      if (marked && !unmarked) {
        unmarked = true;
        this.markOff(tracked);
      }
    };
    const voice: Voice = {
      midis,
      endAt: end,
      stop: (at?: number) => {
        if (stopped) return;
        stopped = true;
        clearTimeout(onTimer);
        clearTimeout(offTimer);
        unmark();
        const t = Math.max(at ?? ctx.currentTime, ctx.currentTime);
        onStop?.(t);
        try {
          out.gain.cancelScheduledValues(t);
          out.gain.setValueAtTime(out.gain.value, t);
          out.gain.setTargetAtTime(0, t, release / 3);
          for (const n of nodes) n.stop(t + release * 2 + 0.05);
        } catch {
          /* 이미 정지된 노드 */
        }
        this.voices.delete(voice);
        setTimeout(() => out.disconnect(), (t - ctx.currentTime + release * 2 + 0.2) * 1000);
      },
    };
    if (Number.isFinite(end)) {
      try {
        out.gain.setTargetAtTime(0, end, release / 3);
        for (const n of nodes) n.stop(end + release * 2 + 0.05);
      } catch {
        /* noop */
      }
      this.later(() => {
        this.voices.delete(voice);
      }, (end - ctx.currentTime + release * 2 + 0.1) * 1000);
    }
    this.voices.add(voice);
    if (tracked.length) {
      onTimer = setTimeout(() => {
        if (stopped) return;
        marked = true;
        this.markOn(tracked);
      }, Math.max(0, (start - ctx.currentTime) * 1000));
      if (Number.isFinite(end)) offTimer = setTimeout(unmark, Math.max(0, (end - ctx.currentTime) * 1000));
    }
    return voice;
  }

  // ---- 공개 API ----

  /** 건반을 누르고 있는 동안 소리를 유지한다. key 로 noteOff 와 짝을 맞춘다. */
  noteOn(key: string, midi: number, instrument: Instrument = 'piano', velocity = 0.85) {
    if (!this.ctx || this.ctx.state !== 'running') {
      void this.unlock().then((ok) => ok && this.noteOn(key, midi, instrument, velocity));
      return;
    }
    this.noteOff(key);
    const v = this.createVoice([midi], this.ctx.currentTime, instrument, velocity, undefined, false);
    this.held.set(key, v);
    this.markOn([midi]);
  }

  noteOff(key: string) {
    const v = this.held.get(key);
    if (!v) return;
    this.held.delete(key);
    v.stop();
    this.markOff(v.midis);
  }

  /** 여러 음을 동시에 재생 */
  play(midis: number[], opts: PlayOptions = {}): LoopHandle {
    if (!this.ctx || this.ctx.state !== 'running') return { stop() {} };
    const start = this.ctx.currentTime + 0.02 + (opts.at ?? 0);
    const instrument = opts.instrument ?? 'piano';
    const dur = opts.duration ?? 1.2;
    const voices: Voice[] = [];
    if (instrument === 'piano') {
      for (const m of midis) voices.push(this.createVoice([m], start, instrument, (opts.velocity ?? 0.85) / Math.sqrt(midis.length) * 1.2, dur));
    } else voices.push(this.createVoice(midis, start, instrument, opts.velocity ?? 0.85, dur));
    return { stop: () => voices.forEach((v) => v.stop()) };
  }

  /** 이벤트 목록을 한 번 재생한다. onEvent 는 각 이벤트가 실제로 소리 날 때 호출된다. */
  sequence(events: ScheduledEvent[], onEvent?: (e: ScheduledEvent) => void, onEnd?: () => void): LoopHandle {
    if (!this.ctx || this.ctx.state !== 'running') return { stop() {} };
    const base = this.ctx.currentTime + 0.05;
    const handle = this.runPattern(events, Infinity, base, false, onEvent, onEnd);
    return handle;
  }

  /** 길이 lengthSec 의 패턴을 반복 재생한다 (미리 보기 스케줄러). */
  loop(events: ScheduledEvent[], lengthSec: number, onEvent?: (e: ScheduledEvent) => void): LoopHandle {
    if (!this.ctx || this.ctx.state !== 'running') return { stop() {} };
    return this.runPattern(events, lengthSec, this.ctx.currentTime + 0.08, true, onEvent);
  }

  private runPattern(
    events: ScheduledEvent[],
    lengthSec: number,
    base: number,
    repeat: boolean,
    onEvent?: (e: ScheduledEvent) => void,
    onEnd?: () => void,
  ): LoopHandle {
    const ctx = this.ctx!;
    const sorted = [...events].sort((a, b) => a.time - b.time);
    const total = repeat ? lengthSec : Math.max(0, ...sorted.map((e) => e.time + e.duration));
    let cycleStart = base;
    let idx = 0;
    let stopped = false;
    const own: Voice[] = [];
    const LOOKAHEAD = 0.15;

    const tick = () => {
      if (stopped) return;
      const horizon = ctx.currentTime + LOOKAHEAD;
      while (true) {
        if (idx >= sorted.length) {
          if (!repeat) break;
          idx = 0;
          cycleStart += lengthSec;
          if (sorted.length === 0) break;
        }
        const ev = sorted[idx];
        const t = cycleStart + ev.time;
        if (t > horizon) break;
        if (t >= ctx.currentTime - 0.01) {
          const inst = ev.instrument ?? 'piano';
          if (ev.midis.length) {
            if (inst === 'piano') {
              for (const m of ev.midis)
                own.push(this.createVoice([m], t, inst, (ev.velocity ?? 0.8) / Math.sqrt(ev.midis.length) * 1.2, ev.duration));
            } else own.push(this.createVoice(ev.midis, t, inst, ev.velocity ?? 0.8, ev.duration));
          } else if (ev.instrument) own.push(this.createVoice([], t, inst, ev.velocity ?? 0.8, ev.duration));
          if (onEvent) this.later(() => !stopped && onEvent(ev), (t - ctx.currentTime) * 1000);
        }
        idx += 1;
      }
      while (own.length > 64) own.shift();
    };

    tick();
    const interval = setInterval(tick, 25);
    let endTimer: ReturnType<typeof setTimeout> | null = null;
    const handle = {
      start: base,
      stop: () => {
        if (stopped) return;
        stopped = true;
        clearInterval(interval);
        if (endTimer) clearTimeout(endTimer);
        for (const v of own) v.stop();
        this.loops.delete(handle);
        this.resetActive();
      },
    };
    if (!repeat) {
      endTimer = setTimeout(() => {
        clearInterval(interval);
        this.loops.delete(handle);
        stopped = true;
        onEnd?.();
      }, (base - ctx.currentTime + total + 0.05) * 1000);
    }
    this.loops.add(handle);
    return handle;
  }

  private resetActive() {
    // 보류 중인 표시 타이머는 그대로 두되, 손으로 누르고 있는 음 외의 표시를 정리한다.
    const heldMidis = new Set([...this.held.values()].flatMap((v) => v.midis));
    for (const m of [...this.active.keys()]) if (!heldMidis.has(m)) this.active.delete(m);
    this.emit();
  }

  /** 모든 소리와 예약된 재생을 멈춘다. */
  stopAll() {
    for (const l of [...this.loops]) l.stop();
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    for (const v of [...this.voices]) v.stop();
    for (const k of [...this.held.keys()]) this.noteOff(k);
    this.piano?.stop();
    for (const e of this.sampled.values()) e.inst?.stop();
    this.active.clear();
    this.emit();
  }
}

export const audio = new AudioEngine();
