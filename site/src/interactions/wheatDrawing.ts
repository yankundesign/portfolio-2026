/**
 * What is on the Field Notebook's cover: a field of wheat on a hill, a train
 * going by in the dip behind it, a house, and a butterfly. After Raoul Dufy's
 * Champ de blé et train à vapeur (1932).
 *
 * The construction rules:
 * - An ear has as many grains as can be seen from there: a dozen in front, then
 *   one, then a dot.
 * - There are no rows. A plant stands where there is room for it, which is more
 *   the nearer it is, and its ear grows to where no other ear is.
 * - One breeze: everything leans by the same slow noise.
 * - What is in front covers what is behind. The marks are laid in that order.
 *
 * The drawing is a list of marks (wheatField.ts moves them and wheatFieldShaders.ts
 * paints them). The marks are seeded in the order they are made, so moving one
 * line of this file changes the hand of every mark after it.
 */

/** The board, in its own units: 100 wide at its 0.7395 aspect. */
export const BW = 100, BH = 135.2;
/** The title's left edge and the years' right edge. The drawing keeps to them too, and stands as far from the bottom edge as from the right one. */
export const LEFT = 15.1, RIGHT = 92.2, FOOT = BH - (BW - RIGHT);

/** What made a mark: a dry brush, a dab, a pen, an ear drawn grain by grain on its stem; or no paint, which lifts what is under it. */
export const BRUSH = 0, DAB = 1, PEN = 2, GRAINS = 3, LIFT = 4;
/** An ear bends near its top, not evenly: how far up it has turned, at a height along it. */
export const NECK = 2.6;

export interface Mark {
  kind: number;
  /** Where it starts, its length, half its width. */
  x: number; y: number; tall: number; half: number;
  /** Its angle where it starts (0 is up, to the right is positive), and how much it has turned by its end. */
  rest: number; bow: number;
  /** How full its ink is: 0 is thinned, 1 is paper. */
  tone: number;
  /** Held by its foot, or not at all. */
  hold: 'foot' | 'loose';
  /** How much it gives to the hand and the air (0 stands still), its own pace (rad/s), how near it is. */
  give: number; pace: number; near: number;
  /** When it is drawn, 0 to 1. Under 0 it is there from the start. */
  when: number;
  /** Its place in the noise. */
  seed: number;
  /** GRAINS: how much of it is the ear. */
  ear: number;
}

/** The hand on the board: where it is, a little behind the cursor, how fast it goes, how much it is there. */
export interface Hand { x: number; y: number; vx: number; vy: number; is: number }

export interface Now {
  dt: number;
  hand: Hand;
  /** The book is shut and in front: somebody can see it. */
  active: boolean;
  /** Put a mark somewhere else: where it starts, its angle, its bend, its length, how much of it shows. */
  set: (i: number, m: { x?: number; y?: number; rest?: number; bow?: number; tall?: number; shown?: number }) => void;
  /** Where a mark is now, some way up it, and which way it goes there. */
  tip: (i: number, up: number) => [x: number, y: number, angle: number];
}

export interface Drawing {
  marks: Mark[];
  /** Moves what moves by itself. True while it is not done. */
  move: (now: Now) => boolean;
  /** Everything where it comes to rest. */
  settle: () => void;
}

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hash = (i: number) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
export const noise = (x: number) => { const i = Math.floor(x), f = x - i; return lerp(hash(i), hash(i + 1), f * f * (3 - 2 * f)); };
const noise2 = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), n = i + j * 57;
  return lerp(lerp(hash(n), hash(n + 1), u), lerp(hash(n + 57), hash(n + 58), u), w);
};

type V2 = [number, number];
type Extra = Partial<Omit<Mark, 'x' | 'y'>>;

/** The sheet it is drawn on: every call lays a mark. */
class Sheet {
  marks: Mark[] = [];
  private n = 0;
  r(): number { return hash(++this.n * 3.7 + 0.31); }
  /** Around nought: −k to k. */
  j(k: number): number { return (this.r() * 2 - 1) * k; }

  add(x: number, y: number, tall: number, half: number, rest: number, e: Extra = {}): void {
    const near = e.near ?? 0.5;
    this.marks.push({ kind: BRUSH, x, y, tall, half, rest, bow: 0, tone: 0, hold: 'foot', give: 1, pace: lerp(8.4, 4.7, clamp(near)) * (0.86 + 0.28 * this.r()), near, when: 0, seed: this.r() * 60, ear: 0, ...e });
  }
  /** A pen stroke from one place to another. `bend` turns it as it goes. */
  to(a: V2, b: V2, half: number, e: Extra & { bend?: number } = {}): void {
    const dx = b[0] - a[0], dy = b[1] - a[1], { bend = 0, ...o } = e;
    this.add(a[0], a[1], Math.hypot(dx, dy) * (1 + (bend * bend) / 24), half, Math.atan2(dx, -dy) - bend / 2, { kind: PEN, give: 0, bow: bend, ...o });
  }
  dab(x: number, y: number, r: number, e: Extra & { long?: number; lie?: number } = {}): void {
    const { long = 1, lie = 0, ...o } = e, h = r * long;
    this.add(x - Math.sin(lie) * h, y + Math.cos(lie) * h, h * 2, r, lie, { kind: DAB, hold: 'loose', ...o });
  }
}

// ─── the land ───

/** The size of what is in front, at the drawing's own scale. */
const NEAR = 1.12;
/** The hill: highest a third of the way across, then it falls away to the right. */
const hill = (x: number) => 53.8 - 8.4 * Math.exp(-(((x - 34) / (x < 34 ? 33 : 14.5)) ** 2)) + 0.5 * (noise(x * 0.13 + 4) - 0.5);
/** How big a thing is that stands there. */
const sizeAt = (x: number, y: number) => NEAR * (0.05 + 0.95 * clamp((y - hill(x)) / (FOOT - hill(x))));
/** How far the hand reaches at a height on the board: more of what is near, less of what is far. */
export const reachAt = (y: number): V2 => { const n = clamp((y - 46) / 81, 0.2, NEAR); return [4.5 + 9 * n, 4 + 7.5 * n]; };

/** Where the house stands. The line goes out of sight behind it. */
const HOUSE = { x: 83.2, y: 55 };

// ─── the train ───

/** The rails, where it goes out of sight, where its front comes to rest. */
const RAIL = 53.2, OUT = 84.6, HOME = 80.6;
/** Its length, where it starts from behind the hill, and the whole way round. */
const TRAIN = 25.4, START = LEFT + 4, LOOP = OUT + TRAIN + 2 - START;
/** Its front may come to rest between these: all of it is in the open there. */
const OPEN = [77, 83.4];
/** The curls of steam, how far apart they are made, how far behind the front. */
const PUFFS = 26, PUFF_STEP = 1.05, VENT = 1.1;
/** How fast it goes with a hand on the cover, and on its way back to rest (units a second); how it takes up and brakes (s). */
const RUN = 6.5, RETURN = 11, TAKE_UP = 0.7, BRAKE = 0.42;

/**
 * It runs while the hand is on the cover: past the house, out of sight, and round
 * again from behind the hill. Left alone, it goes on until all of it is in the
 * open, and stops. Its steam stays where it was made; the train goes on from under it.
 */
function train(p: Sheet): Pick<Drawing, 'move' | 'settle'> {
  // Its parts are given from its front back: how far behind the front each one starts.
  const parts: { i: number; at: number; long: number; level: boolean }[] = [];
  const level = (from: number, to: number, up: number, half: number) => {
    parts.push({ i: p.marks.length, at: from, long: from - to, level: true });
    p.to([HOME - from, RAIL - up], [HOME - to, RAIL - up], half, { tone: 0.5, near: 0.1, when: -1 });
  };
  const upright = (at: number, up: number, tall: number, half: number, kind = PEN) => {
    parts.push({ i: p.marks.length, at, long: 0, level: false });
    p.add(HOME - at, RAIL - up, tall, half, 0, { kind, tone: 0.5, near: 0.1, when: -1, give: 0 });
  };
  const wheel = (at: number, r: number) => upright(at, 0, r * 2, r, DAB);

  // the rails
  for (let i = 0, x = 44, long = (OUT + 2 - 44) / 5; i < 5; i++, x += long) p.to([x, RAIL + 0.1], [x + (i < 4 ? long * 1.05 + 0.07 : long), RAIL + 0.1], 0.07, { when: 0.1 });
  // the engine: boiler, frame, cab and its roof, funnel, dome
  level(4.5, 0.3, 1.5, 0.62); level(5.3, 0.1, 0.8, 0.14);
  upright(4.9, 0.7, 2.3, 0.62); level(5.8, 3.9, 3.05, 0.15);
  upright(1.1, 1.9, 1.45, 0.24); upright(1.1, 3.05, 0.34, 0.42); upright(2.7, 2, 0.62, 0.3, DAB);
  for (const at of [4.7, 3.5, 2.3]) wheel(at, 0.5);
  wheel(0.9, 0.32);
  // the tender
  level(8.1, 6.1, 1.35, 0.66); wheel(7.6, 0.34); wheel(6.6, 0.34);
  // four carriages: the windows are lifted out of the paint
  for (let c = 0; c < 4; c++) {
    const b = 8.6 + c * 4.15;
    level(b + 3.65, b, 1.5, 0.86); level(b + 3.8, b - 0.15, 2.5, 0.12);
    for (let w = 0; w < 4; w++) upright(b + 0.55 + w * 0.85, 1.5, 0.62, 0.2, LIFT);
    wheel(b + 0.8, 0.28); wheel(b + 2.85, 0.28);
  }
  const steam = p.marks.length;
  for (let k = 0; k < PUFFS; k++) p.add(HOME, RAIL, 3, 0.085, 0, { kind: PEN, near: 0.1, when: -1, give: 0, tone: 0.12 });
  // the hill stands in front of it
  for (let x = LEFT + 0.3; x < 66; x += 0.7) p.add(x, 67, 67 - hill(x) - 0.2, 0.5, 0, { kind: LIFT, when: -1, give: 0 });

  /** Where its front is when it has gone this far. */
  const front = (gone: number) => START + (((gone % LOOP) + LOOP) % LOOP);
  // the first time, it pulls in as the field is drawn
  let gone = HOME - START - 24, speed = 9, arrived = false, braking = true;

  const drive = (dt: number, here: boolean, active: boolean) => {
    if (!arrived) {
      const left = HOME - START - gone;
      speed = Math.min(9, 0.4 + left * 1.05);
      if (left < 0.05) { arrived = true; speed = 0; }
      return;
    }
    // where it would stop if it braked now; once it brakes, it stops
    const stop = front(gone) + speed * BRAKE;
    braking = !here && (braking || (stop > OPEN[0] && stop < OPEN[1]));
    // with the book open nobody sees it: it waits where it is
    const goal = !active ? 0 : here ? RUN : braking ? 0 : RETURN;
    speed += (goal - speed) * (1 - Math.exp(-dt / (goal ? TAKE_UP : BRAKE)));
    if (!goal && speed < 0.05) speed = 0;
  };

  return {
    settle: () => { gone = HOME - START; speed = 0; arrived = braking = true; },
    move: ({ dt, hand, active, set }) => {
      if (dt) drive(dt, hand.is > 0.05, active);
      gone += speed * dt;
      const f = front(gone);
      for (const { i, at, long, level: flat } of parts) {
        const x = f - at;
        if (!flat) { set(i, { x, shown: x > LEFT + 0.5 && x < OUT ? 1 : 0 }); continue; }
        const a = Math.max(x, LEFT + 0.5), b = Math.min(x + long, OUT);
        set(i, { x: a, shown: clamp((b - a) / long) });
      }
      const last = Math.floor(gone / PUFF_STEP);
      for (let k = 0; k < PUFFS; k++) {
        // the nth curl it has ever made: how old it is (0 to 1, by distance), and where it was made
        const n = last - ((((last - k) % PUFFS) + PUFFS) % PUFFS), old = (gone - n * PUFF_STEP) / (PUFFS * PUFF_STEP), from = front(n * PUFF_STEP) - VENT, h = hash(n * 1.7 + 5), g = hash(n * 2.9 + 1);
        // most are the top of a curl; one in four is a long flat stroke, where the wind has pulled it out
        const flat = g > 0.74, r = lerp(0.42, 1.75, old ** 0.8) * (0.6 + 0.8 * h), bow = flat ? 0.5 * (h - 0.3) : 3.3 + 1.9 * hash(n * 4.3), tall = flat ? 1.4 + 5.5 * old : bow * r;
        const rest = Math.PI / 2 - bow / 2 + 0.34 * (hash(n * 6.1) - 0.5), x = from - 2.6 * old + (h - 0.5) * 1.2 * old, y = RAIL - 3.9 - r * 0.5 - 4.6 * old ** 0.8 + (flat ? 1.2 - 2.4 * h : 1.5 * (g - 0.37)) * old;
        // `x, y` is its middle; the pen starts to the left of there
        set(steam + k, {
          x: flat ? x - tall / 2 : x - Math.cos(rest) * r, y: flat ? y : y - Math.sin(rest) * r, rest, bow, tall,
          shown: from > LEFT + 3 && from < OUT - 0.6 && x - r > LEFT ? clamp(old * 14) * clamp((1 - old) * 2.2) : 0,
        });
      }
      return speed > 0;
    },
  };
}

/** A house and three poplars. The first strokes only clear the ground behind it. */
function house(p: Sheet): void {
  const { x: hx, y: hb } = HOUSE, e: Extra = { when: 0.14, near: 0.16, give: 0 };
  for (let x = hx; x < hx + 5.4; x += 0.7) p.add(x + 0.2, hb, 4.6, 0.5, 0, { kind: LIFT, when: -1, give: 0 });
  p.to([hx, hb], [hx, hb - 2.7], 0.11, e); p.to([hx, hb - 2.7], [hx + 5.6, hb - 2.7], 0.11, e); p.to([hx + 5.6, hb - 2.7], [hx + 5.6, hb], 0.11, e);
  for (let k = 0; k < 11; k++) { const x = hx - 0.35 + k * 0.63; p.to([x, hb - 2.7], [lerp(x, hx + 2.8, 0.2), hb - 4.9 + p.j(0.08)], 0.27, { ...e, tone: 0.26 }); }
  p.add(hx + 4.2, hb - 4.7, 1.3, 0.3, 0, { ...e, kind: PEN, tone: 0.26 }); // its chimney, its door, its window
  p.add(hx + 1.5, hb, 1.5, 0.36, 0, { ...e, kind: PEN, tone: 0.3 }); p.add(hx + 3.9, hb - 1.1, 0.7, 0.3, 0, { ...e, kind: PEN, tone: 0.3 });
  for (const [x, tall, half] of [[89.9, 6.4, 0.6], [91.3, 5, 0.55], [81.5, 4.6, 0.5]]) p.add(x, hb + 0.2, tall, half, p.j(0.04), { ...e, give: 0.6, tone: 0.2 });
}

// ─── the wheat ───

/** Places spread evenly, but by hand: none nearer another than the gap there. */
function scatter(seed: number, [x0, y0, x1, y1]: [number, number, number, number], gap: (x: number, y: number) => number, tries: number): V2[] {
  const CELL = 3, W = Math.ceil((x1 - x0) / CELL) + 3, out: [number, number, number][] = [], grid = new Map<number, number[]>();
  for (let i = 0; i < tries; i++) {
    const x = lerp(x0, x1, hash(seed + i * 2.13)), y = lerp(y0, y1, hash(seed + 5000 + i * 3.71)), g = gap(x, y);
    if (g <= 0) continue;
    const cx = Math.floor((x - x0) / CELL) + 1, cy = Math.floor((y - y0) / CELL) + 1, n = Math.ceil(g / CELL);
    const taken = () => {
      for (let v = cy - n; v <= cy + n; v++) for (let u = cx - n; u <= cx + n; u++) for (const k of grid.get(v * W + u) ?? []) {
        const o = out[k];
        if (Math.hypot(o[0] - x, o[1] - y) < Math.max(g, o[2]) * 0.98) return true;
      }
      return false;
    };
    if (taken()) continue;
    const key = cy * W + cx, cell = grid.get(key);
    if (cell) cell.push(out.length); else grid.set(key, [out.length]);
    out.push([x, y, g]);
  }
  return out.map(([x, y]) => [x, y]);
}

/** How far a mark goes to the left and to the right of its foot. */
function sides(rest: number, bow: number, tall: number, neck = 1): V2 {
  let x = 0, lo = 0, hi = 0;
  for (let i = 0; i < 12; i++) { x += (Math.sin(rest + bow * ((i + 0.5) / 12) ** neck) * tall) / 12; lo = Math.min(lo, x); hi = Math.max(hi, x); }
  return [lo, hi];
}

function field(p: Sheet): void {
  const breeze = (x: number, y: number) => 0.46 * (noise(x * 0.034 + y * 0.045 + 3) - 0.32);
  /** Inside the margins, foot and tip, and a little off them, each its own way: the sides are not ruled. */
  const within = (x: number, half: number, [lo, hi]: V2) => clamp(x, LEFT + half - lo + 2.4 * p.r() ** 3, RIGHT - half - hi - 2.4 * p.r() ** 3);
  const places = scatter(71, [LEFT + 0.4, 44, RIGHT - 0.4, FOOT], (x, y) => {
    if (y < hill(x) + 0.4 || (x > HOUSE.x - 1.2 && y < HOUSE.y + 0.7)) return 0;
    const s = sizeAt(x, y);
    return s < 0.2 ? lerp(1.02, 1.8, s / 0.2) : s < 0.42 ? lerp(1.8, 2.8, (s - 0.2) / 0.22) : lerp(2.8, 6.3, (s - 0.42) / 0.7);
  }, 60000).sort((a, b) => a[1] - b[1]);
  /** The middle of every ear so far. */
  const ears: V2[] = [];

  for (const [x, y] of places) {
    const s = sizeAt(x, y), e: Extra = { near: s, when: 0.04 + 0.92 * (s / NEAR) };
    if (s < 0.2) { // a dot; on the crest, where it stands against the sky, a tick
      const way = noise2(x * 0.055 + 3, y * 0.05 + 8) - 0.42;
      if (y < hill(x) + 1.7 && x < 58) { const tall = 1.1 + 0.5 * p.r(), a = 0.5 * way + p.j(0.22); p.add(within(x, 0.2, sides(a, 0, tall)), y + 0.2, tall, 0.21, a, { ...e, kind: DAB }); }
      else p.dab(clamp(x, LEFT + 0.3, RIGHT - 0.3), y, 0.17 + 0.09 * p.r() + 0.3 * s, { ...e, long: 1.15 + 0.5 * p.r(), lie: way + p.j(0.8) });
      continue;
    }
    const lean = breeze(x, y);
    if (s < 0.42) { // one grain; now and then it hangs
      const g = (s - 0.2) / 0.22, over = lean > -0.03 ? 1 : -1, tall = lerp(1.6, 3, g) * (0.85 + 0.3 * p.r()), half = lerp(0.24, 0.38, g), hangs = p.r() < 0.12;
      const rest = hangs ? over * (0.15 + 0.3 * p.r()) : lean + p.j(0.12), bow = hangs ? over * (0.9 + 0.6 * p.r()) : 0.8 * lean + p.j(0.2), X = within(x, half, sides(rest, bow, tall));
      p.add(X, y - tall * 0.4, tall, half, rest, { ...e, kind: DAB, bow });
      if (g > 0.2 && p.r() < 0.75) p.to([X + p.j(0.3), y + tall * 0.8], [X, y - tall * 0.4], 0.075, { ...e, bend: p.j(0.2) });
      continue;
    }
    // an ear on its stem, grain by grain
    const n = clamp((s - 0.42) / 0.66), ear = lerp(3.1, 7.6, n) * (0.88 + 0.24 * p.r()), half = lerp(0.52, 1, n) * (0.94 + 0.12 * p.r());
    const over = lean + p.j(0.1) > 0 ? 1 : -1, nod = p.r(), rest = lean + p.j(0.07), bow = nod < 0.12 ? over * (1.1 + 0.5 * p.r()) : nod < 0.34 ? over * (0.45 + 0.4 * p.r()) : 0.8 * rest + p.j(0.18);
    const foot = lerp(y, FOOT - 3.4 * p.r() * p.r(), clamp((n - 0.5) / 0.35)); // near the front every stem goes to the ground
    // it grows to where there is most room for its ear
    let tall = 0, X = x, spot: V2 = [x, foot], best = -1;
    for (let k = 0; k < 9 && best <= 1.05; k++) {
      const t = lerp(5, 17.5, n) * lerp(0.66, 1.2, p.r()) + foot - y, x0 = within(x - Math.sin(rest) * t * 0.5, half, sides(rest, bow, t, NECK)), up = 1 - ear / t / 2, at: V2 = [x0, foot];
      for (let i = 0; i < 12; i++) { const m = ((i + 0.5) / 12) * up, a = rest + bow * m ** NECK; at[0] += (Math.sin(a) * t * up) / 12; at[1] -= (Math.cos(a) * t * up) / 12; }
      let room = 60;
      for (const [u, v] of ears) room = Math.min(room, Math.hypot((at[0] - u) * 1.5, at[1] - v));
      if (room / ear > best) { best = room / ear; tall = t; X = x0; spot = at; }
    }
    if (n > 0.3 && best < 0.74) continue; // there is none
    ears.push(spot);
    p.add(X, foot, tall, half, rest, { ...e, kind: GRAINS, bow, ear: clamp(ear / tall, 0.16, 0.62), pace: lerp(6.6, 4.2, s) * (0.86 + 0.28 * p.r()), tone: n * (0.1 + 0.3 * p.r()) });
    // a stem that has lost its ear
    if (n > 0.55 && p.r() < 0.16) { const t = tall * (0.5 + 0.3 * p.r()), a = lean + p.j(0.06); p.add(within(x + p.j(2.4), 0.2, sides(a, 0, t)), FOOT - 2.6 * p.r(), t, 0.1, a, { ...e, kind: PEN, bow: p.j(0.12) }); }
  }
}

// ─── the butterfly ───

/** Two wings a side, the upper and the lower. */
const WINGS = [[-1, 0], [1, 0], [-1, 1], [1, 1]] as const;

/** It sits on an ear on the left, away from the train. When the hand comes near, it goes to another. */
function butterfly(p: Sheet): Pick<Drawing, 'move' | 'settle'> {
  const ears = p.marks.map((m, i) => ({ m, i })).filter(({ m }) => m.kind === GRAINS && m.near > 0.78 && Math.abs(m.bow) < 0.8 && m.x > LEFT + 8 && m.x < RIGHT - 9);
  const first = p.marks.length, e: Extra = { when: 1, tone: 0.95, give: 0, near: 1, hold: 'foot' };
  for (const [, low] of WINGS) p.dab(50, 100, low ? 0.56 : 0.76, { ...e, long: low ? 1.95 : 2.3 });
  p.add(50, 100, 2.3, 0.15, 0, { ...e, kind: PEN });

  const far = ({ m }: { m: Mark }) => Math.abs(m.x - 36) + Math.abs(m.y - 118);
  /** Where it sits or is going, where it left, how far along it is (1 is there), its wing beat, how open its wings are. */
  let sits = ears.reduce((a, q) => (far(q) < far(a) ? q : a)), from: V2 = [0, 0], air = 1, beat = 0, open = 0.8;
  return {
    settle: () => { air = 1; open = 0.8; },
    move: ({ dt, hand, set, tip }) => {
      let [x, y, a] = tip(sits.i, 0.9), wide: number;
      if (air >= 1 && hand.is > 0.3 && Math.hypot(x - hand.x, y - hand.y) < 15) { // off, to the ear that is best out of the way
        const [ox, oy] = [x, y];
        const next = ears.filter((q) => q !== sits).map((q) => { const [u, v] = tip(q.i, 0.9); return { q, good: Math.min(34, Math.hypot(u - hand.x, v - hand.y)) - 0.25 * Math.hypot(u - ox, v - oy) }; }).sort((q, w) => w.good - q.good)[0];
        if (next) { from = [ox, oy]; sits = next.q; air = 0; [x, y, a] = tip(sits.i, 0.9); }
      }
      if (air < 1) {
        const way = Math.hypot(x - from[0], y - from[1]), dx = x - from[0];
        air = Math.min(1, air + dt / clamp(way / 26, 0.9, 1.9)); beat += dt * 46;
        const t = air * air * (3 - 2 * air), up = Math.sin(Math.PI * t);
        x = lerp(from[0], x, t) + Math.sin(beat * 0.21) * 1.5 * up; y = lerp(from[1], y, t) - up * (6 + way * 0.16) + Math.sin(beat * 0.33) * 0.9 * up;
        a = 0.5 * Math.tanh(dx / 12); wide = 0.55 + 0.45 * Math.sin(beat);
      } else { // its wings breathe while somebody is there
        beat += dt * 2.2;
        open += ((hand.is ? 0.66 + 0.24 * Math.sin(beat) : 0.8) - open) * (1 - Math.exp(-dt / 0.3));
        a = a * 0.4 + 0.22; wide = open;
      }
      WINGS.forEach(([side, low], i) => set(first + i, { x: x + side * 0.12, y: y - (low ? -0.1 : 0.2), rest: a + side * (low ? 2.15 : 0.98), bow: 0, shown: 0.3 + 0.7 * wide }));
      set(first + 4, { x: x - Math.sin(a) * 1.15, y: y + Math.cos(a) * 1.15, rest: a, bow: 0 });
      return air < 1 || Math.abs(open - 0.8) > 0.01;
    },
  };
}

/** The whole cover, from the back to the front. */
export function drawWheat(): Drawing {
  const p = new Sheet(), engine = train(p);
  house(p); field(p);
  const wings = butterfly(p);
  return {
    marks: p.marks,
    move: (now) => { const flying = wings.move(now), running = engine.move(now); return flying || running; },
    settle: () => { engine.settle(); wings.settle(); },
  };
}
