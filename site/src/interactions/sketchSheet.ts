/**
 * sketchSheet — one sketch on the works page: the drawing, and the rub
 * that brings the real cover.
 *
 * Point at the sketch and a crayon goes over it, row by row, out from the row
 * under the pointer, until the screen itself is there. Leave, and it is rubbed
 * back to the drawing.
 *
 * The drawing and the rub have a canvas each. The drawing's is made for the
 * size it has at rest, so what the hand left on the paper is seen pixel for
 * pixel; the rub's is made for the open row, where the cover has to be sharp.
 * Only one of them shows at a time.
 *
 * Only the rub is worked out as it happens, and only where the crayon is: each
 * of its rows keeps a list of its own grains of paper, and a row is gone over
 * again only while the crayon's front is on it. A sheet is made to measure, and
 * made again when the book changes size.
 */
import { SKETCH_INK, SKETCH_SHADE, SKETCH_SMALL, SKETCH_THIN, type Sketch } from '../data/sketches';
import { clamp } from './motion';
import { noise1, PAPER, smooth, tooth } from './sketchBrush';
import { Hand } from './sketchHand';

/** The hand's slope, and the crayon's width in cover units (192 × 120). */
const ANGLE = -0.42;
const ROW = 4.4;
/** The rub, in and out (ms); the front's width in rows; the most grains one sheet works with. */
const RUB_IN = 340;
const RUB_OUT = 200;
const FRONT = 2.4;
const GRAINS = 3e5;
/** The hand makes a drawing in this long. */
const DRAW_MS = 1500;
/** The drawing's canvas, in px to a cover unit: never coarser than the first, never finer than the second. */
const COARSE = 2;
const FINE = 3.4;

export interface FrameLoop {
  /** Run `fn(time, dt)` every frame until it returns false. */
  loop(fn: (t: number, dt: number) => boolean): void;
  readonly alive: boolean;
}

export interface Sheet {
  /** The drawing with its paper, for the picture's corner: it places itself. */
  readonly el: HTMLElement;
  /** Rub the cover in (true) or back out. `at` is where the pointer came in. */
  point(on: boolean, at?: { clientX: number; clientY: number }): void;
  /** The cover, or a sharper copy of it: `rank` orders them, and a lower one never replaces a higher. */
  picture(img: HTMLImageElement, rank: number): void;
  /** Nothing drawn: the page waits under the cover. */
  hold(): void;
  /** Have the strokes ready for the next `draw`. Best done while the page is idle; `draw` does it if nobody has. */
  ready(): void;
  /** The hand makes it, after `wait` ms. */
  draw(wait: number): void;
  /** A plate has landed here as the cover: show it whole, then rub it back to the drawing. */
  landed(): void;
}

/**
 * A sheet `pw` px wide (and pw / 1.6 tall) when its row is open, `rest` of that
 * at rest. `settled`: the drawing is already there. `still`: reduced motion, so
 * the cover and the drawing change places at once.
 */
export function makeSheet(frames: FrameLoop, sketch: Sketch, pw: number, rest: number, { settled, still }: { settled: boolean; still: boolean }): Sheet {
  const i = sketch.seed, ph = pw / 1.6, k = pw / 192, dpr = Math.min(2, window.devicePixelRatio || 1);
  // Paper round the picture, in whole px of the screen, so the cover is copied pixel for pixel.
  const B = Math.round(PAPER * k * dpr) / dpr, w2 = pw + B * 2, h2 = ph + B * 2, out = B - PAPER * k;
  const el = document.createElement('span');
  el.dataset.sheet = '';
  el.style.left = el.style.top = `${-B}px`;
  const view = document.createElement('canvas'), g = view.getContext('2d')!;
  view.width = Math.round(w2 * dpr); view.height = Math.round(h2 * dpr);
  view.style.width = `${w2}px`; view.style.height = `${h2}px`;
  view.style.visibility = 'hidden';
  g.scale(dpr, dpr);
  el.append(view);

  // ─── the drawing ───

  const dw = (192 + PAPER * 2) * k, dh = (120 + PAPER * 2) * k;
  /** The hand, while there is something left to draw; then only what it drew. */
  let hand: Hand | null = null, drawn: HTMLCanvasElement | null = null;
  const load = (): Hand => {
    if (hand) return hand;
    const h = new Hand({
      k: clamp(k * rest * dpr, COARSE, FINE), seed: i, ink: SKETCH_INK, thin: SKETCH_SMALL, hue: sketch.hue, fill: SKETCH_THIN, hueFull: sketch.full, fillFull: SKETCH_SHADE,
    });
    sketch.draw(h);
    drawn?.remove();
    drawn = h.canvas;
    drawn.style.cssText = `left:${out}px;top:${out}px;width:${dw}px;height:${dh}px`;
    el.prepend(drawn);
    return (hand = h);
  };

  // ─── the rub ───

  const D = Math.min(1.5, window.devicePixelRatio || 1, Math.sqrt(GRAINS / (pw * ph)));
  const W = Math.round(pw * D), H = Math.round(ph * D), n = W * H;
  const layer = (w: number, h: number, opt?: CanvasRenderingContext2DSettings): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d', opt)!];
  };
  // The crayon is worked pixel by pixel, so it has a budget (GRAINS) and is coarser than the screen on a large
  // window. The cover is not: it is kept at the screen's own pixels, and the crayon's mask is scaled up to it.
  const FW = Math.round(pw * dpr), FH = Math.round(ph * dpr);
  const [maskC, mg] = layer(W, H, { willReadFrequently: true });
  const [shown, qg] = layer(FW, FH), [cover, cg] = layer(FW, FH);
  const im = mg.createImageData(W, H), A = im.data;
  const G = new Float32Array(n), E = new Uint8ClampedArray(n), back = new Float32Array(n), rowOf = new Uint8Array(n);
  const ca = Math.cos(ANGLE), sa = Math.sin(ANGLE);
  const NR = Math.floor((192 * -sa + 120 * ca) / ROW + i * 0.37) + 2, count = new Uint32Array(NR);
  const grainAt = tooth(), quick = Float32Array.from({ length: NR }, (_, row) => (1.15 + 0.3 * noise1(row * 7.3)) / FRONT);

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, X = x / D / k, Y = y / D / k, u = X * ca + Y * sa, v = -X * sa + Y * ca;
    const row = Math.floor(v / ROW + i * 0.37), gr = grainAt((x / D) * 1.7 + i * 37, (y / D) * 1.7 + i * 91);
    G[o] = gr; rowOf[o] = row; count[row]++;
    back[o] = clamp(row & 1 ? 1 - (u + 55) / 265 : (u + 55) / 265);
    // the rubbed cover keeps a crayon's edge
    const ex = Math.min(X, 192 - X, Y, 120 - Y) * k;
    E[o] = smooth(-0.5, 3, ex - 3.2 * noise1(v * 0.9 + i * 5) - 1.4 * gr) * 255;
  }
  const lists = Array.from(count, (m) => new Uint32Array(m)), fill = new Uint32Array(NR), state = new Uint8Array(NR);
  for (let o = 0; o < n; o++) { const row = rowOf[o]; lists[row][fill[row]++] = o; }

  /** t: how far the cover is rubbed in, and how far it should be. from, far: the row the crayon came in on, and how many it has to go. */
  const st = { t: 0, want: 0, from: NR / 2, far: NR / 2 + 1, dirty: true };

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

  let had = false, warm = false, stale = false, ready = false, held = !settled, rank = -1;
  const compose = () => {
    mg.putImageData(im, 0, 0);
    qg.globalCompositeOperation = 'copy'; qg.drawImage(maskC, 0, 0, FW, FH);
    qg.globalCompositeOperation = 'source-in'; qg.drawImage(cover, 0, 0);
  };
  const paint = () => {
    const on = st.t > 0;
    if (drawn) drawn.style.visibility = on || held ? 'hidden' : '';
    view.style.visibility = on ? '' : 'hidden';
    g.globalCompositeOperation = 'source-over';
    if (!on) {
      if (had) { rub(0); had = false; }
      if (warm) { warm = false; g.drawImage(maskC, B, B, pw, ph); g.drawImage(shown, B, B, pw, ph); }
      return;
    }
    g.clearRect(0, 0, w2, h2);
    // what the hand left outside the screen goes last
    const fade = clamp((st.t - 0.7) / 0.3);
    if (fade < 1 && drawn && !held) { g.globalAlpha = 1 - fade; g.drawImage(drawn, out, out, dw, dh); g.globalAlpha = 1; }
    had = true;
    if (rub((1 - (1 - st.t) ** 1.5) * st.far) || stale) { compose(); stale = false; }
    g.globalCompositeOperation = 'destination-out'; g.drawImage(maskC, B, B, pw, ph);
    g.globalCompositeOperation = 'source-over'; g.drawImage(shown, B, B, pw, ph);
  };

  let t0 = 0, waitMs = 0;
  const step = (t: number, dt: number) => {
    if (hand && !held) {
      if (!t0) t0 = t;
      const a = clamp((t - t0 - waitMs) / DRAW_MS);
      if (!hand.draw(1 - (1 - a) ** 1.5)) hand = null;
      if (st.t) st.dirty = true;
    }
    // the rub waits for its picture, the drawing does not
    if (st.t !== st.want && (ready || !st.want)) {
      st.t = still ? st.want : clamp(st.t + (st.want ? dt / RUB_IN : -dt / RUB_OUT));
      st.dirty = true;
    }
    if (st.dirty) { paint(); st.dirty = false; }
    return (!!hand && !held) || (st.t !== st.want && (ready || !st.want));
  };
  const run = () => frames.loop(step);

  /** Where the crayon comes in: the row of crayon under the pointer. */
  const enter = (at?: { clientX: number; clientY: number }) => {
    if (st.t > 0) return;
    const b = view.getBoundingClientRect(), z = w2 / (b.width || 1);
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

  const first = load();
  if (settled) { first.draw(); hand = null; }
  run();

  return {
    el,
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
      hand = null;
      st.dirty = true;
      run();
    },
    ready() { load(); },
    draw(wait) {
      load();
      held = false;
      t0 = 0; waitMs = wait;
      st.dirty = true;
      run();
    },
    landed() {
      if (!ready || st.t > 0) return;
      enter();
      st.t = 1; st.want = 0;
      paint(); // now, not on the next frame: the carrier has just gone
      run();
    },
  };
}
