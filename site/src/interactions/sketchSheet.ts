/**
 * sketchSheet — one sketch on the works page: the pen's drawing, the crayon
 * at rest, and the rub that brings the real cover.
 *
 * Point at the sketch and the crayon goes over it, row by row, out from the
 * row of crayon under the pointer, until the screen itself is there. Leave,
 * and it is rubbed back to the drawing.
 *
 * Only the rub is worked out as it happens, and only where the crayon is:
 * each of its rows keeps a list of its own grains of paper, and a row is gone
 * over again only while the crayon's front is on it. Everything else (the
 * crayon at rest, the pen, the cover at this size) is made once, for one
 * width: a sheet is made to measure, and made again when the book changes
 * size.
 */
import type { Sketch } from '../data/sketches';
import { SKETCH_INK } from '../data/sketches';
import { clamp } from './motion';
import { hash, noise1, pen, smooth, tooth } from './sketchPen';

/** The hand's slope, and the crayon's width in cover units (192 × 120). */
const ANGLE = -0.42;
const ROW = 4.4;
/** The rub, in and out (ms); the front's width in rows; the most grains one sheet works with. */
const RUB_IN = 340;
const RUB_OUT = 200;
const FRONT = 2.4;
const GRAINS = 3e5;
/** The pen draws a sketch in this long, and the crayon at rest follows it on. */
const PEN_MS = 1300;
const REST_MS = 620;
/** Room around the picture for the pen to run past its edge, in px. */
const MARGIN = 16;

export interface FrameLoop {
  /** Run `fn(time, dt)` every frame until it returns false. */
  loop(fn: (t: number, dt: number) => boolean): void;
  readonly alive: boolean;
}

export interface Sheet {
  /** The drawing: `MARGIN` px larger than the picture on every side. */
  readonly canvas: HTMLCanvasElement;
  readonly margin: number;
  /** Rub the cover in (true) or back out. `at` is where the pointer came in. */
  point(on: boolean, at?: { clientX: number; clientY: number }): void;
  /** The cover, or a sharper copy of it: `rank` orders them, and a lower one never replaces a higher. */
  picture(img: HTMLImageElement, rank: number): void;
  /** Nothing drawn yet: the page waits under the cover. */
  hold(): void;
  /** The pen draws it, after `wait` ms. */
  draw(wait: number): void;
  /** A plate has landed here as the cover: show it whole, then rub it back to the drawing. */
  landed(): void;
}

function surface(w: number, h: number) {
  const d = Math.min(2, window.devicePixelRatio || 1), c = document.createElement('canvas');
  c.width = Math.round(w * d);
  c.height = Math.round(h * d);
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const g = c.getContext('2d')!;
  g.scale(d, d);
  return { c, g };
}

/**
 * A sheet `pw` px wide (and pw / 1.6 tall). `settled`: the drawing is already
 * there. `still`: reduced motion, so the cover and the drawing change places
 * at once.
 */
export function makeSheet(frames: FrameLoop, sketch: Sketch, pw: number, { settled, still }: { settled: boolean; still: boolean }): Sheet {
  const i = sketch.seed, ph = pw / 1.6, k = pw / 192, B = MARGIN, w2 = pw + B * 2, h2 = ph + B * 2;
  const view = surface(w2, h2), drawn = surface(w2, h2);
  const D = Math.min(1.5, window.devicePixelRatio || 1, Math.sqrt(GRAINS / (pw * ph)));
  const W = Math.round(pw * D), H = Math.round(ph * D), n = W * H;
  const layer = (w: number, h: number, opt?: CanvasRenderingContext2DSettings): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d', opt)!];
  };
  // The crayon is worked pixel by pixel, so it has a budget (GRAINS) and is coarser than the screen on a large
  // window. The cover is not: it is kept at the screen's own pixels, and the crayon's mask is scaled up to it.
  const FW = view.c.width - Math.round(B * 2 * (view.c.width / w2)), FH = Math.round((FW * ph) / pw);
  const [maskC, mg] = layer(W, H, { willReadFrequently: true }), [restC, rg] = layer(W, H);
  const [shown, qg] = layer(FW, FH), [cover, cg] = layer(FW, FH);
  const im = mg.createImageData(W, H), A = im.data, rm = rg.createImageData(W, H), R = rm.data;
  const hue = [1, 3, 5].map((a) => parseInt(sketch.hue.slice(a, a + 2), 16));
  const G = new Float32Array(n), E = new Uint8ClampedArray(n), back = new Float32Array(n), rowOf = new Uint8Array(n);
  const ca = Math.cos(ANGLE), sa = Math.sin(ANGLE), { c, r, p, skip = [] } = sketch.rest;
  const NR = Math.floor((192 * -sa + 120 * ca) / ROW + i * 0.37) + 2, count = new Uint32Array(NR);
  const cu = c[0] * ca + c[1] * sa, cv = -c[0] * sa + c[1] * ca;
  const grainAt = tooth();

  // What is the same all along a row of crayon is worked out per row.
  const lean = new Float32Array(NR), reach = new Float32Array(NR), weight = new Float32Array(NR), gap = new Float32Array(NR), quick = new Float32Array(NR);
  for (let row = 0; row < NR; row++) {
    lean[row] = 18 * (hash(row * 3 + i) - 0.35);
    reach[row] = 18 * (hash(row * 5 + i) - 0.35);
    weight[row] = 0.86 + 0.28 * hash(row + i * 7);
    gap[row] = 0.62 * (0.4 + hash(row * 11 + i));
    quick[row] = (1.15 + 0.3 * noise1(row * 7.3)) / FRONT;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, X = x / D / k, Y = y / D / k, u = X * ca + Y * sa, v = -X * sa + Y * ca;
    const at = v / ROW + i * 0.37, row = Math.floor(at), fr = at - row, gr = grainAt((x / D) * 1.7 + i * 37, (y / D) * 1.7 + i * 91);
    G[o] = gr; rowOf[o] = row; count[row]++;
    back[o] = clamp(row & 1 ? 1 - (u + 55) / 265 : (u + 55) / 265);
    // the rubbed cover keeps a crayon's edge
    const ex = Math.min(X, 192 - X, Y, 120 - Y) * k, e = smooth(-0.5, 3, ex - 3.2 * noise1(v * 0.9 + i * 5) - 1.4 * gr);
    E[o] = e * 255;
    // the patch at rest: an ellipse, rubbed row by row
    const dv = (v - cv) / r[1];
    if (dv <= -1 || dv >= 1) continue;
    const half = r[0] * Math.sqrt(1 - dv * dv), a = cu - half - lean[row], b = cu + half + reach[row];
    const m = smooth(a - 1, a + 2.5, u) * (1 - smooth(b - 5, b + 1, u));
    if (!m) continue;
    let out = false;
    for (const [x0, y0, x1, y1] of skip) if (X > x0 && X < x1 && Y > y0 && Y < y1) out = true;
    if (out) continue;
    const streak = 0.5 + 0.62 * noise1(v * 2.1 + i * 50) + 0.2 * (noise1(v * 7 + i) - 0.5);
    const pr = p * m * streak * weight[row] * (1 - gap[row] * smooth(0.6, 0.95, fr));
    if (pr >= 0.02) {
      const j = o * 4;
      R[j] = hue[0]; R[j + 1] = hue[1]; R[j + 2] = hue[2];
      R[j + 3] = smooth(gr - 0.24, gr + 0.24, pr) * smooth(0, 0.16, pr) * e * 235;
    }
  }
  rg.putImageData(rm, 0, 0);
  const lists = Array.from(count, (m) => new Uint32Array(m)), fill = new Uint32Array(NR), state = new Uint8Array(NR);
  for (let o = 0; o < n; o++) { const row = rowOf[o]; lists[row][fill[row]++] = o; }
  const strokes = sketch.lines.map((l, j) => pen(l, k, i * 100 + j + 1)), total = strokes.reduce((a, b) => a + b.len + 26, 0);

  /** t: how far the cover is rubbed in. pen, rest: how far the drawing and its crayon are on. */
  const st = { t: 0, want: 0, pen: 0, rest: 0, from: NR / 2, far: NR / 2 + 1, dirty: true };

  const ink = (t: number) => {
    const g = drawn.g;
    g.clearRect(0, 0, w2, h2);
    g.save();
    g.translate(B, B);
    g.beginPath(); g.rect(-B, -B, w2, ph + B + 5); g.clip();
    g.fillStyle = SKETCH_INK;
    let d = t * total;
    for (const l of strokes) {
      if (d <= 0) break;
      g.globalAlpha = l.soft || 1;
      l.draw(g, clamp(d / l.len));
      d -= l.len + 26;
    }
    g.restore();
  };

  /** The rub, with the crayon `gone` rows out from where it came in. A row is 0 untouched, 1 under the front, 2 done. */
  const rub = (gone: number) => {
    let changed = false;
    for (let row = 0; row < NR; row++) {
      const base = gone - Math.abs(row + 0.5 - st.from), now = base <= 0 ? 0 : base - 1 >= FRONT ? 2 : 1;
      if (now !== 1 && now === state[row]) continue;
      state[row] = now; changed = true;
      const L = lists[row], m = L.length;
      if (now === 0) for (let j = 0; j < m; j++) A[L[j] * 4 + 3] = 0;
      else if (now === 2) for (let j = 0; j < m; j++) { const o = L[j]; A[o * 4 + 3] = E[o]; }
      else {
        const q = quick[row];
        for (let j = 0; j < m; j++) {
          const o = L[j], f = base - back[o];
          if (f <= 0) A[o * 4 + 3] = 0;
          else if (f >= FRONT) A[o * 4 + 3] = E[o];
          else {
            const h = f * q;
            let a = (h - G[o] + 0.15) / 0.3, b = h / 0.16;
            a = a < 0 ? 0 : a > 1 ? 1 : a; b = b > 1 ? 1 : b;
            A[o * 4 + 3] = a * a * (3 - 2 * a) * b * b * (3 - 2 * b) * E[o];
          }
        }
      }
    }
    return changed;
  };

  let had = false, warm = false, stale = false, ready = false, held = false, rank = -1;
  const compose = () => {
    mg.putImageData(im, 0, 0);
    qg.globalCompositeOperation = 'copy'; qg.drawImage(maskC, 0, 0, FW, FH);
    qg.globalCompositeOperation = 'source-in'; qg.drawImage(cover, 0, 0);
  };
  const paint = () => {
    const g = view.g, on = st.t > 0;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w2, h2);
    if (st.rest >= 1) g.drawImage(restC, B, B, pw, ph);
    else if (st.rest > 0) {
      // at first it is rubbed on, row by row
      g.save();
      g.translate(B, B); g.rotate(ANGLE);
      g.beginPath(); g.rect(-w2, -w2, w2 * 3, w2 + (1 - (1 - st.rest) ** 2) * (NR + 1) * ROW * k); g.clip();
      g.rotate(-ANGLE);
      g.drawImage(restC, 0, 0, pw, ph);
      g.restore();
    }
    // what the pen left outside the screen goes last
    const fade = on ? clamp((st.t - 0.7) / 0.3) : 0;
    if (fade < 1) { g.globalAlpha = 1 - fade; g.drawImage(drawn.c, 0, 0, w2, h2); g.globalAlpha = 1; }
    if (!on) {
      if (had) { rub(0); had = false; }
      if (warm) { warm = false; g.drawImage(maskC, B, B, pw, ph); g.drawImage(shown, B, B, pw, ph); }
      return;
    }
    had = true;
    if (rub((1 - (1 - st.t) ** 1.5) * st.far) || stale) { compose(); stale = false; }
    g.globalCompositeOperation = 'destination-out'; g.drawImage(maskC, B, B, pw, ph);
    g.globalCompositeOperation = 'source-over'; g.drawImage(shown, B, B, pw, ph);
  };

  let t0 = 0, waitMs = 0;
  const step = (t: number, dt: number) => {
    const drawing = !held && (st.pen < 1 || st.rest < 1);
    if (drawing) {
      if (!t0) t0 = t;
      const a = t - t0 - waitMs;
      st.pen = clamp(a / PEN_MS);
      st.rest = clamp((a - PEN_MS * 0.7) / REST_MS);
      ink(1 - (1 - st.pen) ** 1.6);
      st.dirty = true;
    }
    // the rub waits for its picture, the pen does not
    if (st.t !== st.want && (ready || !st.want)) {
      st.t = still ? st.want : clamp(st.t + (st.want ? dt / RUB_IN : -dt / RUB_OUT));
      st.dirty = true;
    }
    if (st.dirty) { paint(); st.dirty = false; }
    return (!held && (st.pen < 1 || st.rest < 1)) || (st.t !== st.want && (ready || !st.want));
  };
  const run = () => frames.loop(step);

  /** Where the crayon comes in: the row of crayon under the pointer. */
  const enter = (at?: { clientX: number; clientY: number }) => {
    if (st.t > 0) return;
    const b = view.c.getBoundingClientRect(), z = w2 / (b.width || 1);
    const X = at ? ((at.clientX - b.left) * z - B) / k : 0, Y = at ? ((at.clientY - b.top) * z - B) / k : 0;
    st.from = (-clamp(X, 0, 192) * sa + clamp(Y, 0, 120) * ca) / ROW + i * 0.37;
    st.far = Math.max(st.from, NR - st.from) + 1 + FRONT;
  };

  /** The cover is copied to this size once per picture: it fills the sheet, cut to its shape. */
  const copy = (image: HTMLImageElement) => {
    if (!frames.alive || !image.naturalWidth) return;
    const iw = image.naturalWidth, ih = image.naturalHeight, sw = Math.min(iw, (ih * FW) / FH), sh = Math.min(ih, (iw * FH) / FW);
    cg.clearRect(0, 0, FW, FH);
    cg.imageSmoothingQuality = 'high';
    cg.drawImage(image, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, FW, FH);
    ready = true;
    st.dirty = true;
    // go through the rub once now, unseen, so the first time it is pointed at costs what every other time does
    if (st.t) stale = true;
    else { rub(st.far * 0.5); rub(0); compose(); warm = true; }
    run();
  };

  if (settled) { st.pen = st.rest = 1; ink(1); }
  run();

  return {
    canvas: view.c,
    margin: B,
    point(on, at) {
      if (on) enter(at);
      st.want = on ? 1 : 0;
      run();
    },
    picture(img, order) {
      // A picture has a width before it has all of itself: it is copied once the browser says it is decoded.
      img.decode().then(() => { if (order > rank) { rank = order; copy(img); } }, () => undefined);
    },
    hold() {
      held = true;
      st.pen = st.rest = 0; t0 = 0;
      ink(0);
      st.dirty = true;
      run();
    },
    draw(wait) {
      held = false;
      st.pen = st.rest = 0; t0 = 0; waitMs = wait;
      run();
    },
    landed() {
      if (!ready || st.t > 0) return;
      enter();
      st.t = 1; st.want = 0; st.dirty = true;
      run();
    },
  };
}
