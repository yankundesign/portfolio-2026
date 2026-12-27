/**
 * What the works page's sketches were cut from before Line and wash went on the site: kept so Now can be built.
 *
 * sketchShapes — what the six drawings are cut from: shapes with a hand's
 * edge, writing as a wave, and the filled shape itself. In cover units.
 */
import { lerp } from '../../../../site/src/interactions/motion';
import { noise1, type Brush, type Point, type Shape, type StrokeOptions } from '../../../../site/src/interactions/sketchBrush';

/** A line of the brush, pressed: what everything round the filled shape is drawn with. */
export const LINE: StrokeOptions = { p: 1.2 };
/** The same brush held flat: a band with square ends. */
export const FLAT: StrokeOptions = { ...LINE, flat: true, head: 0, tail: 1 };
/** A stroke as heavy at its end as at its start. */
export const EVEN: StrokeOptions = { ...LINE, head: 0, tail: 1 };

export const rect = (x0: number, y0: number, x1: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** A rectangle with round corners. */
export const round = (x0: number, y0: number, x1: number, y1: number, r: number): Point[] => {
  const P: Point[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]]) {
    for (let i = 0; i <= 8; i++) { const t = ((a + i * 11.25) * Math.PI) / 180; P.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  }
  return P;
};

/** An outline cut by hand: straight, but not ruled. `a` is how far the scissors stray. */
export const cut = (Q: Point[], a = 0.35): Point[] => {
  const P: Point[] = [], sd = Q[0][0] * 7.3 + Q[0][1] * 3.1;
  Q.forEach(([ax, ay], q) => {
    const [bx, by] = Q[(q + 1) % Q.length], L = Math.hypot(bx - ax, by - ay) || 1, n = Math.max(1, Math.round(L / 1.6)), nx = -(by - ay) / L, ny = (bx - ax) / L;
    for (let i = 0; i < n; i++) {
      const t = i / n, o = (noise1(i * 0.7 + sd + q * 31) - 0.5) * 2 * a;
      P.push([lerp(ax, bx, t) + nx * o, lerp(ay, by, t) + ny * o]);
    }
  });
  return P;
};

/** A band from a to b, `h` high. With `amp` it is a line of writing: a wave, `b` its pace. */
export const band = (ax: number, ay: number, bx: number, by: number, h: number, amp = 0, b = 0.6): Point[] => {
  const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, T: Point[] = [], B: Point[] = [], sd = ax + ay * 3;
  for (let s = 0; s <= L; s += amp ? 0.5 : 0.8) {
    const v = -Math.sin(s * b) * amp, m = -Math.cos(s * b) * amp * b, q = Math.hypot(1, m), e = h / 2 + 0.22 * (noise1(s * 0.6 + sd) - 0.5) * Math.min(1, h);
    const put = (g: number): Point => { const S = s - (m / q) * g, V = v + g / q; return [ax + ux * S - uy * V, ay + uy * S + ux * V]; };
    T.push(put(-e)); B.unshift(put(e));
  }
  return [...T, ...B];
};

/** Writing, as a wave of the brush. */
export const write = (d: Brush, x0: number, x1: number, y: number, o: StrokeOptions = {}): void => {
  const Q: number[] = [];
  for (let x = x0; x <= x1; x += 4) Q.push(x, y + Math.sin((x - x0) * 0.4) * 1.3);
  d.line(Q, { ...LINE, w: 2.2, curve: true, wob: 0.4, scrape: 0.6, ...o });
};

export interface FillOptions {
  /** The way the strokes go (down the page), and how wide the brush is. */
  dir?: number;
  w?: number;
  /** How far the scissors stray. */
  a?: number;
  /** The thing goes on past the foot of the cover, and the brush runs dry there. */
  runs?: boolean;
  /** In the full ink of the lines, not the thinned one. */
  solid?: boolean;
}

/**
 * The filled shape: wide strokes, side by side along `dir`, that stop at its
 * edge and go round what it says (`open`). In thinned ink they barely overlap,
 * so the seams stay quiet.
 */
export const fill = (d: Brush, shape: Point[], open: Shape[], { dir = Math.PI / 2, w = 15, a = 0.4, runs = false, solid = false }: FillOptions = {}): void => {
  const o: StrokeOptions = solid ? FLAT : { ...FLAT, l: 'fill', p: 0.95, dry: 0.1 }, wide = solid ? w : w * 1.12;
  const c = Math.cos(dir), s = Math.sin(dir), U = shape.map(([x, y]) => x * c + y * s), V = shape.map(([x, y]) => -x * s + y * c);
  const u0 = Math.min(...U) - 3, u1 = Math.max(...U) + (solid || runs ? 3 : 10), v0 = Math.min(...V), v1 = Math.max(...V);
  const n = Math.ceil((v1 - v0) / (wide * (solid ? 0.86 : 0.89)));
  d.within([cut(shape, a)], open);
  for (let i = 0; i < n; i++) {
    const v = v0 + ((i + 0.5) * (v1 - v0)) / n;
    d.line([u0 * c - v * s, u0 * s + v * c, u1 * c - v * s, u1 * s + v * c], { ...o, w: wide, wob: 0.3, vary: 0.05 });
  }
  d.anywhere();
};
