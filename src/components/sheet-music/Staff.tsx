/**
 * 오선 악보 (VexFlow, 필요할 때만 불러옴)
 * - mode 'chord': 모든 음을 하나의 화음으로 (높은음자리표/낮은음자리표 자동 분리)
 * - mode 'sequence': 음을 차례로 나열 (음계, 선율)
 * - colors: 음마다 역할 색 (CSS 변수 이름도 가능)
 */
import { useEffect, useRef, useState } from 'react';
import { Note } from 'tonal';

type VF = typeof import('vexflow/bravura');
let vfPromise: Promise<VF> | null = null;

function loadVexFlow(): Promise<VF> {
  if (!vfPromise) {
    vfPromise = import('vexflow/bravura').then(async (m) => {
      try {
        await document.fonts?.load('30px Bravura');
      } catch {
        /* 글꼴 로딩 실패 시에도 그리기는 시도 */
      }
      return m;
    });
  }
  return vfPromise;
}

export interface StaffProps {
  notes: string[];
  mode?: 'chord' | 'sequence';
  colors?: (string | undefined)[];
  clef?: 'auto' | 'treble' | 'bass' | 'grand';
  /** VexFlow 조표 표기: 'C', 'G', 'Bb', 'F#', 'Am' 등 */
  keySig?: string;
  /** 시퀀스 모드에서 강조할 음 index */
  activeIndex?: number | null;
  height?: number;
  label?: string;
}

const SHARP_ORDER = ['f', 'c', 'g', 'd', 'a', 'e', 'b'];
const FLAT_ORDER = ['b', 'e', 'a', 'd', 'g', 'c', 'f'];

function keySigAccidentals(keySig: string | undefined): Record<string, string> {
  if (!keySig) return {};
  const major = keySig.endsWith('m') ? Note.transpose(keySig.slice(0, -1), '3m') : keySig;
  const sharps: Record<string, number> = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7 };
  const flats: Record<string, number> = { F: 1, Bb: 2, Eb: 3, Ab: 4, Db: 5, Gb: 6, Cb: 7 };
  const out: Record<string, string> = {};
  const pc = Note.pitchClass(major);
  if (pc in sharps) SHARP_ORDER.slice(0, sharps[pc]).forEach((l) => (out[l] = '#'));
  else if (pc in flats) FLAT_ORDER.slice(0, flats[pc]).forEach((l) => (out[l] = 'b'));
  return out;
}

function resolveColor(c: string | undefined, el: HTMLElement): string | undefined {
  if (!c) return undefined;
  if (c.startsWith('--')) return getComputedStyle(el).getPropertyValue(c).trim() || undefined;
  return c;
}

export function Staff({ notes, mode = 'chord', colors, clef = 'auto', keySig, activeIndex, height, label }: StaffProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || width === 0) return;
    let cancelled = false;
    loadVexFlow()
      .then((VF) => {
        if (cancelled || !ref.current) return;
        draw(VF, el);
      })
      .catch(() => setError(true));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notes.join(','), mode, (colors ?? []).join(','), clef, keySig, width, activeIndex]);

  function draw(VF: VF, el: HTMLDivElement) {
    const { Renderer, Stave, StaveNote, Voice, Formatter, Accidental, StaveConnector } = VF;
    el.innerHTML = '';
    const parsed = notes
      .map((n, i) => ({ n: Note.get(n), i }))
      .filter((x) => !x.n.empty && x.n.oct !== undefined);
    if (parsed.length === 0) return;
    const midis = parsed.map((p) => p.n.midi ?? 60);
    const min = Math.min(...midis);
    const max = Math.max(...midis);
    let layout: 'treble' | 'bass' | 'grand' = 'treble';
    if (clef === 'auto') {
      if (mode === 'sequence') {
        const sorted = [...midis].sort((a, b) => a - b);
        layout = sorted[Math.floor(sorted.length / 2)] >= 57 ? 'treble' : 'bass';
      } else if (min >= 55) layout = 'treble';
      else if (max <= 64) layout = 'bass';
      else layout = 'grand';
    } else layout = clef;

    const ksAcc = keySigAccidentals(keySig);
    const w = mode === 'chord' ? Math.min(Math.max(200, width), keySig ? 380 : 320) : Math.min(Math.max(200, width), 760);
    const staveGap = 80;
    const h = height ?? (layout === 'grand' ? 230 : 130);
    const renderer = new Renderer(el, Renderer.Backends.SVG);
    renderer.resize(w, h);
    const ctx = renderer.getContext();
    const fg = getComputedStyle(el).color || '#000';

    const top = layout === 'grand' ? 10 : 15;
    const mkStave = (y: number, c: 'treble' | 'bass') => {
      const s = new Stave(10, y, w - 20);
      s.addClef(c);
      if (keySig) s.addKeySignature(keySig);
      s.setContext(ctx).draw();
      return s;
    };

    const toKey = (n: ReturnType<typeof Note.get>) => `${n.letter.toLowerCase()}${n.acc}/${n.oct}`;
    const accFor = (n: ReturnType<typeof Note.get>) => {
      const sig = ksAcc[n.letter.toLowerCase()] ?? '';
      if (n.acc === sig) return null;
      if (n.acc === '') return 'n';
      return n.acc;
    };

    const makeNote = (group: typeof parsed, c: 'treble' | 'bass', duration: string) => {
      const sorted = [...group].sort((a, b) => (a.n.midi ?? 0) - (b.n.midi ?? 0));
      const sn = new StaveNote({ keys: sorted.map((g) => toKey(g.n)), duration, clef: c });
      sorted.forEach((g, k) => {
        const a = accFor(g.n);
        if (a) sn.addModifier(new Accidental(a), k);
        const col = resolveColor(colors?.[g.i], el);
        const isActive = activeIndex !== undefined && activeIndex !== null && g.i === activeIndex;
        const color = isActive ? resolveColor('--accent', el) : col;
        if (color) sn.setKeyStyle(k, { fillStyle: color, strokeStyle: color });
      });
      return sn;
    };

    if (mode === 'chord') {
      if (layout === 'grand') {
        const t = mkStave(top, 'treble');
        const b = mkStave(top + staveGap + 20, 'bass');
        new StaveConnector(t, b).setType('brace').setContext(ctx).draw();
        new StaveConnector(t, b).setType('singleLeft').setContext(ctx).draw();
        const tn = parsed.filter((p) => (p.n.midi ?? 0) >= 60);
        const bn = parsed.filter((p) => (p.n.midi ?? 0) < 60);
        const draws: [InstanceType<typeof Stave>, typeof parsed, 'treble' | 'bass'][] = [
          [t, tn, 'treble'],
          [b, bn, 'bass'],
        ];
        const voices: InstanceType<typeof Voice>[] = [];
        const staves: InstanceType<typeof Stave>[] = [];
        for (const [stave, group, c] of draws) {
          const v = new Voice({ numBeats: 4, beatValue: 4 }).setMode(Voice.Mode.SOFT);
          v.addTickables(group.length ? [makeNote(group, c, 'w')] : [new StaveNote({ keys: [c === 'treble' ? 'b/4' : 'd/3'], duration: 'wr', clef: c })]);
          voices.push(v);
          staves.push(stave);
        }
        const fmtr = new Formatter();
        voices.forEach((v) => fmtr.joinVoices([v]));
        fmtr.format(voices, Math.max(60, w - 160));
        voices.forEach((v, i) => v.draw(ctx, staves[i]));
      } else {
        const s = mkStave(top, layout);
        const v = new Voice({ numBeats: 4, beatValue: 4 }).setMode(Voice.Mode.SOFT);
        v.addTickables([makeNote(parsed, layout, 'w')]);
        new Formatter().joinVoices([v]).format([v], Math.max(60, w - 160));
        v.draw(ctx, s);
      }
    } else {
      const c = layout === 'grand' ? 'treble' : layout;
      const s = mkStave(top, c);
      const tickables = parsed.map((p) => makeNote([p], c, 'q'));
      const v = new Voice({ numBeats: tickables.length, beatValue: 4 }).setMode(Voice.Mode.SOFT);
      v.addTickables(tickables);
      new Formatter().joinVoices([v]).format([v], Math.max(100, w - 120 - (keySig ? 60 : 0)));
      v.draw(ctx, s);
    }

    const svg = el.querySelector('svg');
    if (svg) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', label ?? `악보: ${notes.join(', ')}`);
      svg.querySelectorAll('[fill], [stroke]').forEach((node) => {
        for (const attr of ['fill', 'stroke']) {
          const v = node.getAttribute(attr);
          if (v && /^(black|#000|#000000)$/i.test(v)) node.setAttribute(attr, fg);
        }
      });
      svg.querySelectorAll('text').forEach((t) => {
        if (!t.getAttribute('fill')) t.setAttribute('fill', fg);
      });
      svg.style.color = fg;
    }
  }

  return (
    <div>
      <div ref={ref} className="w-full overflow-hidden text-[var(--fg)]" style={{ minHeight: 60 }} />
      {error ? <p className="faint text-xs">악보를 불러오지 못했습니다.</p> : null}
    </div>
  );
}
