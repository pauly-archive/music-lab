/**
 * 리듬 악보 한 마디 (VexFlow). 음높이 없이 가운데 줄에 음표와 쉼표만 그린다.
 * 박마다 8분음표 이하 음표를 빔으로 묶고, 셋잇단음표에는 3을 붙인다.
 */
import { useEffect, useRef, useState } from 'react';
import { METERS, type RNote, type TimeSig } from '@/engine/theory/rhythm';

type VF = typeof import('vexflow/bravura');
let vfPromise: Promise<VF> | null = null;
const loadVexFlow = () => (vfPromise ??= import('vexflow/bravura'));

const DUR: Record<number, [string, number]> = {
  3: ['16', 0],
  4: ['8', 0],
  6: ['8', 0],
  9: ['8', 1],
  12: ['q', 0],
  18: ['q', 1],
  24: ['h', 0],
  36: ['h', 1],
  48: ['w', 0],
};

export function RhythmStaff({ bar, sig, active, height = 110, label }: { bar: RNote[]; sig: TimeSig; active?: number | null; height?: number; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [error, setError] = useState(false);
  const key = bar.map((n) => `${n.start}:${n.dur}:${n.rest ? 1 : 0}:${n.triplet ? 1 : 0}`).join(',');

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
        const { Renderer, Stave, StaveNote, Voice, Formatter, Beam, Tuplet, Dot } = VF;
        el.innerHTML = '';
        const w = Math.min(Math.max(220, width), 520);
        const renderer = new Renderer(el, Renderer.Backends.SVG);
        renderer.resize(w, height);
        const ctx = renderer.getContext();
        const fg = getComputedStyle(el).color || '#000';
        const accent = getComputedStyle(el).getPropertyValue('--accent').trim() || fg;
        const stave = new Stave(5, 5, w - 10);
        stave.addClef('percussion').addTimeSignature(sig);
        stave.setContext(ctx).draw();

        let soundIdx = 0;
        const notes = bar.map((n) => {
          const [d, dots] = DUR[n.dur] ?? ['q', 0];
          const sn = new StaveNote({ keys: ['b/4'], duration: d + (n.rest ? 'r' : ''), dots, clef: 'percussion' });
          if (dots) Dot.buildAndAttach([sn], { all: true });
          if (!n.rest) {
            if (active !== undefined && active !== null && soundIdx === active) sn.setStyle({ fillStyle: accent, strokeStyle: accent });
            soundIdx++;
          }
          return sn;
        });
        const [num, den] = sig.split('/').map(Number);
        const voice = new Voice({ numBeats: num, beatValue: den }).setMode(Voice.Mode.SOFT);
        voice.addTickables(notes);

        // 박마다 빔으로 묶는다
        const beatTicks = METERS[sig].beatTicks;
        const beams: InstanceType<typeof Beam>[] = [];
        const tuplets: InstanceType<typeof Tuplet>[] = [];
        const groups = new Map<number, number[]>();
        bar.forEach((n, i) => {
          const g = Math.floor(n.start / beatTicks);
          groups.set(g, [...(groups.get(g) ?? []), i]);
        });
        for (const idxs of groups.values()) {
          const short = idxs.filter((i) => !bar[i].rest && bar[i].dur < 12);
          if (short.length >= 2) beams.push(new Beam(short.map((i) => notes[i])));
          const trip = idxs.filter((i) => bar[i].triplet);
          if (trip.length === 3) tuplets.push(new Tuplet(trip.map((i) => notes[i]), { numNotes: 3, notesOccupied: 2 }));
        }
        new Formatter().joinVoices([voice]).format([voice], w - 90);
        voice.draw(ctx, stave);
        beams.forEach((b) => b.setContext(ctx).draw());
        tuplets.forEach((t) => t.setContext(ctx).draw());

        const svg = el.querySelector('svg');
        if (svg) {
          svg.setAttribute('role', 'img');
          svg.setAttribute('aria-label', label ?? '리듬 악보');
          svg.querySelectorAll('[fill], [stroke]').forEach((node) => {
            for (const attr of ['fill', 'stroke']) {
              const v = node.getAttribute(attr);
              if (v && /^(black|#000|#000000)$/i.test(v)) node.setAttribute(attr, fg);
            }
          });
          svg.querySelectorAll('text').forEach((t) => {
            if (!t.getAttribute('fill')) t.setAttribute('fill', fg);
          });
        }
      })
      .catch(() => setError(true));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, sig, width, active, height]);

  return (
    <div>
      <div ref={ref} className="w-full overflow-hidden text-[var(--fg)]" style={{ minHeight: height }} />
      {error ? <p className="faint text-xs">악보를 그리지 못했습니다.</p> : null}
    </div>
  );
}
