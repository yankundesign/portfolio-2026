/**
 * sketchEraser — the works page's drawings rubbed out as the book closes.
 *
 * The page is made by a pen and a crayon, so it is unmade by an eraser, the
 * way a pencil drawing really goes. Graphite sits in the paper's tooth: one
 * pass lifts most of it and not all. One rule: an eraser of one width goes
 * over each drawing and its name in strokes, there and back, in three goes.
 *
 *   1. every other band, lightly: a faint, grainy trace stays where it went,
 *      and full ink stays between;
 *   2. the bands between;
 *   3. one wider, light wipe, which takes the trace and the specks.
 *
 * All six drawings are worked at once, so the two pages leave together. What
 * the eraser has passed is the notebook's own paper, drawn through the
 * eraser's path on one canvas laid over the spread (the picture of the open
 * book, which the spread sits on exactly). Nothing on the page is touched
 * until the last frame, when the whole canvas is paper.
 *
 * Prototype: 03-prototype-explore/works-sketchbook/close-eraser.html (Worked).
 */

/** How long the three goes take, in ms. The engine holds the cover down a little longer (LEFT_PAGE_LEAVES). */
export const ERASE_MS = 360;

/** The eraser's width, as a share of the spread's height (44 px on an 808 px book). */
const WIDTH = 0.0545;
/** Bands are this far apart, in eraser widths: closer than the eraser is wide, so nothing is left between. */
const BAND = 0.6;
/** Never fewer bands than this to a drawing. */
const BANDS = 6;
/** How much of the ink one light pass lifts. */
const LIFT = 0.8;
/** The most canvas pixels the eraser works on, so a large window costs no more per frame. */
const BUDGET = 3_200_000;

interface Box { x: number; y: number; w: number; h: number }

const inOut = (v: number) => (v < 0.5 ? 2 * v * v : 1 - 2 * (1 - v) * (1 - v));
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** The paper's tooth: where graphite is held deepest, a light pass leaves a speck. Made once. */
let tooth: HTMLCanvasElement | null = null;
function grain(): HTMLCanvasElement {
  if (tooth) return tooth;
  const N = 192, c = document.createElement('canvas');
  c.width = c.height = N;
  const ctx = c.getContext('2d')!, im = ctx.createImageData(N, N);
  let seed = 7;
  for (let i = 0; i < N * N; i++) {
    seed = (seed * 16807) % 2147483647;
    const r = seed / 2147483647;
    im.data[i * 4 + 3] = r > 0.56 ? Math.round(255 * ((r - 0.56) / 0.44) ** 1.6) : 0;
  }
  ctx.putImageData(im, 0, 0);
  tooth = c;
  return c;
}

/**
 * The eraser's path over one box. The box is `n` bands from top to foot; the
 * hand goes across the bands in `rows`, there and back, and steps to the next
 * as it turns. A stroke eases at its ends and runs a little past the box on
 * both sides; `bow` arcs it a little, as an arm does.
 */
function path(ctx: CanvasRenderingContext2D, box: Box, rows: number[], n: number, u: number, size: number, bow: number) {
  const over = size * 0.35, x0 = box.x - over, x1 = box.x + box.w + over;
  const y0 = box.y + size * 0.18, y1 = box.y + box.h - size * 0.18;
  const m = rows.length, s = u * m, steps = Math.max(2, Math.ceil(s * 16));
  const Y = (r: number) => y0 + (y1 - y0) * (n > 1 ? r / (n - 1) : 0.5);
  ctx.beginPath();
  for (let j = 0; j <= steps; j++) {
    const v = (s * j) / steps, i = Math.min(m - 1, Math.floor(v)), f = Math.min(1, v - i);
    const e = 0.5 - 0.5 * Math.cos(Math.PI * f);
    const d = Math.max(0, (f - 0.78) / 0.22), turn = d * d * (3 - 2 * d);
    const here = Y(rows[i]), next = Y(rows[Math.min(m - 1, i + 1)]);
    const x = i % 2 ? x1 - (x1 - x0) * e : x0 + (x1 - x0) * e;
    const y = here + (next - here) * turn + bow * size * Math.sin(Math.PI * e) * (i % 2 ? -1 : 1);
    if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
}

/** What there is to rub out: each row's drawing and its name, in the spread's own pixels. */
function boxes(root: HTMLElement, at: DOMRect, k: number): Box[] {
  const out: Box[] = [];
  root.querySelectorAll<HTMLElement>('[data-row]').forEach((row) => {
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    // the words are placed inside boxes of no size, so it is the words themselves that are measured
    row.querySelectorAll<HTMLElement>('[data-pic], [data-name] *, [data-notes] *').forEach((el) => {
      const notes = el.closest<HTMLElement>('[data-notes]');
      if (notes && getComputedStyle(notes).opacity === '0') return;
      const q = el.getBoundingClientRect();
      if (!q.width || !q.height) return;
      l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
    });
    if (Number.isFinite(l)) out.push({ x: (l - at.left) * k, y: (t - at.top) * k, w: (r - l) * k, h: (b - t) * k });
  });
  return out;
}

/**
 * Rub the spread out. `paper` is the picture of the open book the spread lies
 * on. `done` is called on the frame the page is clean, with the canvas still
 * over it: hide the drawings there, and the canvas goes on the frame after.
 * Returns a function that stops it and takes the canvas away at once.
 */
export function eraseSpread(root: HTMLElement, paper: HTMLImageElement, done: () => void): () => void {
  const at = root.getBoundingClientRect();
  // The book is drawn under a transform: work in the spread's own layout pixels.
  const w = root.offsetWidth, h = root.offsetHeight, k = at.width ? w / at.width : 1;
  if (!w || !h || !paper.complete || !paper.naturalWidth) { done(); return () => undefined; }

  const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(BUDGET / (w * h)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-eraser', '');
  root.append(canvas);

  const ctx = canvas.getContext('2d')!;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const size = h * WIDTH, list = boxes(root, at, k), specks = ctx.createPattern(grain(), 'repeat');
  const count = (b: Box) => Math.max(BANDS, Math.ceil(b.h / (size * BAND)));
  const bands = (n: number, pick: (i: number) => boolean) => Array.from({ length: n }, (_, i) => i).filter(pick);

  let frame = 0, live = true;
  const t0 = performance.now();
  const go = (now: number, a: number, b: number, pick: (i: number) => boolean, alpha: number, width: number, bow: number) => {
    const v = inOut(clamp01(((now - t0) / ERASE_MS - a) / (b - a)));
    if (!v) return;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = size * width;
    list.forEach((box) => { const n = count(box); path(ctx, box, bands(n, pick), n, v, size, bow); ctx.stroke(); });
    ctx.globalAlpha = 1;
  };
  const draw = (now: number) => {
    if (!live) return;
    const end = now - t0 >= ERASE_MS;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    if (end) {
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.strokeStyle = '#000';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = size * 0.12;
      go(now, 0, 0.4, (i) => i % 2 === 0, LIFT, 0.86, 0.16);
      go(now, 0.33, 0.72, (i) => i % 2 === 1, LIFT, 0.86, -0.16);
      // what the tooth keeps: specks of ink in what the light passes cleared
      if (specks) {
        ctx.shadowBlur = 0;
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = specks;
        ctx.save(); ctx.scale(0.5, 0.5); ctx.fillRect(0, 0, w * 2, h * 2); ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#000';
        ctx.shadowBlur = size * 0.12;
      }
      go(now, 0.66, 1, (i) => i % 2 === 0, 1, 1.3, 0.1);
      ctx.shadowBlur = 0;
    }
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(paper, 0, 0, w, h);
    if (!end) { frame = requestAnimationFrame(draw); return; }
    done();
    // the drawings are hidden now; the canvas goes once that has been painted
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(stop); });
  };
  const stop = () => { live = false; cancelAnimationFrame(frame); window.clearTimeout(late); canvas.remove(); };
  frame = requestAnimationFrame(draw);
  // Frames can stall (a hidden tab) while the engine's own timer runs on: the page is clean by then all the same.
  const late = window.setTimeout(() => { if (!live) return; done(); stop(); }, ERASE_MS + 30);
  return stop;
}
