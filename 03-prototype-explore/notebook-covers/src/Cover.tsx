/** Stands where the site's cover (FieldCover) stands: the front board, with whichever cover the picker has up. */
import { useEffect, useRef } from 'react';
// @ts-expect-error resolved by build.mjs
import Settle from 'real:cover';
import { covers } from './covers';
import { cloth, LandCover } from './land';
import { Board, BH, BW } from './material';
import { lands } from './round4';
import { useShown } from './store';
import { GrassField } from './grassField';

const FACES = ["300 40px Fraunces", "italic 300 40px Fraunces", "500 40px Geist", "400 12px 'JetBrains Mono'"];
/** The cursor, once it has really moved. */
const mouse = { x: 0, y: 0, t: 0, seen: false };
window.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = performance.now(); mouse.seen = true; }, { passive: true });

export function DrawnCover({ id }: { id: number }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current!;
    let dead = false, raf = 0, board: Board | null = null;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('still');
    void (async () => {
      await Promise.all(FACES.map((f) => document.fonts.load(f)));
      if (dead) return;
      const canvas = document.createElement('canvas');
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
      const px = el.clientWidth * Math.min(2, devicePixelRatio || 1) ;
      board = new Board(canvas, Math.max(480, px), id * 11 + 2);
      const b = board, run = covers[id].make(b, still);
      await b.load();
      if (dead) return;
      el.append(canvas);
      const rest = { ...b.lamp };
      let last = performance.now(), start = last, first = true;
      const frame = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const r = canvas.getBoundingClientRect();
        const at = { x: ((mouse.x - r.left) / r.width) * BW, y: ((mouse.y - r.top) / r.height) * BH, on: mouse.seen && !still };
        let move = run?.((now - start) / 1000, dt, at) ?? false;
        // the lamp is the cursor, a little behind it
        const want = at.on ? { x: at.x, y: at.y, on: 1 } : { x: rest.x, y: rest.y, on: rest.on }, k = 1 - Math.exp(-dt / 0.09);
        for (const q of ['x', 'y', 'on'] as const) { const d = want[q] - b.lamp[q]; if (Math.abs(d) > (q === 'on' ? 0.004 : 0.05)) { b.lamp[q] += d * k; move = true; } }
        if (move || first) { b.draw(); first = false; }
        raf = requestAnimationFrame(frame);
      };
      frame(start);
    })().catch((e) => console.error(e));
    return () => { dead = true; cancelAnimationFrame(raf); board?.destroy(); el.replaceChildren(); };
  }, [id]);
  return <div ref={host} style={{ position: 'absolute', inset: 0 }} />;
}

const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('still');

/** Round four: a cover drawn in marks (land.ts). */
function MarkedCover({ id }: { id: number }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => { const c = new LandCover(host.current!, lands[id].make(), quiet()); return () => c.destroy(); }, [id]);
  return <div ref={host} style={{ position: 'absolute', inset: 0 }} />;
}

/** Field, the cover before this round, by the code the site had for it; only the photograph is the one kept inside the script, so it works from disk. */
function FieldToday() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let field: GrassField | null = null, dead = false;
    void cloth().then((im) => { if (!dead) field = new GrassField({ host: host.current!, cloth: im, title: 'Field Notebook', years: '2024–2026', reducedMotion: quiet(), onReady: () => {} }); });
    return () => { dead = true; field?.destroy(); };
  }, []);
  return <div ref={host} className="field-today" style={{ position: 'absolute', inset: 0 }} />;
}

/** On round four, today's cover is Field; on the rounds before it, the one the site had then. */
const later = !!document.querySelector('.proto-picker [data-v="17"]');
export function CoverOf({ id }: { id: number }) { return lands[id] ? <MarkedCover id={id} /> : id ? <DrawnCover id={id} /> : later ? <FieldToday /> : <Settle />; }

export default function Cover() {
  const { cover, take } = useShown();
  return <CoverOf key={`${cover}.${take}`} id={cover} />;
}
