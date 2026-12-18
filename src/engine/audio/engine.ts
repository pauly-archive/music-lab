/**
 * 오디오 엔진 (Web Audio API, 외부 음원 없음)
 *
 * - 피아노 외의 소리는 브라우저에서 직접 합성한다.
 * - 브라우저 자동재생 정책 때문에 사용자의 첫 클릭/터치/키 입력 이후에 AudioContext 를 시작한다.
 * - 페이지 이동, 탭 숨김 시 stopAll() 로 남은 소리와 예약된 재생을 모두 정리한다.
 * - 재생 중인 음(MIDI)을 구독할 수 있어 건반/지판에 현재 소리 나는 음을 표시한다.
 *
 * 피아노는 퍼블릭 도메인 그랜드 피아노 녹음 샘플을 쓴다. 샘플은 smplr 라이브러리가 불러오며,
 * 불러오는 동안이나 불러오지 못하면 합성 피아노로 대신 재생한다.
 * 기타, 베이스, 드럼, 클릭은 학습용 합성음이며 실제 악기 녹음과 다르다.
 */
import type { NoteHandle } from 'smplr';

export type PianoSampleState = 'idle' | 'loading' | 'ready' | 'failed';

interface SampledPiano {
  start(event: { note: number; velocity: number; time: number; duration: number | null }): NoteHandle;
  stop(): void;
}

export type Instrument = 'piano' | 'guitar' | 'guitar-mute' | 'bass' | 'click' | 'click-accent' | 'kick' | 'snare' | 'hat';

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

    if (instrument === 'piano') {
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
  play(midis: number[], opts: PlayOptions = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const start = this.ctx.currentTime + 0.02 + (opts.at ?? 0);
    const instrument = opts.instrument ?? 'piano';
    const dur = opts.duration ?? 1.2;
    if (instrument === 'piano') {
      for (const m of midis) this.createVoice([m], start, instrument, (opts.velocity ?? 0.85) / Math.sqrt(midis.length) * 1.2, dur);
    } else this.createVoice(midis, start, instrument, opts.velocity ?? 0.85, dur);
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
          } else own.push(this.createVoice([], t, inst, ev.velocity ?? 0.8, ev.duration));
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
    this.active.clear();
    this.emit();
  }
}

export const audio = new AudioEngine();
