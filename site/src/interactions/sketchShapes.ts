/**
 * sketchShapes — what the six drawings are cut from: the brush's three ways of
 * lying on the paper, and shapes with a hand's edge. In cover units.
 */
import { lerp } from './motion';
import { noise1, type Point, type StrokeOptions } from './sketchBrush';

/** A line of the brush, pressed. */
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

/** A shape, moved. */
export const shift = (P: Point[], [a, b]: Point): Point[] => P.map(([x, y]) => [x + a, y + b]);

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
