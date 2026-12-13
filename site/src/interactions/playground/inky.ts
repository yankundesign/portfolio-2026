/**
 * The ink characters' silhouettes.
 *
 * Six closed curves, r(θ) as a share of a radius; θ runs clockwise from the
 * right, and the top is −π/2. Thinking states wears one for each state, each
 * sender in the team's messages has one, and Rewind's handle changes between
 * four of them.
 */

/** r(θ) for one silhouette. `rot` turns the cog; the others ignore it. */
export type Silhouette = (th: number, rot: number) => number;

const TAU = Math.PI * 2;

let seed = 11;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

/** A superellipse: a and b its half-axes, n how square it is. */
const sup = (th: number, a: number, b: number, n: number) =>
  1 / (Math.abs(Math.cos(th) / a) ** n + Math.abs(Math.sin(th) / b) ** n) ** (1 / n);

/** The crumpled sheet's eleven corners. */
const VERT = Array.from({ length: 11 }, () => 0.8 + 0.3 * rnd());
const crumple: Silhouette = (th) => {
  const u = ((((th / TAU) % 1) + 1) % 1) * 11, i = Math.floor(u), a0 = (i / 11) * TAU, a1 = ((i + 1) / 11) * TAU, r0 = VERT[i], r1 = VERT[(i + 1) % 11];
  const x0 = r0 * Math.cos(a0), y0 = r0 * Math.sin(a0), ex = r1 * Math.cos(a1) - x0, ey = r1 * Math.sin(a1) - y0;
  return (x0 * ey - y0 * ex) / (Math.cos(th) * ey - Math.sin(th) * ex);   // where the ray meets the straight edge
};

export const SHAPES: Silhouette[] = [
  (th) => sup(th, 0.84, 1.06, 4.2),                                                              // 0: a page, standing
  (th) => 0.85 + 0.19 * Math.abs(Math.sin(2.5 * (th + 0.3))) ** 0.75,                            // 1: a cloud of five
  (th) => (1 + 0.07 * Math.sin(th)) * sup(th, 0.95, 1.02, 2),                                    // 2: an egg
  (th, rot) => 0.97 + (0.08 * Math.tanh(2.2 * Math.cos(8 * (th - rot)))) / Math.tanh(2.2),       // 3: a cog of eight
  crumple,                                                                                       // 4: the sheet, crumpled
  (th) => sup(th, 1.12, 0.9, 2.6),                                                               // 5: a pebble, at rest
];

/** Silhouette `k` as a closed path about (cx, cy), radius r, in n straight pieces. */
export function silhouette(k: number, cx: number, cy: number, r: number, n = 64): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const th = (i / n) * TAU, q = r * SHAPES[k](th, 0.2);
    d += `${i ? 'L' : 'M'}${(cx + q * Math.cos(th)).toFixed(2)} ${(cy + q * Math.sin(th)).toFixed(2)}`;
  }
  return `${d}Z`;
}
