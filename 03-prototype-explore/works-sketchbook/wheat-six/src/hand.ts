/**
 * The works page's sketches in the hand of the notebook's cover (Wheat and
 * train): its pen, and its grain. Nothing is filled flat.
 *
 * The rules, all taken from the cover:
 * - As many grains as can be seen from there: small print is a dot, a line of
 *   text is single grains, a heading is an ear lying down, a bar is an ear
 *   standing up.
 * - Marks stand apart: the ground shows between them.
 * - One breeze: every grain leans the same way, a little more or less.
 *
 * Marks are queued in the order of the hand, and each grows from its foot, so
 * a drawing can be made in front of you. It answers to what sketchSheet.ts asks
 * of a brush: `canvas`, and `draw(t)`.
 */
import clothUrl from '../../../../site/public/notebook/cover-archive.webp?inline';
import { clamp, lerp } from '../../../../site/src/interactions/motion';
import { hash, noise1, PAPER, smooth, tooth, type Point } from '../../../../site/src/interactions/sketchBrush';

export type Mode = 'pen' | 'grain' | 'cloth';
export type { Point };

/** Ink on the page, and the same ink thinned; paint on the cloth, thinned and full (the cover's own two). */
const INK = '#23326c', THIN = '#7680a8', QUIET = '#97a1c1', LIGHT = '#ece7da';
/** The breeze: what is upright leans this much. */
export const LEAN = 0.2;

export interface Look { tone?: 'ink' | 'thin' | 'hue'; }
export interface LineLook extends Look { w?: number; curve?: boolean; wob?: number; end?: number; close?: boolean }
interface Mark { at: number; cost: number; clip: Clip[]; paint: (g: CanvasRenderingContext2D, t: number) => void }
interface Clip { path: Path2D; rule: CanvasFillRule }

const rgb = (hex: string): number[] => [1, 3, 5].map((a) => parseInt(hex.slice(a, a + 2), 16));

/** One colour in the paper's tooth: the hollows take a little less of it. */
const paints = new Map<string, HTMLCanvasElement>();
function paint(hex: string, cloth = false): HTMLCanvasElement {
  const key = hex + cloth, old = paints.get(key);
  if (old) return old;
  const N = 256, c = document.createElement('canvas'), g = (c.width = c.height = N, c.getContext('2d')!), im = g.createImageData(N, N), [r, b, l] = rgb(hex), T = tooth();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4;
    im.data[o] = r; im.data[o + 1] = b; im.data[o + 2] = l;
    im.data[o + 3] = 255 * (cloth ? 0.9 + 0.1 * T(x, y) : 0.76 + 0.24 * smooth(0.02, 0.5, T(x, y)));
  }
  g.putImageData(im, 0, 0);
  paints.set(key, c);
  return c;
}

/** The cloth: a piece of the notebook's own cover, as photographed, at the size it has on the homepage. */
const photo = new Image();
photo.src = clothUrl;
/** Resolves once there is cloth to cut from. */
export const clothReady = photo.decode();
let piece: HTMLCanvasElement | null = null;
function cloth(): HTMLCanvasElement {
  if (piece) return piece;
  const N = 560, c = document.createElement('canvas'), g = (c.width = c.height = N, c.getContext('2d')!);
  // folded over at its middle both ways, so it repeats without a seam
  for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.setTransform(x, 0, 0, y, x < 0 ? N : 0, y < 0 ? N : 0); g.drawImage(photo, 330, 420, 450, 450, 0, 0, N / 2, N / 2); }
  return (piece = c);
}

export const inside = (P: Point[], x: number, y: number): boolean => {
  let on = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) on = !on;
  return on;
};
/** How far a point is from an outline. */
export const from = (P: Point[], x: number, y: number): number => {
  let d = Infinity;
  for (let i = 0; i < P.length; i++) {
    const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length], dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
    d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return d;
};

export interface FieldLook extends Look {
  /** How near a place is: 0 far (a dot), 1 near (a grain). */
  near: (x: number, y: number) => number;
  /** What the field keeps off, and by how much. */
  keep?: Point[][];
  room?: number;
  /** The way a grain lies there, from upright. */
  lie?: (x: number, y: number) => number;
  /** From one mark to the next, far and near; a near grain's length and half its width. */
  gap?: [number, number];
  size?: [number, number];
  edge?: number;
  /** Sown along the shape's edge first, so the shape is there. */
  rim?: boolean;
}

export class Hand {
  readonly canvas = document.createElement('canvas');
  private g: CanvasRenderingContext2D;
  private base = document.createElement('canvas');
  private b: CanvasRenderingContext2D;
  private queue: Mark[] = [];
  private total = 0;
  private clip: Clip[] = [];
  private n = 0;
  private done = 0;
  /** On the cloth, ink is paper-coloured. */
  private dark = false;

  constructor(readonly k: number, readonly seed: number, readonly mode: Mode, readonly hue: string, readonly hueLight: string) {
    for (const c of [this.canvas, this.base]) { c.width = Math.round((192 + 2 * PAPER) * k); c.height = Math.round((120 + 2 * PAPER) * k); }
    this.g = this.canvas.getContext('2d')!;
    this.b = this.base.getContext('2d')!;
  }

  // ─── the hand ───

  r(): number { return hash(this.seed * 51.3 + ++this.n * 3.7 + 0.31); }
  /** Around nought: −k to k. */
  j(k: number): number { return (this.r() * 2 - 1) * k; }

  private path(P: Point[], out = false): Path2D {
    const p = new Path2D(), { k } = this;
    if (out) p.rect(-9, -9, this.canvas.width + 18, this.canvas.height + 18);
    P.forEach(([x, y], i) => { if (i) p.lineTo((x + PAPER) * k, (y + PAPER) * k); else p.moveTo((x + PAPER) * k, (y + PAPER) * k); });
    p.closePath();
    return p;
  }

  /** While `draw` runs, the pen stays off these shapes, or inside this one. */
  off(shapes: Point[][], draw: () => void): this { return this.clipped(shapes.map((s) => ({ path: this.path(s, true), rule: 'evenodd' as const })), draw); }
  within(shape: Point[], draw: () => void): this { return this.clipped([{ path: this.path(shape), rule: 'nonzero' }], draw); }
  private clipped(c: Clip[], draw: () => void): this { const old = this.clip; this.clip = [...old, ...c]; draw(); this.clip = old; return this; }

  private put(cost: number, fn: Mark['paint']): this { this.queue.push({ at: this.total, cost, clip: this.clip, paint: fn }); this.total += cost; return this; }
  private fill({ tone = 'ink' }: Look): CanvasPattern {
    const hex = tone === 'hue' ? (this.dark ? this.hueLight : this.hue) : this.dark ? (tone === 'ink' ? LIGHT : QUIET) : tone === 'ink' ? INK : THIN;
    return this.g.createPattern(paint(hex, this.dark), 'repeat')!;
  }

  /** The pen: x, y, x, y… Its width breathes, and its end lifts. */
  line(pts: number[], { w = 0.72, curve = false, wob = 1, end = 0.7, close = false, ...look }: LineLook = {}): this {
    const P: Point[] = [], X: number[] = [], Y: number[] = [], { k } = this, sd = this.r() * 900, ink = this.fill(look);
    for (let i = 0; i < pts.length; i += 2) P.push([pts[i], pts[i + 1]]);
    if (close) P.push(P[0]);
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], m = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.1));
      for (let q = i ? 1 : 0; q <= m; q++) {
        const t = q / m, f = (d: 0 | 1) => (curve ? 0.5 * (2 * b[d] + (c[d] - a[d]) * t + (2 * a[d] - 5 * b[d] + 4 * c[d] - e[d]) * t * t + (3 * b[d] - a[d] - 3 * c[d] + e[d]) * t * t * t) : lerp(b[d], c[d], t));
        X.push(f(0)); Y.push(f(1));
      }
    }
    const n = X.length, way = [0];
    for (let i = 1; i < n; i++) way.push(way[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]));
    const len = way[n - 1] || 1, amp = 0.17 * wob * Math.min(1, len / 14), L: Point[] = [], R: Point[] = [];
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, s = way[i];
      const o = (noise1(s * 0.05 + sd) - 0.5) * 2 * amp, h = (w / 2) * (0.82 + 0.36 * noise1(s * 0.12 + sd * 3)) * lerp(end, 1, clamp((len - s) / Math.min(9, len * 0.4)));
      const px = (X[i] + nx * o + PAPER) * k, py = (Y[i] + ny * o + PAPER) * k, H = Math.max(0.36, h * k);
      L.push([px + nx * H, py + ny * H]); R.push([px - nx * H, py - ny * H]);
    }
    return this.put(len ** 0.75 + 1, (g, t) => {
      const m = Math.max(2, Math.round(n * t));
      g.fillStyle = ink; g.beginPath();
      for (let i = 0; i < m; i++) g.lineTo(L[i][0], L[i][1]);
      for (let i = m - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
      g.fill();
    });
  }

  /** One grain from its foot: how long, half its width, its angle from upright, how much it turns by its tip. */
  private seedAt(g: CanvasRenderingContext2D, x: number, y: number, long: number, half: number, a: number, bow: number, sd: number): void {
    const { k } = this, L: Point[] = [], R: Point[] = [], m = 9;
    let px = (x + PAPER) * k, py = (y + PAPER) * k;
    for (let i = 0; i <= m; i++) {
      const t = i / m, d = a + bow * t, h = half * k * Math.sin(Math.PI * clamp(t * 0.97 + 0.015)) ** 0.62 * (0.88 + 0.24 * noise1(t * 2.4 + sd));
      L.push([px - Math.cos(d) * h, py - Math.sin(d) * h]); R.push([px + Math.cos(d) * h, py + Math.sin(d) * h]);
      px += (Math.sin(d) * long * k) / m; py -= (Math.cos(d) * long * k) / m;
    }
    g.beginPath();
    for (const [u, v] of L) g.lineTo(u, v);
    for (let i = m; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
    g.fill();
  }

  /** A grain, by its middle. */
  grain(x: number, y: number, long: number, half: number, a = LEAN, { bow = 0, ...look }: Look & { bow?: number } = {}): this {
    const ink = this.fill(look), sd = this.r() * 60, fx = x - (Math.sin(a + bow / 2) * long) / 2, fy = y + (Math.cos(a + bow / 2) * long) / 2;
    return this.put(0.5, (g, t) => { g.fillStyle = ink; this.seedAt(g, fx, fy, long * t, half * Math.sqrt(t), a, bow, sd); });
  }

  /** A dot. */
  dot(x: number, y: number, r: number, look: Look = {}): this { return this.grain(x, y, r * 2.2, r, LEAN + this.j(0.8), look); }

  /**
   * An ear, from its foot to its tip: grains in pairs up an axis, each side half
   * a step behind the other (the cover's own construction). `stem` is how much
   * of it is bare.
   */
  ear(a: Point, b: Point, half: number, { stem = 0, bow = 0, ...look }: Look & { stem?: number; bow?: number } = {}): this {
    const ink = this.fill(look), long = Math.hypot(b[0] - a[0], b[1] - a[1]) * (1 + (bow * bow) / 24), way = Math.atan2(b[0] - a[0], a[1] - b[1]) - bow / 2, sd = this.r() * 90;
    const at = (s: number): [number, number, number] => { let x = a[0], y = a[1]; const m = 8; for (let i = 0; i < m; i++) { const d = way + bow * ((i + 0.5) / m) * (s / long); x += (Math.sin(d) * s) / m; y -= (Math.cos(d) * s) / m; } return [x, y, way + (bow * s) / long]; };
    const P = 1.06 * half, foot = long * stem, n = Math.max(2, Math.floor((long - foot - half * 0.9) / P)), step = (long - foot - half * 1.15) / n;
    if (stem) this.line([...at(0).slice(0, 2), ...at(foot * 0.6).slice(0, 2), ...at(foot + step).slice(0, 2)], { w: 0.55, wob: 0.3, end: 1, ...look });
    return this.put(1 + n * 0.5, (g, t) => {
      g.fillStyle = ink;
      for (let i = 0; i < n * 2; i++) {
        const show = clamp((t * (n * 2 + 5) - i) / 5);
        if (!show) break;
        const s = i % 2 ? 1 : -1, u = (Math.floor(i / 2) + (i % 2 ? 0.5 : 0)) / n, h = hash(i * 3.1 + sd), h2 = hash(i * 7.7 + sd), big = half * lerp(0.82, 1, smooth(0, 0.25, u)) * lerp(1, 0.68, smooth(0.5, 1, u)) * (0.92 + 0.16 * h2);
        const [x, y, d] = at(foot + u * (long - foot - half * 1.15) - half * 0.1), q = d + s * (0.36 + 0.26 * (h - 0.5));
        this.seedAt(g, x + Math.cos(d) * s * 0.3 * big, y + Math.sin(d) * s * 0.3 * big, 1.5 * big * show, 0.4 * big, q, -s * 0.16, h * 60);
      }
      if (t > 0.9) { const [x, y, d] = at(long - half * 1.1); this.seedAt(g, x, y, half * 1.1, half * 0.27, d, 0, sd); }
    });
  }

  // ─── what a screen is made of ───

  /** A line of text: single grains along it, a word at a time. */
  words(a: Point, b: Point, h = 1, look: Look = {}): this {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), way = Math.atan2(b[0] - a[0], a[1] - b[1]);
    for (let s = 0; s < L - h * 0.8;) {
      const long = Math.min(h * (2 + 1.7 * this.r()), L - s), m = s + long / 2;
      this.grain(lerp(a[0], b[0], m / L), lerp(a[1], b[1], m / L), long, h * 0.42, way - 0.13 + this.j(0.07), look);
      s += long + h * (this.r() < 0.22 ? 1.5 : 0.72);
    }
    return this;
  }

  /** Small print: dots. */
  print(a: Point, b: Point, r = 0.42, look: Look = {}): this {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = r; s < L; s += r * 3.3) this.dot(lerp(a[0], b[0], s / L), lerp(a[1], b[1], s / L), r, look);
    return this;
  }

  /** A heading: an ear lying down. */
  title(a: Point, b: Point, half: number, look: Look = {}): this { return this.ear(a, b, half, look); }

  /** An outline. */
  box(P: Point[], look: LineLook = {}): this { return this.line(P.flat(), { close: true, end: 1, ...look }); }

  /** A small thing that is solid. */
  solid(P: Point[], look: Look = {}): this { const p = this.path(P), ink = this.fill(look); return this.put(3, (g, t) => { g.globalAlpha = t; g.fillStyle = ink; g.fill(p); g.globalAlpha = 1; }); }

  /** A field sown in a shape: a dot far off, a grain near by, none cut by the edge. */
  field(shape: Point[], { near, keep = [], room = 1.5, lie, gap = [2.5, 4.9], size = [3.9, 0.82], edge = 0.15, rim: hem = true, tone = 'thin' }: FieldLook): this {
    const xs = shape.map((p) => p[0]), ys = shape.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    // what is sown, kept by squares as wide as the widest gap, so a grain asks only its neighbours for room
    const W = Math.max(...gap), beds = new Map<number, Point[]>(), bed = (x: number, y: number) => Math.floor(x / W) * 4096 + Math.floor(y / W);
    const taken = (x: number, y: number, g: number) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (beds.get(bed(x + a * W, y + b * W))?.some((o) => Math.hypot(o[0] - x, o[1] - y) < g)) return true; return false; };
    const out: [number, number, number][] = [], s0 = this.seed * 71 + ++this.n, tries = Math.min(26000, Math.round((x1 - x0) * (y1 - y0) * 3.4));
    // along the edge first, evenly, so the shape is there; then wherever there is room
    const rim: Point[] = [];
    if (hem) for (let i = 0; i < shape.length; i++) { const [ax, ay] = shape[i], [bx, by] = shape[(i + 1) % shape.length], L = Math.hypot(bx - ax, by - ay), m = Math.ceil(L / 0.35); for (let q = 0; q < m; q++) { const t = q / m, x = lerp(ax, bx, t), y = lerp(ay, by, t), h = edge + lerp(0.5, size[0] * 0.45, clamp(near(x, y))) + 0.05, nx = -(by - ay) / L, ny = (bx - ax) / L, side = inside(shape, x + nx * 0.4, y + ny * 0.4) ? 1 : -1; rim.push([x + nx * h * side, y + ny * h * side]); } }
    for (let i = 0; i < rim.length + tries; i++) {
      const x = i < rim.length ? rim[i][0] : lerp(x0, x1, hash(s0 + i * 2.13)), y = i < rim.length ? rim[i][1] : lerp(y0, y1, hash(s0 + 5000 + i * 3.71));
      if (!inside(shape, x, y)) continue;
      const n = clamp(near(x, y)), g = lerp(gap[0], gap[1], n), reach = edge + lerp(0.5, size[0] * 0.45, n);
      if (taken(x, y, g) || from(shape, x, y) < reach * 0.8) continue;
      if (keep.some((K) => inside(K, x, y) || from(K, x, y) < room + reach * 0.7)) continue;
      out.push([x, y, n]); const b = bed(x, y); if (!beds.get(b)?.push([x, y])) beds.set(b, [[x, y]]);
    }
    out.sort((a, b) => a[2] - b[2]);
    for (const [x, y, n] of out) {
      const a = (lie ? lie(x, y) : LEAN + 0.5 * (noise1(x * 0.05 + y * 0.07 + this.seed) - 0.5)) + this.j(0.14), q = 0.88 + 0.24 * this.r();
      if (n < 0.3) this.dot(x, y, lerp(0.42, 0.66, n / 0.3) * q, { tone });
      else { const t = (n - 0.3) / 0.7; this.grain(x, y, lerp(1.7, size[0], t) * q, lerp(0.6, size[1], t), a, { tone, bow: this.j(0.25) }); }
    }
    return this;
  }

  /**
   * The thing in front. Pen: its outline. Grain: a field, sown round what it
   * says (`keep`). Cloth: a piece of the cover, and what it says is on it.
   */
  front(shape: Point[], near: FieldLook['near'], keep: Point[][], says: () => void, { runs = false, ...look }: Partial<FieldLook> & { runs?: boolean } = {}): this {
    if (this.mode === 'cloth') {
      const p = this.path(shape), fill = this.g.createPattern(cloth(), 'repeat')!, ys = shape.map((q) => q[1]), y0 = (Math.min(...ys) + PAPER) * this.k, y1 = (Math.max(...ys) + PAPER) * this.k;
      this.put(26, (g, t) => { g.save(); g.beginPath(); g.rect(0, y0 - 2, this.canvas.width, (y1 - y0 + 4) * t); g.clip(); g.fillStyle = fill; g.fill(p); g.restore(); });
      this.dark = true; says(); this.dark = false;
      return this;
    }
    if (this.mode === 'grain') this.field(shape, { near, keep, ...look });
    // what goes on past the foot of the cover has no lower edge: its outline starts and ends there
    if (this.mode === 'pen') { if (runs) this.line(shape.flat(), { w: 0.85, end: 1 }); else this.box(shape, { w: 0.85 }); }
    says();
    return this;
  }

  // ─── on the paper ───

  /** Draw up to `t` (0 to 1) of it. True while there is more. */
  draw(t = 1): boolean {
    const { g, b, queue, total } = this, grow = total * 0.12, now = t >= 1 ? Infinity : t * (total + grow);
    const lay = (c: CanvasRenderingContext2D, m: Mark, q: number) => { c.save(); for (const o of m.clip) c.clip(o.path, o.rule); m.paint(c, q); c.restore(); };
    const part = (m: Mark) => clamp((now - m.at) / Math.max(m.cost, grow));
    // what is finished is kept; only what is growing is drawn again
    while (this.done < queue.length && part(queue[this.done]) >= 1) lay(b, queue[this.done++], 1);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.drawImage(this.base, 0, 0);
    for (let i = this.done; i < queue.length && queue[i].at < now; i++) lay(g, queue[i], part(queue[i]));
    return this.done < queue.length;
  }
}
