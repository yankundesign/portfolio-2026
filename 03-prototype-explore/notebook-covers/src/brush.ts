/**
 * The works page's brush (site/src/interactions/sketchBrush.ts), copied for the cover: a board of any
 * size, and only the pressure is kept. The cloth's own weave decides what shows of it (material.ts).
 */
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const hash = (i: number): number => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

/** `hash` at whole numbers, looked up: the brush asks for a few million of them. */
const LOW = -64;
const LATTICE = Float64Array.from({ length: 8192 }, (_, i) => hash(i + LOW));
const at = (i: number): number => {
  const q = i - LOW;
  return q >= 0 && q < 8192 ? LATTICE[q] : hash(i);
};

export const noise1 = (x: number): number => {
  const i = Math.floor(x), f = x - i;
  return lerp(at(i), at(i + 1), f * f * (3 - 2 * f));
};

const noise2 = (x: number, y: number): number => {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(at(i + j * 57), at(i + 1 + j * 57), u), lerp(at(i + (j + 1) * 57), at(i + 1 + (j + 1) * 57), u), v);
};

export const rng = (seed: number): (() => number) => {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
};

// ─── the brush ───

export type Point = [number, number];
/** A shape: its outline, or an oval as [x, y, rx, ry]. In cover units, 192 × 120. */
export type Shape = Point[] | [x: number, y: number, rx: number, ry: number];

/** What a stroke is laid in: `ink`, the line; `hue`, the cover's one colour; `fill`, the filled shape, in thinned ink. */
type Pot = 'ink' | 'fill';

export interface StrokeOptions {
  /** Which pot (ink). */
  l?: Pot;
  /** The brush's width, in cover units, and how hard it is pressed. */
  w?: number;
  p?: number;
  /** Through the points as a curve, not corner to corner. */
  curve?: boolean;
  /** Held flat: a band with square ends. */
  flat?: boolean;
  /** How far the hand wanders, how much the width breathes. */
  wob?: number;
  vary?: number;
  /** How heavy the stroke starts, how light it ends. */
  head?: number;
  tail?: number;
  /** A wash: how dry the brush runs by the end. A line: how far its bristles part. */
  dry?: number;
  scrape?: number;
  /** The pen is dry at the start and runs by the end. */
  late?: boolean;
  /** Laid into its neighbour while that is wet: where two strokes lap, there is one coat, not two. */
  wet?: boolean;
}

export interface RingOptions extends StrokeOptions {
  /** Times round, and how far each strays. */
  n?: number;
  j?: number;
}

interface Layer {
  /** Laid as a wash (every bristle its own) or as a line. */
  wash: boolean;
  pressure: Float32Array;
}

interface Stroke {
  layer: Layer;
  mask: Uint8Array | null;
  flat: boolean;
  dry: number;
  scrape: number;
  late: boolean;
  wet: boolean;
  /** The path, one entry a step: place, half width, pressure, and the way come so far. All in canvas px. */
  x: Float32Array;
  y: Float32Array;
  rad: Float32Array;
  pr: Float32Array;
  way: Float32Array;
  len: number;
  /** Where in the noise this stroke is. */
  sd: number;
  /** When the hand gets to it, and how long it takes. */
  at: number;
  cost: number;
  /** The next step to lay. */
  i: number;
  /** What it has touched. */
  box: Box;
}

type Box = [x0: number, y0: number, x1: number, y1: number];
const nothing = (): Box => [Infinity, Infinity, -1, -1];
const grow = (b: Box, x0: number, y0: number, x1: number, y1: number) => {
  if (x0 < b[0]) b[0] = x0;
  if (y0 < b[1]) b[1] = y0;
  if (x1 > b[2]) b[2] = x1;
  if (y1 > b[3]) b[3] = y1;
};

/** One canvas for cutting masks, shared: it is read straight back, so it stays off the GPU. */
let cutter: CanvasRenderingContext2D | null = null;

export interface BrushOptions {
  /** Map px to a board unit, and the board in units. */
  k: number;
  w: number;
  h: number;
  seed: number;
}

/** One drawing: queue its strokes, then `draw` as much of it as you like. `pressure` is what is on the cloth. */
export class Brush {
  readonly W: number;
  readonly H: number;
  readonly pressure: Float32Array;
  private k: number;
  private seed: number;
  private layers: Record<Pot, Layer>;
  /** How hard the stroke being laid has pressed each pixel: a stroke never darkens itself. */
  private pressed: Float32Array;
  private queue: Stroke[] = [];
  private total = 0;
  private mask: Uint8Array | null = null;
  private r: () => number;
  private n = 0;
  private dirty = nothing();

  constructor({ k, w, h, seed }: BrushOptions) {
    this.k = k;
    this.seed = seed;
    this.W = Math.round(w * k);
    this.H = Math.round(h * k);
    const size = this.W * this.H;
    this.pressure = new Float32Array(size);
    this.layers = { ink: { wash: false, pressure: this.pressure }, fill: { wash: true, pressure: this.pressure } };
    this.pressed = new Float32Array(size);
    this.r = rng(seed * 97 + 3);
  }

  // ─── the hand ───

  /** A stroke through points: x, y, x, y… */
  line(pts: number[], o: StrokeOptions = {}): this {
    const P: Point[] = [];
    for (let i = 0; i < pts.length; i += 2) P.push([pts[i], pts[i + 1]]);
    return this.put(P, o);
  }

  /** A ring, gone round without lifting. */
  ring(x: number, y: number, rx: number, ry: number, { n = 1, j = 0.6, ...o }: RingOptions = {}): this {
    const { r } = this, P: Point[] = [], m = Math.round(n * 16) + 2;
    let a = 0, b = 0;
    for (let i = 0; i < m; i++) {
      if (i % 4 === 0) { a = (r() - 0.5) * 2 * j; b = (r() - 0.5) * 2 * j; }
      const t = -1.9 + (i / 16) * Math.PI * 2;
      P.push([x + Math.cos(t) * (rx + a), y + Math.sin(t) * (ry + b)]);
    }
    return this.put(P, { ...o, curve: true });
  }

  /** Until `anywhere`, the brush stays off these shapes: the paper the hand leaves alone. */
  off(shapes: Shape[]): this { this.mask = this.cut(shapes); return this; }

  /** Until `anywhere`, the brush stays inside these shapes, and off what is left `open` in them. */
  within(shapes: Shape[], open: Shape[] = []): this {
    const M = this.cut(shapes), O = open.length ? this.cut(open) : null;
    for (let i = 0; i < M.length; i++) M[i] = Math.max(255 - M[i], O ? O[i] : 0);
    this.mask = M;
    return this;
  }

  anywhere(): this { this.mask = null; return this; }

  /** How much of each pixel these shapes cover. */
  private cut(shapes: Shape[]): Uint8Array {
    const { W, H, k } = this;
    cutter ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    const g = cutter;
    if (g.canvas.width !== W || g.canvas.height !== H) { g.canvas.width = W; g.canvas.height = H; } else g.clearRect(0, 0, W, H);
    for (const s of shapes) {
      g.beginPath();
      if (typeof s[0] === 'number') { const [x, y, rx, ry] = s as number[]; g.ellipse(x * k, y * k, rx * k, ry * k, 0, 0, 7); }
      else (s as Point[]).forEach(([x, y], i) => { if (i) g.lineTo(x * k, y * k); else g.moveTo(x * k, y * k); });
      g.fill();
    }
    const A = g.getImageData(0, 0, W, H).data, M = new Uint8Array(W * H);
    for (let i = 0; i < M.length; i++) M[i] = A[i * 4 + 3];
    return M;
  }

  /** A stroke, queued: its path as the hand really goes, with its width and pressure at every step. */
  private put(pts: Point[], o: StrokeOptions): this {
    const { l = 'ink', w = 1, p = 1, curve = false, flat = false, wob = 1, vary = 0.34, head = 0.25, tail = 0.5, dry = 0.5, scrape = 0, late = false, wet = false } = o;
    const { k } = this, sd = hash(this.seed * 31 + ++this.n * 7) * 900;
    const P = pts.map(([x, y]) => [x * k, y * k]);
    const R = Math.max(0.42, (w * k) / 2), step = Math.max(0.8, Math.min(R * 0.5, 3)), X: number[] = [], Y: number[] = [];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)];
      const m = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
      for (let q = i ? 1 : 0; q <= m; q++) {
        const t = q / m;
        if (!curve) { X.push(lerp(b[0], c[0], t)); Y.push(lerp(b[1], c[1], t)); continue; }
        const f = (p0: number, p1: number, p2: number, p3: number) =>
          0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
        X.push(f(a[0], b[0], c[0], e[0])); Y.push(f(a[1], b[1], c[1], e[1]));
      }
    }
    const n = X.length, way = new Float32Array(n), x = new Float32Array(n), y = new Float32Array(n), rad = new Float32Array(n), pr = new Float32Array(n);
    for (let i = 1; i < n; i++) way[i] = way[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]);
    const len = way[n - 1] || 1, bow = (noise1(sd) - 0.5) * Math.min(len * 0.016, 1.3 * k) * wob, amp = 0.42 * k * wob * Math.min(1, len / (12 * k));
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      let nx = -(Y[b] - Y[a]), ny = X[b] - X[a];
      const d = Math.hypot(nx, ny) || 1;
      nx /= d; ny /= d;
      const s = way[i] / k, off = bow * Math.sin((Math.PI * way[i]) / len) + (noise1(s * 0.11 + sd) - 0.5) * 2 * amp + (noise1(s * 0.6 + sd * 2) - 0.5) * 0.22 * amp;
      x[i] = X[i] + nx * off; y[i] = Y[i] + ny * off;
      const lift = lerp(tail, 1, clamp((late ? way[i] : len - way[i]) / k / Math.max(w * 2, (len / k) * 0.2)));
      rad[i] = R * (1.01 + vary * (noise1(s * 0.16 + sd * 3) - 0.5)) * lerp(1, lift, 0.7) * (1 + head * 0.5 * Math.exp(-s / (w * 1.4)));
      pr[i] = p * lift * (0.82 + 0.36 * noise1(s * 0.12 + sd * 5)) * (1 + head * Math.exp(-s / (w * 2.2)));
    }
    // the hand is quicker on a long line than on a short one
    const cost = (len / k) ** 0.8 + 2.2;
    this.queue.push({ layer: this.layers[l], mask: this.mask, flat, dry, scrape, late, wet, x, y, rad, pr, way, len, sd, at: this.total, cost, i: 1, box: nothing() });
    this.total += cost;
    return this;
  }

  // ─── on the paper ───

  /** Draw up to `t` (0 to 1) of the sheet. True while there is more. */
  draw(t = 1): boolean {
    const stop = t * this.total;
    while (this.queue.length) {
      const q = this.queue[0], n = q.x.length;
      if (q.at >= stop && t < 1) break;
      const f = t >= 1 ? 1 : clamp((stop - q.at) / q.cost), to = f * q.len;
      let i = q.i;
      while (i < n && q.way[i] <= to) i++;
      if (f >= 1) i = n;
      this.lay(q, q.i, i);
      q.i = i;
      if (f < 1) break;
      const [x0, y0, x1, y1] = q.box;
      for (let y = y0; y <= y1; y++) this.pressed.fill(0, y * this.W + x0, y * this.W + x1 + 1);
      this.queue.shift();
    }
    return this.queue.length > 0;
  }

  /** Lay steps `from` to `to` of a stroke. */
  private lay(q: Stroke, from: number, to: number) {
    const { W, H, k, pressed } = this, { layer, mask, flat, dry, scrape, late, wet, x, y, rad, pr, way, sd } = q, { wash, pressure } = layer;
    const full = q.len / k;
    // a flat brush lays a band, not a row of discs: how far it runs past a step's two ends, at its middle and per px out from it
    const past = flat ? 0.7 : 1.2, lean = flat ? 0.1 : 0.16;
    for (let i = from; i < to; i++) {
      const ax = x[i - 1], ay = y[i - 1], bx = x[i], by = y[i], r = Math.max(rad[i - 1], rad[i]) + 1;
      const dx = bx - ax, dy = by - ay, dd = dx * dx + dy * dy || 1e-6, dl = Math.sqrt(dd), band = flat || wash;
      let rx = r, ry = r;
      if (band && dd > 1e-4) {
        const e = past + r * lean, c = Math.abs(dx / dl), s = Math.abs(dy / dl);
        rx = Math.min(r, e * c + r * s); ry = Math.min(r, e * s + r * c);
      }
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - rx)), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + rx));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by) - ry)), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by) + ry));
      if (x0 > x1 || y0 > y1) continue; // off the sheet
      for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
        const o = py * W + px;
        if (mask && mask[o] === 255) continue;
        const ux = px + 0.5 - ax, uy = py + 0.5 - ay, dot = ux * dx + uy * dy, t = clamp(dot / dd), ex = ux - dx * t, ey = uy - dy * t;
        const d = Math.sqrt(ex * ex + ey * ey), R = lerp(rad[i - 1], rad[i], t);
        if (d > R + 1) continue;
        if (band) { const run = dot / dl, e = past + d * lean; if (run < -e || run > dl + e) continue; }
        // where in the brush this is: −1 to 1 across it, e from its middle to its edge; s along the stroke, in units
        const side = (dx * uy - dy * ux) / dl / R, e = d / R, s = lerp(way[i - 1], way[i], t) / k;
        let v = lerp(pr[i - 1], pr[i], t);
        if (!wash) {
          if ((0.8 - e) * R < 0.5) {
            const edge = 0.9 + 0.1 * noise1(s * 0.9 + sd + (side > 0 ? 40 : 0)) - 0.1 * noise1(s * 2.6 + sd + (side > 0 ? 90 : 0));
            v *= clamp((edge - e) * R + 0.5);
          }
          if (scrape) { const g = noise1(side * 7 + sd * 3); v *= 1 - 0.95 * smooth(g + 0.05, g + 0.3, smooth(0.45, 1.05, late ? 1 - s / full : s / full) * scrape); }
        } else {
          const hair = noise1(side * 9 + sd * 3), fine = noise1(side * 26 + sd);
          let rim = 0; // the wash pools a little at the brush's edge
          if (e > 0.76 || (0.86 - e) * R < 0.5) {
            const edge = 0.96 - 0.1 * noise1(s * 0.35 + sd + (side > 0 ? 40 : 0));
            v *= clamp((edge - e) * R + 0.5);
            rim = smooth(edge - 0.1, edge - 0.02, e);
          }
          if (s < 3) { const on = 0.2 + 2.2 * hair; v *= smooth(on - 0.5, on + 0.5, s); }
          if (s > full - 8.4) { const end = full - (0.4 + 5 * noise1(side * 7 + sd * 7) + 2 * fine); v *= 1 - smooth(end - 0.9, end + 0.9, s); }
          if (v <= 0) continue;
          const gone = smooth(0.35, 1, s / full) * dry;
          if (gone) { const gap = 0.6 * hair + 0.4 * fine; v *= 1 - smooth(gap, gap + 0.22, gone * 0.95); }
          v *= 0.66 + 0.34 * noise2(side * 6 + sd, s * 0.03) + 0.22 * rim;
        }
        if (mask) v *= 1 - mask[o] / 255;
        if (v > pressed[o]) { const more = v - pressed[o]; pressure[o] = wet ? Math.max(v, pressure[o] + 0.07 * more) : pressure[o] + more; pressed[o] = v; }
      }
      grow(q.box, x0, y0, x1, y1);
      grow(this.dirty, x0, y0, x1, y1);
    }
  }
}
