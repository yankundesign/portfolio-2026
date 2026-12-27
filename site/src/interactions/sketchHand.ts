/**
 * sketchHand — what the works page's sketches are drawn with: the brush and
 * the pen, on one sheet. Line and wash, as Raoul Dufy worked, whose painting
 * the notebook's cover is after.
 *
 * The rules, the same for all six:
 * - The brush comes first and is loose. It gives the shade (thinned ink) to the
 *   one thing in front, the colour, and the headings, each one stroke that runs dry.
 * - The pen comes second and is exact. It draws every edge where the cover has it.
 * - The two don't meet: the shade lies a little to the right of its line and
 *   under it, by the same step everywhere (`STEP`), so the light is always top left.
 * - What can be read from here is a curve of the pen; small print is single grains.
 */
import { clamp } from './motion';
import { Brush, hash, PAPER, type BrushOptions, type Point, type Shape, type StrokeOptions } from './sketchBrush';
import { Pen, type PenLook } from './sketchPen';
import { cut, FLAT, LINE, shift } from './sketchShapes';

/** From a line to its shade, in cover units. */
const STEP: Point = [1.5, 1.3];

export interface HandOptions extends BrushOptions {
  /** The pen's colour for the smallest print. */
  thin: string;
}

export interface ShadeOptions {
  /** The thinned ink, or the cover's colour. */
  l?: 'fill' | 'hue';
  /** The way the strokes go (down the page), and how wide the brush is. */
  dir?: number;
  w?: number;
  /** How dry the brush runs by the end. */
  dry?: number;
  /** The thing goes on past the foot of the cover, and the brush with it. */
  runs?: boolean;
  /** On its line, not a step off it. */
  on?: boolean;
}

export interface SweepOptions {
  l?: 'fill' | 'hue';
  step?: Point;
  open?: Shape[];
}

export interface WritingOptions extends PenLook {
  /** How high the wave is, and how quick. */
  amp?: number;
  pace?: number;
  w?: number;
}

/** One drawing: queue what the brush and the pen do, then `draw` as much of it as you like. */
export class Hand {
  /** The drawing with its paper: (192 + 2 · PAPER) × (120 + 2 · PAPER) units. */
  readonly canvas = document.createElement('canvas');
  readonly brush: Brush;
  readonly pen: Pen;
  private g: CanvasRenderingContext2D;

  constructor({ thin, ...o }: HandOptions) {
    this.brush = new Brush(o);
    this.pen = new Pen({ k: o.k, seed: o.seed, ink: o.ink, thin, hue: o.hue });
    this.canvas.width = Math.round((192 + 2 * PAPER) * o.k);
    this.canvas.height = Math.round((120 + 2 * PAPER) * o.k);
    this.g = this.canvas.getContext('2d')!;
  }

  /**
   * The brush over a shape, and off what is left `open` in it: strokes side by
   * side along `dir`, each running dry at its own place.
   */
  shade(shape: Point[], open: Shape[] = [], { l = 'fill', dir = Math.PI / 2, w = 13, dry = 0.35, runs = false, on = false }: ShadeOptions = {}): this {
    const P = on ? shape : shift(shape, STEP), c = Math.cos(dir), s = Math.sin(dir), U = P.map(([x, y]) => x * c + y * s), V = P.map(([x, y]) => -x * s + y * c);
    const u0 = Math.min(...U) - 1.5, u1 = Math.max(...U), v0 = Math.min(...V), v1 = Math.max(...V), n = Math.max(1, Math.round((v1 - v0) / w)), wide = ((v1 - v0) / n) * 1.13;
    this.brush.within([cut(P, 0.45)], open);
    for (let i = 0; i < n; i++) {
      const v = v0 + ((i + 0.5) * (v1 - v0)) / n, e = u1 + (runs ? 2.5 : 3.4) - 3.4 * hash(i * 5.1 + v0);
      this.brush.line([u0 * c - v * s, u0 * s + v * c, e * c - v * s, e * s + v * c], { ...FLAT, l, p: l === 'hue' ? 1 : 0.95, dry, w: wide, wob: 0.5, vary: 0.08 });
    }
    this.brush.anywhere();
    return this;
  }

  /** Several small things in one go: a single stroke, `w` wide, through all of them. One by one, strokes this short break up. */
  sweep(shapes: Point[][], pts: number[], w: number, { l = 'fill', step = STEP, open = [] }: SweepOptions = {}): this {
    this.brush.within(shapes.map((P) => cut(shift(P, step), 0.25)), open).line(pts, { l, w, p: 1, dry: 0.12, head: 0, tail: 1 }).anywhere();
    return this;
  }

  /** A heading: one stroke of the brush, running dry. */
  heading(a: Point, b: Point, w: number, o: StrokeOptions = {}): this {
    this.brush.line([...a, ...b], { ...LINE, w, flat: true, head: 0, tail: 1, scrape: 1, ...o });
    return this;
  }

  /** Writing: a wave of the pen. */
  writing(a: Point, b: Point, { amp = 0.95, pace = 0.62, w = 0.85, ...look }: WritingOptions = {}): this {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / L, y = (b[1] - a[1]) / L, Q: number[] = [], ph = this.pen.r() * 1.5;
    for (let s = 0; s <= L; s += 1.1) {
      const v = -Math.sin(s * pace + ph) * amp * (0.8 + 0.4 * hash(Math.floor((s * pace) / 6.28) + a[1])) * clamp(s / 2 + 0.3);
      Q.push(a[0] + x * s - y * v, a[1] + y * s + x * v);
    }
    this.pen.line(Q, { w, wob: 0.5, end: 0.45, ...look });
    return this;
  }

  /** Draw up to `t` (0 to 1) of the sheet, the brush first, then the pen over it; for a while both are at it. True while there is more. */
  draw(t = 1): boolean {
    const { g, brush, canvas } = this, wet = brush.draw(t >= 1 ? 1 : clamp(t / 0.62));
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(brush.canvas, 0, 0);
    return this.pen.draw(t >= 1 ? 1 : clamp((t - 0.3) / 0.7), g) || wet;
  }
}
