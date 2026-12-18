/**
 * sketchPen — the works page's drawing tools: the paper's tooth, and the pen.
 *
 * The tooth is noise, blurred a little and then ranked, so a pressure of p
 * covers exactly a fraction p of the paper. The pen is a brush pen's line: its
 * width breathes with the hand, it starts heavy, ends light, and runs a little
 * past its corner. Everything is seeded, so a drawing is the same drawing
 * every time it is made.
 */
import { clamp, lerp } from './motion';

export const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const hash = (i: number): number => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

export const noise1 = (x: number): number => {
  const i = Math.floor(x), f = x - i;
  return lerp(hash(i), hash(i + 1), f * f * (3 - 2 * f));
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

const N = 256;
let TOOTH: Float32Array | null = null;

/** The ranked noise, made the first time a sheet asks for it (never on a page that draws nothing). */
function grain(): Float32Array {
  if (TOOTH) return TOOTH;
  const r = rng(7), a = new Float32Array(N * N), b = new Float32Array(N * N);
  const w = (i: number) => (i + N) % N;
  for (let i = 0; i < a.length; i++) a[i] = r();
  const near = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 1], [-1, -1, 1], [1, -1, 1], [-1, 1, 1]];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = a[y * N + x] * 4;
    for (const [dx, dy, k] of near) v += a[w(y + dy) * N + w(x + dx)] * k;
    b[y * N + x] = v;
  }
  const order = Array.from(b.keys()).sort((i, j) => b[i] - b[j]);
  order.forEach((k, rank) => { a[k] = rank / order.length; });
  TOOTH = a;
  return a;
}

/** The paper's tooth at a point: 0 is a hollow that takes crayon last, 1 a peak that takes it first. */
export function tooth(): (x: number, y: number) => number {
  const T = grain();
  return (x, y) => T[((y | 0) & (N - 1)) * N + ((x | 0) & (N - 1))];
}

export interface Stroke {
  /** Its length along the hand's path, in px. */
  len: number;
  /** Half the ink where the pen is held lightly (construction lines). */
  soft?: number;
  /** Fill the stroke's outline up to `t` of its length. */
  draw(g: CanvasRenderingContext2D, t?: number): void;
}

export interface StrokeOptions {
  w?: number;
  seed?: number;
  /** A straight line runs this far past both its ends. */
  over?: number;
  curve?: boolean;
  wob?: number;
  tail?: number;
}

export function stroke(pts: number[][], { w = 2, seed = 1, over = 0, curve = false, wob = 1, tail = 0.55 }: StrokeOptions = {}): Stroke {
  const r = rng(seed * 97 + 3);
  let P = pts.map((p) => [p[0], p[1]]);
  if (over && P.length === 2) {
    const [a, b] = P, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, s = over * (0.4 + r()), e = over * (0.4 + r());
    P = [[a[0] - ux * s, a[1] - uy * s], [b[0] + ux * e, b[1] + uy * e]];
  }
  const X: number[] = [], Y: number[] = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.6));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n;
      if (!curve) { X.push(lerp(b[0], c[0], t)); Y.push(lerp(b[1], c[1], t)); continue; }
      const q = (p0: number, p1: number, p2: number, p3: number) =>
        0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
      X.push(q(a[0], b[0], c[0], e[0])); Y.push(q(a[1], b[1], c[1], e[1]));
    }
  }
  const n = X.length, LX: number[] = [], LY: number[] = [], RX: number[] = [], RY: number[] = [], S: number[] = [0];
  let s = 0;
  let len = 0;
  for (let i = 1; i < n; i++) len += Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]);
  const sd = r() * 400, bow = (r() - 0.5) * Math.min(len * 0.012, 2.4) * wob;
  for (let i = 0; i < n; i++) {
    const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
    let nx = -(Y[i1] - Y[i0]), ny = X[i1] - X[i0];
    const L = Math.hypot(nx, ny) || 1;
    nx /= L; ny /= L;
    if (i) s += Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]);
    S[i] = s;
    const off = bow * Math.sin((Math.PI * s) / (len || 1)) + (noise1(s * 0.035 + sd) - 0.5) * 1.5 * wob, end = len - s;
    const hw = (w / 2) * (0.8 + 0.42 * noise1(s * 0.05 + sd * 2)) * (1 + 0.3 * Math.exp(-s / (w * 1.2))) * lerp(tail, 1, clamp(end / Math.max(8, len * 0.22)));
    LX.push(X[i] + nx * (off + hw)); LY.push(Y[i] + ny * (off + hw));
    RX.push(X[i] + nx * (off - hw)); RY.push(Y[i] + ny * (off - hw));
  }
  return {
    len,
    draw(g, t = 1) {
      if (t <= 0) return;
      const stop = t * len;
      let m = n - 1;
      if (t < 1) { m = 1; while (m < n - 1 && S[m] < stop) m++; }
      g.beginPath();
      g.moveTo(LX[0], LY[0]);
      for (let i = 1; i <= m; i++) g.lineTo(LX[i], LY[i]);
      const c = [(LX[m] + RX[m]) / 2, (LY[m] + RY[m]) / 2], a = Math.atan2(LY[m] - c[1], LX[m] - c[0]);
      g.arc(c[0], c[1], Math.hypot(LX[m] - c[0], LY[m] - c[1]), a, a - Math.PI, true);
      for (let i = m; i >= 0; i--) g.lineTo(RX[i], RY[i]);
      const o = [(LX[0] + RX[0]) / 2, (LY[0] + RY[0]) / 2], b = Math.atan2(RY[0] - o[1], RX[0] - o[0]);
      g.arc(o[0], o[1], Math.hypot(RX[0] - o[0], RY[0] - o[1]), b, b - Math.PI, true);
      g.fill();
    },
  };
}

/**
 * One line of a sketch, in cover units (192 × 120): a kind, the pen's width,
 * then its points. Kinds: l line, c curve through points, s a scribble where
 * the cover has words, h hatching, o ring, d dot, g a construction line (a
 * finer pen, held lightly, so it stays behind what is drawn).
 */
export type SketchLine = (string | number)[];

/** One line, as the pen draws it at `k` px to a cover unit. */
export function pen(spec: SketchLine, k: number, seed: number): Stroke {
  const kind = spec[0] as string, w = spec[1] as number, v = spec.slice(2) as number[];
  const W = Math.max(0.9, w * (k / 1.94) * 0.92);
  const P = (a: number[]) => { const o: number[][] = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] * k, a[i + 1] * k]); return o; };
  if (kind === 'l') return stroke(P(v), { w: W, seed, over: w > 2.4 ? 6 : 2.5 });
  if (kind === 'g') return Object.assign(stroke(P(v), { w: Math.max(0.7, w * (k / 1.94) * 0.92), seed, over: 1.5, wob: 0.35 }), { soft: 0.5 });
  if (kind === 'c') return stroke(P(v), { w: W, seed, curve: true });
  if (kind === 'd') return stroke([[v[0] * k, v[1] * k], [v[0] * k + 0.8, v[1] * k + 0.5]], { w: w * k * 0.9, seed, tail: 1 });
  if (kind === 'o') {
    return stroke(Array.from({ length: 15 }, (_, i) => {
      const a = -1.9 + (i / 13) * Math.PI * 2, q = v[2] * k * (1 + 0.07 * Math.sin(i * 1.3 + seed));
      return [v[0] * k + Math.cos(a) * q, v[1] * k + Math.sin(a) * q];
    }), { w: W, seed, curve: true });
  }
  const r = rng(seed * 13 + 5), o: number[][] = [];
  if (kind === 's') {
    const [x0, x1, y, a] = v;
    let x = x0, up = 1;
    while (x < x1) {
      o.push([x * k, (y - up * a * (0.45 + r() * 0.75)) * k]);
      up = -up;
      x += a * (0.55 + r() * 0.75) * (r() < 0.12 ? 3 : 1);
    }
    o.push([x1 * k, y * k]);
    return stroke(o, { w: W * 0.86, seed, curve: true, wob: 0.3 });
  }
  const [x0, y0, x1, y1, n, lean = 0] = v;
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0, x1, i / n), gap = (x1 - x0) / n;
    o.push([(x - lean) * k, (y1 - r() * 0.5) * k]);
    if (i < n) o.push([(x + gap * 0.45 + lean) * k, (y0 + r() * 0.5) * k]);
  }
  return stroke(o, { w: W * 0.8, seed, wob: 0.4 });
}
