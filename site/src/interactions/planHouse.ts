import { CUT, INK, LEANING, LYING, PAPER, Person, PlanPen, SEATED, STANDING, type P2, type P3 } from './planPen';

/**
 * PlanHouse — this site as a small house: what is drawn on the About page's
 * floor plan (SitePlan), in metres.
 *
 * Twelve metres by five, one metre to a column, and every wall on a metre
 * line. Each room is a page, and holds what its page holds: the plates on the
 * works wall, the notebook in the hall, one sheet on the résumé's desk. Plants
 * grow by one rule, a golden angle between one leaf and the next.
 */

export type RoomId = 'works' | 'home' | 'playground' | 'resume' | 'about';

/** In metres: x, y, width, depth. */
export const ROOM_BOX: Record<RoomId, readonly [number, number, number, number]> = {
  works: [0, 0, 5, 3],
  home: [5, 0, 2, 5],
  playground: [7, 0, 5, 3],
  resume: [2, 3, 3, 2],
  about: [7, 3, 5, 2],
};

/** A note: where its words are, where its line leaves them, and what it names. The
    words ride at NOTE_LEVEL, so they keep beside their thing as the eye moves. */
export interface Note {
  id: string;
  /** In metres, as seen from the middle of the house. `from` is the end of the line at the words. */
  at: P2;
  from: P2;
  to: P3;
}

export const NOTE_LEVEL = 0.4;

export const NOTES: Note[] = [
  { id: 'plates', at: [1.36, 0.98], from: [1.32, 1.06], to: [0.1, 0.98, 1.5] },
  { id: 'notebook', at: [5.64, 3.22], from: [5.98, 3.19], to: [6.0, 2.55, 0.79] },
  { id: 'shoes', at: [5.62, 3.5], from: [5.9, 3.67], to: [5.95, 4.36, 0] },
  { id: 'reels', at: [10.14, 1.3], from: [10.1, 1.38], to: [10.02, 1.06, 0.87] },
  { id: 'radio', at: [10.94, 2.71], from: [10.9, 2.79], to: [11.62, 2.64, 0.24] },
  { id: 'sheet', at: [3.98, 3.74], from: [3.94, 3.86], to: [3.28, 4.4, 0.75] },
  { id: 'cat', at: [8.34, 4.05], from: [8.84, 4.12], to: [9.72, 4.16, 0.15] },
  { id: 'camellia', at: [0.0, 5.22], from: [0.36, 5.18], to: [0.5, 4.75, 1.6] },
];

export interface Door {
  room: RoomId | 'front';
  hinge: P2;
  /** The shut leaf, from its hinge. */
  shut: P2;
  /** Which way a quarter turn opens it. */
  way: 1 | -1;
}

const LEAF = 0.8;
export const DOORS: Door[] = [
  { room: 'works', hinge: [5, 1.9], shut: [0, -LEAF], way: -1 },
  { room: 'playground', hinge: [7, 1.9], shut: [0, -LEAF], way: 1 },
  { room: 'resume', hinge: [5, 3.6], shut: [0, LEAF], way: 1 },
  { room: 'about', hinge: [7, 4.7], shut: [0, -LEAF], way: 1 },
  { room: 'front', hinge: [5.6, 5], shut: [LEAF, 0], way: -1 },
];

const T = 0.13;
const H = T / 2;
const ROOMS = Object.keys(ROOM_BOX) as RoomId[];

type Rect = readonly [number, number, number, number];
const inside = ([x, y, w, d]: Rect): Rect => [x + H, y + H, x + w - H, y + d - H];

/** Doorways, as the hole each leaves in its wall. */
const GAPS: readonly (Rect & { rooms?: never })[] = [
  [5 - H, 1.1, 5 + H, 1.9],
  [7 - H, 1.1, 7 + H, 1.9],
  [5 - H, 3.6, 5 + H, 4.4],
  [7 - H, 3.9, 7 + H, 4.7],
  [5.6, 5 - H, 6.4, 5 + H],
];
const GAPS_OF: Record<RoomId, number[]> = { works: [0], home: [0, 1, 2, 3, 4], playground: [1], resume: [2], about: [3] };

/** Windows: the wall they are in, from, to, and the sill. */
interface Opening { room: RoomId; side: 'n' | 's' | 'e' | 'w'; from: number; to: number; sill: number }
const WINDOWS: Opening[] = [
  { room: 'works', side: 's', from: 0.45, to: 1.65, sill: 0.8 },
  { room: 'home', side: 'n', from: 5.45, to: 6.55, sill: 1.1 },
  { room: 'playground', side: 'n', from: 8.1, to: 10.1, sill: 0.95 },
  { room: 'resume', side: 's', from: 2.6, to: 4.3, sill: 0.85 },
  { room: 'about', side: 's', from: 8.7, to: 11.5, sill: 0.46 },
];

/* ---- Level drawings, made once ---------------------------------------- */

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

function leaf(p: Path2D, x: number, y: number, turn: number, long: number, wide: number) {
  const c = Math.cos(turn), s = Math.sin(turn), at = (u: number, v: number): [number, number] => [x + u * c - v * s, y + u * s + v * c];
  p.moveTo(x, y);
  p.quadraticCurveTo(...at(long * 0.45, wide), ...at(long, 0));
  p.quadraticCurveTo(...at(long * 0.45, -wide), x, y);
}

/** Leaves round a middle, each a golden angle on from the last. */
function crown(r: number, n: number, long: number, wide: number, lean = 0.5): Path2D {
  const p = new Path2D();
  for (let i = 0; i < n; i++) {
    const d = r * Math.sqrt((i + 0.6) / n), a = i * GOLDEN;
    leaf(p, Math.cos(a) * d, Math.sin(a) * d, a + (i % 2 ? lean : -lean), long, wide);
  }
  return p;
}

const moved = (path: Path2D, x: number, y: number) => {
  const p = new Path2D();
  p.addPath(path, new DOMMatrix([1, 0, 0, 1, x, y]));
  return p;
};

function boards(x0: number, y0: number, x1: number, y1: number, along: 'x' | 'y', step = 0.1) {
  const p = new Path2D(), n = Math.round((along === 'x' ? y1 - y0 : x1 - x0) / step);
  for (let i = 0; i <= n; i++) {
    if (along === 'x') { p.moveTo(x0, y0 + i * step); p.lineTo(x1, y0 + i * step); }
    else { p.moveTo(x0 + i * step, y0); p.lineTo(x0 + i * step, y1); }
  }
  return p;
}

const rect = (...r: [number, number, number, number][]) => {
  const p = new Path2D();
  for (const [x, y, w, h] of r) p.rect(x, y, w, h);
  return p;
};

/** The camellia from the portrait. */
const CAMELLIA = { x: 0.62, y: 4.25 };
const SHRUBS: P2[] = [[8.15, 5.64], [8.65, 5.72], [9.25, 5.6], [10.05, 5.74], [10.85, 5.62], [11.6, 5.72], [12.75, 0.5], [12.85, 1.25], [12.7, 2.05], [-0.75, 0.7], [-0.85, 1.5], [-0.7, 2.35]];
const STONES: readonly [number, number, number, number][] = [[6.02, 5.45, 0.27, 0.19], [5.86, 5.98, 0.23, 0.2], [6.14, 6.5, 0.28, 0.19], [5.94, 7.05, 0.24, 0.2], [6.1, 7.62, 0.27, 0.2]];

function makeSheet() {
  const grass = new Path2D();
  // tufts where the plastic number's sequence puts them: even, and never in rows
  for (let i = 1; i < 1500; i++) {
    const x = -4.4 + ((i * 0.7548776662) % 1) * 21, y = -3.4 + ((i * 0.5698402909) % 1) * 12;
    if (x > -0.5 && x < 12.5 && y > -0.45 && y < 5.35 && !(x < 1.75 && y > 3.3)) continue;
    if (x > 5.38 && x < 8 && y > 5) continue;
    if (Math.abs(x - 6) < 1.1 && y > -1.1 && y < -0.5) continue;
    if (Math.hypot(x - CAMELLIA.x, y - CAMELLIA.y) < 0.75) continue;
    if (SHRUBS.some((q) => Math.hypot(x - q[0], y - q[1]) < 0.6)) continue;
    if (x > 2.6 && x < 4.9 && y > 5 && y < 6.15) continue;
    const h = 0.07 + 0.02 * (i % 3);
    for (const a of [-0.45, 0, 0.45]) { grass.moveTo(x + a * 0.07, y); grass.lineTo(x + Math.sin(a) * h, y - Math.cos(a) * h); }
  }
  const stones = new Path2D();
  for (const [x, y, a, b] of STONES) { stones.moveTo(x + a, y); stones.ellipse(x, y, a, b, 0, 0, 7); }

  const petals = new Path2D();
  for (let i = 0; i < 13; i++) {
    const d = 0.022 + 0.062 * Math.sqrt(i / 13), a = i * GOLDEN;
    petals.moveTo(Math.cos(a) * d + 0.034, Math.sin(a) * d);
    petals.arc(Math.cos(a) * d, Math.sin(a) * d, 0.034, 0, 7);
  }

  // HELLO again, small: the model from the foot of the page
  const hello: Rect[] = [];
  const glyph: Record<string, readonly (readonly [number, number, number, number])[]> = {
    H: [[0, 0, 1, 5], [2, 0, 1, 5], [1, 2, 1, 1]],
    E: [[0, 0, 1, 5], [1, 0, 2, 1], [1, 2, 1.6, 1], [1, 4, 2, 1]],
    L: [[0, 0, 1, 5], [1, 4, 2, 1]],
    O: [[0, 0, 1, 5], [2, 0, 1, 5], [1, 0, 1, 1], [1, 4, 1, 1]],
  };
  const u = 0.068;
  [...'HELLO'].forEach((ch, i) => { for (const [x, y, w, d] of glyph[ch]) hello.push([10.03 + (i * 3.9 + x) * u, 3.23 + y * u, w * u, d * u]); });

  return {
    grass, stones, hello,
    petals,
    camellia: [moved(crown(0.76, 120, 0.2, 0.066), CAMELLIA.x, CAMELLIA.y), moved(crown(0.52, 74, 0.19, 0.064), CAMELLIA.x, CAMELLIA.y), moved(crown(0.26, 26, 0.17, 0.06), CAMELLIA.x, CAMELLIA.y)],
    shrub: [crown(0.36, 34, 0.17, 0.042), crown(0.2, 16, 0.15, 0.04)].map((c) => {
      const p = new Path2D();
      for (const [x, y] of SHRUBS) p.addPath(c, new DOMMatrix([1, 0, 0, 1, x, y]));
      return p;
    }),
    floor: {
      works: boards(0, 0, 5, 3, 'x', 0.12),
      home: boards(5, 0, 7, 4.15, 'y', 0.12),
      playground: boards(7, 0, 12, 3, 'y', 0.12),
      resume: boards(2, 3, 5, 5, 'y', 0.12),
      about: boards(7, 3, 12, 5, 'x', 0.12),
    } as Record<RoomId, Path2D>,
    tiles: (() => { const p = boards(5, 4.15, 7, 5 + H, 'y', 0.2); p.addPath(boards(5, 4.15, 7, 5, 'x', 0.2)); return p; })(),
    mat: rect([5.68, 4.66, 0.64, 0.3]),
    rugAbout: (() => {
      const p = new Path2D();
      p.ellipse(9.84, 4.04, 0.56, 0.4, 0, 0, 7);
      return p;
    })(),
    rugAboutIn: (() => { const p = new Path2D(); p.ellipse(9.84, 4.04, 0.5, 0.34, 0, 0, 7); return p; })(),
    rugPlay: rect([9.5, 2.1, 1.95, 0.72]),
    rugPlayIn: (() => {
      const p = rect([9.6, 2.17, 1.75, 0.58]);
      for (let i = 0; i <= 18; i++) for (const x of [9.5, 11.45]) { const y = 2.1 + i * 0.04; p.moveTo(x, y); p.lineTo(x + (x < 10 ? -0.06 : 0.06), y); }
      return p;
    })(),
    blade: (() => { const p = new Path2D(); for (let i = 0; i < 15; i++) leaf(p, 0, 0, i * GOLDEN, 0.2 + 0.016 * i, 0.034); return p; })(),
    fern: crown(0.16, 18, 0.2, 0.045, 0.25),
  };
}

type Sheet = ReturnType<typeof makeSheet>;

/* ---- The drawing ------------------------------------------------------- */

export interface HouseState {
  /** How far open each door is, 0 to 1 (a spring may pass 1). */
  doors: Record<Door['room'], number>;
  /** How lit each room is. */
  light: Record<RoomId, number>;
  cat: HTMLImageElement | null;
}

interface Thing { x: number; y: number; draw: () => void }

export class PlanHouse {
  private sheet: Sheet = makeSheet();
  private pen: PlanPen;

  constructor(pen: PlanPen) {
    this.pen = pen;
  }

  draw(state: HouseState, small: boolean) {
    this.garden(small);
    if (!this.pen.turned) this.dimension();
    const c = this.pen.ctx;
    for (const id of ROOMS) {
      c.save();
      this.pen.clip([inside(ROOM_BOX[id]), ...GAPS_OF[id].map((i) => GAPS[i])]);
      this.floors();
      this.walls(id);
      const things = this.things(id, state);
      const far = (t: Thing) => Math.hypot(t.x - this.pen.ex, t.y - this.pen.ey);
      things.sort((a, b) => far(b) - far(a)).forEach((t) => t.draw());
      c.restore();
    }
    this.doors(state);
    // a room no one is looking at has its light off
    for (const id of ROOMS) {
      const dim = 0.1 * (1 - state.light[id]);
      if (dim < 0.002) continue;
      const [x0, y0, x1, y1] = inside(ROOM_BOX[id]), a = this.pen.at(x0, y0, CUT), b = this.pen.at(x1, y1, CUT);
      c.fillStyle = `rgba(22, 38, 94, ${dim.toFixed(3)})`;
      c.fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    }
    this.cut();
  }

  /** The line from each note's words to what it names, ending in a dot. */
  leaders(notes: readonly Note[], dx: number, dy: number) {
    const p = this.pen, c = p.ctx;
    for (const n of notes) {
      const a = p.at(n.from[0] + dx, n.from[1] + dy, CUT), b = p.at(...n.to);
      c.beginPath();
      c.moveTo(...a);
      c.lineTo(...b);
      p.stroke('fine');
      c.strokeStyle = INK;
      c.stroke();
      c.beginPath();
      c.arc(b[0], b[1], 1.7, 0, 7);
      c.fillStyle = INK;
      c.fill();
    }
  }

  /* ---- Outside ---- */

  private garden(small: boolean) {
    const p = this.pen, s = this.sheet;
    p.flat(s.grass, 0, 'faint');
    p.flat(s.stones, 0.02, 'fine', 'rgba(244, 241, 234, 0.45)');
    p.box(5.45, 5 + H, 1.1, 0.3, 0, 0.12, 'fine', '#dcdcdc');
    this.bicycle(3.75, 5.62);
    p.flat(s.shrub[0], 0.45, 'fine', 'rgba(244, 241, 234, 0.5)');
    if (!small) p.flat(s.shrub[1], 0.8, 'fine', 'rgba(244, 241, 234, 0.6)');
    // the camellia, three storeys of leaves and then its flowers
    const { x, y } = CAMELLIA;
    p.soft([[[x, y, 0.7], 0.06, [x, y, 1.3], 0.05]], 'fine');
    s.camellia.forEach((crownAt, i) => p.flat(crownAt, 1.35 + i * 0.28, i ? 'line' : 'fine', '#e6e5e1'));
    for (const [a, r, z] of [[0.4, 0.5, 1.7], [2.3, 0.56, 1.65], [3.9, 0.38, 1.85], [5.3, 0.54, 1.7], [1.3, 0.16, 1.98]] as const) {
      p.flat(moved(s.petals, x + Math.cos(a) * r, y + Math.sin(a) * r), z, 'fine', PAPER);
    }
  }

  /** Twelve metres, one to a column, over the house and on its cut. */
  private dimension() {
    const p = this.pen, y = -0.42, path = new Path2D();
    // the words over the middle keep their size, so the gap for them is in pixels
    const gap = Math.max(0.64, 60 / p.k);
    path.moveTo(0, y); path.lineTo(6 - gap, y);
    path.moveTo(6 + gap, y); path.lineTo(12, y);
    for (let i = 0; i <= 12; i++) { if (i === 6) continue; path.moveTo(i, y - 0.07); path.lineTo(i, y + 0.07); path.moveTo(i - 0.035, y + 0.035); path.lineTo(i + 0.035, y - 0.035); }
    for (const x of [0, 5, 7, 12]) { path.moveTo(x, y + 0.12); path.lineTo(x, -0.14); }
    p.flat(path, CUT, 'fine');
  }

  private bicycle(x: number, y: number) {
    const p = this.pen;
    for (const d of [-0.52, 0.52]) {
      p.soft([[[x + d - 0.32, y, 0.33], 0.018, [x + d + 0.32, y, 0.33], 0.018]], 'fine');
      p.line([[x + d, y - 0.05, 0.33], [x + d, y + 0.05, 0.33]], 'fine');
    }
    p.line([[x - 0.52, y, 0.33], [x - 0.2, y, 0.8], [x + 0.4, y, 0.78], [x + 0.52, y, 0.33]]);
    p.line([[x - 0.2, y, 0.78], [x - 0.04, y, 0.3], [x + 0.4, y, 0.74]]);
    p.line([[x - 0.04, y - 0.14, 0.28], [x - 0.04, y + 0.14, 0.3]], 'fine');
    p.soft([[[x - 0.31, y, 0.92], 0.065, [x - 0.1, y, 0.92], 0.022]]);
    p.soft([[[x + 0.4, y - 0.27, 1.0], 0.016, [x + 0.46, y - 0.08, 1.0], 0.014], [[x + 0.46, y - 0.08, 1.0], 0.014, [x + 0.46, y + 0.08, 1.0], 0.014], [[x + 0.46, y + 0.08, 1.0], 0.014, [x + 0.4, y + 0.27, 1.0], 0.016]]);
    p.box(x + 0.53, y - 0.15, 0.27, 0.3, 0.72, 0.94, 'fine');
    p.box(x + 0.555, y - 0.125, 0.22, 0.25, 0.75, 0.75, 'fine');
  }

  /* ---- Floors and walls ---- */

  private floors() {
    const p = this.pen, s = this.sheet;
    p.face([[-1, -1, 0], [13, -1, 0], [13, 5 + H, 0], [-1, 5 + H, 0]], null);
    for (const id of ROOMS) p.flat(s.floor[id], 0, 'faint');
    // the entry is a step down, and tiled
    p.face([[5, 4.15, 0], [7, 4.15, 0], [7, 5 + H, 0], [5, 5 + H, 0]], null);
    p.flat(s.tiles, -0.1, 'faint');
    p.line([[5, 4.15, 0], [7, 4.15, 0]]);
    p.line([[5, 4.15, -0.1], [7, 4.15, -0.1]], 'fine');
  }

  private walls(id: RoomId) {
    const p = this.pen, [x0, y0, x1, y1] = inside(ROOM_BOX[id]);
    const sides = [
      { side: 'n', show: p.ey > y0, at: y0, from: x0, to: x1, flip: false, out: -1 },
      { side: 's', show: p.ey < y1, at: y1, from: x0, to: x1, flip: false, out: 1 },
      { side: 'w', show: p.ex > x0, at: x0, from: y0, to: y1, flip: true, out: -1 },
      { side: 'e', show: p.ex < x1, at: x1, from: y0, to: y1, flip: true, out: 1 },
    ] as const;
    for (const w of sides) {
      if (!w.show) continue;
      const pt = (u: number, z: number, deep = 0) => (w.flip ? ([w.at + deep, u, z] as const) : ([u, w.at + deep, z] as const));
      // the wall, left open where its doors are
      const holes = GAPS_OF[id].map((i) => GAPS[i])
        .filter((g) => (w.flip ? Math.abs((g[0] + g[2]) / 2 - w.at) < 0.1 : Math.abs((g[1] + g[3]) / 2 - w.at) < 0.1))
        .map((g) => (w.flip ? [g[1], g[3]] : [g[0], g[2]]))
        .sort((a, b) => a[0] - b[0]);
      let u = w.from;
      for (const [a, b] of [...holes, [w.to, w.to]]) {
        if (a > u) {
          p.face([pt(u, 0), pt(a, 0), pt(a, CUT), pt(u, CUT)]);
          p.line([pt(u, 0.08), pt(a, 0.08)], 'fine');
        }
        u = b;
      }
      for (const [a, b] of holes) {
        // the jambs, through the wall's thickness
        const n = (w.flip ? p.ey : p.ex);
        if (n > a) p.face([pt(a, 0), pt(a, 0, w.out * T), pt(a, CUT, w.out * T), pt(a, CUT)]);
        if (n < b) p.face([pt(b, 0), pt(b, 0, w.out * T), pt(b, CUT, w.out * T), pt(b, CUT)]);
        p.line([pt(a, 0), pt(b, 0)], 'fine');
      }
      for (const o of WINDOWS) {
        if (o.room !== id || o.side !== w.side) continue;
        const z = o.sill, d = w.out * T;
        p.face([pt(o.from, z), pt(o.to, z), pt(o.to, CUT), pt(o.from, CUT)], 'line', '#dfdfde');
        // the garden shows through, then the sill and the sashes
        p.ctx.save();
        p.ctx.beginPath();
        for (const [i, q] of [pt(o.from, z), pt(o.to, z), pt(o.to, CUT), pt(o.from, CUT)].entries()) { const [X, Y] = p.at(...q); if (i) p.ctx.lineTo(X, Y); else p.ctx.moveTo(X, Y); }
        p.ctx.clip();
        p.flat(this.sheet.grass, 0, 'faint');
        p.flat(this.sheet.shrub[0], 0.45, 'faint');
        p.ctx.restore();
        p.face([pt(o.from, z), pt(o.to, z), pt(o.to, z, d), pt(o.from, z, d)]);
        const n = Math.max(2, Math.round((o.to - o.from) / 0.9));
        for (let i = 0; i <= n; i++) {
          const m = o.from + ((o.to - o.from) * i) / n;
          p.line([pt(m, z, d / 2), pt(m, CUT, d / 2)], i === 0 || i === n ? 'fine' : 'line');
          if (i && i < n) p.line([pt(m + 0.03, z, d / 2), pt(m + 0.03, CUT, d / 2)], 'fine');
        }
        p.line([pt(o.from, z + 0.04, d / 2), pt(o.to, z + 0.04, d / 2)], 'fine');
      }
    }
  }

  private cut() {
    const p = this.pen, c = p.ctx;
    // centre lines, with doors and windows left out
    const open: [number, number, number, number][] = [];
    const runs: [number, number, number, number, boolean][] = [
      [0, 0, 12, 0, true], [12, 0, 12, 5, true], [2, 5, 12, 5, true], [0, 0, 0, 3, true], [0, 3, 2, 3, true], [2, 3, 2, 5, true],
      [2, 3, 5, 3, false], [7, 3, 12, 3, false], [5, 0, 5, 5, false], [7, 0, 7, 5, false],
    ];
    for (const [x0, y0, x1, y1] of GAPS) open.push([x0, y0, x1, y1]);
    for (const w of WINDOWS) {
      const [x, y, , d] = ROOM_BOX[w.room], at = w.side === 'n' ? y : y + d;
      if (w.side === 'n' || w.side === 's') open.push([w.from, at - H, w.to, at + H]);
      else open.push([x - H, w.from, x + H, w.to]);
    }
    const pieces: [number, number, number, number, boolean][] = [];
    for (const [x0, y0, x1, y1, thick] of runs) {
      const across = y0 === y1, cuts = open
        .filter((o) => (across ? Math.abs((o[1] + o[3]) / 2 - y0) < 0.01 && o[0] >= x0 && o[2] <= x1 : Math.abs((o[0] + o[2]) / 2 - x0) < 0.01 && o[1] >= y0 && o[3] <= y1))
        .map((o) => (across ? [o[0], o[2]] : [o[1], o[3]])).sort((a, b) => a[0] - b[0]);
      let u = across ? x0 : y0;
      const end = across ? x1 : y1;
      let first = true;
      for (const [a, b] of [...cuts, [end + H, end + H]]) {
        const from = first ? u - H : u;
        if (a > from) pieces.push(across ? [from, y0 - H, a, y0 + H, thick] : [x0 - H, from, x0 + H, a, thick]);
        u = b;
        first = false;
      }
    }
    const wall = rect(...pieces.map(([x0, y0, x1, y1]) => [x0, y0, x1 - x0, y1 - y0] as [number, number, number, number]));
    c.lineJoin = 'miter';
    p.flat(wall, CUT, 'cut');
    c.save();
    p.flat(wall, CUT, 'cut');
    c.restore();
    p.flat(wall, CUT, null, PAPER);
    // studs on the metre and halfway, and insulation folded between them outside
    const fold = new Path2D(), stud = new Path2D();
    for (const [x0, y0, x1, y1, outside] of pieces) {
      const across = x1 - x0 > y1 - y0, a = across ? x0 : y0, b = across ? x1 : y1, m = across ? (y0 + y1) / 2 : (x0 + x1) / 2;
      const pt = (u: number, v: number): [number, number] => (across ? [u, m + v] : [m + v, u]);
      const stops = [a + 0.02];
      for (let g = Math.ceil((a + 0.12) * 2) / 2; g < b - 0.12; g += 0.5) stops.push(g);
      stops.push(b - 0.02);
      for (const g of stops.slice(1, -1)) { stud.moveTo(...pt(g - 0.02, -H)); stud.lineTo(...pt(g - 0.02, H)); stud.moveTo(...pt(g + 0.02, -H)); stud.lineTo(...pt(g + 0.02, H)); }
      if (!outside) continue;
      for (let i = 0; i < stops.length - 1; i++) {
        const s = stops[i] + 0.03, e = stops[i + 1] - 0.03, n = Math.max(2, Math.round((e - s) / 0.034));
        for (let j = 0; j <= n; j++) { const q = pt(s + ((e - s) * j) / n, (j % 2 ? 1 : -1) * H * 0.62); if (j) fold.lineTo(...q); else fold.moveTo(...q); }
      }
    }
    p.flat(stud, CUT, 'fine');
    p.flat(fold, CUT, 'fine');
    // glass: two thin lines in the cut
    const glass = new Path2D();
    for (const w of WINDOWS) {
      const [, y, , d] = ROOM_BOX[w.room], at = w.side === 'n' ? y : y + d, mid = (w.from + w.to) / 2;
      glass.rect(w.from, at - H, w.to - w.from, T);
      glass.rect(w.from, at - 0.022, mid + 0.04 - w.from, 0.022);
      glass.rect(mid - 0.04, at, w.to - mid + 0.04, 0.022);
    }
    p.flat(glass, CUT, 'fine');
  }

  private doors(state: HouseState) {
    const p = this.pen;
    for (const d of DOORS) {
      const base = Math.atan2(d.shut[1], d.shut[0]), turn = base + (d.way * state.doors[d.room] * Math.PI) / 2;
      const [hx, hy] = d.hinge, c = Math.cos(turn), s = Math.sin(turn);
      // the quarter circle its foot travels
      const arc = new Path2D();
      arc.arc(hx, hy, LEAF, base, base + (d.way * Math.PI) / 2, d.way < 0);
      const dash = (0.05 * p.k) / (p.k * p.s(0));
      p.ctx.save();
      p.ctx.setLineDash([dash, dash]);
      p.flat(arc, 0, 'fine');
      p.ctx.restore();
      const t = 0.02;
      p.prism([[hx - s * t, hy + c * t], [hx + c * LEAF - s * t, hy + s * LEAF + c * t], [hx + c * LEAF + s * t, hy + s * LEAF - c * t], [hx + s * t, hy - c * t]], 0.01, CUT);
      // a handle, on the side that shows
      const side = (p.ex - hx) * -s + (p.ey - hy) * c > 0 ? 1 : -1, r = LEAF - 0.09;
      p.disc(hx + c * r - s * side * 0.05, hy + s * r + c * side * 0.05, 1, 0.024, 'fine');
    }
  }

  /* ---- What is in the rooms ---- */

  private things(id: RoomId, state: HouseState): Thing[] {
    switch (id) {
      case 'works': return this.works();
      case 'home': return this.home();
      case 'playground': return this.playground();
      case 'resume': return this.resume();
      default: return this.about(state);
    }
  }

  private works(): Thing[] {
    const p = this.pen;
    return [
      // the wall of shelves, cut through like the walls
      { x: 2.6, y: -3, draw: () => this.shelves(0.5, H, 4.2, 0.3, [0.06, 0.5, 0.92, 1.34, 1.74], 6) },
      // plates on the west wall
      {
        x: -6, y: 1.5, draw: () => {
          if (p.ex < H) return;
          for (let i = 0; i < 4; i++) {
            const y = 0.62 + i * 0.58, x = H + 0.03;
            p.face([[x, y, 0.85], [x, y + 0.44, 0.85], [x, y + 0.44, 1.62], [x, y, 1.62]]);
            p.face([[x, y + 0.05, 0.94], [x, y + 0.39, 0.94], [x, y + 0.39, 1.53], [x, y + 0.05, 1.53]], 'fine', '#d5d8e2');
            p.line([[x, y + 0.05, 1.2], [x, y + 0.39, 1.2]], 'fine');
          }
        },
      },
      // someone looking at them
      { x: 1.25, y: 1.45, draw: () => { const a = new Person(p, 1.35, 1.5, Math.PI - 0.12, STANDING, { hair: 'long' }); a.legs(); a.body(); } },
      // the contact sheet, laid out on a table, and someone choosing
      {
        x: 3.15, y: 1.7, draw: () => {
          const b = new Person(p, 3.3, 2.36, -Math.PI / 2, LEANING, { hair: 'bun' });
          b.legs();
          this.table(2.1, 1.25, 2.1, 0.86, 0.74);
          for (let i = 0; i < 6; i++) {
            const x = 2.22 + (i % 3) * 0.66, y = 1.33 + Math.floor(i / 3) * 0.37;
            p.block(x + 0.28, y + 0.15, 0.52, 0.29, i === 4 ? 0.12 : 0, 0.745, 0.75, 'line');
            p.block(x + 0.28, y + 0.15, 0.43, 0.2, i === 4 ? 0.12 : 0, 0.75, 0.75, 'fine', '#d5d8e2');
            if (i % 2) p.line([[x + 0.12, y + 0.12, 0.75], [x + 0.3, y + 0.12, 0.75]], 'fine');
            else p.disc(x + 0.28, y + 0.15, 0.75, 0.05, 'fine', PAPER);
          }
          b.body();
        },
      },
      { x: 4.55, y: 2.6, draw: () => this.plant(4.55, 2.62, 'fern') },
    ];
  }

  private home(): Thing[] {
    const p = this.pen;
    return [
      { x: 6, y: 3.6, draw: () => { p.flat(rect([5.55, 1.45, 0.9, 1.9]), 0.01, 'fine', PAPER); p.flat(rect([5.61, 1.51, 0.78, 1.78]), 0.01, 'fine'); } },
      {
        x: 6, y: 2.4, draw: () => {
          // the notebook, in its navy cloth, on a table of its own
          this.table(5.66, 1.95, 0.68, 0.9, 0.72);
          p.box(5.84, 2.15, 0.32, 0.44, 0.725, 0.765, 'line');
          p.box(5.84, 2.15, 0.33, 0.45, 0.765, 0.785, 'line', INK);
          p.line([[5.872, 2.15, 0.786], [5.872, 2.6, 0.786]], 'line');
          p.ctx.save();
          p.stroke('fine');
          p.ctx.strokeStyle = 'rgba(244, 241, 234, 0.85)';
          p.ctx.beginPath();
          for (const [x0, x1, y] of [[5.91, 6.1, 2.23], [5.91, 6.04, 2.265], [5.875, 5.875, 2.15]] as const) { p.ctx.moveTo(...p.at(x0, y, 0.786)); p.ctx.lineTo(...p.at(x1, x0 === x1 ? 2.6 : y, 0.786)); }
          p.ctx.stroke();
          p.ctx.restore();
          p.can(6.24, 2.02, 0.03, 0.035, 0.725, 0.8, 'fine');
        },
      },
      { x: 6, y: 4.8, draw: () => { p.flat(this.sheet.mat, -0.09, 'fine', PAPER); p.flat(rect([5.71, 4.69, 0.58, 0.24]), -0.09, 'faint'); } },
      // your shoes, left at the step
      { x: 6, y: 4.4, draw: () => { this.shoes(5.96, 4.4); this.shoes(6.34, 4.42); } },
      { x: 6.75, y: 4.75, draw: () => { p.can(6.72, 4.76, 0.1, 0.11, -0.1, 0.42, 'line'); p.disc(6.72, 4.76, 0.42, 0.085, 'fine'); p.soft([[[6.7, 4.78, 0.3], 0.018, [6.66, 4.7, 0.82], 0.014]]); p.soft([[[6.74, 4.75, 0.3], 0.018, [6.77, 4.8, 0.86], 0.014]]); } },
    ];
  }

  private playground(): Thing[] {
    const p = this.pen, s = this.sheet;
    return [
      // eight tiles on the east wall
      {
        x: 20, y: 1.5, draw: () => {
          const x = 12 - H - 0.02;
          if (p.ex > x) return;
          for (let i = 0; i < 8; i++) {
            const y = 0.42 + (i % 4) * 0.57, z = i < 4 ? 1.4 : 0.78;
            p.face([[x, y, z], [x, y + 0.46, z], [x, y + 0.46, z + 0.5], [x, y, z + 0.5]], 'line', i === 5 ? '#d5d8e2' : PAPER);
            if (i === 1) p.line([[x, y + 0.08, z + 0.12], [x, y + 0.18, z + 0.3], [x, y + 0.28, z + 0.2], [x, y + 0.38, z + 0.4]], 'fine');
            if (i === 2 || i === 4) for (const v of [0.14, 0.25, 0.36]) p.line([[x, y + 0.08, z + v], [x, y + (v === 0.25 ? 0.3 : 0.38), z + v]], 'fine');
            if (i === 3 || i === 6) for (const [n, h] of [0.2, 0.34, 0.27, 0.4].entries()) p.line([[x, y + 0.09 + n * 0.09, z + 0.08], [x, y + 0.09 + n * 0.09, z + h]], 'fine');
          }
        },
      },
      // a workbench under the window: a tape machine, a laptop, and someone at it
      {
        x: 9.3, y: 1, draw: () => {
          this.chair(8.75, 1.62, -Math.PI / 2);
          const a = new Person(p, 8.75, 1.6, -Math.PI / 2, SEATED, { hair: 'short' });
          a.legs();
          this.table(8.0, 0.62, 2.5, 0.66, 0.74);
          // laptop
          p.box(8.58, 0.92, 0.34, 0.23, 0.745, 0.76);
          p.flat(rect([8.61, 0.95, 0.28, 0.1], [8.7, 1.07, 0.1, 0.06]), 0.762, 'fine');
          p.face([[8.58, 0.92, 0.76], [8.92, 0.92, 0.76], [8.92, 0.83, 0.97], [8.58, 0.83, 0.97]]);
          // two reels
          p.box(9.5, 0.74, 0.62, 0.42, 0.745, 0.87);
          for (const x of [9.65, 9.96]) {
            p.disc(x, 0.9, 0.885, 0.125);
            p.disc(x, 0.9, 0.885, 0.075, 'fine');
            p.disc(x, 0.9, 0.885, 0.02, 'fine');
          }
          p.line([[9.6, 1.02, 0.885], [9.74, 1.1, 0.885], [9.87, 1.1, 0.885], [10.01, 1.02, 0.885]], 'fine');
          p.can(8.2, 0.85, 0.035, 0.042, 0.745, 0.84, 'fine');
          p.block(8.28, 1.1, 0.21, 0.28, 0.25, 0.745, 0.75, 'fine');
          a.body();
        },
      },
      // someone on the rug, with the radio on
      {
        x: 10.4, y: 2.45, draw: () => {
          p.flat(s.rugPlay, 0.015, 'line', PAPER);
          p.flat(s.rugPlayIn, 0.015, 'fine');
          p.soft([[[11.16, 2.36, 0.07], 0.11, [11.18, 2.56, 0.07], 0.11]], 'fine');
          const b = new Person(p, 10.42, 2.45, 0.02, LYING, { phones: true });
          b.legs();
          b.body();
        },
      },
      {
        x: 11.55, y: 2.3, draw: () => {
          p.box(11.5, 2.28, 0.17, 0.42, 0, 0.25);
          p.disc(11.585, 2.58, 0.25, 0.018, 'fine');
          p.disc(11.585, 2.4, 0.25, 0.028, 'fine');
          p.line([[11.63, 2.66, 0.25], [11.72, 2.34, 0.95]]);
          if (p.ex < 11.5) { p.face([[11.5, 2.32, 0.05], [11.5, 2.48, 0.05], [11.5, 2.48, 0.2], [11.5, 2.32, 0.2]], 'fine'); }
        },
      },
      { x: 10.95, y: 0.6, draw: () => this.plant(11.35, 0.5, 'blade') },
    ];
  }

  private resume(): Thing[] {
    const p = this.pen;
    return [
      {
        x: 3.3, y: 4.5, draw: () => {
          this.chair(3.2, 3.98, Math.PI / 2);
          this.table(2.35, 4.2, 1.75, 0.6, 0.74);
          // one sheet of paper
          p.box(3.09, 4.3, 0.23, 0.32, 0.745, 0.747);
          const lines = new Path2D();
          lines.rect(3.12, 4.33, 0.1, 0.012);
          for (let i = 0; i < 9; i++) { lines.moveTo(3.12, 4.38 + i * 0.024); lines.lineTo(3.12 + (i % 4 === 3 ? 0.09 : 0.165), 4.38 + i * 0.024); }
          p.flat(lines, 0.747, 'fine');
          p.soft([[[3.4, 4.34, 0.75], 0.007, [3.44, 4.5, 0.75], 0.007]], 'fine');
          // a lamp leaning over it
          p.can(2.6, 4.62, 0.07, 0.07, 0.745, 0.765, 'fine');
          p.line([[2.6, 4.62, 0.76], [2.66, 4.66, 1.15], [2.9, 4.5, 1.25]]);
          p.can(2.92, 4.48, 0.1, 0.045, 1.14, 1.28);
          p.can(3.86, 4.5, 0.035, 0.042, 0.745, 0.84, 'fine');
        },
      },
    ];
  }

  private about(state: HouseState): Thing[] {
    const p = this.pen, s = this.sheet;
    return [
      // the model of HELLO, on trestles
      {
        x: 10.4, y: 3.4, draw: () => {
          for (const x of [10.0, 11.2]) { p.line([[x, 3.2, 0], [x, 3.4, 0.72], [x, 3.62, 0]], 'fine'); p.line([[x + 0.1, 3.2, 0], [x + 0.06, 3.4, 0.72], [x + 0.1, 3.62, 0]], 'fine'); }
          p.box(9.85, 3.12, 1.66, 0.56, 0.72, 0.745);
          p.box(9.95, 3.17, 1.46, 0.46, 0.745, 0.765, 'fine');
          for (const [x, y, w, d] of [...s.hello].sort((a, b) => Math.abs(b[0] - p.ex) - Math.abs(a[0] - p.ex))) p.box(x, y, w, d, 0.765, 0.88, 'fine', PAPER, INK);
        },
      },
      // Yogurt
      {
        x: 9.84, y: 4.04, draw: () => {
          p.flat(s.rugAbout, 0.01, 'line', PAPER);
          p.flat(s.rugAboutIn, 0.01, 'fine');
          const cat = state.cat;
          if (!cat) return;
          const [x, y] = p.at(9.86, 4.02, 0.15), w = 0.86 * p.k * p.s(0.15), h = (w * cat.naturalHeight) / cat.naturalWidth;
          p.ctx.save();
          p.ctx.globalCompositeOperation = 'multiply';
          p.ctx.drawImage(cat, x - w / 2, y - h / 2, w, h);
          p.ctx.restore();
        },
      },
      // me, on the bench in the window
      {
        x: 10.5, y: 4.6, draw: () => {
          p.box(8.55, 4.52, 3.2, 0.4, 0.4, 0.44);
          for (const x of [8.65, 10.1, 11.6]) p.box(x, 4.56, 0.05, 0.3, 0, 0.4, 'fine');
          p.box(8.55, 4.52, 3.2, 0.4, 0.4, 0.44);
          p.soft([[[8.85, 4.66, 0.5], 0.1, [9.12, 4.68, 0.5], 0.1], [[8.85, 4.8, 0.52], 0.1, [9.12, 4.8, 0.52], 0.1]], 'line');
          for (const [x, y, t] of [[11.48, 4.7, 0.2], [11.5, 4.69, -0.1]] as const) p.block(x, y, 0.3, 0.22, t, 0.44, t > 0 ? 0.47 : 0.5);
          const me = new Person(p, 10.85, 4.66, -Math.PI / 2, { ...SEATED, hands: [[0.36, -0.1, 0.72], [0.36, 0.1, 0.72]], head: [0.1, 0, 1.24] }, { ink: true });
          me.legs();
          // a sketchbook on the knees
          p.block(10.85, 4.3, 0.36, 0.25, 0.06, 0.6, 0.62);
          p.line([[10.85, 4.18, 0.62], [10.86, 4.42, 0.62]], 'fine');
          me.body();
        },
      },
    ];
  }

  /* ---- Furniture ---- */

  private table(x: number, y: number, w: number, d: number, h: number) {
    const p = this.pen, l = 0.05;
    for (const [a, b] of [[x + 0.04, y + 0.04], [x + w - l - 0.04, y + 0.04], [x + 0.04, y + d - l - 0.04], [x + w - l - 0.04, y + d - l - 0.04]]) p.box(a, b, l, l, 0, h, 'fine');
    p.box(x, y, w, d, h - 0.035, h);
  }

  private chair(x: number, y: number, turn: number) {
    const p = this.pen, c = Math.cos(turn), n = Math.sin(turn);
    const at = (f: number, r: number): P2 => [x + f * c - r * n, y + f * n + r * c];
    for (const [f, r] of [[0.2, 0.2], [0.2, -0.2], [-0.2, 0.18], [-0.2, -0.18]]) { const a = at(f * 1.1, r * 1.1), b = at(f, r); p.soft([[[...a, 0], 0.015, [...b, 0.44], 0.017]], 'fine'); }
    p.soft([[[...at(0.14, -0.15), 0.45], 0.08, [...at(0.14, 0.15), 0.45], 0.08], [[...at(-0.13, -0.13), 0.45], 0.08, [...at(-0.13, 0.13), 0.45], 0.08], [[...at(0.14, 0), 0.45], 0.15, [...at(-0.12, 0), 0.45], 0.15], [[...at(0.14, -0.15), 0.45], 0.08, [...at(-0.13, -0.13), 0.45], 0.08], [[...at(0.14, 0.15), 0.45], 0.08, [...at(-0.13, 0.13), 0.45], 0.08]]);
    // a bent rail, and the spindles up to it
    const rail = Array.from({ length: 9 }, (_, i) => { const a = Math.PI / 2 + (Math.PI * i) / 8; return at(Math.cos(a) * 0.27 + 0.02, Math.sin(a) * 0.27); });
    for (const i of [2, 3, 4, 5, 6]) p.line([[...at((rail[i][0] - x) * c * 0.8 + (rail[i][1] - y) * n * 0.8, (-(rail[i][0] - x) * n + (rail[i][1] - y) * c) * 0.8), 0.46], [...rail[i], 0.74]], 'fine');
    p.soft(rail.slice(1).map((q, i) => [[...rail[i], 0.75], 0.02, [...q, 0.75], 0.02] as const));
  }

  private shoes(x: number, y: number) {
    const p = this.pen;
    for (const d of [-0.055, 0.055]) {
      p.soft([[[x + d, y + 0.1, -0.03], 0.034, [x + d * 1.12, y - 0.1, -0.05], 0.042]]);
      p.soft([[[x + d, y + 0.1, -0.02], 0.02, [x + d, y + 0.01, -0.02], 0.024]], 'fine');
    }
  }

  private plant(x: number, y: number, kind: 'blade' | 'fern') {
    const p = this.pen;
    p.can(x, y, 0.1, 0.135, 0, 0.3);
    p.disc(x, y, 0.28, 0.115, 'fine');
    for (const [z, r] of [[0.5, 1.15], [0.72, 0.9], [0.9, 0.6]] as const) {
      const q = new Path2D();
      q.addPath(this.sheet[kind], new DOMMatrix([r * Math.cos(z * 9), r * Math.sin(z * 9), -r * Math.sin(z * 9), r * Math.cos(z * 9), x, y]));
      p.flat(q, z, z > 0.6 ? 'line' : 'fine', PAPER);
    }
  }

  /** Open shelves against the north wall, cut through at the top. */
  private shelves(x: number, y: number, w: number, d: number, levels: readonly number[], bays: number) {
    const p = this.pen, bay = w / bays;
    levels.forEach((z, j) => {
      p.box(x, y, w, d, z - 0.025, z);
      for (let b = 0; b < bays; b++) {
        const left = x + b * bay;
        // books, leaning on nothing: their thickness goes round in fives
        if ((b * 2 + j) % 3 === 2) { p.box(left + 0.14, y + 0.06, 0.3, 0.2, z, z + 0.09, 'fine'); continue; }
        let u = left + 0.05;
        for (let i = 0; u < left + bay - 0.14 - ((b + j) % 3) * 0.12; i++) {
          const thick = [0.034, 0.05, 0.028, 0.042, 0.058][(i * 3 + b + j) % 5], tall = [0.25, 0.28, 0.22, 0.3][(i + b * 2 + j) % 4];
          p.box(u, y + 0.04, thick, 0.2, z, Math.min(z + tall, CUT), 'fine', (i + b + j) % 9 === 4 ? '#8d97b8' : PAPER);
          u += thick;
        }
      }
      const top = levels[j + 1] ? levels[j + 1] - 0.025 : CUT;
      for (let b = 0; b <= bays; b++) p.box(x + b * bay - 0.012, y, 0.024, d, z, top, b % bays ? 'fine' : 'line');
    });
    p.face([[x - 0.012, y, CUT], [x + w + 0.012, y, CUT], [x + w + 0.012, y + 0.02, CUT], [x - 0.012, y + 0.02, CUT]]);
  }
}
