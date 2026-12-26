/**
 * Round four: five covers, each learned from one landscape on ../landscape-references/ (02, 04, 09, 31, 40).
 * The rule of each drawing is given above it. All of them keep to the type's own margins, and nothing is cut off.
 */
import { BRUSH, clamp, COAT, DAB, EAR, FOOT, GRAINS, hash, type Land, LEFT, lerp, LIFT, LOADED, type Mark, noise, noise2, PEN, RIGHT, SHADE } from './land';

type V2 = [number, number];
type Extra = Partial<Omit<Mark, 'x' | 'y'>>;
const angle = (dx: number, dy: number) => Math.atan2(dx, -dy);
const mix = (a: V2, b: V2, t: number): V2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** A sheet to draw on: every call adds marks. */
class Pad {
  marks: Mark[] = [];
  private n = 0;
  r(): number { return hash(++this.n * 3.7 + 0.31); }
  /** Around nought: −k to k. */
  j(k: number): number { return (this.r() * 2 - 1) * k; }

  add(x: number, y: number, tall: number, half: number, rest: number, e: Extra = {}): Mark {
    const near = e.near ?? 0.5;
    const m: Mark = { kind: BRUSH, x, y, tall, half, rest, bow: 0, tone: 0, hold: 'foot', give: 1, pace: lerp(8.4, 4.7, clamp(near)) * (0.86 + 0.28 * this.r()), near, when: 0, seed: this.r() * 60, load: 0, ...e };
    this.marks.push(m);
    return m;
  }
  /** A stroke from one place to another. `bend` turns it as it goes. */
  to(a: V2, b: V2, half: number, e: Extra & { bend?: number } = {}): Mark {
    const dx = b[0] - a[0], dy = b[1] - a[1], { bend = 0, ...o } = e, long = Math.hypot(dx, dy) * (1 + (bend * bend) / 24);
    return this.add(a[0], a[1], long, half, angle(dx, dy) - bend / 2, { kind: PEN, hold: 'middle', give: 0, bow: bend, ...o });
  }
  dab(x: number, y: number, r: number, e: Extra & { long?: number; lie?: number } = {}): Mark {
    const { long = 1, lie = 0, ...o } = e, h = r * long;
    return this.add(x - Math.sin(lie) * h, y + Math.cos(lie) * h, h * 2, r, lie, { kind: DAB, hold: 'loose', ...o });
  }
  /** From corner to corner. */
  run(P: V2[], half: number, e: Extra = {}): void { for (let i = 0; i + 1 < P.length; i++) this.to(P[i], P[i + 1], half, e); }
  /** A line through points, in pieces that each turn as the line does. */
  line(P: V2[], half: number, e: Extra = {}, piece = 5): void {
    const at = (i: number, t: number): V2 => {
      const a = P[Math.max(0, i - 1)], b = P[i], c = P[Math.min(P.length - 1, i + 1)], d = P[Math.min(P.length - 1, i + 2)];
      const f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      return [f(0), f(1)];
    };
    const Q: V2[] = [];
    for (let i = 0; i < P.length - 1; i++) { const m = Math.max(1, Math.round(Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) / piece)); for (let k = 0; k < m; k++) Q.push(at(i, k / m)); }
    Q.push(P[P.length - 1]);
    const way = (i: number) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)]; return angle(b[0] - a[0], b[1] - a[1]); };
    const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
    for (let i = 0; i < Q.length - 1; i++) {
      const chord = angle(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]), bend = clamp(turn(way(i + 1) - way(i)), -1.2, 1.2), long = Math.hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]);
      this.add(Q[i][0], Q[i][1], long * (i < Q.length - 2 ? 1.05 : 1) + (i < Q.length - 2 ? half : 0), half, chord - bend / 2, { kind: PEN, hold: 'middle', give: 0, bow: bend, ...e });
    }
  }
}

/** Is it inside this outline? */
const inside = (P: V2[], x: number, y: number): boolean => {
  let c = false;
  for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const [ax, ay] = P[i], [bx, by] = P[k]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c; }
  return c;
};
/** Places spread evenly, but by hand: none nearer another than `gap` there. */
const scatter = (seed: number, box: [number, number, number, number], gap: (x: number, y: number) => number, tries: number): V2[] => {
  const out: [number, number, number][] = [], [x0, y0, x1, y1] = box, C = 3, W = Math.ceil((x1 - x0) / C) + 3, grid = new Map<number, number[]>();
  for (let i = 0; i < tries; i++) {
    const x = lerp(x0, x1, hash(seed + i * 2.13)), y = lerp(y0, y1, hash(seed + 5000 + i * 3.71)), g = gap(x, y);
    if (g <= 0) continue;
    const cx = Math.floor((x - x0) / C) + 1, cy = Math.floor((y - y0) / C) + 1, n = Math.ceil(g / C);
    let ok = true;
    for (let v = cy - n; ok && v <= cy + n; v++) for (let u = cx - n; ok && u <= cx + n; u++) for (const k of grid.get(v * W + u) ?? []) { const o = out[k]; if (Math.hypot(o[0] - x, o[1] - y) < Math.max(g, o[2]) * 0.98) { ok = false; break; } }
    if (!ok) continue;
    const key = cy * W + cx;
    grid.set(key, [...(grid.get(key) ?? []), out.length]); out.push([x, y, g]);
  }
  return out.map(([x, y]) => [x, y]);
};
/** Lines across an outline at an angle, `gap` apart: where each comes in and goes out. */
const across = (P: V2[], a: number, gap: number): [V2, V2][] => {
  const c = Math.sin(a), s = -Math.cos(a), V = P.map(([x, y]) => -x * s + y * c), out: [V2, V2][] = [];
  for (let v = Math.min(...V) + gap / 2; v < Math.max(...V); v += gap) {
    const T: number[] = [];
    for (let i = 0; i < P.length; i++) { const k = (i + 1) % P.length, va = V[i], vb = V[k]; if (va > v === vb > v) continue; const t = (v - va) / (vb - va), [x, y] = mix(P[i], P[k], t); T.push(x * c + y * s); }
    T.sort((p, q) => p - q);
    for (let i = 0; i + 1 < T.length; i += 2) out.push([[T[i] * c - v * s, T[i] * s + v * c], [T[i + 1] * c - v * s, T[i + 1] * s + v * c]]);
  }
  return out;
};

/** A butterfly, on the ear nearest `at`. When the hand comes near, it goes to another. */
const butterfly = (p: Pad, at: V2, ok: (m: Mark) => boolean): NonNullable<Land['also']> => {
  const ears = p.marks.map((m, i) => ({ m, i })).filter(({ m }) => ok(m) && m.x > LEFT + 8 && m.x < RIGHT - 9), fly = p.marks.length, WINGS = [[-1, 0], [1, 0], [-1, 1], [1, 1]];
  const e: Extra = { when: 1, tone: 0.95, give: 0, near: 1 };
  for (const [, low] of WINGS) p.dab(50, 100, low ? 0.56 : 0.76, { ...e, long: low ? 1.95 : 2.3, hold: 'foot' });
  p.add(50, 100, 2.3, 0.15, 0, { ...e, kind: PEN, hold: 'foot' });
  let sits = ears.reduce((a, q) => (Math.abs(q.m.x - at[0]) + Math.abs(q.m.y - at[1]) < Math.abs(a.m.x - at[0]) + Math.abs(a.m.y - at[1]) ? q : a), ears[0]), from: V2 = [0, 0], air = 1, beat = 0, open = 0.8;
  return ({ dt, hand, set, tip }) => {
    const [tx, ty, ta] = tip(sits.i, 0.9), near = hand.is > 0.3 && Math.hypot(tx - hand.x, ty - hand.y) < 15;
    if (air >= 1 && near) { // off, to the ear that is best out of the way
      const next = ears.filter((q) => q !== sits).map((q) => { const [x, y] = tip(q.i, 0.9); return { q, far: Math.min(34, Math.hypot(x - hand.x, y - hand.y)) - 0.25 * Math.hypot(x - tx, y - ty) }; }).sort((a, b) => b.far - a.far)[0].q;
      from = [tx, ty]; sits = next; air = 0;
    }
    let x = tx, y = ty, a = ta * 0.4 + 0.22, wide = open;
    if (air < 1) {
      const [nx, ny] = tip(sits.i, 0.9), far = Math.hypot(nx - from[0], ny - from[1]);
      air = Math.min(1, air + dt / clamp(far / 26, 0.9, 1.9)); beat += dt * 46;
      const t = air * air * (3 - 2 * air), lift = Math.sin(Math.PI * t) * (6 + far * 0.16);
      x = lerp(from[0], nx, t) + Math.sin(beat * 0.21) * 1.5 * Math.sin(Math.PI * t); y = lerp(from[1], ny, t) - lift + Math.sin(beat * 0.33) * 0.9 * Math.sin(Math.PI * t);
      a = 0.5 * Math.tanh((nx - from[0]) / 12); wide = 0.55 + 0.45 * Math.sin(beat);
    } else { // it breathes while somebody is there
      beat += dt * 2.2; const goal = hand.is ? 0.66 + 0.24 * Math.sin(beat) : 0.8; open += (goal - open) * (1 - Math.exp(-dt / 0.3)); wide = open;
    }
    WINGS.forEach(([q, low], i) => set(fly + i, { x: x + q * 0.12, y: y - (low ? -0.1 : 0.2), rest: a + q * (low ? 2.15 : 0.98), bow: 0, shown: 0.3 + 0.7 * wide }));
    set(fly + 4, { x: x - Math.sin(a) * 1.15, y: y + Math.cos(a) * 1.15, rest: a, bow: 0 });
    return air < 1 || Math.abs(open - 0.8) > 0.01;
  };
};

// ─── 1. Wheat, after Dufy's Champ de blé (02) ───

/**
 * One stroke that grows up. At the far edge a plant is two ticks; a few rows nearer it is one; in front it is an ear on
 * its stem. The rows open as they come, so the front is the lightest. The wood behind is the same pen, crossed:
 * once for a tree in the light, three times for one in the dark.
 */
export const wheat = (bare = false): Land => {
  // bare: no wood, and the field goes back as far as Field's does (grassField.ts): the same horizon, its last row at the same height
  const p = new Pad(), HY = bare ? 38.5 : 65, NEAR = 1.155, LAST = 0.155, ROWS = 13, DEPTH = (FOOT - HY) / NEAR;
  // the wood: x, how high its crown sits, its half width and height, how many times it is crossed
  const trees: [number, number, number, number, number][] = [
    [18.6, 60.6, 3.4, 3.6, 1], [26, 54, 5, 7.6, 1], [33.2, 47.4, 5.4, 9.4, 2], [40.6, 48.4, 5.2, 9.4, 3], [48.6, 53.4, 3.9, 7.4, 1], [54.6, 47.6, 4.1, 9.2, 2],
    [61.4, 45.4, 4.6, 10, 3], [69.4, 50.4, 5, 8.8, 1], [77.6, 46.6, 5.2, 9.6, 3], [84.2, 51.6, 4.2, 8.4, 2], [89, 60.2, 3, 4, 1],
  ];
  if (!bare) trees.forEach(([x, y, rx, ry, dark], i) => {
    const when = 0.02 + ((x - LEFT) / 77) * 0.3, e: Extra = { when, near: 0.24, give: 0.5, pace: 7 };
    // a crown is a few lobes, not an egg
    const lobe = (t: number) => 1 + 0.13 * Math.sin(t * 3 + i * 1.7) + 0.08 * Math.sin(t * 5 + i * 2.9), crown = Array.from({ length: 34 }, (_, k): V2 => { const t = (k / 34) * Math.PI * 2; return [clamp(x + Math.cos(t) * rx * lobe(t), LEFT, RIGHT), Math.min(HY - 1.4, y + Math.sin(t) * ry * lobe(t))]; });
    const ways = [[-0.86, 0.96], [0.5, 0.9], [1.42, 1.06]].slice(0, dark);
    for (const [a, gap] of ways) {
      // the pen goes to and fro, and does not always lift at the turn
      let last: V2 | null = null, k = 0;
      for (const [s, t] of across(crown, a + p.j(0.16), gap * (0.9 + 0.14 * (3 - dark)))) {
        if (Math.hypot(t[0] - s[0], t[1] - s[1]) < 1.1) continue;
        const u = -0.04 + 0.16 * p.r(), v = 1.04 - 0.18 * p.r(), slip = (): V2 => [p.j(0.26), p.j(0.26)], q = slip(), w = slip();
        let A: V2 = mix(s, t, u), B: V2 = mix(s, t, v);
        A = [clamp(A[0] + q[0], LEFT, RIGHT), A[1] + q[1]]; B = [clamp(B[0] + w[0], LEFT, RIGHT), B[1] + w[1]];
        if (k++ % 2) [A, B] = [B, A];
        if (last && Math.hypot(last[0] - A[0], last[1] - A[1]) < 2 && p.r() < 0.6) p.to(last, A, 0.1, { ...e, bend: p.j(0.8) });
        p.to(A, B, 0.105 + 0.03 * p.r(), { ...e, bend: p.j(0.24), tone: dark === 3 ? 0.14 : 0 });
        last = B;
      }
    }
    // leaves, along its edge and a few loose of it
    for (let k = 0; k < 17 + dark * 2; k++) {
      const t = -Math.PI * (1.12 - (k / (16 + dark * 2)) * 1.24), out = 1 + p.j(0.09), lx = x + Math.cos(t) * rx * lobe(t + 6.283) * out, ly = y + Math.sin(t) * ry * lobe(t + 6.283) * out;
      if (lx < LEFT + 0.8 || lx > RIGHT - 0.8 || ly > HY - 2) continue;
      const a = Math.atan2(Math.cos(t), -Math.sin(t)) + p.j(1), long = 1 + p.r() * 0.7;
      p.to([lx - Math.sin(a) * long * 0.5, ly + Math.cos(a) * long * 0.5], [lx + Math.sin(a) * long * 0.5, ly - Math.cos(a) * long * 0.5], 0.15, { ...e, give: 1.2, bend: p.j(1.8) });
    }
    // its trunk
    if (ry > 5) for (const o of dark > 1 ? [-0.34, 0.3] : [0]) p.to([x + o + p.j(0.2), HY - 0.2], [x + o * 1.6 + p.j(0.5), y + ry * 0.15], 0.15, { ...e, give: 0, tone: 0.1, bend: p.j(0.24) });
  });
  if (!bare) p.line(Array.from({ length: 7 }, (_, i): V2 => [lerp(LEFT + 0.2, RIGHT - 0.2, i / 6), HY + p.j(0.14)]), 0.1, { when: 0.05 }, 14);

  // the field, from the front back
  for (let s = NEAR, row = 0; s > (bare ? LAST * 0.99 : 0.05); s /= bare ? (NEAR / LAST) ** (1 / ROWS) : row < 4 ? 1.2 : 1.175, row++) {
    const foot = HY + DEPTH * s, when = bare ? 0.02 + 0.94 * (s / NEAR) : 0.32 + 0.66 * (s / NEAR), far = s < 0.43, grown = clamp((s - 0.4) / 0.36);
    const apart = Math.max(far ? 1.5 : 0, (far ? 8.2 : lerp(7.4, 10.4, grown)) * s), n = Math.round((RIGHT - LEFT) / apart), gap = (RIGHT - LEFT) / n, loose = clamp((s - 0.24) / 0.5);
    // bare: every other row of ears runs from margin to margin, the rows between stand in its gaps
    const full = bare && !far && row % 2 === 0;
    for (let i = 0; i < n + (full ? 1 : 0); i++) {
      const x0 = LEFT + (bare && !far ? i + (full ? 0 : 0.5) : i + 0.5 + (row % 2 ? 0.24 : -0.24)) * gap + p.j((full && (i === 0 || i === n) ? 0.06 : 0.3) * gap * loose), y = foot + (row ? p.j(0.3 + 2.6 * loose) * s : 0), lean = 0.44 * (noise(x0 * 0.034 + y * 0.045 + 3) - 0.34), e: Extra = { near: s, when };
      if (far) { // two ticks, side by side
        const tall = Math.max(0.8, 6 * s) * (0.84 + 0.3 * p.r()), d = Math.max(0.3, 1.25 * s), half = Math.max(0.105, 0.36 * s);
        for (const q of [-1, 1]) { const tip = Math.sin(lean) * tall; p.add(clamp(x0 + q * d, LEFT + half - Math.min(0, tip), RIGHT - half - Math.max(0, tip)), y + p.j(0.4) * s, tall * (q > 0 ? 1.08 : 0.92), half, lean + p.j(0.07), { ...e, kind: PEN, bow: p.j(0.12) }); }
        continue;
      }
      // an ear, and as it comes nearer, the stem it stands on
      const tall = lerp(7.4, 18.6, grown) * s * (0.8 + 0.4 * p.r()), half = 0.74 * s, nod = lean + p.j(0.1), bow = 0.8 * nod + p.j(0.22), tip = tall * Math.sin(nod + bow / 2);
      const x = clamp(x0 - 0.4 * tip, LEFT + half - Math.min(0, tip), RIGHT - half - Math.max(0, tip));
      if (grown > 0.6 && p.r() < 0.1) { p.add(x, y, tall * 0.7, 0.1 + 0.04 * s, nod, { ...e, kind: PEN, bow }); continue; } // one that has lost its ear
      p.add(x, y, tall, half * (0.9 + 0.2 * p.r()), nod, { ...e, kind: EAR, bow, pace: lerp(6.6, 4.2, s) * (0.86 + 0.28 * p.r()), tone: 0.22 * clamp(s - 0.3) });
    }
  }
  const fly = butterfly(p, [71, 112], (m) => m.kind === EAR && m.near > 0.8);
  return {
    marks: p.marks, takes: 1.7, reach: (y) => { const n = clamp((y - HY) / DEPTH, 0.2, NEAR); return [4.5 + 9 * n, 4 + 7.5 * n]; },
    also: fly,
  };
};

// ─── 1c. Wheat and train, after Dufy's Champ de blé et train à vapeur (01) ───

/**
 * An ear is drawn with as many grains as can be seen from there: a dozen in front, then one, then a dot. No rows: a
 * plant stands where there is room for it, which is more the nearer it is, and the ones in front cover the ones behind. The field is a hill that falls
 * away to the right, and in the dip a train goes by. Its steam stays where it was made; the train goes on from under it.
 */
export const wheatTrain = (): Land => {
  const p = new Pad(), NEAR = 1.12;
  // the hill: highest a third of the way across. Field's far edge runs halfway between its top and the dip.
  const hill = (x: number) => 53.8 - 8.4 * Math.exp(-(((x - 34) / (x < 34 ? 33 : 14.5)) ** 2)) + 0.5 * (noise(x * 0.13 + 4) - 0.5);
  const deep = (x: number, y: number) => clamp((y - hill(x)) / (FOOT - hill(x))), size = (x: number, y: number) => NEAR * (0.05 + 0.95 * deep(x, y));

  // ── the train, drawn from its front back. `at` is how far behind the front a part starts; it lies level unless it stands. ──
  const RAIL = 53.2, OUT = 84.6, HOME = 80.6;
  const parts: { i: number; at: number; long: number; level: boolean }[] = [];
  const level = (from: number, to: number, up: number, half: number, e: Extra = {}) => { parts.push({ i: p.marks.length, at: from, long: from - to, level: true }); p.to([HOME - from, RAIL - up], [HOME - to, RAIL - up], half, { tone: 0.5, near: 0.1, when: -1, ...e }); };
  const stands = (at: number, up: number, tall: number, half: number, e: Extra = {}) => { parts.push({ i: p.marks.length, at, long: 0, level: false }); p.add(HOME - at, RAIL - up, tall, half, 0, { kind: PEN, tone: 0.5, near: 0.1, when: -1, give: 0, hold: 'middle', ...e }); };
  const wheel = (at: number, r: number) => stands(at, 0, r * 2, r, { kind: DAB });
  p.line(Array.from({ length: 6 }, (_, i): V2 => [lerp(44, OUT + 2, i / 5), RAIL + 0.1]), 0.07, { when: 0.1 }, 12);
  level(4.5, 0.3, 1.5, 0.62); level(5.3, 0.1, 0.8, 0.14); stands(4.9, 0.7, 2.3, 0.62); level(5.8, 3.9, 3.05, 0.15); // boiler, frame, cab, its roof
  stands(1.1, 1.9, 1.45, 0.24); stands(1.1, 3.05, 0.34, 0.42); stands(2.7, 2, 0.62, 0.3, { kind: DAB }); // funnel, dome
  for (const at of [4.7, 3.5, 2.3]) wheel(at, 0.5);
  wheel(0.9, 0.32); level(8.1, 6.1, 1.35, 0.66); wheel(7.6, 0.34); wheel(6.6, 0.34); // the tender
  for (let c = 0; c < 4; c++) {
    const b = 8.6 + c * 4.15;
    level(b + 3.65, b, 1.5, 0.86); level(b + 3.8, b - 0.15, 2.5, 0.12);
    for (let w = 0; w < 4; w++) stands(b + 0.55 + w * 0.85, 1.5, 0.62, 0.2, { kind: LIFT }); // windows: the paint lifted off
    wheel(b + 0.8, 0.28); wheel(b + 2.85, 0.28);
  }
  const TRAIN = 25.4;
  // its steam: open curls, each bigger and looser than the one after it
  const steam = p.marks.length, PUFFS = 26, STEP = 1.05;
  for (let k = 0; k < PUFFS; k++) p.add(50, 40, 3, 0.085, 0, { kind: PEN, near: 0.1, when: -1, give: 0, hold: 'middle', tone: 0.12 });
  // the hill in front of it
  for (let x = LEFT + 0.3; x < 66; x += 0.7) p.add(x, 67, 67 - hill(x) - 0.2, 0.5, 0, { kind: LIFT, when: -1, give: 0 });

  // ── a house and three poplars, where the line goes out of sight ──
  const hx = 83.2, hb = 55, far: Extra = { when: 0.14, near: 0.16, give: 0 };
  for (let x = hx; x < hx + 5.4; x += 0.7) p.add(x + 0.2, hb, 4.6, 0.5, 0, { kind: LIFT, when: -1, give: 0 });
  p.run([[hx, hb], [hx, hb - 2.7], [hx + 5.6, hb - 2.7], [hx + 5.6, hb]], 0.11, far);
  for (let k = 0; k < 11; k++) { const x = hx - 0.35 + k * 0.63; p.to([x, hb - 2.7], [lerp(x, hx + 2.8, 0.2), hb - 4.9 + p.j(0.08)], 0.27, { ...far, tone: 0.26 }); }
  p.add(hx + 4.2, hb - 4.7, 1.3, 0.3, 0, { ...far, kind: PEN, tone: 0.26 }); p.add(hx + 1.5, hb, 1.5, 0.36, 0, { ...far, kind: PEN, tone: 0.3 }); p.add(hx + 3.9, hb - 1.1, 0.7, 0.3, 0, { ...far, kind: PEN, tone: 0.3 });
  for (const [x, t, w] of [[89.9, 6.4, 0.6], [91.3, 5, 0.55], [81.5, 4.6, 0.5]]) p.add(x, hb + 0.2, t, w, p.j(0.04), { ...far, give: 0.6, tone: 0.2 });

  // ── the field, from the far edge to the front ──
  const lie = (x: number, y: number) => noise2(x * 0.055 + 3, y * 0.05 + 8) - 0.42; // which way it leans there
  const plants = scatter(71, [LEFT + 0.4, 44, RIGHT - 0.4, FOOT], (x, y) => {
    if (y < hill(x) + 0.4 || (x > hx - 1.2 && y < hb + 0.7)) return 0;
    const s = size(x, y);
    return s < 0.2 ? lerp(1.02, 1.8, s / 0.2) : s < 0.42 ? lerp(1.8, 2.8, (s - 0.2) / 0.22) : lerp(2.8, 6.3, (s - 0.42) / 0.7);
  }, 60000).sort((a, b) => a[1] - b[1]);
  /** How far a mark goes to either side. */
  const sides = (rest: number, bow: number, tall: number, k: number) => { let x = 0, lo = 0, hi = 0; for (let i = 0; i < 12; i++) { x += (Math.sin(rest + bow * ((i + 0.5) / 12) ** k) * tall) / 12; lo = Math.min(lo, x); hi = Math.max(hi, x); } return [lo, hi]; };
  const within = (x: number, half: number, [lo, hi]: number[]) => clamp(x, LEFT + half - lo + 2.4 * p.r() ** 3, RIGHT - half - hi - 2.4 * p.r() ** 3);
  const ears: V2[] = [];
  let spot: V2 = [0, 0];
  for (const [x, y] of plants) {
    const s = size(x, y), way = lie(x, y), e: Extra = { near: s, when: 0.04 + 0.92 * (s / NEAR) };
    if (s < 0.2) { // a dot; on the crest, where it stands against the sky, a tick
      if (y < hill(x) + 1.7 && x < 58) { const t = 1.1 + 0.5 * p.r(), a = 0.5 * way + p.j(0.22); p.add(within(x, 0.2, sides(a, 0, t, 1)), y + 0.2, t, 0.21, a, { ...e, kind: DAB }); } else p.dab(clamp(x, LEFT + 0.3, RIGHT - 0.3), y, 0.17 + 0.09 * p.r() + 0.3 * s, { ...e, long: 1.15 + 0.5 * p.r(), lie: way + p.j(0.8) });
      continue;
    }
    if (s < 0.42) { // one grain, and it hangs
      const g = (s - 0.2) / 0.22, breeze = 0.46 * (noise(x * 0.034 + y * 0.045 + 3) - 0.32), over = breeze > -0.03 ? 1 : -1, long = lerp(1.6, 3, g) * (0.85 + 0.3 * p.r()), half = lerp(0.24, 0.38, g), hang = p.r() < 0.12, rest = hang ? over * (0.15 + 0.3 * p.r()) : breeze + p.j(0.12), bow = hang ? over * (0.9 + 0.6 * p.r()) : 0.8 * breeze + p.j(0.2);
      const X = within(x, half, sides(rest, bow, long, 1));
      p.add(X, y - long * 0.4, long, half, rest, { ...e, kind: DAB, bow });
      if (g > 0.2 && p.r() < 0.75) p.to([X + p.j(0.3), y + long * 0.8], [X, y - long * 0.4], 0.075, { ...e, bend: p.j(0.2) });
      continue;
    }
    // an ear on its stem, grain by grain. It leans as Open wheat does, and grows to where no other ear is.
    const n = clamp((s - 0.42) / 0.66), ear = lerp(3.1, 7.6, n) * (0.88 + 0.24 * p.r()), half = lerp(0.52, 1, n) * (0.94 + 0.12 * p.r());
    const lean = 0.46 * (noise(x * 0.034 + y * 0.045 + 3) - 0.32), over = lean + p.j(0.1) > 0 ? 1 : -1, nod = p.r(), rest = lean + p.j(0.07), bow = nod < 0.12 ? over * (1.1 + 0.5 * p.r()) : nod < 0.34 ? over * (0.45 + 0.4 * p.r()) : 0.8 * rest + p.j(0.18);
    const foot = lerp(y, FOOT - 3.4 * p.r() * p.r(), clamp((n - 0.5) / 0.35)); // near the front every stem goes to the ground
    let tall = 0, X = x, best = -1;
    for (let k = 0; k < 9; k++) {
      const t = lerp(5, 17.5, n) * lerp(0.66, 1.2, p.r()) + foot - y, X0 = within(x - Math.sin(rest) * t * 0.5, half, sides(rest, bow, t, 2.6)), up = 1 - ear / t / 2, at: V2 = [X0, foot];
      for (let i = 0; i < 12; i++) { const m = ((i + 0.5) / 12) * up, A = rest + bow * m ** 2.6; at[0] += (Math.sin(A) * t * up) / 12; at[1] -= (Math.cos(A) * t * up) / 12; }
      const room = Math.min(...ears.map(([u, v]) => Math.hypot((at[0] - u) * 1.5, at[1] - v)), 60) / ear;
      if (room > best) { best = room; tall = t; X = X0; spot = at; }
      if (room > 1.05) break;
    }
    if (n > 0.3 && best < 0.74) continue; // no room for it
    ears.push(spot);
    p.add(X, foot, tall, half, rest, { ...e, kind: GRAINS, bow, load: clamp(ear / tall, 0.16, 0.62), pace: lerp(6.6, 4.2, s) * (0.86 + 0.28 * p.r()), tone: n * (0.1 + 0.3 * p.r()) });
    // a stem that has lost its ear
    if (n > 0.55 && p.r() < 0.16) { const t = tall * (0.5 + 0.3 * p.r()), a = lean + p.j(0.06); p.add(within(x + p.j(2.4), 0.2, sides(a, 0, t, 1)), FOOT - 2.6 * p.r(), t, 0.1, a, { ...e, kind: PEN, bow: p.j(0.12) }); }
  }

  // ── what moves it ── it runs while the hand is on the cover; left alone, it goes on until it is in the open, and stops
  const START = LEFT + 4, LOOP = OUT + TRAIN + 2 - START, VENT = 1.1;
  const front = (d: number) => START + (((d % LOOP) + LOOP) % LOOP);
  const fly = butterfly(p, [36, 118], (m) => m.kind === GRAINS && m.near > 0.78 && Math.abs(m.bow) < 0.8);
  let gone = HOME - START - 24, speed = 9, arrived = false, braking = false;
  return {
    marks: p.marks, over: true, takes: 1.7, reach: (y) => { const n = clamp((y - 46) / 81, 0.2, NEAR); return [4.5 + 9 * n, 4 + 7.5 * n]; },
    also: (now) => {
      const { dt, age, hand, set } = now, flying = fly(now);
      if (age > 30 && !dt) { gone = HOME - START; speed = 0; arrived = true; }
      const left = HOME - START - gone;
      if (!arrived) { speed = Math.min(9, 0.4 + left * 1.05); if (left < 0.05) { arrived = true; speed = 0; } } else {
        const stop = front(gone) + speed * 0.42, here = hand.is > 0.05;
        braking = !here && (braking || speed === 0 || (stop > 77 && stop < 83.4)); // where all of it will stand in the open; once it brakes, it stops
        const goal = here ? 6.5 : braking ? 0 : 11;
        speed += (goal - speed) * (1 - Math.exp(-dt / (goal ? 0.7 : 0.42)));
        if (!goal && speed < 0.05) speed = 0;
      }
      gone += speed * dt;
      const f = front(gone);
      for (const { i, at, long, level: flat } of parts) {
        const x = f - at;
        if (!flat) { set(i, { x, shown: x > LEFT + 0.5 && x < OUT ? 1 : 0 }); continue; }
        const a = Math.max(x, LEFT + 0.5), b = Math.min(x + long, OUT);
        set(i, { x: a, shown: clamp((b - a) / long) });
      }
      const last = Math.floor(gone / STEP);
      for (let k = 0; k < PUFFS; k++) {
        const n = last - ((((last - k) % PUFFS) + PUFFS) % PUFFS), old = (gone - n * STEP) / (PUFFS * STEP), from = front(n * STEP) - VENT, h = hash(n * 1.7 + 5), g = hash(n * 2.9 + 1);
        // most are the top of a curl; one in four is a long flat stroke, where the wind has pulled it out
        const flat = g > 0.74, r = lerp(0.42, 1.75, old ** 0.8) * (0.6 + 0.8 * h), bow = flat ? 0.5 * (h - 0.3) : 3.3 + 1.9 * hash(n * 4.3), long = flat ? 1.4 + 5.5 * old : bow * r;
        const a = Math.PI / 2 - bow / 2 + 0.34 * (hash(n * 6.1) - 0.5), x = from - 2.6 * old + (h - 0.5) * 1.2 * old, y = RAIL - 3.9 - r * 0.5 - 4.6 * old ** 0.8 + (flat ? 1.2 - 2.4 * h : 1.5 * (g - 0.37)) * old;
        // `x, y` is its middle; the pen starts to the left of there
        const X = flat ? x - long / 2 : x - Math.cos(a) * r, Y = flat ? y : y - Math.sin(a) * r;
        set(steam + k, { x: X, y: Y, rest: a, bow, tall: long, shown: from > LEFT + 3 && from < OUT - 0.6 && x - r > LEFT ? clamp(old * 14) * clamp((1 - old) * 2.2) : 0 });
      }
      return flying || speed > 0;
    },
  };
};

// ─── 2. Plain, after Van Gogh's La Crau (04) ───

/**
 * A plain seen from a height, in strips. Every strip is one crop and has one mark of its own, and no two that touch
 * share it: dots, dashes, blots, canes, grass. A strip is as deep as it is near. The sky is the smallest mark, a dot.
 */
export const plain = (): Land => {
  const p = new Pad(), HY = 46, W = RIGHT - LEFT, n = (y: number) => clamp((y - HY) / (FOOT - HY));
  // where one strip ends and the next begins: heights at the left and the right margin
  const edges: V2[] = [[46, 46], [49.2, 49.8], [55.2, 54], [63.2, 65], [80, 78.2], [93, 95]];
  const edge = (i: number, x: number) => { const [a, b] = edges[i], t = (x - LEFT) / W; return lerp(a, b, t) + 0.9 * n(a) * (noise(x * 0.06 + i * 9) - 0.5) * 2; };
  const when = (y: number) => 0.12 + 0.84 * n(y);
  // where a strip is cut in two, and by how much the cut leans
  const cut = (i: number, y: number) => [50, 69, 45, 61, 200][i] + (y - edges[i][0]) * [2.6, 1.7, -0.5, 0.9, 0][i];

  // what stands on it: a stack, a farm. The strips stop for them.
  const sx = 29.4, sb = 80, SH = 21.4, stack: V2[] = [[sx - 12.2, sb], [sx - 11, sb - 7], [sx - 7.6, sb - 14.6], [sx - 2.6, sb - SH], [sx + 2, sb - SH], [sx + 7, sb - 14.8], [sx + 10.8, sb - 7], [sx + 12, sb]];
  const fx = 67, fb = 64.4, farm: V2[] = [[fx, fb], [fx, fb - 3.6], [fx + 2.4, fb - 7.4], [fx + 14, fb - 7.4], [fx + 16.4, fb - 3.2], [fx + 16.2, fb]];
  const clear = (x: number, y: number, m = 0.7) => ![stack, farm].some((P) => inside(P, x - m, y) || inside(P, x + m, y) || inside(P, x, y - m) || inside(P, x, y + m));
  /** Rows of a mark in one parcel: strip `i`, left or right of its cut. */
  const rows = (i: number, side: -1 | 0 | 1, step: number, gap: number, m: number, put: (x: number, y: number, k: number) => void) => {
    const deep = (edges[i + 1]?.[0] ?? FOOT) - edges[i][0], R = Math.max(1, Math.round((deep - 0.6) / step));
    for (let r = 0; r < R; r++) for (let x = LEFT + m + (r % 2) * gap * 0.5 + p.j(gap * 0.1); x < RIGHT - m; x += gap * (0.92 + 0.16 * p.r())) {
      const y = lerp(edge(i, x), edge(i + 1, x), (r + 0.72) / (R + 0.24)), c = cut(i, y);
      if ((side < 0 && x + m > c - 0.7) || (side > 0 && x - m < c + 0.7) || !clear(x, y, Math.max(0.5, m * 0.8))) continue;
      put(x, y, r);
    }
  };

  // the sky, in long slow turns
  const ridge = (x: number) => 45.2 - 3.2 * Math.exp(-(((x - 74) / 11) ** 2)) - 1.7 * Math.exp(-(((x - 40) / 15) ** 2)) - 0.5 * noise(x * 0.4);
  for (const [x, y] of scatter(11, [LEFT + 0.4, 23.5, RIGHT - 0.4, 45], (_, y) => lerp(2.35, 1.12, clamp((y - 24) / 19)), 16000)) {
    if (y > ridge(x) - 0.9) continue;
    p.dab(x, y, lerp(0.25, 0.15, clamp((y - 24) / 19)) + 0.05 * p.r(), { long: 1.9, lie: 1.35 + 0.8 * Math.sin(x * 0.06 + y * 0.09), near: 0.4, when: 0.1 * p.r(), pace: 6 });
  }
  // the far hills, in one line and a row of ticks
  p.line(Array.from({ length: 24 }, (_, i): V2 => { const x = LEFT + 0.3 + (i / 23) * (W - 0.6); return [x, ridge(x)]; }), 0.12, { when: 0.06 }, 4);
  for (let x = LEFT + 0.8; x < RIGHT - 0.6; x += 0.84) { const y = ridge(x) + 0.45; if (45.9 - y > 0.7) p.to([x, 45.9], [x + p.j(0.12), y + 0.3 * p.r()], 0.08, { when: 0.08, give: 0 }); }
  // poplars on it
  for (const [x, t] of [[55.2, 3.6], [56.7, 5], [58.2, 4.2], [59.4, 3.2], [22.6, 2.6], [24, 3.2]]) p.add(x, 46.3, t, 0.42, p.j(0.05), { near: 0.24, when: 0.12, tone: 0.34, give: 0.7 });

  // the far strips, small: vines, ploughland, a dug field
  rows(0, -1, 1.35, 1.5, 0.5, (x, y) => p.dab(x, y, 0.27 + 0.05 * p.r(), { near: 0.14, when: when(y), tone: 0.1 }));
  rows(0, 1, 1.5, 0.92, 0.3, (x, y) => p.add(x, y + 0.3, 1.05, 0.1, 0.12 + p.j(0.1), { kind: PEN, near: 0.14, when: when(y) }));
  rows(1, -1, 1.25, 3.3, 1.5, (x, y) => p.to([x - 1.25 - 0.3 * p.r(), y], [x + 1.25 + 0.2 * p.r(), y + p.j(0.12)], 0.13, { near: 0.2, when: when(y), give: 0.8 }));
  rows(1, 1, 1.5, 1.7, 0.6, (x, y) => p.dab(x, y, 0.33, { near: 0.2, when: when(y) }));
  for (const [x, y] of scatter(41, [LEFT + 0.6, 53, RIGHT - 0.6, 66], (x, y) => (y > edge(2, x) + 0.8 && y < edge(3, x) - 0.6 && x < cut(2, y) - 0.8 && clear(x, y, 0.9) ? 0.94 : 0), 20000)) p.dab(x, y, 0.32 + 0.12 * p.r(), { long: 0.9, lie: p.j(1.4), near: 0.28, when: when(y), tone: 0.34 });
  rows(2, 1, 1.7, 1.35, 0.6, (x, y) => p.add(x - 0.5, y + 0.6, 1.9 + 0.3 * p.r(), 0.13, 0.82 + p.j(0.1), { kind: PEN, near: 0.28, when: when(y), bow: 0.2 }));
  // cut, and nearly bare: stubble one side, swathes the other
  rows(3, -1, 2.9, 2.7, 0.8, (x, y) => p.add(x, y + 0.4, 1.7 + 0.6 * p.r(), 0.2, 0.18 + p.j(0.16), { near: 0.42, when: when(y) }));
  rows(3, 1, 2.1, 5, 2.5, (x, y) => p.to([x - 2 - 0.5 * p.r(), y + 0.3], [x + 2 + 0.4 * p.r(), y - 0.1 + p.j(0.2)], 0.23, { kind: BRUSH, near: 0.42, when: when(y), give: 0.8, bend: 0.22 }));
  // a fence of canes, in panels, each leaning its own way
  { let x = LEFT + 0.35, k = 0; while (x < RIGHT - 1) { const wide = Math.min(RIGHT - 0.35 - x, 7.6 + 5 * hash(k + 70)), a = 0.13 * (hash(k + 31) - 0.5) * 2, m = Math.max(2, Math.round(wide / 0.98)); for (let i = 0; i < m; i++) { const cx = x + ((i + 0.5) / m) * wide, t = edge(4, cx) + 1.4 + 0.9 * hash(k + 90), f = edge(5, cx) - 0.9 + p.j(0.25); p.to([cx, f], [clamp(cx + Math.sin(a) * (f - t), LEFT + 0.2, RIGHT - 0.2), t + 0.7 * p.r()], 0.215, { kind: BRUSH, hold: 'foot', give: 0.55, near: 0.54, when: when(f), tone: i === m - 1 && k % 2 ? 0.55 : p.r() < 0.12 ? 0.3 : 0 }); } x += wide + 0.3; k++; } }
  for (const [q, w] of [[0.36, 0.17], [0.42, 0.13]]) p.line(Array.from({ length: 9 }, (_, i): V2 => { const x = LEFT + 0.4 + (i / 8) * (W - 0.8); return [x, lerp(edge(4, x), edge(5, x), q)]; }), w, { when: 0.6, tone: 0.1 }, 7);
  // long grass in front, and it stands whole
  for (let r = 0; r < 7; r++) {
    const s = 0.62 * 1.108 ** r, foot = lerp(102.6, FOOT, (1.108 ** r - 1) / (1.108 ** 6 - 1)), gap = 2.55 * s, m = Math.round(W / gap);
    for (let i = 0; i <= m; i++) { const x0 = LEFT + (i / m) * W, tall = 8.4 * s * (0.74 + 0.46 * p.r()), a = 0.74 * (noise(x0 * 0.05 + foot * 0.03 + 1) - 0.26) + p.j(0.07), half = 0.29 * s, tip = Math.sin(a * 1.25) * tall; p.add(clamp(x0 + p.j(gap * 0.3) - 0.4 * tip, LEFT + half - Math.min(0, tip), RIGHT - half - Math.max(0, tip)), foot + (r < 6 ? p.j(0.9) : 0), tall, half, a, { bow: 0.55 * a + p.j(0.12), near: s, when: when(foot), tone: p.r() < 0.12 ? 0.36 : 0 }); }
  }

  // the stack: straw laid down its sides in courses, and a ladder against it
  const wide = (v: number) => 1.9 + 10.2 * v ** 0.84, course = [0, 0.2, 0.4, 0.6, 0.8, 1], down = (v: number, f: number) => sb - SH + (SH - 0.3) * v + 0.9 * f * f * (0.4 + v);
  for (let c = 0; c < 5; c++) { const m = [7, 12, 17, 21, 24][c]; for (let i = 0; i < m; i++) { const f = ((i + 0.5 + p.j(0.25)) / m) * 2 - 1, v0 = course[c] + 0.03 * p.r(), v1 = course[c + 1] - 0.012 + 0.03 * p.r(); if (Math.abs(f * wide((v0 + v1) / 2) - 2.6) < 1.75) continue; p.to([sx + f * wide(v0), down(v0, f)], [sx + f * wide(v1), Math.min(sb + 0.3, down(v1, f))], 0.2, { kind: BRUSH, when: 0.4 + 0.05 * c, near: 0.5, give: 0.3, tone: p.r() < 0.22 ? 0.42 : 0.05, bend: f * 0.24 }); } }
  p.line([1, 0.8, 0.6, 0.4, 0.2, 0.06].map((v): V2 => [sx - wide(v) - 0.5, down(v, 1) - 0.1]).concat([[sx - 1.4, sb - SH - 0.7], [sx + 1.4, sb - SH - 0.7]], [0.06, 0.2, 0.4, 0.6, 0.8, 1].map((v): V2 => [sx + wide(v) + 0.5, down(v, 1) - 0.1])), 0.15, { when: 0.42, tone: 0.4 }, 3.6);
  for (const q of [-1, 1]) p.to([sx + 2.7 + q * 1.35, sb + 0.8], [sx + 2.1 + q * 0.95, sb - SH + 1.4], 0.19, { when: 0.56, tone: 0.6 });
  for (let i = 0; i < 8; i++) { const t = (i + 0.7) / 8.5, x = sx + 2.7 - 0.6 * t, y = sb + 0.8 - (SH - 0.6) * t; p.to([x - lerp(1.35, 0.95, t), y], [x + lerp(1.35, 0.95, t), y - 0.12], 0.16, { when: 0.6, tone: 0.6 }); }
  // the farm: its walls are the bare cloth, its roof is laid in tiles
  const pen: Extra = { when: 0.36, tone: 0.45 };
  p.run([[fx, fb], [fx, fb - 3.6], [fx + 2.4, fb - 7.4], [fx + 4.8, fb - 3.4], [fx + 4.8, fb], [fx, fb]], 0.13, pen); p.run([[fx + 4.8, fb], [fx + 16.2, fb - 0.2], [fx + 16.2, fb - 3.2]], 0.13, pen);
  p.to([fx + 2.4, fb - 7.4], [fx + 14, fb - 7.5], 0.15, pen); p.to([fx + 4.5, fb - 3.3], [fx + 16.6, fb - 3.2], 0.15, pen);
  for (let i = 0; i < 17; i++) { const t = (i + 0.4) / 17; p.to([fx + 2.7 + t * 11.5, fb - 7.2], [fx + 5.1 + t * 11.5, fb - 3.6], 0.17, { kind: BRUSH, when: 0.38, tone: p.r() < 0.3 ? 0.3 : 0.05 }); }
  p.to([fx + 8, fb - 0.2], [fx + 8, fb - 2.2], 0.42, { when: 0.4, tone: 0.45 }); p.to([fx + 12.4, fb - 1.2], [fx + 12.4, fb - 2.2], 0.36, { when: 0.4, tone: 0.45 }); p.to([fx + 2.4, fb - 3], [fx + 2.4, fb - 4], 0.3, { when: 0.4, tone: 0.45 });

  return { marks: p.marks, takes: 1.9, reach: (y) => { const k = clamp((y - 30) / 95, 0.12, 1); return [6 + 8.5 * k, 5 + 7.5 * k]; } };
};

// ─── 3. Path, after Van Gogh's Street in Saintes-Maries-de-la-Mer (09) ───

/**
 * Everything runs to one point. The houses are one house, three times, each as big as it is near; so are the bushes, and the
 * dots of the path. Each thing has its own stroke and keeps it: dots for the path, thatch for the roofs, a burst for a bush.
 */
export const path = (): Land => {
  const p = new Pad(), VX = 57, HY = 55, EYE = 1.6, M = (FOOT - HY) / EYE; // board units to a metre, at nearness 1
  const at = (X: number, h: number, s: number): V2 => [VX + X * M * s, HY + (EYE - h) * M * s];
  const when = (s: number) => 0.06 + 0.86 * clamp(s);
  const HOUSES = [[0.47, 0.3], [0.262, 0.196], [0.176, 0.142]], WALL = -0.62, HALF = 1.16, EAVE = 1.34, TOP = 2.92;
  // what each house hides of the ones behind it
  const solid = HOUSES.map(([a, b]): V2[] => [[LEFT - 4, at(0, 0, a)[1]], at(WALL, 0, a), at(WALL, 0, b), at(WALL + 0.1, EAVE - 0.1, b), at(WALL - HALF, TOP + 0.06, b), at(WALL - HALF, TOP + 0.06, a), [LEFT - 4, at(0, TOP * 0.8, a)[1]]]);
  const seen = (q: V2, before: number) => q[0] >= LEFT && q[0] <= RIGHT && !solid.slice(0, before).some((P) => inside(P, q[0], q[1]));

  HOUSES.forEach(([a, b], h) => {
    const k = a / HOUSES[0][0], e: Extra = { when: when(a), near: a * 1.3 }, th = [0.175, 0.13, 0.105][h];
    const put = (s: V2, t: V2, half: number, o: Extra & { bend?: number } = {}) => { if (seen(s, h) && seen(t, h) && seen(mix(s, t, 0.5), h)) p.to(s, t, half, { ...e, ...o }); };
    // the thatch: courses that run to the point, each of short straws laid down the slope
    const slope = (u: number, v: number): V2 => { const s = 1 / lerp(1 / a, 1 / b, u); return at(lerp(WALL - HALF, WALL + 0.09, v), lerp(TOP, EAVE - 0.06, v), s); };
    const courses = [7, 5, 3][h], straws = [24, 14, 9][h];
    for (let c = 0; c < courses; c++) for (let i = 0; i < straws; i++) {
      const u = clamp((i + 0.5 + p.j(0.3)) / straws, 0.012, 0.985), v0 = (c + 0.02 + 0.2 * p.r()) / courses, v1 = (c + 0.8 + 0.16 * p.r()) / courses;
      put(slope(u, v0), slope(clamp(u + 0.01 + p.j(0.012), 0.012, 0.985), Math.min(1, v1)), th * (0.8 + 0.4 * p.r()), { kind: BRUSH, give: 0.35, tone: p.r() < 0.24 ? 0.5 : 0.04, bend: 0.12 });
    }
    // the edge of the roof, thick, the ridge and the eave
    for (let i = 0; i < 5; i++) put(slope(0, i / 5), slope(0, (i + 1.02) / 5), th * 1.9, { tone: 0.6 });
    for (let i = 0; i < 4; i++) { put(slope(i / 4, 1.01), slope((i + 1.04) / 4, 1.01), th * 1.25, { tone: 0.5 }); put(slope(i / 4, 0), slope((i + 1.04) / 4, 0), th, { tone: 0.4 }); }
    // the gable: plaster, in dots; the wall on the street: whitewash, in a few ticks
    const gable: V2[] = [at(WALL, 0.06, a), at(WALL, EAVE, a), at(WALL - HALF, TOP, a), at(WALL - 2 * HALF, EAVE, a), at(WALL - 2 * HALF, 0.06, a)];
    for (const [x, y] of scatter(70 + h, [LEFT + 0.5, 20, VX, 100], (x, y) => (inside(gable, x, y) && inside(gable, x + 0.9 * k + 0.3, y - 0.6) && inside(gable, x + 0.5, y) && seen([x, y], h) && !(h === 0 && x > at(-1.48, 0, a)[0] && x < at(-1.02, 0, a)[0] && y > at(0, 1.56, a)[1] && y < at(0, 0.94, a)[1]) ? 2.15 * Math.max(0.42, k) : 0), 12000)) p.dab(x, y, 0.33 * Math.max(0.5, k) * (0.8 + 0.4 * p.r()), { ...e, long: 1.1, lie: p.j(1.2), give: 0.35, tone: 0.06 });
    // a window
    if (!h) {
      const w = (X: number, H: number) => at(X, H, a), f: Extra = { ...e, tone: 0.5 };
      p.run([w(-1.42, 1), w(-1.42, 1.5), w(-1.08, 1.5), w(-1.08, 1), w(-1.42, 1)], 0.16, f); p.to(w(-1.25, 1), w(-1.25, 1.5), 0.11, f); p.to(w(-1.42, 1.25), w(-1.08, 1.25), 0.11, f);
    }
    const wall = (u: number, v: number): V2 => at(WALL, v, 1 / lerp(1 / a, 1 / b, u));
    for (let i = 0; i < [8, 5, 0][h]; i++) { const u = (i + 0.7) / [8.4, 5.4, 1][h]; put(wall(u, 0.06), wall(u, EAVE - 0.24 - 0.14 * p.r()), th * 0.7, {}); }
    if (h < 2) put(wall(0, 0), wall(0, EAVE - 0.1), th * 1.1, { tone: 0.45 });
    // its chimney, and smoke
    if (h < 2) {
      const c = at(WALL - HALF, TOP - 0.05, b * 1.04), w = 1.05 * Math.max(0.5, k), t = 3.2 * Math.max(0.42, k), top = c[1] - t - 0.8, up = h ? 24.8 : 21.8, m = h ? 26 : 22;
      p.run([[c[0] - w, c[1] + 0.5], [c[0] - w, c[1] - t], [c[0] + w, c[1] - t], [c[0] + w, c[1] + 1.1 * w]], th * 0.9, { ...e, tone: 0.5 });
      p.line(Array.from({ length: m + 1 }, (_, i): V2 => { const f = i / m; return [c[0] + 2.2 * f * f + Math.sin(f * (h ? 21 : 15)) * lerp(0.35, 1.7, f) * Math.max(0.62, k), lerp(top, up, f)]; }), 0.115, { ...e, when: 0.9, give: 0.7, near: 0.5, hold: 'loose', pace: 4.6, seed: 5 }, 1.4);
    }
  });
  // where it goes: the last house, end on, and the line of the sea
  const hx = VX - 1.2, hb = HY + 5.4;
  p.run([[hx - 2.2, hb], [hx - 2.2, hb - 2.8], [hx + 0.2, hb - 5.6], [hx + 2.6, hb - 2.8], [hx + 2.6, hb]], 0.15, { when: 0.06, tone: 0.55 });
  p.to([hx + 0.2, hb], [hx + 0.2, hb - 1.8], 0.42, { when: 0.08, tone: 0.55 });
  p.line([[hx + 3.4, HY + 0.2], [70, HY - 0.05], [82, HY + 0.12], [RIGHT - 0.4, HY]], 0.1, { when: 0.05 }, 9);

  // the path: dots on the ground, evenly spread there, so they gather as they go
  const PL = -0.5, PR = 0.36;
  for (let i = 0, s = 0.082; s < 0.985; i++) {
    const wide = (PR - PL) * M * s, m = Math.max(2, Math.round(wide / (2.75 * s))), y = at(0, 0, s)[1];
    for (let k = 0; k < m; k++) { const X = lerp(PL, PR, (k + 0.5 + (i % 2 ? 0.24 : -0.24) + p.j(0.34)) / m), x = VX + X * M * s, yy = y + p.j(1.2) * s; if (x < LEFT + 0.6 || x > RIGHT || yy > FOOT - 0.7 || p.r() < 0.13) continue; p.dab(x, yy, 0.13 + 0.46 * s * (0.66 + 0.62 * p.r()), { long: 1.02, lie: p.j(1.4), near: s, when: when(s), tone: p.r() < 0.2 ? 0.42 : 0.02 }); }
    s += 0.043 * s + 0.0013;
  }
  // its left edge, from the front to the point
  { const S = [0.985, 0.8, 0.64, 0.5, 0.38, 0.28, 0.2, 0.14, 0.1], E = S.map((s) => at(PL - 0.04, 0, s)); for (let i = 0; i < E.length - 1; i++) p.to(E[i], mix(E[i], E[i + 1], 0.97), 0.1 + 0.2 * S[i], { when: when(S[i]), tone: 0.5, bend: p.j(0.05) }); }
  // the verge under the first house, in grass
  for (let s = 0.51, r = 0; s < 1.01; s *= 1.118, r++) {
    const last = s * 1.118 > 1.01, q = last ? 1 : s, end = at(PL - 0.1, 0, q)[0] - 1.2, gap = 2.9 * q, m = Math.max(1, Math.round((end - LEFT - 0.5) / gap));
    for (let i = 0; i <= m; i++) { const x0 = lerp(LEFT + 0.4, end, i / m), tall = 9.4 * q * (0.74 + 0.46 * p.r()), a = 0.7 * (noise(x0 * 0.07 + q * 4) - 0.3) + p.j(0.07), tip = tall * Math.sin(a * 1.3); p.add(Math.max(LEFT + 0.35 - Math.min(0, tip), Math.min(x0 + p.j(0.3 * gap), end) - 0.4 * tip), last ? FOOT : at(0, 0, q)[1] + p.j(0.9) * q, tall, 0.32 * q, a, { bow: 0.6 * a, near: q, when: when(q), tone: p.r() < 0.18 ? 0.4 : 0 }); }
  }
  // the bushes, down the right: one burst after another, as big as they are near, each in front of the last
  const bushes: [X: number, s: number, size: number][] = [[0.7, 0.108, 0.6], [1.5, 0.12, 0.85], [2.6, 0.13, 1], [0.8, 0.15, 0.62], [1.8, 0.172, 0.9], [2.4, 0.2, 0.6], [0.84, 0.215, 0.62], [1.62, 0.262, 0.76], [0.84, 0.32, 0.56], [1.34, 0.4, 0.58], [0.78, 0.47, 0.46], [1.02, 0.6, 0.46], [0.7, 0.7, 0.36], [0.82, 0.88, 0.34]];
  const mound = bushes.map(([X, s, size]) => { const [cx, cy] = at(X, 0, s); return { cx, cy, R: size * M * s, s }; });
  const covered = (x: number, y: number, b: number) => mound.slice(b + 1).some(({ cx, cy, R }) => y < cy + R * 0.05 && ((x - cx) / (R * 0.98)) ** 2 + ((y - cy) / (R * 0.88)) ** 2 < 1);
  const verge = (y: number) => VX + (PR + 0.05) * M * Math.max(0, (y - HY) / (FOOT - HY));
  mound.forEach(({ cx, cy, R, s }, b) => {
    const rings = R > 9 ? 4 : R > 4 ? 3 : 2, dark = b % 3 === 1;
    for (let g = 0; g < rings; g++) {
      const from = 0.1 + (0.86 * g) / rings, m = Math.round((3.2 * R * (from + 0.3)) / Math.max(0.56, 1.32 * s ** 0.5));
      for (let i = 0; i < m; i++) {
        const f = ((i + 0.5 + p.j(0.4)) / m) * 2 - 1, a = f * 1.6 + p.j(0.08), long = (R * (1.12 / rings)) * (0.78 + 0.44 * p.r()), curl = f * 0.95 + p.j(0.16), x0 = cx + Math.sin(a) * R * from, y0 = cy - Math.cos(a) * R * from * 0.9, x1 = x0 + Math.sin(a + curl / 2) * long, y1 = y0 - Math.cos(a + curl / 2) * long;
        if (Math.max(x0, x1) > RIGHT - 0.3 || Math.max(y0, y1) > Math.min(FOOT, cy + R * 0.16) || x1 < verge(y1) + 0.4 || x0 < verge(y0) + 0.2) continue;
        if (covered(x0, y0, b) || covered(x1, y1, b) || covered((x0 + x1) / 2, (y0 + y1) / 2, b)) continue;
        p.add(x0, y0, long, Math.max(0.12, 0.38 * s ** 0.72), a, { bow: curl, near: s, when: when(s), give: 1.1, tone: dark ? (p.r() < 0.6 ? 0.5 : 0.1) : p.r() < 0.12 ? 0.45 : 0.02 });
      }
    }
  });
  // grass at their feet, in front
  { const l = at(PR + 0.06, 0, 1)[0], m = Math.round((RIGHT - l) / 2.5); for (let i = 0; i <= m; i++) { const tall = 6.8 * (0.66 + 0.5 * p.r()), x0 = lerp(l, RIGHT, i / m), a = 0.6 * (noise(x0 * 0.11 + 5) - 0.4) + p.j(0.08), tip = tall * Math.sin(a * 1.2); p.add(clamp(x0, l, RIGHT - 0.4 - Math.max(0, tip)), FOOT, tall, 0.31, a, { bow: a * 0.6, near: 1, when: when(1), tone: p.r() < 0.2 ? 0.4 : 0 }); } }

  return { marks: p.marks, takes: 1.9, reach: (y) => { const k = clamp((y - HY) / (FOOT - HY), 0.16, 1); return [5 + 8.5 * k, 4.4 + 7.4 * k]; } };
};

// ─── 4. One load, after Lee Ufan's From Line (31) ───

/**
 * One row, and one load of paint to a stroke. Each is set down at the foot and pulled up until the brush is dry, so where it
 * ends is where the paint ended. They are all the same width and the same distance apart; only the load differs.
 */
export const load = (): Land => {
  const p = new Pad(), N = 15, GAP = 0.86, wide = (RIGHT - LEFT - GAP * (N - 1)) / N;
  for (let i = 0; i < N; i++) {
    const long = FOOT - 25.4 - 4.2 * p.r(), rest = p.j(0.004);
    p.add(LEFT + wide / 2 + i * (wide + GAP), FOOT - 1.1 * p.r() * 0.6, long, wide / 2, rest, { kind: LOADED, bow: p.j(0.012), near: 1, pace: 3.4 + 0.5 * p.r(), give: 0.3, when: i / (N - 1), load: 0.33 + 0.2 * (noise(i * 0.55 + 4) - 0.5) + p.j(0.03), seed: 3 + i * 3.77, tone: 0.1 });
  }
  return { marks: p.marks, takes: 1.6, reach: () => [15, 40] };
};

// ─── 5. Three views, after Steinberg's Three Landscapes (40) ───

/**
 * One hill, seen three times, each time from nearer. The hill is the same line, larger; a person on it is as tall as you are
 * near, and is the only thing that says how far. The sun is a rubber stamp, and its date is the notebook's.
 */
export const views = (): Land => {
  const p = new Pad(), G = 3.4, mid = (LEFT + RIGHT) / 2, T0 = 25.6, T1 = 47.6, B0 = T1 + G;
  type View = { box: [number, number, number, number]; ox: number; ground: number; s: number };
  const V: View[] = [
    { box: [LEFT, T0, mid - G / 2, T1], ox: 38, ground: 43.6, s: 0.16 },
    { box: [mid + G / 2, T0, RIGHT, T1], ox: 77, ground: 45.2, s: 0.4 },
    { box: [LEFT, B0, RIGHT, FOOT], ox: 55, ground: 108, s: 1.1 },
  ];
  /** The hill, one unit of it: two humps on a plain. */
  const hill = (u: number) => 15 * Math.exp(-(((u + 7) / 13) ** 2)) + 10 * Math.exp(-(((u - 17) / 9) ** 2)) + 1.2 * Math.sin(u * 0.21);
  const top = (v: View, x: number) => v.ground - hill((x - v.ox) / v.s) * v.s;
  /** Drops let fall in the wet wash: where, how big, how full. */
  const STONES = [[33.4, 104.4, 3, 0.26], [47.6, 116.4, 3.4, 0.16], [54.4, 101.8, 1.5, 0.34], [51, 107.4, 0.8, 0.3], [67.4, 112.4, 2.5, 0.06], [71, 105.8, 1, 0.3], [80.6, 119, 2.1, 0.24], [24.2, 118.6, 1.8, 0.05], [86.6, 111.6, 1.2, 0.2], [38.6, 121.6, 1, 0.28]];
  const wash = (x: number, y: number): number => {
    const v = V.find(({ box: [a, b, c, d] }) => x > a && x < c && y > b && y < d);
    if (!v) return 0;
    const [x0, y0, x1, y1] = v.box, t = top(v, x) + 0.35 * (noise(x * 0.9) - 0.5), s = 0.5 + 0.5 * v.s, edge = clamp(Math.min(x - x0, x1 - x, y - y0, y1 - y) / 0.5);
    const cloud = noise2(x * 0.075 / s + 3, y * 0.13 / s + 8) * 0.6 + noise2(x * 0.2 / s, y * 0.3 / s) * 0.28 + noise2(x * 0.7, y * 0.8) * 0.12;
    if (y < t) { // the sky: a thin wash, and where a wash has dried it leaves a line
      const band = Math.abs(((cloud * 3.2) % 1) - 0.5), tide = Math.exp(-((band / 0.035) ** 2));
      return edge * clamp(0.03 + 0.17 * clamp((cloud - 0.34) * 2.6) * clamp(1.1 - (y - y0) / (t - y0 + 1) * 0.75) + 0.035 * tide);
    }
    const d = (y - t) / s, pool = noise2(x * 0.11 / s + 20, y * 0.16 / s + 4) * 0.62 + noise2(x * 0.34, y * 0.4 + 9) * 0.38, rim = Math.exp(-((d / 0.42) ** 2)), tide = Math.exp(-((Math.abs(((pool * 3.6) % 1) - 0.5) / 0.045) ** 2));
    let a = 0.33 + 0.3 * (pool - 0.42) + 0.24 * rim + 0.07 * tide + 0.12 * clamp(d / 34);
    // stones: drops of the same wash, let fall while it was wet
    if (v.s > 1) for (const [sx, sy, r, k] of STONES) { const q = Math.hypot(x - sx, (y - sy) * 1.12) / r + 0.24 * (noise2(x * 0.9 + sx, y * 0.9) - 0.5); if (q < 1.4) a += k * clamp((1.02 - q) * 7) * (0.7 + 0.5 * noise2(x * 0.8, y * 0.8 + sx)) + (0.1 + 0.4 * k) * Math.exp(-(((q - 0.97) / 0.1) ** 2)); }
    return edge * clamp(a, 0, 0.86);
  };
  // the frames, ruled: the lines run on a little past the corners
  for (const { box: [x0, y0, x1, y1], s } of V) { const e: Extra = { when: s > 1 ? 0.25 : 0.1 * s, tone: 0.1 }, o = 0.55; p.to([x0 - o * p.r(), y0], [x1 + o * p.r() * 0.6, y0 + p.j(0.08)], 0.125, e); p.to([x1, y0 - o * p.r()], [x1 + p.j(0.06), y1 + o * p.r()], 0.125, e); p.to([x1 + o * p.r() * 0.6, y1], [x0 - o * p.r(), y1 + p.j(0.08)], 0.125, e); p.to([x0, y1 + o * p.r()], [x0 + p.j(0.06), y0 - o * p.r()], 0.125, e); }
  // the line of the hill
  for (const v of V) { const [x0, , x1] = v.box, n = Math.round((x1 - x0) / (v.s > 1 ? 3 : 1.4)); p.line(Array.from({ length: n + 1 }, (_, i): V2 => { const x = lerp(x0 + 0.3, x1 - 0.3, i / n); return [x, top(v, x)]; }), v.s > 1 ? 0.15 : 0.12, { when: v.s > 1 ? 0.4 : 0.2 * v.s, tone: 0.1 }, v.s > 1 ? 3 : 1.4); }

  // the people: a coat, two legs, a head, a hat. `u` is where on the hill.
  const cast: { i: number; x: number; y: number; tall: number }[] = [];
  const person = (v: View, u: number, tall: number, o: { hat?: boolean; down?: number; looks?: number; book?: boolean } = {}) => {
    const x = v.ox + u * v.s, y = top(v, x) + (o.down ?? 0) * v.s, h = tall, when = v.s > 1 ? 0.72 + 0.2 * p.r() : 0.35 + 0.4 * v.s, e: Extra = { when, tone: 0.86, hold: 'middle', give: 0 }, q = o.looks ?? 1;
    cast.push({ i: p.marks.length, x, y, tall: h });
    p.add(x, y, h, h * 0.12, 1.2, { kind: SHADE, hold: 'middle', give: 0, when });
    if (h < 3) { p.add(x, y + 0.05, h * 0.78, h * 0.15, 0, { ...e, kind: COAT }); p.dab(x, y - h * 0.88, h * 0.125, e); return; }
    for (const s of [-1, 1]) p.add(x + s * h * 0.052, y, h * 0.24, h * 0.036, s * 0.02, { ...e, kind: PEN });
    p.add(x, y - h * 0.15, h * 0.62, h * 0.125, 0.02 * q, { ...e, kind: COAT });
    p.dab(x + q * h * 0.012, y - h * 0.835, h * 0.062, { ...e, long: 1.18 });
    if (o.hat) { p.to([x - h * 0.105, y - h * 0.888], [x + h * 0.115, y - h * 0.892], h * 0.018, e); p.add(x, y - h * 0.885, h * 0.1, h * 0.062, 0, { ...e, kind: PEN }); }
    if (o.book) { p.to([x + q * h * 0.08, y - h * 0.5], [x + q * h * 0.21, y - h * 0.52], h * 0.026, e); p.to([x + q * h * 0.17, y - h * 0.47], [x + q * h * 0.27, y - h * 0.6], h * 0.034, e); }
  };
  person(V[0], -7, 1.9); person(V[1], -8.4, 3.7, { hat: true }); person(V[1], 17, 3.3);
  person(V[2], -12.5, 8.4, { hat: true, looks: 1, book: true }); person(V[2], 14.4, 7.4, { looks: -1 }); person(V[2], 19, 7.9, { hat: true, looks: -1 });

  // the sun: a rubber stamp, set down by hand
  const sx = 77, sy = 66.6, r = 9.6, turn = -0.16, ink: Extra = { when: 0.98, tone: 0.16, give: 0 }, on = (x: number, y: number): V2 => [sx + x * Math.cos(turn) - y * Math.sin(turn), sy + x * Math.sin(turn) + y * Math.cos(turn)];
  for (const [q, w] of [[r, 0.22], [r - 1.15, 0.12], [r - 4, 0.12]]) { const n = Math.round(q * 2.6), hole = q < r - 3 ? 2.35 : 0; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2; if (Math.abs((Math.sin(a) + Math.sin(b)) / 2) * q < hole) continue; p.to(on(Math.cos(a) * q, Math.sin(a) * q), on(Math.cos(b) * q, Math.sin(b) * q), w * (0.7 + 0.6 * p.r()), { ...ink, bend: b - a }); } }
  for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); if (Math.abs(s * (r - 2.5)) < 2.6) continue; p.to(on(c * (r - 3.4), s * (r - 3.4)), on(c * (r - 1.8), s * (r - 1.8)), 0.13 + 0.07 * p.r(), ink); }
  for (const q of [-1, 1]) p.to(on(-r + 1.3, q * 2.35), on(r - 1.3, q * 2.35), 0.12, ink);

  return {
    marks: p.marks, wash, takes: 1.5, reach: () => [14, 12], years: { x: sx, y: sy, size: 2.9, weight: 500, align: 'center', turn, down: 1.02 },
    land: (x, y) => V.some(({ box: [a, b, c, d] }, i) => x > a && x < c && y > b && y < d && y > top(V[i], x)),
    // the cursor is the lamp: their shadows fall away from it
    also: ({ lamp, set }) => {
      for (const c of cast) {
        const dx = c.x - lamp.x, dy = c.y - c.tall * 0.5 - lamp.y, far = Math.hypot(dx, dy) || 1, sx = clamp(dx / 26, -1.5, 1.5), sy = 0.16 + 0.34 * clamp((dy / far) * 1.1, 0, 1), long = c.tall * clamp(0.7 + far / 60, 0.7, 1.7);
        const a = Math.atan2(sx, -sy);
        set(c.i, { rest: a, bow: 0, tall: long * Math.hypot(sx, sy) * 0.72 });
      }
      return false;
    },
  };
};

/** Round four's covers, as the picker and the overview name them. */
export interface LandInfo { name: string; note: string; ref: string; make: () => Land }
export const lands: Record<number, LandInfo> = {
  17: { name: 'Wheat', note: 'Two ticks at the far edge, one ear on its stem in front. The wood behind is the same pen, crossed up to three times.', ref: '02 · Raoul Dufy, Champ de blé', make: () => wheat() },
  22: { name: 'Open wheat', note: 'Wheat without the wood. The field goes back as far as Field’s does, and the cloth above it is the sky.', ref: '02 · Raoul Dufy, Champ de blé', make: () => wheat(true) },
  23: { name: 'Wheat and train', note: 'An ear has as many grains as you can see from there: a dozen in front, then one, then a dot. A train goes by behind the hill.', ref: '01 · Raoul Dufy, Champ de blé et train à vapeur', make: wheatTrain },
  18: { name: 'Plain', note: 'Strips of land seen from a height. Each strip has a mark of its own, and no two that touch share it.', ref: '04 · Vincent van Gogh, Harvest–The Plain of La Crau', make: plain },
  19: { name: 'Path', note: 'Everything runs to one point: one house, one bush and the dots of the path, over and over, as big as they are near.', ref: '09 · Vincent van Gogh, Street in Saintes-Maries-de-la-Mer', make: path },
  20: { name: 'One load', note: 'Fifteen strokes, one load of paint each, pulled up from the foot until the brush is dry. The cursor loads them again.', ref: '31 · Lee Ufan, From Line', make: load },
  21: { name: 'Three views', note: 'One hill, seen three times, each time from nearer. The people are the only scale. The sun is a date stamp.', ref: '40 · Saul Steinberg, Three Landscapes', make: views },
};
