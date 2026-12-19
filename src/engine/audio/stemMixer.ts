import type { StemId } from '@/content/songs/bandRecordings';

export function toggleStem(selection: StemId[], part: StemId): StemId[] {
  return selection.includes(part) ? selection.filter((id) => id !== part) : [...selection, part];
}

export function accompanimentParts(parts: StemId[]): StemId[] {
  return parts.filter((id) => id !== 'vocals');
}

export function clampStemTime(time: number, duration: number): number {
  return Number.isFinite(time) ? Math.max(0, Math.min(time, duration)) : 0;
}

/** 같은 시간축의 실제 악기별 녹음을 하나의 오디오 시계에서 함께 재생한다. */
export class StemMixer {
  private context: AudioContext;
  private master: GainNode;
  private limiter: DynamicsCompressorNode;
  private buffers = new Map<StemId, AudioBuffer>();
  private sources: AudioBufferSourceNode[] = [];
  private gains = new Map<StemId, GainNode>();
  private abort = new AbortController();
  private offset = 0;
  private startedAt = 0;
  private running = false;

  constructor(private base: string, private parts: StemId[], readonly duration: number) {
    this.context = new AudioContext({ sampleRate: 32000 });
    this.master = this.context.createGain();
    this.master.gain.value = 0.85;
    this.limiter = this.context.createDynamicsCompressor();
    this.limiter.threshold.value = -6;
    this.limiter.ratio.value = 8;
    this.master.connect(this.limiter).connect(this.context.destination);
  }

  async ready(onProgress: (count: number) => void): Promise<void> {
    await this.context.resume();
    onProgress(this.buffers.size);
    // 디코딩을 순차 실행해 휴대폰에서 순간적으로 메모리를 많이 쓰지 않도록 한다.
    for (const part of this.parts) {
      if (this.buffers.has(part)) continue;
      const response = await fetch(`${this.base}/${part}.mp3`, { signal: this.abort.signal });
      if (!response.ok) throw new Error(`Stem load failed: ${part}`);
      const buffer = await this.context.decodeAudioData(await response.arrayBuffer());
      if (this.abort.signal.aborted) return;
      this.buffers.set(part, buffer);
      onProgress(this.buffers.size);
    }
  }

  get position(): number {
    return clampStemTime(this.running ? this.offset + Math.max(0, this.context.currentTime - this.startedAt) : this.offset, this.duration);
  }

  start(time: number, selection: StemId[]) {
    if (this.buffers.size !== this.parts.length) throw new Error('Stems are not ready');
    this.stopSources();
    this.offset = clampStemTime(time, this.duration);
    if (this.offset >= this.duration) this.offset = 0;
    this.startedAt = this.context.currentTime + 0.05;
    for (const part of this.parts) {
      const buffer = this.buffers.get(part);
      if (!buffer || this.offset >= buffer.duration) continue;
      const source = this.context.createBufferSource();
      const gain = this.context.createGain();
      source.buffer = buffer;
      gain.gain.value = selection.includes(part) ? 1 : 0;
      source.connect(gain).connect(this.master);
      this.sources.push(source);
      this.gains.set(part, gain);
      source.start(this.startedAt, this.offset);
    }
    this.running = true;
  }

  select(selection: StemId[]) {
    for (const [part, node] of this.gains) {
      node.gain.setTargetAtTime(selection.includes(part) ? 1 : 0, this.context.currentTime, 0.012);
    }
  }

  pause(): number {
    const position = this.position;
    this.stopSources();
    this.offset = position;
    return position;
  }

  stop() {
    this.stopSources();
    this.offset = 0;
  }

  private stopSources() {
    this.running = false;
    for (const source of this.sources) {
      try { source.stop(); } catch { /* 이미 끝난 음원은 무시한다. */ }
      source.disconnect();
    }
    for (const gain of this.gains.values()) gain.disconnect();
    this.sources = [];
    this.gains.clear();
  }

  dispose() {
    this.abort.abort();
    this.stop();
    this.buffers.clear();
    this.master.disconnect();
    this.limiter.disconnect();
    void this.context.close().catch(() => undefined);
  }
}
