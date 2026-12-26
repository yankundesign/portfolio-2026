/**
 * Round three. Three notebooks that read as notebooks (the drawing on One shape), and three more ways to
 * place the strokes of Strokes, lighter. Each placing follows one rule, given above it.
 */
import type { Board } from './material';
import { BH, BW } from './material';
import { Brush, clamp, hash, lerp, noise1, type Point, type Shape } from './brush';
import { band, cut, FLAT, LINE } from './shapes';
import type { Run } from './covers';

type V2 = [number, number];
const mix = (a: V2, b: V2, t: number): V2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
/** A shape with its corners taken off, `r` at each. */
const soft = (P: Point[], r: number | number[]): Point[] => P.flatMap((p, i) => {
  const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], q = Array.isArray(r) ? r[i] : r, la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
  if (!q) return [p];
  const s = mix(p, a, Math.min(0.5, q / la)), e = mix(p, b, Math.min(0.5, q / lb));
  return Array.from({ length: 6 }, (_, k): Point => { const t = k / 5; return mix(mix(s, p, t), mix(p, e, t), t); });
});

/**
 * One filled shape of the dry brush, with a clean edge: strokes side by side that overlap, start before the
 * shape and stop after it, so the bristles part on the way but the outline holds.
 */
const paint = (b: Board, shape: Point[], open: Shape[], dir: number, n: number, dry = 0.3) => {
  const c = Math.cos(dir), s = Math.sin(dir), U = shape.map(([x, y]) => x * c + y * s), V = shape.map(([x, y]) => -x * s + y * c);
  const u0 = Math.min(...U) - 2, u1 = Math.max(...U) + 5, v0 = Math.min(...V), v1 = Math.max(...V), w = (v1 - v0) / n;
  b.brush.within([cut(shape, 0.24)], open);
  for (let i = 0; i < n; i++) {
    const v = v0 + (i + 0.5) * w;
    b.brush.line([u0 * c - v * s, u0 * s + v * c, u1 * c - v * s, u1 * s + v * c], { ...FLAT, w: w * 1.3, p: 0.98 + 0.16 * hash(i * 5 + 2), wet: true, wob: 0.3, vary: 0.1, scrape: dry * (0.5 + 0.8 * hash(i * 7 + 4)) });
  }
  b.brush.anywhere();
};

// ─── the drawing: three notebooks ───

/** Stood open on its edges, as before, but built like a book: two boards, a block of pages against each, and a few loose leaves between. */
export function standing(b: Board) {
  const d = b.brush, L = 122, s = 47, h = 92, yaw = 0.84, tip = 0.2, wide = 64;
  const raw = (r: number, c: number, y: number): V2 => { const x = c * Math.cos(yaw) + r * Math.sin(yaw), z = -c * Math.sin(yaw) + r * Math.cos(yaw); return [x, -y * Math.cos(tip) + z * Math.sin(tip)]; };
  const ends = [raw(-L, -s, 0), raw(-L, 0, h), raw(0, 0, h), raw(0, -s, 0), raw(0, s, 0)], X = ends.map((p) => p[0]), Y = ends.map((p) => p[1]);
  const k = wide / (Math.max(...X) - Math.min(...X)), ox = 15 - Math.min(...X) * k, oy = 113 - Math.max(...Y) * k;
  const at = (r: number, c: number, y: number): V2 => { const [u, v] = raw(r, c, y); return [ox + u * k, oy + v * k]; };
  const on = (u: number, v: number): V2 => at(-L * (1 - u), -s * v, h * (1 - v));
  // the far board, edge on
  d.line([...at(0, 1.5, h - 2), ...at(0, s, 0)], { ...LINE, w: 3, head: 0, tail: 1, scrape: 0.15 });
  // against each board, a block of pages: a wedge from the spine, its leaves left open in it
  for (const q of [-1, 1]) {
    const T = at(0, q * 3.4, h - 9), A = at(0, q * (s - 5.5), 5), B = at(0, q * (s - 25), 5);
    paint(b, [T, A, B], [0.3, 0.62].map((t) => { const e = mix(A, B, t); return band(...mix(T, e, 0.3), ...mix(T, e, 1.1), 0.5); }), Math.atan2(A[1] - T[1], A[0] - T[0]), 2, 0.15);
  }
  // two leaves that belong to neither
  for (const c of [-9, 7]) d.line([...at(0, c * 0.12, h - 22), ...at(0, c * 0.6, 40), ...at(0, c, 7)], { ...LINE, w: 1.05, curve: true, head: 0, tail: 0.9 });
  // the near board: its groove by the spine, its label
  const near = soft([on(0, 0), on(1, 0), on(1, 1), on(0, 1)], [0, 0, 3, 3]);
  const label = cut([on(0.27, 0.27), on(0.73, 0.27), on(0.73, 0.53), on(0.27, 0.53)], 0.2);
  paint(b, near, [band(...on(-0.05, 0.11), ...on(1.05, 0.11), 0.75), label], Math.atan2(on(0, 1)[1] - on(0, 0)[1], on(0, 1)[0] - on(0, 0)[0]), 8, 0.24);
  for (const [v, e] of [[0.36, 0.64], [0.44, 0.52]]) d.line([...on(0.35, v), ...on(e, v)], { ...FLAT, w: 1.35, wob: 0.3, scrape: 0.2 });
}

/** Shut, lying at an angle: a label, the elastic that holds it, the pages at its foot and fore-edge, its ribbon. */
export function shut(b: Board) {
  const d = b.brush, a = -0.15, W = 47, H = 63, O: V2 = [15.4, 42.6], D: V2 = [2.6, 6.6];
  const at = (u: number, v: number, z = 0): V2 => [O[0] + u * W * Math.cos(a) - v * H * Math.sin(a) + D[0] * z, O[1] + u * W * Math.sin(a) + v * H * Math.cos(a) + D[1] * z];
  const strap = [0.8, 0.875] as const;
  // the ribbon, out from between the pages
  d.line([...at(0.3, 1, 0.6), ...at(0.292, 1.055, 0.6), ...at(0.325, 1.105, 0.6), ...at(0.305, 1.155, 0.6)], { ...LINE, w: 1.9, curve: true, head: 0, tail: 0.95 });
  // the pages, and the back board under them; the elastic goes round, so they stop for it
  d.off([[at(strap[0], 0.98), at(strap[1], 0.98), at(strap[1], 1, 1.3), at(strap[0], 1, 1.3)]]);
  const round = (z: number, i: number): number[] => [...at(i, 1 - i * 0.4, z), ...at(0.93 - i, 1 - i * 0.4, z), ...at(1 - i * 0.6, 0.95 - i, z), ...at(1 - i * 0.6, i, z)];
  for (const z of [0.34, 0.56, 0.78]) d.line(round(z, 0.022), { ...LINE, w: 0.62, wob: 0.35, head: 0, tail: 0.9 });
  d.line(round(1.12, 0), { ...LINE, w: 1.7, wob: 0.3, head: 0, tail: 1 });
  d.anywhere();
  const face = soft([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], [1, 4.6, 4.6, 1]);
  const label = cut(soft([at(0.2, 0.15), at(0.69, 0.15), at(0.69, 0.37), at(0.2, 0.37)], 0.8), 0.16);
  paint(b, face, [band(...at(0.085, -0.05), ...at(0.085, 1.05), 0.8), label, band(...at((strap[0] + strap[1]) / 2, -0.05), ...at((strap[0] + strap[1]) / 2, 1.05), (strap[1] - strap[0]) * W)], a + Math.PI / 2, 6, 0.34);
  for (const [v, e] of [[0.225, 0.6], [0.295, 0.45]]) d.line([...at(0.28, v), ...at(e, v)], { ...FLAT, w: 1.45, wob: 0.3, scrape: 0.2 });
}

/** A reporter's pad: rings along the top, one page written on, its corner lifting. The writing is what is left open. */
export function spiral(b: Board) {
  const d = b.brush, a = -0.1, W = 48, H = 63, O: V2 = [15.8, 45];
  const at = (x: number, y: number): V2 => [O[0] + x * Math.cos(a) - y * Math.sin(a), O[1] + x * Math.sin(a) + y * Math.cos(a)];
  const turn = (P: Point[]): Point[] => P.map(([x, y]) => at(x, y));
  const F = 12, n = 9, X = (i: number) => 4.4 + (i * (W - 8.8)) / (n - 1);
  // the leaves under it, at the foot and the side
  for (const [z, w] of [[1.7, 0.7], [3.3, 1.5]]) d.line([...at(1 + z * 0.2, H + z), ...at(W - 1.4 + z * 0.8, H + z), ...at(W + z * 0.8, H - 1.6 + z), ...at(W + z * 0.8, 3)], { ...LINE, w, wob: 0.3, head: 0, tail: 0.95 });
  // what is written: lines of a hand, the last of them short
  const written = [[16, 40], [24, 37.5], [32, 41], [40, 35], [48, 19]].map(([y, e]) => turn(band(6, y, e, y, 1.15, 1.05, 0.95)));
  const holes = Array.from({ length: n }, (_, i) => turn(soft([[X(i) - 1.35, 3], [X(i) + 1.35, 3], [X(i) + 1.35, 6.2], [X(i) - 1.35, 6.2]], 0.9)));
  // the corner, turned up, and the line of cloth that keeps it off the page
  const flap = (g: number): Point[] => turn(soft([[W + g, H - F - g * 0.6], [W - F - g * 0.6, H + g], [W - F * 0.93 - g, H - F * 0.93 - g]], [0.4, 0.4, 2.4]));
  paint(b, turn(soft([[0, 0], [W, 0], [W, H - F], [W - F, H], [0, H]], [1, 1, 0.6, 0.6, 2])), [...written, ...holes, flap(0.85)], a + Math.PI / 2, 6, 0.3);
  paint(b, flap(-0.15), [], a + Math.PI * 0.75, 2, 0.1);
  // the rings
  for (let i = 0; i < n; i++) d.line([...at(X(i) + 0.1, 5), ...at(X(i) - 0.9, 1.2), ...at(X(i) - 0.1, -3), ...at(X(i) + 1.5, -3.2), ...at(X(i) + 1.9, -0.9)], { ...LINE, w: 1.15, curve: true, wob: 0.2, head: 0, tail: 0.95 });
}

// ─── the strokes: three placings ───

interface Mark { x: number; y: number; rest: number; len: number; w: number; /** When it is made, 0 to 1. */ when: number }
interface Plan { marks: Mark[]; words: () => void; /** Turns about its foot, not its middle. */ stands?: boolean; hand: 'comb' | 'part' | 'circle'; s: number }
const SANS = '400 $ Geist', SANS5 = '500 $ Geist', TITLE = 'Field Notebook', YEARS = '2024–2026', LEFT = 15.1, RIGHT = 92.2, LONG = 5;

/**
 * An open notebook, drawn only by what is written in it. Every stroke lies along its line; the lines follow
 * the pages, up out of the gutter and down to the edge. Two paragraphs, so two lines stop short.
 */
const spread = (b: Board): Plan => {
  const marks: Mark[] = [], mid = 53.6, page = 38.4, rows = 14, lead = 5.35, top = 41, step = 5.55;
  const fall = (u: number) => 8.6 * Math.exp(-u * 6.2) + 4.6 * u * u;
  for (const q of [-1, 1]) for (let r = 0; r < rows; r++) {
    // lines on the page, as they were written: some stop, one is missed out
    const stop = r === 6 ? 0.42 : r === rows - 1 && q > 0 ? 0.5 : 1;
    if (r === 7) continue;
    for (let i = 0; i < 6; i++) {
      const s = 2.6 + (i + 0.5) * step, u = s / page, read = q < 0 ? 1 - u : u;
      if (read > stop) continue;
      const y = top + r * lead + fall(u), slope = (fall(u + 0.02) - fall(u - 0.02)) / (0.04 * page);
      marks.push({ x: mid + q * s, y, rest: Math.atan(slope * q) + 0.05 * (hash(r * 31 + i * 7 + q) - 0.5), len: step - 0.55, w: 1, when: ((q > 0 ? 0.5 : 0) + (r + read) / rows / 2) });
    }
  }
  // the edges of the two pages, in the same strokes: down the gutter, down each side, along the head and foot
  const edge = (x0: number, y0: number, x1: number, y1: number) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / step)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; marks.push({ x: lerp(x0, x1, t), y: lerp(y0, y1, t), rest: Math.atan2(y1 - y0, x1 - x0), len: L / n - 0.3, w: 1.25, when: 0.9 * t }); } };
  const y0 = top - lead, y1 = top + (rows - 0.15) * lead;
  for (const q of [-1, 1]) { edge(mid + q * page, y0 + fall(1), mid + q * page, y1 + fall(1)); for (const y of [y0, y1]) for (let i = 0; i < 7; i++) { const a = i / 7, c = (i + 1) / 7; edge(mid + q * a * page, y + fall(a), mid + q * c * page, y + fall(c)); } }
  edge(mid, y0 + fall(0), mid, y1 + fall(0));
  return { marks, hand: 'comb', s: 290, words: () => { b.set(TITLE, LEFT, 16.4, SANS5, 5.3, { track: -0.015 }); b.set(YEARS, RIGHT, 16.4, SANS, 3.6, { track: 0.01, align: 'right' }); } };
};

/**
 * A field. The strokes stand in rows that all run to one point on the horizon, and each is as tall as it is
 * near. The words are the sky. The hand goes through them and they sway back.
 */
const field = (b: Board): Plan => {
  const marks: Mark[] = [], vx = 63, vy = 41, deep = 88, near = 1.155;
  let s = near, r = 0;
  while (s > 0.17) {
    for (let u = -14; u <= 60; u++) for (const q of u ? [-1, 1] : [1]) {
      if (u < 0) continue;
      const x = vx + q * u * 7.4 * s, y = vy + s * deep;
      if (x < 11 || x > 98.6) continue;
      marks.push({ x, y, rest: -Math.PI / 2 + 0.5 * (noise1(x * 0.035 + y * 0.05 + 7) - 0.42) + 0.1 * (hash(r * 97 + u * 13 + q) - 0.5), len: 11.6 * s * (0.86 + 0.28 * hash(r * 41 + u * 5 + q * 3)), w: 0.42 + 1.05 * s, when: (near - s) / near });
    }
    s /= 1.19; r++;
  }
  marks.reverse(); // the near ones over the far
  return { marks, stands: true, hand: 'part', s: 190, words: () => { b.set(TITLE, LEFT, 16.4, SANS5, 5.3, { track: -0.015 }); b.set(YEARS, RIGHT, 16.4, SANS, 3.6, { track: 0.01, align: 'right' }); } };
};

/**
 * Rings from one touch, where a thumb holds the book. Each ring is a step further out, and its strokes stand
 * a little further apart, so the mark fades into the cloth. The rings run off the board.
 */
const rings = (b: Board): Plan => {
  const marks: Mark[] = [], cx = 71, cy = 86, gap = 5.9;
  for (let i = 1; i < 22; i++) {
    const r = i * gap - 3, far = clamp((r - 10) / 95), len = Math.min(LONG, 1.1 + r * 0.42), n = Math.round((2 * Math.PI * r) / (len + 0.75 + 5.2 * far));
    for (let j = 0; j < n; j++) {
      const t = ((j + hash(i * 17)) / n) * Math.PI * 2, x = cx + Math.cos(t) * r, y = cy + Math.sin(t) * r;
      if (x < 12.6 || x > 101 || y < -2 || y > BH + 2) continue;
      if (x < 55 && y > 6.5 && y < 19.5) continue; // the title's place
      if (x > 65 && y > 118.5 && y < 129) continue; // the years'
      marks.push({ x, y, rest: t + Math.PI / 2, len, w: lerp(1.22, 0.62, far), when: clamp(i / 21) });
    }
  }
  return { marks, hand: 'circle', s: 420, words: () => { b.set(TITLE, LEFT, 16.4, SANS5, 5.3, { track: -0.015 }); b.set(YEARS, RIGHT, 126, SANS, 3.6, { track: 0.01, align: 'right' }); } };
};
export const PLANS = { spread, field, rings };

/** Lays a plan down in the quiet ink, makes it once, stroke by stroke, and gives it to the hand. */
export const placed = (which: keyof typeof PLANS) => (b: Board, still: boolean): Run => {
  const { marks, words, stands = false, hand, s: size } = PLANS[which](b), g = b.type, n = marks.length;
  b.quiet = [0.52, 0.565, 0.69];
  const kinds = Array.from({ length: 7 }, (_, i) => {
    const s = new Brush({ k: 14, w: 7, h: 2.4, seed: 40 + i });
    s.line([1, 1.2, 1 + LONG, 1.2], { ...LINE, w: 0.86, p: 1.12, head: 0.15, tail: 0.72, wob: 0.5, vary: 0.35, scrape: 0.5 });
    s.draw(1);
    const c = document.createElement('canvas'); c.width = s.W; c.height = s.H;
    const q = c.getContext('2d')!, im = q.createImageData(s.W, s.H);
    s.pressure.forEach((p, o) => { im.data[o * 4] = 255; im.data[o * 4 + 3] = Math.min(255, p * 230); });
    q.putImageData(im, 0, 0);
    return c;
  });
  const a = Float64Array.from(marks, (m) => m.rest), v = new Float64Array(n), hold = new Float64Array(n), to = Float64Array.from(a);
  const LAY = 1.5, ONE = 0.34;
  const show = (t: number) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, BW, BH);
    marks.forEach((m, i) => {
      const k = t < 0 ? 1 : clamp((t - 0.2 - m.when * LAY) / ONE);
      if (!k) return;
      const l = (m.len / LONG) * (1 - (1 - k) ** 3), w = m.w * Math.min(1, 0.5 + k);
      g.save(); g.translate(m.x, m.y); g.rotate(a[i]); g.drawImage(kinds[(i * 3) % 7], stands ? -l : -3.5 * l, -1.2 * w, 7 * l, 2.4 * w); g.restore();
    });
    words(); b.typed();
  };
  show(still ? -1 : 0);
  if (still) return () => false;
  let px = 0, py = 0, was = false, vx = 0, vy = 0, awake = 0, made = false;
  // a stroke lying down has no head, so it turns the short way; one that stands keeps its foot
  const near = (x: number, goal: number) => (stands ? goal : goal + Math.PI * Math.round((x - goal) / Math.PI));
  return (t, dt, at) => {
    const mx = at.on && was ? at.x - px : 0, my = at.on && was ? at.y - py : 0;
    px = at.x; py = at.y; was = at.on;
    vx = lerp(mx / Math.max(dt, 1e-3), vx, 0.7); vy = lerp(my / Math.max(dt, 1e-3), vy, 0.7);
    const speed = Math.hypot(vx, vy), way = Math.atan2(vy, vx), push = clamp(speed / 60);
    if (speed > 4 && at.x > -40 && at.x < 140 && at.y > -40 && at.y < 175) awake = 3.6; else awake -= dt;
    const making = t < 0.2 + LAY + ONE;
    if (awake <= 0 && !making) { if (made) return false; made = true; show(-1); return true; }
    if (awake > 0) for (let i = 0; i < n; i++) {
      const m = marks[i], x = m.x, y = stands ? m.y - m.len * 0.5 : m.y, dx = x - at.x, dy = y - at.y, f = at.on ? Math.exp(-(dx * dx + dy * dy) / size) : 0;
      let goal = m.rest, w = 14, damp = 4.4;
      if (hand === 'comb') {
        const take = f * push;
        if (take > 0.04) { const e = near(a[i], way), k = 1 - Math.exp(-dt * 26 * take); to[i] = hold[i] < 0.05 ? e : to[i] + (near(to[i], e) - to[i]) * k; hold[i] = Math.max(hold[i], take); }
        hold[i] = Math.max(0, hold[i] - dt * lerp(0.8, 0.1, f));
        const held = clamp((hold[i] - 0.04) / 0.14);
        goal = lerp(near(a[i], m.rest), near(a[i], to[i]), held); w = lerp(14, 19, held); damp = lerp(4.4, 27, held);
      } else if (hand === 'part') {
        // out of the hand's way, and along with it a little
        goal = m.rest + f * (1.05 * Math.tanh(dx / 3.4) + 0.55 * clamp(vx / 130, -1, 1)); w = lerp(9, 16, f); damp = lerp(2.6, 12, f);
      } else {
        // the hand is the touch now: strokes near it lie round it
        const e = near(m.rest, Math.atan2(dy, dx) + Math.PI / 2), k = f * f * (3 - 2 * f);
        goal = near(a[i], m.rest + (e - m.rest) * k); w = 13; damp = lerp(5, 14, f);
      }
      v[i] += (w * w * (goal - a[i]) - damp * v[i]) * dt; a[i] += v[i] * dt;
    }
    show(making ? t : -1);
    return true;
  };
};
