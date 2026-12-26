/** The seven covers. Each fills the board's maps, and may return a function that moves something every frame. */
import type { Board } from './material';
import { BH, BW } from './material';
import { Brush, clamp, hash, lerp, noise1, type Point, type RingOptions, type Shape, type StrokeOptions } from './brush';
import { band, cut, EVEN, fill, FLAT, LINE, rect, round } from './shapes';
import { placed, shut, spiral, standing } from './round3';

export interface At { x: number; y: number; on: boolean }
/** Every frame: seconds since it came up, the frame, and the cursor in board units. True if something moved. */
export type Run = (t: number, dt: number, at: At) => boolean;
export interface Cover {
  name: string;
  /** What it is, and the references it takes its move from (numbers on the reference board). */
  note: string;
  after: string;
  make: (b: Board, still: boolean) => Run | void;
}

const SERIF = "300 $ Fraunces", ITALIC = "italic 300 $ Fraunces", SANS = "400 $ Geist", SANS5 = "500 $ Geist";
const LEFT = 15.5, RIGHT = 92, FOOT = 126;
const ease = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k) * 0.35 + k * 0.65; };

/** The brush makes it, over `s` seconds. */
const painted = (b: Board, still: boolean, s: number, wait = 0.25): Run => {
  if (still) { b.brush.draw(1); return () => false; }
  let done = false;
  return (t) => {
    if (done || t < wait) return false;
    const k = (t - wait) / s;
    done = k >= 1;
    b.brush.draw(done ? 1 : ease(k));
    b.brushed();
    return true;
  };
};

/** Work and years, small, on one line at the foot. */
const foot = (b: Board, y = FOOT, size = 3.5) => {
  b.set('Selected work', LEFT, y, SANS, size, { track: 0.01 });
  b.set('2024–2026', RIGHT, y, SANS, size, { track: 0.02, align: 'right' });
};

const path = (g: CanvasRenderingContext2D, P: Point[]) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };

/** A closed curve through points, as a hand would cut it. */
const blob = (Q: Point[], n = 9): Point[] => {
  const P: Point[] = [], m = Q.length;
  for (let i = 0; i < m; i++) {
    const a = Q[(i + m - 1) % m], b = Q[i], c = Q[(i + 1) % m], e = Q[(i + 2) % m];
    for (let k = 0; k < n; k++) {
      const t = k / n, f = (p0: number, p1: number, p2: number, p3: number) => 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
      P.push([f(a[0], b[0], c[0], e[0]), f(a[1], b[1], c[1], e[1])]);
    }
  }
  return P;
};

// ─── 1. One shape ───

/** A notebook stood on its fore-edges in a field is a tent. The cover is one filled shape; its label and its door are left open. */
/** The notebook stood open: `wide` board units across, its left at `x`, its foot at `y`. `dry` parts the bristles, so the cloth comes through. */
function tent(b: Board, wide: number, x: number, y: number, dry: boolean) {
  const d = b.brush, m = wide / 77, L = 104, s = 45, h = 93, yaw = 0.98, tip = 0.17;
  // along the spine (r, 0 at the near end), out from under it (c), and up (y)
  const raw = (r: number, c: number, y: number): Point => {
    const x = c * Math.cos(yaw) + r * Math.sin(yaw), z = -c * Math.sin(yaw) + r * Math.cos(yaw);
    return [x, -y * Math.cos(tip) + z * Math.sin(tip)];
  };
  const ends = [raw(-L, -s, 0), raw(-L, 0, h), raw(0, 0, h), raw(0, -s, 0), raw(0, s, 0)], X = ends.map((p) => p[0]), Y = ends.map((p) => p[1]);
  const k = wide / (Math.max(...X) - Math.min(...X)), ox = x - Math.min(...X) * k, oy = y - Math.max(...Y) * k;
  const at = (r: number, c: number, y: number): Point => { const [u, v] = raw(r, c, y); return [ox + u * k, oy + v * k]; };
  /** A place on the cover: along the spine (0 far to 1 near), and down from it (0 to 1). */
  const on = (u: number, v: number): Point => at(-L * (1 - u), -s * v, h * (1 - v));
  const A = on(0, 0), B = on(1, 0), C = on(1, 1), D = on(0, 1);
  // the pages, hanging from the spine like a door flap
  for (const [c, w] of [[-0.62, 1.7], [-0.32, 1.5], [0, 1.7], [0.33, 1.5], [0.66, 1.7]]) {
    const top = at(0, 0, h - 5), low = at(0, s * c, 1.5 + 3 * Math.abs(c));
    d.line([...top, lerp(top[0], low[0], 0.45) + c * 1.6 * m, lerp(top[1], low[1], 0.52), ...low], { ...LINE, w: w * (dry ? m * 1.12 : 1), p: 1.1, curve: true, tail: dry ? 0.8 : 0.7, scrape: dry ? 0.35 : 0 });
  }
  // the other cover, edge on, and the spine
  d.line([...at(0, 0, h + 1), ...at(0, s, 0)], { ...LINE, w: 4.2 * m, tail: 0.85, scrape: dry ? 0.3 : 0 });
  const label: Point[] = [on(0.24, 0.2), on(0.76, 0.2), on(0.76, 0.42), on(0.24, 0.42)];
  const dir = Math.atan2(D[1] - A[1], D[0] - A[0]);
  if (!dry) fill(d, [A, B, C, D], [cut(label, 0.25)], { dir, w: 13, a: 0.45, runs: true });
  else {
    // the same strokes as the title: a flat brush, one after the other, each running dry on its way down
    const n = 7;
    d.within([cut([on(0, -0.03), on(1, -0.03), on(1, 1.2), on(0, 1.2)], 0.3)], [cut(label, 0.25)]);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, a = on(u, -0.02), z = on(u, 1 + 0.035 * (hash(i + 3) - 0.5));
      d.line([...a, ...z], { ...FLAT, w: (Math.hypot(B[0] - A[0], B[1] - A[1]) / n) * (0.98 + 0.12 * hash(i * 3 + 1)), p: 1.02 + 0.12 * hash(i * 5 + 2), wob: 0.35, vary: 0.16, scrape: 0.3 + 0.36 * hash(i * 7 + 4) });
    }
    d.anywhere();
  }
  const w0 = on(0.32, 0.28), w1 = on(0.68, 0.28), z0 = on(0.32, 0.345), z1 = on(0.54, 0.345);
  for (const [p, q] of [[w0, w1], [z0, z1]]) d.line([...p, ...q], { ...FLAT, w: 1.5 * (dry ? m * 1.1 : 1), wob: 0.4, scrape: 0.4 });
  d.line([A[0] - 1.4 * m, A[1] - 0.6 * m, B[0] + 1 * m, B[1] - 0.8 * m], { ...LINE, w: 4.4 * m, tail: 0.9, scrape: dry ? 0.7 : 0 });
}
function oneShape(b: Board, still: boolean) {
  tent(b, 77, 14.6, 111, false);
  b.set('Field Notebook', LEFT - 0.4, 18.4, SERIF, 9.4, { track: -0.02 });
  foot(b);
  return painted(b, still, 2.1);
}

// ─── 1, taken further: the hand's title, the dry brush, a board that was carried about ───

const worn = (draw: (b: Board) => void, rub = 1) => (b: Board, still: boolean) => {
  lettered(b, 'FIELD', 15, 11, 0.385 / 2, 4); // half of round two's first title; small letters need more air
  lettered(b, 'NOTEBOOK', 15, 18.7, 0.385 / 2, 4);
  draw(b);
  foot(b);
  rubbed(b); handled(b, rub);
  return painted(b, still, 2.6);
};

// ─── 2. Six marks, pressed in ───

/** One die to a project, cut from its sketch, where the sketch is inside: three to a page. No ink. The lamp finds them. */
function sixMarks(b: Board) {
  const g = b.relief, deep = '#3a3a3a', face = '#808080';
  const at = (i: number, draw: () => void) => { g.save(); g.translate(LEFT + 1 + (i / 3 | 0) * 42, 13.5 + (i % 3) * 34.5); draw(); g.restore(); };
  const shape = (P: Point[], tone = deep) => { g.fillStyle = tone; path(g, P); g.fill(); };
  const line = (P: Point[], w = 1.5, tone = deep, close = false) => { g.strokeStyle = tone; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; path(g, P); if (!close) { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); } g.stroke(); };
  // each die is 33 × 27
  at(0, () => { // Workflows: the plan on top, four sheets under it
    const top: Point[] = [[1, 9], [20.5, 1.5], [32, 8.5], [12.5, 16.5]];
    for (let i = 4; i >= 1; i--) line([[1, 9 + i * 3.6], [12.5, 16.5 + i * 3.6], [32, 8.5 + i * 3.6]], 1.35);
    shape(cut(top, 0.12));
    for (const [x, y, l] of [[9, 9.4, 11], [11.4, 11, 11], [13.8, 12.6, 6]]) line([[x, y], [x + l, y - l * 0.4]], 0.95, face);
  });
  at(1, () => { // the Assistant: the report, and the panel with its chart
    line([[1, 26], [1, 3], [14, 3]], 1.35);
    line([[5.5, 8], [13, 8]], 1.8); line([[5.5, 12.4], [13.5, 12.4]], 1.2); line([[5.5, 15.8], [11, 15.8]], 1.2);
    shape(cut(rect(17, 1, 33, 27), 0.12));
    line([[19.6, 5], [27, 5]], 1.2, face); line([[19.6, 8.4], [30.4, 8.4]], 1.2, face); line([[19.6, 11.6], [28, 11.6]], 1.2, face);
    [[20, 6.5], [23, 9.5], [26, 7.6], [29, 10.4]].forEach(([x, h]) => shape(rect(x, 25 - h, x + 1.9, 25), face));
  });
  at(2, () => { // ZAO: the bracket set, each part as wide as it is
    [[0.5, 32.5, 0], [4, 29, 5.6], [8, 25, 11.2], [12.2, 20.8, 16.8]].forEach(([x0, x1, y]) => shape(cut(rect(x0, y + 1, x1, y + 4.9), 0.12)));
    shape(cut(rect(14.4, 23.4, 18.6, 27.6), 0.12));
  });
  at(3, () => { // Ebb: the phone, and the breath across it
    shape(round(8.5, 0, 24.5, 28, 3.4));
    line([[13.8, 2.9], [19.2, 2.9]], 1.3, face);
    const W: Point[] = []; for (let x = 0; x <= 33; x += 0.5) W.push([x, 15 - Math.sin((x - 16.5) * 0.62) * 4.6 * Math.exp(-(((x - 16.5) / 11) ** 2))]);
    line(W.filter(([x]) => x <= 7), 1.35); line(W.filter(([x]) => x >= 26), 1.35); line(W.filter(([x]) => x >= 8.6 && x <= 24.4), 1.35, face);
  });
  at(4, () => { // Fieldglass: four homepages, the front one filled
    for (let i = 0; i < 3; i++) { const x = i * 5.6, y = 1 + i * 3; line([[x + 14, y], [x + 0.6, y], [x + 0.6, y + 16.5], [x + 5, y + 16.5]].map(([a, c]) => [a, c]), 1.35); line([[x + 3, y + 3], [x + 5 + 8, y + 3]].map(([a, c]) => [Math.min(a, x + 14), c]) as Point[], 1); line([[x + 14, y], [x + 16.4, y], [x + 16.4, y + 2.6]], 1.35); }
    shape(cut(rect(16.4, 10, 33, 27.4), 0.12));
    line([[18.6, 13], [30.8, 13]], 1.7, face); line([[18.6, 17], [23, 17]], 1.1, face); line([[18.6, 20], [23, 20]], 1.1, face); line([[18.6, 23], [21.6, 23]], 1.1, face);
    g.fillStyle = face; g.beginPath(); g.arc(28, 20.6, 2.9, 0, 7); g.fill(); g.fillStyle = deep; g.beginPath(); g.arc(28, 20.6, 1.3, 0, 7); g.fill();
  });
  at(5, () => { // the Playground: a hand of cards
    for (let i = 0; i < 6; i++) {
      g.save(); g.translate(16.5, 52); g.rotate((i - 2.5) * 0.118);
      const R = round(-4.7, -51, 4.7, -32, 1.3);
      shape(R, face); if (i === 5) shape(R); else line(R, 1.2, deep, true);
      if (i === 5) { shape(round(-3, -46.6, 3, -42.8, 1.4), face); line([[-2.4, -37.6], [1.6, -37.6]], 0.95, face); }
      g.restore();
    }
  });
  b.set('Field Notebook', LEFT, 124.6, SANS5, 5, { track: -0.015 });
  b.set('2024–2026', RIGHT, 124.6, SANS5, 5, { track: -0.01, align: 'right' });
  b.lamp = { x: 96, y: 2, z: 26, on: 0.75 };
}

// ─── 3. A title made by hand ───

/** The title is the drawing: three words of the brush, packed to the edges of the board. */
/** The hand's capitals, 33 high at `z` 1. Smaller, everything in them is smaller: the brush too. */
function capitals(b: Board, z = 1, ox = 0, oy = 0): Record<string, (x: number, y: number, w: number, h: number) => void> {
  const V = 7.8, H = 6.6;
  const d = {
    line: (P: number[], o: StrokeOptions) => b.brush.line(P.map((q, i) => (i % 2 ? oy : ox) + q * z), { ...o, w: (o.w ?? 1) * z, wob: (o.wob ?? 1) * Math.sqrt(z) }),
    ring: (x: number, y: number, rx: number, ry: number, o: RingOptions) => b.brush.ring(ox + x * z, oy + y * z, rx * z, ry * z, { ...o, w: (o.w ?? 1) * z, j: (o.j ?? 0.6) * z }),
  };
  const up = { ...FLAT, p: 1.02, w: V, wob: 0.8, vary: 0.2, scrape: 0.5 }, over = { ...up, w: H, scrape: 0.7 };
  type Pen = (x: number, y: number, w: number, h: number) => void;
  const v = (x: number, y0: number, y1: number, o = {}) => d.line([x, y0, x + 0.3, y1], { ...up, ...o });
  const hz = (x0: number, x1: number, y: number, o = {}) => d.line([x0, y, x1, y - 0.4], { ...over, ...o });
  const bow = (P: number[], o = {}) => d.line(P, { ...LINE, p: 1.15, w: 7, curve: true, head: 0, tail: 0.92, wob: 0.5, vary: 0.14, scrape: 0.75, ...o });
  const G: Record<string, Pen> = {
    F: (x, y, w, h) => { v(x + V / 2, y, y + h); hz(x + V * 0.7, x + w, y + H / 2); hz(x + V * 0.7, x + w * 0.86, y + h * 0.5); },
    I: (x, y, w, h) => v(x + w / 2, y, y + h),
    E: (x, y, w, h) => { v(x + V / 2, y, y + h); hz(x + V * 0.7, x + w, y + H / 2); hz(x + V * 0.7, x + w * 0.88, y + h * 0.5); hz(x + V * 0.7, x + w, y + h - H / 2); },
    L: (x, y, w, h) => { v(x + V / 2, y, y + h); hz(x + V * 0.7, x + w, y + h - H / 2); },
    D: (x, y, w, h) => { v(x + V / 2, y, y + h); bow([x + V * 0.8, y + 3.4, x + w * 0.62, y + 4.4, x + w - 3.4, y + h * 0.34, x + w - 3.5, y + h * 0.66, x + w * 0.6, y + h - 4.2, x + V * 0.8, y + h - 3.4]); },
    N: (x, y, w, h) => { v(x + V / 2, y, y + h); d.line([x + V * 0.42, y + 1.5, x + w - V * 0.4, y + h - 1.5], { ...up, w: V * 0.94 }); v(x + w - V / 2, y, y + h); },
    T: (x, y, w, h) => { v(x + w / 2, y + 2, y + h); hz(x, x + w, y + H / 2); },
    O: (x, y, w, h) => d.ring(x + w / 2, y + h / 2, w / 2 - 3.6, h / 2 - 3.6, { ...LINE, p: 1.15, w: 7.2, head: 0, tail: 0.9, n: 1.06, j: 0.35, vary: 0.16, scrape: 0.8 }),
    B: (x, y, w, h) => { v(x + V / 2, y, y + h); bow([x + V * 0.7, y + 3.3, x + w * 0.66, y + 3.8, x + w - 4.6, y + h * 0.25, x + w * 0.6, y + h * 0.45, x + V * 0.8, y + h * 0.485], { w: 6 }); bow([x + V * 0.8, y + h * 0.5, x + w * 0.68, y + h * 0.54, x + w - 3.4, y + h * 0.75, x + w * 0.62, y + h - 3.7, x + V * 0.7, y + h - 3.2], { w: 6.3 }); },
    K: (x, y, w, h) => { v(x + V / 2, y, y + h); d.line([x + w - 2.6, y + 0.8, x + V * 0.9, y + h * 0.58], { ...up, w: 6.6 }); d.line([x + V * 1.05, y + h * 0.42, x + w - 2.4, y + h - 0.4], { ...up, w: 7 }); },
  };
  return G;
}
const WIDE: Record<string, number> = { F: 15.6, I: 7.6, E: 15.4, L: 15, D: 18.6, N: 21, O: 20, T: 18.6, B: 18.4, K: 18.6 };
/** A line of them from `x`, its top at `y`, at size `z`. */
function lettered(b: Board, text: string, x: number, y: number, z: number, gap: number) {
  const G = capitals(b, z, x, y);
  let u = 0;
  for (const c of text) { G[c](u, 0, WIDE[c], 33); u += WIDE[c] + gap; }
}

function handmade(b: Board, still: boolean) {
  const G = capitals(b);
  const word = (text: string, W: number[], y: number, h: number) => {
    const total = W.reduce((s, w) => s + w, 0), gap = (77.6 - total) / (text.length - 1);
    let x = 15; [...text].forEach((c, i) => { G[c](x, y, W[i], h); x += W[i] + gap; });
  };
  word('FIELD', [15.6, 7.6, 15.4, 15, 18.6], 10.5, 33);
  word('NOTE', [21, 21, 18.6, 15.4], 46.5, 33);
  word('BOOK', [18.4, 20, 20, 18.6], 82.5, 33);
  foot(b, 126.4);
  return painted(b, still, 2.6);
}

// ─── the drafting hand, for a cover that was used ───

type Glyph = [width: number, ...strokes: number[][]];
/** A drafter's capitals, each a few strokes of the pencil. x in heights, y 0 at the top. A stroke of more than three points is a curve. */
const HAND: Record<string, Glyph> = {
  F: [0.5, [0.02, 0, 0, 1], [-0.03, 0.02, 0.5, -0.03], [0, 0.49, 0.4, 0.45]],
  I: [0.04, [0.03, -0.02, 0, 1]],
  E: [0.5, [0.02, 0, 0, 1], [-0.03, 0.02, 0.48, -0.03], [0, 0.49, 0.38, 0.45], [-0.03, 1, 0.5, 0.95]],
  L: [0.46, [0.02, -0.02, 0, 1], [-0.03, 1, 0.46, 0.95]],
  D: [0.6, [0.03, 0, 0, 1], [-0.05, 0.02, 0.3, 0.05, 0.58, 0.32, 0.55, 0.66, 0.3, 0.94, -0.04, 1.01]],
  N: [0.58, [0, 1, 0.02, 0], [0.02, 0, 0.56, 0.98], [0.56, 0.99, 0.6, -0.05]],
  O: [0.68, [0.4, -0.01, 0.12, 0.12, 0, 0.5, 0.1, 0.9, 0.36, 1.01, 0.6, 0.86, 0.68, 0.46, 0.56, 0.1, 0.32, 0]],
  T: [0.56, [0.3, 0.02, 0.27, 1], [-0.02, 0.03, 0.6, -0.03]],
  B: [0.5, [0.02, 0, 0, 1], [-0.02, 0.01, 0.3, 0.02, 0.44, 0.22, 0.3, 0.43, 0.02, 0.47], [0.02, 0.47, 0.36, 0.5, 0.52, 0.73, 0.36, 0.97, -0.02, 1.01]],
  K: [0.52, [0.02, 0, 0, 1], [0.52, -0.03, 0.02, 0.6], [0.17, 0.44, 0.55, 1.02]],
  '2': [0.5, [0.03, 0.2, 0.2, 0, 0.44, 0.12, 0.38, 0.45, 0.02, 1], [0, 1, 0.52, 0.96]],
  '0': [0.52, [0.3, 0, 0.06, 0.18, 0, 0.58, 0.14, 0.97, 0.38, 0.92, 0.51, 0.5, 0.42, 0.1, 0.24, 0]],
  '4': [0.52, [0.34, 0, -0.02, 0.68], [-0.02, 0.68, 0.54, 0.64], [0.38, 0.36, 0.36, 1.02]],
  '5': [0.48, [0.08, 0.02, 0.05, 0.44], [0.05, 0.02, 0.46, -0.03], [0.04, 0.44, 0.3, 0.37, 0.48, 0.62, 0.36, 0.94, 0, 0.98]],
  '6': [0.5, [0.38, -0.02, 0.1, 0.32, 0.01, 0.7, 0.18, 1, 0.42, 0.9, 0.46, 0.64, 0.26, 0.5, 0.05, 0.66]],
  '–': [0.42, [0, 0.55, 0.42, 0.51]],
  ' ': [0.34],
};
const write = (d: Brush, text: string, x: number, y: number, h: number, w: number, p = 0.82, track = 0.2): number => {
  [...text].forEach((c, i) => {
    const [gw, ...S] = HAND[c], up = (hash(i * 3.1 + x + y) - 0.5) * 0.05 * h, big = 1 + (hash(i * 5.7 + y) - 0.5) * 0.07;
    for (const s of S) d.line(s.map((v, j) => (j % 2 ? y + up + v * h * big : x + v * h + (0.5 - s[j + 1]) * 0.05 * h)), { ...LINE, w, p, curve: s.length > 4, wob: 0.22, vary: 0.5, head: 0.2, tail: 0.6 });
    x += (gw + track) * h;
  });
  return x;
};

// ─── what handling does to cloth ───

function rubbed(b: Board) {
  // rubbed through at the corners and along the fore-edge, where a hand and a bag get at it
  const t = b.type, im = t.getImageData(0, 0, t.canvas.width, t.canvas.height), A = im.data, W = im.width, H = im.height, S = W / BW;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const X = px / S, Y = py / S, right = 99 - X, corner = Math.min(Math.hypot(right, Y - 0.6), Math.hypot(right, BH - 0.8 - Y));
    const n = Math.min(1, 1.5 * noise1(Y * 0.09 + 5.3) ** 1.6) * 0.75 + noise1(Y * 1.9) * 0.25, m = noise1((X + Y) * 1.7 + 31) * 0.5 + noise1((X - Y) * 2.9 + 77) * 0.5;
    const edge = Math.exp(-right / (0.35 + 0.55 * n)) * (0.18 + 0.5 * n), end = Math.exp(-Math.min(Y, BH - Y) / 0.4) * 0.22 * m;
    const v = Math.max(edge, end, 0.9 * Math.exp(-(((corner - 1) / (2.6 + 2.6 * m)) ** 2)) * (0.45 + 0.75 * m), X < 8 ? 0.34 * m * Math.exp(-Math.min(Y, BH - Y) / 1.6) : 0);
    if (v > 0.03) A[(py * W + px) * 4] = v * 215;
  }
  t.putImageData(im, 0, 0);
}
/** The paint has been handled too: thinner toward the edges and where the thumb holds the book, so the threads come through. */
function handled(b: Board, rub = 1) {
  const { W, H } = b.brush, k = W / BW, left = new Float32Array(W * H), up = new Float32Array(W * H);
  const soft = (x: number, y: number) => 0.5 * noise1(x * 0.11 + 3 + 1.7 * noise1(y * 0.13)) + 0.5 * noise1(y * 0.09 + 40 + 1.9 * noise1(x * 0.1 + 9));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = i / k, y = j / k, n = soft(x, y), m = noise1((x + y) * 0.83 + 7) * 0.5 + noise1((x - y) * 0.71 + 60) * 0.5;
    const rim = Math.exp(-Math.min(99 - x, y, BH - y) / 7), thumb = Math.exp(-(((x - 97) / 13) ** 2 + ((y - 84) / 19) ** 2)), o = j * W + i;
    left[o] = 1 - rub * clamp(0.4 * clamp((n - 0.44) * 2.4) + 0.16 * (m - 0.4) + 0.22 * thumb + 0.14 * rim, 0, 0.5);
    // on bare cloth only the tops of the threads catch: a bloom, not a mark
    up[o] = x < 8.5 ? 0 : 0.165 * clamp(0.75 * rim + 0.7 * thumb + 0.55 * (n - 0.45)) * (0.55 + 0.9 * m);
  }
  b.wear = { left, up };
}

// ─── 4. A cover that was used ───

/** Every mark has a cause: the name and the year pencilled on it, the year changed, the pen tried until it ran, the corners rubbed. */
function used(b: Board, still: boolean) {
  const d = b.brush, g = b.relief;
  write(d, 'FIELD NOTEBOOK', LEFT, 13, 5.6, 0.82, 0.86);
  const x = write(d, '2024–202', LEFT, 24, 4.6, 0.74, 0.8);
  write(d, '5', x, 24, 4.6, 0.74, 0.8);
  // the year it was meant to end, struck out, and the year it is
  d.line([x - 0.9, 28, x + 3.4, 24.6], { ...LINE, w: 0.95, p: 0.95, wob: 0.3 }).line([x - 0.7, 26, x + 3.5, 27.4], { ...LINE, w: 0.85, p: 0.85, wob: 0.3 });
  write(d, '6', x + 4.6, 22.8, 5.2, 0.95, 1);
  // the pen, tried until it ran: loops that lose their size as the cover's spring does, e^(−kt), and run out flat.
  // At first there is only its pressure in the cloth; then it catches; then it runs.
  const P: number[] = [], turns = 7, x0 = 33, y0 = 86;
  for (let i = 0; i <= turns * 14; i++) { const t = i / 14, a = t * Math.PI * 2 + 2.4, r = 22 * Math.exp(-0.42 * t); P.push(x0 + t * 7.2 + Math.cos(a) * r * 0.74, y0 - Math.sin(a) * r * 1.06 + 1.4 * Math.sin(t * 1.3)); }
  P.push(86.4, 86.6, 91.6, 85.4);
  d.line(P, { ...LINE, w: 2.1, p: 1.16, curve: true, vary: 0.7, wob: 0.5, scrape: 1.05, head: 0, tail: 0.5, late: true });
  g.strokeStyle = '#666'; g.lineWidth = 1.7; g.lineJoin = g.lineCap = 'round';
  g.beginPath(); for (let i = 0; i < P.length * 0.72; i += 2) g.lineTo(P[i], P[i + 1]); g.stroke();
  // a sheet was once written on, on top of it: only the pressure came through
  g.strokeStyle = '#686868'; g.lineWidth = 0.55; g.lineCap = 'round';
  g.save(); g.translate(48, 38); g.rotate(-0.07);
  for (const [w, y] of [[36, 0], [40, 5.6], [33, 11.2], [38, 16.8], [18, 22.4]]) { g.beginPath(); for (let u = 0; u < w; u += 0.35) { const n = noise1(u * 0.23 + y); if (n > 0.76) { g.stroke(); g.beginPath(); continue; } const m = u * 2.5 + y + 1.6 * noise1(u * 0.8 + y), tall = hash(Math.floor(m / 6.283) + y * 7); g.lineTo(u + 0.5 * Math.cos(m), y - Math.sin(m) * (tall > 0.8 ? 2.3 : 0.75) - (tall > 0.8 ? 1.3 : 0) + (tall < 0.12 ? 1 : 0)); } g.stroke(); }
  g.restore();
  rubbed(b);
  // ink: where the pen was shaken, a line of drops in the way it was going
  const top = b.top;
  for (const [dx, dy, r] of [[78, 107.4, 1.25], [81.4, 105.2, 0.62], [83.6, 103.9, 0.34], [70.2, 111.8, 0.5]]) { top.fillStyle = 'rgba(5,9,26,.72)'; path(top, blob(Array.from({ length: 9 }, (_, i): Point => { const a = (i / 9) * 6.283, q = r * (0.86 + 0.3 * hash(i + dx)); return [dx + Math.cos(a) * q * 1.15, dy + Math.sin(a) * q]; }))); top.fill(); }
  return painted(b, still, 2.6);
}

// ─── 5. Strokes that answer the hand ───

/** One short stroke in every place of a grid. The top row lies level; each row below may turn a little more. Where the hand goes, they lie down its way, and ring back. */
type Laid = 'paper' | 'quiet' | 'pressed';
/** A stroke pressed in: as deep all along, its walls soft, a little narrower where the tool was lifted. */
const groove = (i: number, len: number): HTMLCanvasElement => {
  const k = 14, c = document.createElement('canvas'); c.width = 7 * k; c.height = 2.4 * k;
  const q = c.getContext('2d')!, im = q.createImageData(c.width, c.height), x0 = 3.5 - len / 2 + 0.55, x1 = 3.5 + len / 2 - 0.55;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const u = (x + 0.5) / k, v = (y + 0.5) / k - 1.2, t = clamp((u - x0) / (x1 - x0)), bow = 0.1 * (hash(i + 2) - 0.5) * Math.sin(Math.PI * t);
    const d = Math.hypot(u - lerp(x0, x1, t), v - bow), R = lerp(0.62, 0.48, t) * (0.94 + 0.14 * noise1(t * 4 + i * 9));
    const s = clamp((R + 0.17 - d) / 0.34);
    im.data[(y * c.width + x) * 4 + 3] = 255 * DEEP * s * s * (3 - 2 * s);
  }
  q.putImageData(im, 0, 0);
  return c;
};
const DEEP = 0.46;
const strokes = (laid: Laid) => (b: Board, still: boolean): Run => {
  const COLS = 13, ROWS = 20, x0 = LEFT - 0.4, y0 = 8.6, cw = (RIGHT + 0.6 - x0) / COLS, ch = 118 / ROWS, len = 5.1, g = b.type;
  const kinds = Array.from({ length: 7 }, (_, i) => {
    if (laid === 'pressed') return groove(i, len);
    const s = new Brush({ k: 14, w: 7, h: 2.4, seed: 40 + i });
    s.line([0.95, 1.2, 0.95 + len - 0.1, 1.2], { ...LINE, w: laid === 'quiet' ? 0.86 : 0.98, p: 1.12, head: 0.15, tail: 0.72, wob: 0.5, vary: 0.35, scrape: 0.5 });
    s.draw(1);
    const c = document.createElement('canvas'); c.width = s.W; c.height = s.H;
    const q = c.getContext('2d')!, im = q.createImageData(s.W, s.H);
    s.pressure.forEach((p, o) => { im.data.fill(255, o * 4, o * 4 + (laid === 'quiet' ? 1 : 3)); im.data[o * 4 + 3] = Math.min(255, p * 230); });
    q.putImageData(im, 0, 0);
    return c;
  });
  interface S { x: number; y: number; rest: number; a: number; v: number; hold: number; to: number; k: number }
  const all: S[] = [], name = 'Field Notebook', size = 5.3;
  const wide = b.set(name, -400, 0, SANS5, size, { track: -0.015 }), taken = Math.ceil((wide + 1.4) / cw);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (r === 0 && c < taken) continue; // the title takes these places
    if (r === ROWS - 1 && c >= COLS - 4) continue; // and the years these
    // Molnár's rule: a turn, let out row by row
    const free = (r / (ROWS - 1)) ** 1.25, rest = (hash(r * 57 + c * 13 + 5) - 0.5) * Math.PI * free;
    all.push({ x: x0 + (c + 0.5) * cw, y: y0 + (r + 0.5) * ch, rest, a: rest, v: 0, hold: 0, to: rest, k: (r * 5 + c * 3) % kinds.length });
  }
  const words = () => {
    b.set(name, x0 + 0.3, y0 + ch / 2 + 1.85, SANS5, size, { track: -0.015 });
    b.set('2024–2026', RIGHT + 0.2, y0 + (ROWS - 0.5) * ch + 1.3, SANS, 3.6, { track: 0.01, align: 'right' });
  };
  const lay = (on: CanvasRenderingContext2D) => { for (const s of all) { on.save(); on.translate(s.x, s.y); on.rotate(s.a); on.drawImage(kinds[s.k], -3.5, -1.2, 7, 2.4); on.restore(); } };
  const paint = laid === 'pressed'
    ? () => { const e = b.relief; e.fillStyle = '#808080'; e.fillRect(0, 0, BW, BH); lay(e); b.carved(); }
    : () => { g.fillStyle = '#000'; g.fillRect(0, 0, BW, BH); lay(g); words(); b.typed(); };
  if (laid === 'quiet') b.quiet = [0.52, 0.565, 0.69];
  if (laid === 'pressed') { g.fillStyle = '#000'; g.fillRect(0, 0, BW, BH); words(); }
  paint();
  if (still) return () => false;
  let px = 0, py = 0, was = false, vx = 0, vy = 0, awake = 1;
  const near = (a: number, to: number) => a + Math.PI * Math.round((to - a) / Math.PI); // a stroke has no head: turn the short way
  return (_t, dt, at) => {
    const mx = at.on && was ? at.x - px : 0, my = at.on && was ? at.y - py : 0;
    px = at.x; py = at.y; was = at.on;
    vx = lerp(mx / Math.max(dt, 1e-3), vx, 0.7); vy = lerp(my / Math.max(dt, 1e-3), vy, 0.7);
    const speed = Math.hypot(vx, vy), way = Math.atan2(vy, vx), push = clamp(speed / 60);
    if (speed > 4) awake = 3.6; else awake -= dt;
    if (awake <= 0) return false;
    for (const s of all) {
      // how much of the hand this stroke feels: all of it under the cursor, nothing two cells further
      const f = at.on ? Math.exp(-(((s.x - at.x) ** 2 + (s.y - at.y) ** 2) / 290)) : 0;
      const take = f * push;
      if (take > 0.04) { const to = near(way, s.a), k = 1 - Math.exp(-dt * 26 * take); s.to = s.hold < 0.05 ? to : s.to + (near(to, s.to) - s.to) * k; s.hold = Math.max(s.hold, take); }
      // it stays down while the hand is over it, and for a moment after
      s.hold = Math.max(0, s.hold - dt * lerp(0.8, 0.1, f));
      const held = clamp((s.hold - 0.04) / 0.14);
      const goal = lerp(near(s.rest, s.a), near(s.to, s.a), held), w = lerp(14, 19, held), damp = lerp(4.4, 27, held);
      s.v += (w * w * (goal - s.a) - damp * s.v) * dt;
      s.a += s.v * dt;
    }
    paint();
    return true;
  };
};

// ─── 6. A sewn sketchbook ───

/** Six sections, six stations of thread. The title is pressed in without ink; the paper band says what is inside. */
function sewn(b: Board) {
  const r = b.relief, t = b.top, y0 = 83, y1 = 119;
  b.set('Field', LEFT - 0.6, 27.5, SANS5, 15.4, { g: r, track: -0.035, fill: '#404040' });
  b.set('Notebook', LEFT - 0.6, 41.6, SANS5, 15.4, { g: r, track: -0.035, fill: '#404040' });
  // the thread: round the spine at every station, and along the hinge between them
  const X = 9.6, th = 0.86, Y = Array.from({ length: 6 }, (_, i) => 10 + i * ((BH - 20) / 5));
  const runs: [Point, Point][] = [];
  Y.forEach((y, i) => { runs.push([[-1, y - 0.35], [X, y]]); if (i) runs.push([[X, Y[i - 1] + 0.5], [X, y - 0.5]]); });
  runs.push([[X, Y[0]], [X, -1]], [[X, Y[5]], [X, BH + 1]]);
  for (const y of Y) { r.fillStyle = '#4a4a4a'; r.beginPath(); r.arc(X, y, 0.78, 0, 7); r.fill(); }
  for (const [[ax, ay], [bx, by]] of runs) {
    const L = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax);
    for (const g of [r, t]) { g.save(); g.translate(ax, ay); g.rotate(a); g.lineCap = 'round'; }
    for (let i = 0; i < 4; i++) { const q = 1 - i * 0.26, tone = Math.round(150 + i * 22); r.strokeStyle = `rgb(${tone},${tone},${tone})`; r.lineWidth = th * q; r.beginPath(); r.moveTo(0, 0); r.lineTo(L, 0); r.stroke(); }
    t.strokeStyle = '#e4decf'; t.lineWidth = th; t.beginPath(); t.moveTo(0, 0); t.lineTo(L, 0); t.stroke();
    // two plies, twisted
    t.save(); t.beginPath(); t.rect(-th / 2, -th / 2, L + th, th); t.clip(); t.strokeStyle = 'rgba(80,74,66,.42)'; t.lineWidth = 0.17; t.lineCap = 'butt';
    for (let u = -1; u < L + 1; u += 0.62) { t.beginPath(); t.moveTo(u, th / 2); t.lineTo(u + 0.62, -th / 2); t.stroke(); }
    t.restore();
    for (const g of [r, t]) g.restore();
  }
  // the band
  r.fillStyle = '#9c9c9c'; r.fillRect(-2, y0, BW + 4, y1 - y0);
  t.fillStyle = '#efebe1'; t.fillRect(0, y0, BW, y1 - y0);
  // it bends into the hinge and round the two edges
  const sh = t.createLinearGradient(0, 0, 100, 0);
  for (const [s, a] of [[0, 0.3], [0.012, 0.1], [0.03, 0], [0.045, 0.05], [0.062, 0.13], [0.075, 0.02], [0.09, 0], [0.968, 0], [0.988, 0.07], [0.998, 0.26]]) sh.addColorStop(s, `rgba(60,56,70,${a})`);
  t.fillStyle = sh; t.fillRect(0, y0, BW, y1 - y0);
  // paper: fibres, a few to a square unit
  for (let i = 0; i < 520; i++) { const x = hash(i * 1.7) * 99, y = y0 + hash(i * 2.9 + 4) * (y1 - y0), a = hash(i * 4.1) * 3.14; t.strokeStyle = hash(i) > 0.5 ? 'rgba(120,110,90,.13)' : 'rgba(255,255,255,.35)'; t.lineWidth = 0.09; t.beginPath(); t.moveTo(x, y); t.lineTo(x + Math.cos(a) * 1.1, y + Math.sin(a) * 1.1); t.stroke(); }
  const ink = '#16265e', put = (s: string, x: number, y: number, z: number, f = SANS, o = {}) => b.set(s, x, y, f, z, { g: t, fill: ink, ...o });
  put('Selected work', LEFT, y0 + 7.4, 4.6, SANS5, { track: -0.012 });
  put('2024–2026', RIGHT, y0 + 7.4, 4.6, SANS5, { track: -0.01, align: 'right' });
  const A = ['Control Hub Workflows', 'Control Hub AI Assistant', 'ZAO'], B = ['Ebb', 'SAP Fieldglass', 'Playground'];
  A.forEach((s, i) => put(s, LEFT, y0 + 18.6 + i * 5.1, 3.5, SANS, { track: -0.002 }));
  B.forEach((s, i) => put(s, 66.5, y0 + 18.6 + i * 5.1, 3.5, SANS, { track: -0.002 }));
  b.lamp = { x: 88, y: -4, z: 27, on: 0.8 };
}

// ─── 7. The cat ───

/** A cat sits on the foot of the board, and its tail is the notebook's ribbon. It pays attention to the cursor. */
function cat(b: Board, still: boolean): Run {
  const g = b.type, CX = 58, HY = 67, k = 6;
  // the head, about its own middle, turned to us; the body in profile
  const headAt: Point[] = blob([[-1, -11.4], [4.6, -12.2], [8, -16.6], [13.6, -25.6], [15.8, -16.4], [17.3, -6.6], [17.6, 1.2], [14.6, 8.2], [8, 12.6], [-0.4, 13.9], [-8.6, 12.4], [-14.8, 7.8], [-17.6, 0.8], [-17, -7], [-16.2, -16.6], [-14.6, -25], [-8.8, -16.9], [-5.6, -12.4]]);
  const body: Point[] = blob([[50.5, 76], [60, 74], [68, 77], [73.5, 86.5], [80, 96], [86, 107], [89.4, 119], [89.6, 130], [88, 141], [66, 143], [46, 142], [41.6, 137], [42.2, 131.6], [46, 128.6], [46.8, 118], [45.6, 106], [46, 95], [48.4, 85]]);
  const Hd = new Brush({ k, w: 60, h: 56, seed: 71 }), Bd = new Brush({ k, w: BW, h: BH, seed: 72 });
  const O = (P: Point[]): Point[] => P.map(([x, y]) => [x + 30, y + 34]);
  // in the head: the inside of each ear, the nose and the mouth
  const ear = (s: number): Point[] => [[s * 9.6, -14], [s * 13.1, -20.6], [s * 14, -11.6]];
  fill(Hd, O(headAt), [cut(O(ear(1)), 0.2), cut(O(ear(-1)), 0.2), cut(O([[-1.8, 3.6], [1.9, 3.5], [0.1, 5.6]]), 0.1), band(30.1, 34 + 5.4, 30.1, 34 + 7.4, 0.7), ...[-1, 1].map((s) => O([[0, 7.1], [s * 1.8, 8.7], [s * 4.2, 8.3], [s * 4.3, 9.1], [s * 1.7, 9.6], [0, 8.1]]))], { dir: 1.42, w: 10, a: 0.3 });
  /** A line left open: a curve through points, thin at its ends. */
  const open = (Q: number[], w: number): Point[] => {
    const T: Point[] = [], U: Point[] = [], n = Q.length / 2, M = 40;
    const p = (t: number, o: number) => { const i = Math.min(n - 2, Math.floor(t)), q = t - i, a = Q[Math.max(0, i - 1) * 2 + o], c = Q[i * 2 + o], e = Q[(i + 1) * 2 + o], h = Q[Math.min(n - 1, i + 2) * 2 + o]; return 0.5 * (2 * c + (e - a) * q + (2 * a - 5 * c + 4 * e - h) * q * q + (3 * c - a - 3 * e + h) * q * q * q); };
    for (let i = 0; i <= M; i++) { const t = (i / M) * (n - 1), x = p(t, 0), y = p(t, 1), x2 = p(Math.min(n - 1, t + 0.02), 0) - p(Math.max(0, t - 0.02), 0), y2 = p(Math.min(n - 1, t + 0.02), 1) - p(Math.max(0, t - 0.02), 1), L = Math.hypot(x2, y2) || 1, e = (w / 2) * (0.35 + 0.65 * Math.sin(Math.PI * clamp(i / M, 0.08, 0.92))) * (0.85 + 0.3 * noise1(i * 0.6)); T.push([x - (y2 / L) * e, y + (x2 / L) * e]); U.unshift([x + (y2 / L) * e, y - (x2 / L) * e]); }
    return [...T, ...U];
  };
  // in the body: the back of the front leg, the haunch, and the toes
  fill(Bd, body, [open([59.4, 139, 58.6, 128, 58.2, 118, 60, 108], 1.5), open([66.4, 139, 64.6, 128, 67.4, 117, 74, 111.6, 80.4, 111.4], 1.5), open([46.4, 132.2, 46.2, 138], 0.8), open([50.6, 131.8, 50.6, 138], 0.8)], { dir: 1.35, w: 12, a: 0.35 });

  const sprite = (s: Brush) => { const c = document.createElement('canvas'); c.width = s.W; c.height = s.H; const q = c.getContext('2d')!, im = q.createImageData(s.W, s.H); im.data.fill(255); return { c, up: () => { s.pressure.forEach((p, o) => { im.data[o * 4 + 3] = p >= 1.1 ? 250 : p * 226; }); q.putImageData(im, 0, 0); } }; };
  const hs = sprite(Hd), bs = sprite(Bd), face = document.createElement('canvas'); face.width = Hd.W; face.height = Hd.H;
  const f = face.getContext('2d')!;
  const st = { x: 0, y: 0, turn: 0, open: 1, purr: 0 }, eye = { x: 7.7, y: -2.4, r: 4.6 };
  const paint = () => {
    f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, face.width, face.height); f.drawImage(hs.c, 0, 0);
    f.setTransform(k, 0, 0, k, 30 * k, 34 * k);
    for (const s of [-1, 1]) {
      f.globalCompositeOperation = 'destination-out'; f.fillStyle = f.strokeStyle = '#000';
      f.save(); f.translate(s * eye.x + st.x * 0.9, eye.y + st.y * 0.6); f.rotate(s * -0.2);
      if (st.open > 0.1) {
        // an almond, and a pupil looking where the lamp is
        const r = eye.r, h = r * 1.12 * st.open;
        f.beginPath(); f.moveTo(-r, 0); f.quadraticCurveTo(-r * 0.1, -h * 1.5, r, 0); f.quadraticCurveTo(r * 0.1, h * 1.32, -r, 0); f.fill(); f.clip();
        f.globalCompositeOperation = 'source-over'; f.fillStyle = '#fff'; f.beginPath(); f.ellipse(st.x * 2.3, st.y * 1.5 + 0.1, 1.45, 2.3, s * 0.2, 0, 7); f.fill();
      } else { f.lineWidth = 0.95; f.lineCap = 'round'; f.beginPath(); f.arc(0, -3.4, 5.2, 0.62, Math.PI - 0.62); f.stroke(); }
      f.restore();
    }
    g.fillStyle = '#000'; g.fillRect(0, 0, BW, BH);
    b.set('Field Notebook', LEFT - 0.4, 18.6, SERIF, 9.8, { track: -0.02 });
    b.set('Selected work', LEFT, 121, SANS, 3.5, { track: 0.01 }); b.set('2024–2026', LEFT, 126, SANS, 3.5, { track: 0.02 });
    g.drawImage(bs.c, 0, 0, BW, BH);
    // under the chin, so the head stands clear of the body
    g.save(); g.translate(CX + st.x * 1.6, HY + st.y * 1.2 + st.purr * 0.8); g.rotate(st.turn);
    g.fillStyle = '#000'; path(g, headAt.map(([x, y]) => [x * 1.055, y * 1.06 + 0.4])); g.fill();
    g.drawImage(face, -30, -34, 60, 56);
    // whiskers, past the edge of the face
    g.strokeStyle = '#d0d0d0'; g.lineWidth = 0.5; g.lineCap = 'round';
    for (const s of [-1, 1]) for (const [y, d, l] of [[3.2, -1.6, 9], [5.8, 0.6, 8.6], [8.2, 3, 7]]) { g.beginPath(); g.moveTo(s * 15.2, y); g.quadraticCurveTo(s * (15 + l * 0.6), y + d * 0.3, s * (15 + l), y + d + st.purr * 0.8); g.stroke(); } g.restore();
    b.typed();
  };
  const all = () => { Bd.draw(1); Hd.draw(1); hs.up(); bs.up(); paint(); };
  // the tail: the ribbon the engine already swings
  const rib = document.querySelector<HTMLImageElement>('img[src*="ribbon"]');
  if (rib && b.canvas.width > 0) hangTail(rib);
  if (still) { all(); return () => false; }
  let made = false, blink = 2.6;
  return (t, dt, at) => {
    if (!made) { const q = clamp((t - 0.2) / 1.5); Bd.draw(clamp(q / 0.62)); Hd.draw(clamp((q - 0.5) / 0.5)); bs.up(); hs.up(); if (q >= 1) made = true; if (q > 0) paint(); return true; }
    // where it is looking, and how it holds its head
    const dx = at.on ? at.x - CX : 0, dy = at.on ? at.y - HY : 0, d = Math.hypot(dx, dy) || 1, far = Math.min(1, d / 34);
    const over = at.on && (d < 17 || (at.y > 82 && at.y < BH && at.x > 46 - (at.y - 82) * 0.05 && at.x < 70 + (at.y - 82) * 0.42)), e = 1 - Math.exp(-dt / 0.11), slow = 1 - Math.exp(-dt / 0.2);
    const gx = (dx / d) * far, gy = (dy / d) * far, before = st.x + st.y * 3 + st.turn * 7 + st.open * 11 + st.purr * 13;
    st.x += (gx - st.x) * e; st.y += (gy - st.y) * e; st.turn += (gx * 0.13 * (gy < 0.3 ? 1 : 0.6) - st.turn) * slow; st.purr += ((over ? 1 : 0) - st.purr) * slow;
    // stroked, it shuts its eyes; otherwise it blinks now and then
    blink -= dt; if (blink < -0.2) blink = 2.4 + 3.4 * hash(t);
    const want = over || (blink < 0 && blink > -0.12) ? 0 : 1; st.open += (want - st.open) * (1 - Math.exp(-dt / (want ? 0.06 : 0.035)));
    if (Math.abs(st.x + st.y * 3 + st.turn * 7 + st.open * 11 + st.purr * 13 - before) < 0.0004) return false;
    paint();
    return true;
  };
}

/** The ribbon becomes the tail while the cat is up: paper colour on the cloth, ink on the page. */
function hangTail(rib: HTMLImageElement) {
  const s = new Brush({ k: 12, w: 24, h: 34, seed: 73 });
  s.line([12, -3, 12.2, 8, 11.4, 17, 12.4, 24.6, 17, 27.4, 20, 24.4], { ...EVEN, w: 4.4, p: 1.2, curve: true, tail: 0.85, vary: 0.2, wob: 0.3 });
  s.draw(1);
  const c = document.createElement('canvas'); c.width = s.W; c.height = s.H;
  const q = c.getContext('2d')!, im = q.createImageData(s.W, s.H);
  s.pressure.forEach((p, o) => { im.data[o * 4] = 22; im.data[o * 4 + 1] = 38; im.data[o * 4 + 2] = 94; im.data[o * 4 + 3] = clamp((p - 0.2) * 2.2) * 255; });
  q.putImageData(im, 0, 0);
  rib.dataset.was ??= rib.getAttribute('src')!;
  rib.src = c.toDataURL();
}
export const ribbonBack = () => document.querySelectorAll<HTMLImageElement>('img[data-was]').forEach((r) => { r.src = r.dataset.was!; delete r.dataset.was; });

export const covers: Record<number, Cover> = {
  1: { name: 'One shape', note: 'A notebook stood on its edges in a field is a tent. The cover is one filled shape, with its label and its door left open.', after: '1, 9, 12, 37', make: oneShape },
  2: { name: 'Pressed', note: 'One mark for each project, cut from its sketch and pressed into the cloth with no ink. The lamp finds them.', after: '27, 31, 32', make: sixMarks },
  3: { name: 'Handmade', note: 'The title is the drawing: three words of the brush, packed to the edges of the board.', after: '13, 14, 21', make: handmade },
  4: { name: 'Used', note: 'Every mark has a cause: the name pencilled on, the year changed, the pen tried until it ran, the corners rubbed.', after: '5, 7, 28', make: used },
  5: { name: 'Strokes', note: 'At the top they lie level, like ruled lines. Each row below may turn a little more. Where the cursor goes they lie down its way, then ring back.', after: '10', make: strokes('paper') },
  6: { name: 'Sewn', note: 'Six sections, six stations of thread. The title is pressed in without ink, and the paper band says what is inside.', after: '28, 29, 30', make: sewn },
  7: { name: 'Cat', note: 'It sits on the foot of the board, and its tail is the ribbon. It watches the cursor. Stroke it and it shuts its eyes.', after: '36, 37', make: cat },
  // round two
  8: { name: 'One shape', note: 'The notebook is 20% smaller, with more cloth round it. The title is in Handmade’s letters, laid with the same dry brush as the drawing, and the board has Used’s wear.', after: '1, 3, 4', make: worn((b) => tent(b, 77 * 0.8, 15, 112, true)) },
  9: { name: 'Strokes, lighter', note: 'The strokes are in ink thinned with paper, so the title leads and they sit back. They come up to paper where the lamp is.', after: '5', make: strokes('quiet') },
  10: { name: 'Strokes, pressed', note: 'The same strokes with no colour at all: pressed into the cloth. The lamp finds them, and they still turn under the hand.', after: '2, 5', make: strokes('pressed') },
  // round three
  11: { name: 'Standing', note: 'The same pose, built like a book: two boards, a block of pages against each, a groove by the spine and a clean foot.', after: '1, 9', make: worn(standing, 0.62) },
  12: { name: 'Shut', note: 'A label, an elastic, page edges and a ribbon. The elastic and the label are cloth left bare.', after: '1, 28', make: worn(shut, 0.62) },
  13: { name: 'Spiral', note: 'A pad with a ring binding, one page written on and its corner lifting. The writing is wiped out of the page.', after: '13, 32', make: worn(spiral, 0.62) },
  14: { name: 'Spread', note: 'An open notebook made only of strokes: the lines written in it, and its edges. The lines follow the pages, up out of the gutter and down to the side.', after: '6, 10', make: placed('spread') },
  15: { name: 'Field', note: 'The strokes stand in rows that run to one point on the horizon, each as tall as it is near. The hand goes through them and they sway back.', after: '11, 10', make: placed('field') },
  16: { name: 'Rings', note: 'Rings from one touch, where a thumb holds the book. They thin out as they go and run off the board. Near the cursor they circle it instead.', after: '15, 10', make: placed('rings') },
};
