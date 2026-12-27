/**
 * sketchPen — the works page's second drawing tool: a fine pen, over the
 * brush, with the grain of the notebook's cover.
 *
 * It draws two things. A line, whose width breathes and whose end lifts. And a
 * grain, a mark swollen in its middle, as an ear of the cover's wheat is made
 * of; small print is grains in a row, a word at a time.
 *
 * Marks are queued in the order of the hand, and each grows from its foot, so
 * a drawing can be made in front of you. Everything is seeded in that order: a
 * drawing is the same every time, and moving one mark changes the hand of every
 * mark after it.
 */
import { clamp, lerp } from './motion';
import { hash, noise1, PAPER, smooth, tooth, type Point } from './sketchBrush';

/** What a mark is drawn in: `ink`; `thin`, for the smallest print; `hue`, the cover's one colour. */
export type Tone = 'ink' | 'thin' | 'hue';

export interface PenLook {
  tone?: Tone;
}

export interface PenLine extends PenLook {
  /** Its width, in cover units. */
  w?: number;
  /** How far the hand wanders. */
  wob?: number;
  /** What is left of the width where it lifts. */
  end?: number;
  /** Back to where it began. */
  close?: boolean;
}

export interface PenOptions extends Record<Tone, string> {
  /** Canvas px to a cover unit. */
  k: number;
  seed: number;
}

interface Clip {
  path: Path2D;
  rule: CanvasFillRule;
}

interface Mark {
  /** When the hand gets to it, and how long it takes. */
  at: number;
  cost: number;
  clip: Clip[];
  paint: (g: CanvasRenderingContext2D, t: number) => void;
}

const rgb = (hex: string): number[] => [1, 3, 5].map((a) => parseInt(hex.slice(a, a + 2), 16));

/** Each colour once, in the paper's tooth: the hollows take a little less of it. */
const inks = new Map<string, HTMLCanvasElement>();
function inkOf(hex: string): HTMLCanvasElement {
  const old = inks.get(hex);
  if (old) return old;
  const N = 256, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d')!, im = g.createImageData(N, N), [r, gr, b] = rgb(hex), T = tooth();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4;
    im.data[o] = r; im.data[o + 1] = gr; im.data[o + 2] = b;
    im.data[o + 3] = 255 * (0.76 + 0.24 * smooth(0.02, 0.5, T(x, y)));
  }
  g.putImageData(im, 0, 0);
  inks.set(hex, c);
  return c;
}

/** One drawing's lines: queue them, then `draw` as much of them as you like. */
export class Pen {
  private k: number;
  private seed: number;
  /** The marks that are finished. */
  private kept = document.createElement('canvas');
  private b: CanvasRenderingContext2D;
  private ink: Record<Tone, CanvasPattern>;
  private queue: Mark[] = [];
  private total = 0;
  private done = 0;
  private clip: Clip[] = [];
  private n = 0;

  constructor({ k, seed, ink, thin, hue }: PenOptions) {
    this.k = k;
    this.seed = seed;
    this.kept.width = Math.round((192 + 2 * PAPER) * k);
    this.kept.height = Math.round((120 + 2 * PAPER) * k);
    const b = (this.b = this.kept.getContext('2d')!), pattern = (hex: string) => b.createPattern(inkOf(hex), 'repeat')!;
    this.ink = { ink: pattern(ink), thin: pattern(thin), hue: pattern(hue) };
  }

  // ─── the hand ───

  /** This hand's next number, 0 to 1. */
  r(): number { return hash(this.seed * 51.3 + ++this.n * 3.7 + 0.31); }

  /** While `draw` runs, the pen stays off these shapes. */
  off(shapes: Point[][], draw: () => void): this { return this.clipped(shapes.map((s) => ({ path: this.path(s, true), rule: 'evenodd' })), draw); }

  /** While `draw` runs, it stays inside this one. */
  within(shape: Point[], draw: () => void): this { return this.clipped([{ path: this.path(shape), rule: 'nonzero' }], draw); }

  private clipped(c: Clip[], draw: () => void): this {
    const old = this.clip;
    this.clip = [...old, ...c];
    draw();
    this.clip = old;
    return this;
  }

  /** A shape's outline on the canvas; `out`, everything but the shape. */
  private path(P: Point[], out = false): Path2D {
    const p = new Path2D(), { k } = this;
    if (out) p.rect(-9, -9, this.kept.width + 18, this.kept.height + 18);
    P.forEach(([x, y], i) => { if (i) p.lineTo((x + PAPER) * k, (y + PAPER) * k); else p.moveTo((x + PAPER) * k, (y + PAPER) * k); });
    p.closePath();
    return p;
  }

  private put(cost: number, paint: Mark['paint']): this {
    this.queue.push({ at: this.total, cost, clip: this.clip, paint });
    this.total += cost;
    return this;
  }

  /** A line through points: x, y, x, y… */
  line(pts: number[], { w = 0.72, wob = 1, end = 0.7, close = false, tone = 'ink' }: PenLine = {}): this {
    const P: Point[] = [], X: number[] = [], Y: number[] = [], { k } = this, sd = this.r() * 900, ink = this.ink[tone];
    for (let i = 0; i < pts.length; i += 2) P.push([pts[i], pts[i + 1]]);
    if (close) P.push(P[0]);
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, ay] = P[i], [bx, by] = P[i + 1], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 1.1));
      for (let q = i ? 1 : 0; q <= m; q++) { X.push(lerp(ax, bx, q / m)); Y.push(lerp(ay, by, q / m)); }
    }
    const n = X.length, way = [0];
    for (let i = 1; i < n; i++) way.push(way[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]));
    const len = way[n - 1] || 1, amp = 0.17 * wob * Math.min(1, len / 14), L: Point[] = [], R: Point[] = [];
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, s = way[i];
      const off = (noise1(s * 0.05 + sd) - 0.5) * 2 * amp, lift = lerp(end, 1, clamp((len - s) / Math.min(9, len * 0.4)));
      const px = (X[i] + nx * off + PAPER) * k, py = (Y[i] + ny * off + PAPER) * k, h = Math.max(0.36, (w / 2) * (0.82 + 0.36 * noise1(s * 0.12 + sd * 3)) * lift * k);
      L.push([px + nx * h, py + ny * h]);
      R.push([px - nx * h, py - ny * h]);
    }
    return this.put(len ** 0.75 + 1, (g, t) => {
      const m = Math.max(2, Math.round(n * t));
      g.fillStyle = ink;
      g.beginPath();
      for (let i = 0; i < m; i++) g.lineTo(L[i][0], L[i][1]);
      for (let i = m - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
      g.fill();
    });
  }

  /** An outline. */
  box(P: Point[], look: PenLine = {}): this { return this.line(P.flat(), { close: true, end: 1, ...look }); }

  /** A grain, by its middle: how long, half its width, and its angle from upright. */
  grain(x: number, y: number, long: number, half: number, a: number, { tone = 'ink' }: PenLook = {}): this {
    const { k } = this, ink = this.ink[tone], sd = this.r() * 60, sin = Math.sin(a), cos = Math.cos(a), m = 9;
    const fx = (x - (sin * long) / 2 + PAPER) * k, fy = (y + (cos * long) / 2 + PAPER) * k;
    return this.put(0.5, (g, t) => {
      const L: Point[] = [], R: Point[] = [], reach = long * t * k, wide = half * Math.sqrt(t) * k;
      for (let i = 0; i <= m; i++) {
        const u = i / m, px = fx + sin * reach * u, py = fy - cos * reach * u, h = wide * Math.sin(Math.PI * clamp(u * 0.97 + 0.015)) ** 0.62 * (0.88 + 0.24 * noise1(u * 2.4 + sd));
        L.push([px - cos * h, py - sin * h]);
        R.push([px + cos * h, py + sin * h]);
      }
      g.fillStyle = ink;
      g.beginPath();
      for (const [u, v] of L) g.lineTo(u, v);
      for (let i = m; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
      g.fill();
    });
  }

  /** Small print, `h` high: single grains along a line, a word at a time. */
  words(a: Point, b: Point, h = 1, look: PenLook = {}): this {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), way = Math.atan2(b[0] - a[0], a[1] - b[1]);
    for (let s = 0; s < L - h * 0.8;) {
      const long = Math.min(h * (2 + 1.7 * this.r()), L - s), t = (s + long / 2) / L, lean = way - 0.13 + (this.r() * 2 - 1) * 0.07;
      this.grain(lerp(a[0], b[0], t), lerp(a[1], b[1], t), long, h * 0.42, lean, look);
      s += long + h * (this.r() < 0.22 ? 1.5 : 0.72);
    }
    return this;
  }

  /** A small thing that is solid. */
  solid(P: Point[], { tone = 'ink' }: PenLook = {}): this {
    const p = this.path(P), ink = this.ink[tone];
    return this.put(3, (g, t) => { g.globalAlpha = t; g.fillStyle = ink; g.fill(p); g.globalAlpha = 1; });
  }

  // ─── on the paper ───

  /** Draw up to `t` (0 to 1) of it over what is on `g`. True while there is more. */
  draw(t: number, g: CanvasRenderingContext2D): boolean {
    const { queue, total } = this, grow = total * 0.12, now = t >= 1 ? Infinity : t * (total + grow);
    const lay = (c: CanvasRenderingContext2D, m: Mark, q: number) => {
      c.save();
      for (const o of m.clip) c.clip(o.path, o.rule);
      m.paint(c, q);
      c.restore();
    };
    const part = (m: Mark) => clamp((now - m.at) / Math.max(m.cost, grow));
    // what is finished is kept; only what is growing is drawn again
    while (this.done < queue.length && part(queue[this.done]) >= 1) lay(this.b, queue[this.done++], 1);
    g.drawImage(this.kept, 0, 0);
    for (let i = this.done; i < queue.length && queue[i].at < now; i++) lay(g, queue[i], part(queue[i]));
    return this.done < queue.length;
  }
}
