/**
 * PlanPen — draws a plan perspective: a building cut at one height and seen
 * from straight above, as in Atelier Bow-Wow's Graphic Anatomy.
 *
 * One construction rule. What lies on the cut is at true scale and never
 * moves. Everything under it is drawn toward one point, the eye, by how far
 * down it is. So anything flat and level keeps its shape (a circle stays a
 * circle), and only upright things lean.
 *
 * Units are metres, and one metre is one of the page's twelve columns. Solids
 * are filled before they are ruled, so whatever is drawn later hides what is
 * under it: draw from the floor up, and from the far side in.
 */

export type P2 = readonly [number, number];
export type P3 = readonly [number, number, number];

/** The cut, and how far over it the eye is. */
export const CUT = 2.1;
const EYE = 8.6;

export const INK = '#16265e';
export const PAPER = '#f4f1ea';
const SOFT = 'rgba(22, 38, 94, 0.62)';
const FAINT = 'rgba(22, 38, 94, 0.27)';

export type Weight = 'cut' | 'line' | 'fine' | 'faint';

export class PlanPen {
  ctx: CanvasRenderingContext2D;
  /** Pixels to a metre, and where the plan's corner is. */
  k = 1;
  ox = 0;
  oy = 0;
  /** A quarter turn, for a narrow page: the plan's length runs down it. */
  turned = false;
  /** The eye, in metres. */
  ex = 6;
  ey = 2.5;
  /** 0: an ordinary plan. 1: the rooms at their full depth. */
  depth = 1;
  density = 1;
  private weights: Record<Weight, number> = { cut: 1.5, line: 0.85, fine: 0.6, faint: 0.6 };

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  setWeights(small: boolean) {
    this.weights = small ? { cut: 1.3, line: 0.7, fine: 0.45, faint: 0.45 } : { cut: 1.9, line: 0.85, fine: 0.6, faint: 0.6 };
  }

  /** How much a level is drawn in toward the eye. */
  s(z: number) {
    return 1 / (1 + (this.depth * (CUT - z)) / EYE);
  }

  at(x: number, y: number, z: number): P2 {
    const s = this.s(z), X = this.ex + (x - this.ex) * s, Y = this.ey + (y - this.ey) * s;
    return this.turned ? [this.ox + (5 - Y) * this.k, this.oy + X * this.k] : [this.ox + X * this.k, this.oy + Y * this.k];
  }

  stroke(w: Weight, scale = 1) {
    this.ctx.lineWidth = this.weights[w] * scale;
    this.ctx.strokeStyle = w === 'faint' ? FAINT : w === 'fine' ? SOFT : INK;
  }

  private trace(pts: readonly P3[], close: boolean) {
    const c = this.ctx;
    pts.forEach((p, i) => {
      const [x, y] = this.at(p[0], p[1], p[2]);
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    });
    if (close) c.closePath();
  }

  line(pts: readonly P3[], w: Weight = 'line') {
    this.ctx.beginPath();
    this.trace(pts, false);
    this.stroke(w);
    this.ctx.stroke();
  }

  face(pts: readonly P3[], w: Weight | null = 'line', fill: string | null = PAPER) {
    this.ctx.beginPath();
    this.trace(pts, true);
    if (fill) { this.ctx.fillStyle = fill; this.ctx.fill(); }
    if (w) { this.stroke(w); this.ctx.stroke(); }
  }

  /** A path drawn in metres, lying level at height z. */
  flat(path: Path2D, z: number, w: Weight | null, fill: string | null = null) {
    const c = this.ctx, s = this.s(z), m = this.k * s, d = this.density;
    const x = this.ex * (1 - s), y = this.ey * (1 - s);
    c.save();
    if (this.turned) c.setTransform(0, m * d, -m * d, 0, (this.ox + (5 - y) * this.k) * d, (this.oy + x * this.k) * d);
    else c.setTransform(m * d, 0, 0, m * d, (this.ox + x * this.k) * d, (this.oy + y * this.k) * d);
    if (fill) { c.fillStyle = fill; c.fill(path); }
    if (w) { this.stroke(w, 1 / m); c.stroke(path); }
    c.restore();
  }

  clip(rects: readonly (readonly [number, number, number, number])[]) {
    const c = this.ctx;
    c.beginPath();
    for (const [x0, y0, x1, y1] of rects) {
      const a = this.at(x0, y0, CUT), b = this.at(x1, y1, CUT);
      c.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    }
    c.clip();
  }

  /** An upright solid on a convex footprint: the sides that face the eye, then its top. */
  prism(foot: readonly P2[], z0: number, z1: number, w: Weight = 'line', fill: string = PAPER, top: string = fill) {
    const n = foot.length;
    let cx = 0, cy = 0;
    for (const [x, y] of foot) { cx += x / n; cy += y / n; }
    for (let i = 0; i < n; i++) {
      const a = foot[i], b = foot[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      let nx = b[1] - a[1], ny = a[0] - b[0];
      if (nx * (mx - cx) + ny * (my - cy) < 0) { nx = -nx; ny = -ny; }
      if (nx * (this.ex - mx) + ny * (this.ey - my) > 0) this.face([[...a, z0], [...b, z0], [...b, z1], [...a, z1]], w, fill);
    }
    this.face(foot.map((p) => [p[0], p[1], z1] as const), w, top);
  }

  box(x: number, y: number, w: number, d: number, z0: number, z1: number, weight: Weight = 'line', fill: string = PAPER, top: string = fill) {
    this.prism([[x, y], [x + w, y], [x + w, y + d], [x, y + d]], z0, z1, weight, fill, top);
  }

  /** A box turned about its middle. */
  block(cx: number, cy: number, w: number, d: number, turn: number, z0: number, z1: number, weight: Weight = 'line', fill: string = PAPER) {
    this.prism(turned(cx, cy, w, d, turn), z0, z1, weight, fill);
  }

  disc(x: number, y: number, z: number, r: number, w: Weight | null = 'line', fill: string | null = PAPER) {
    const [px, py] = this.at(x, y, z), c = this.ctx;
    c.beginPath();
    c.arc(px, py, r * this.s(z) * this.k, 0, 7);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (w) { this.stroke(w); c.stroke(); }
  }

  can(x: number, y: number, r0: number, r1: number, z0: number, z1: number, w: Weight = 'line', fill: string = PAPER) {
    this.soft([[[x, y, z0], r0, [x, y, z1], r1]], w, fill);
    this.disc(x, y, z1, r1, w, fill);
  }

  /**
   * Limbs and cloth: round-ended pieces, drawn as one outline. All of them are
   * ruled first at twice the weight and filled after, so only the edge of the
   * whole is left.
   */
  soft(parts: readonly (readonly [P3, number, P3, number])[], w: Weight = 'line', fill: string = PAPER) {
    const c = this.ctx, path = new Path2D();
    for (const [a, ra, b, rb] of parts) {
      const [ax, ay] = this.at(...a), [bx, by] = this.at(...b);
      const r = ra * this.s(a[2]) * this.k, q = rb * this.s(b[2]) * this.k;
      const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
      if (d <= Math.abs(r - q) + 0.01) {
        const [x, y, m] = r > q ? [ax, ay, r] : [bx, by, q];
        path.moveTo(x + m, y);
        path.arc(x, y, m, 0, 7);
        continue;
      }
      const dir = Math.atan2(dy, dx), t = Math.acos((r - q) / d);
      path.moveTo(ax + Math.cos(dir + t) * r, ay + Math.sin(dir + t) * r);
      path.arc(ax, ay, r, dir + t, dir - t + Math.PI * 2);
      path.arc(bx, by, q, dir - t, dir + t);
      path.closePath();
    }
    c.lineJoin = 'round';
    this.stroke(w, 2);
    c.stroke(path);
    c.fillStyle = fill;
    c.fill(path);
  }
}

export function turned(cx: number, cy: number, w: number, d: number, turn: number): P2[] {
  const c = Math.cos(turn), s = Math.sin(turn);
  return ([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as const).map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c] as const);
}

/* ---- People ---------------------------------------------------------- */

/** A joint from where the person is: ahead, to their right, and up. */
type J = readonly [number, number, number];

export interface Pose {
  hips: J;
  chest: J;
  head: J;
  /** Left then right: knee and foot; elbow and hand. */
  knees: readonly [J, J];
  feet: readonly [J, J];
  elbows: readonly [J, J];
  hands: readonly [J, J];
  /** Which way the toes point, as far as they show. */
  toes?: J;
}

export interface Look {
  hair?: 'short' | 'bun' | 'long';
  /** Dark hair and round glasses. */
  ink?: boolean;
  phones?: boolean;
  sleeves?: boolean;
}

export class Person {
  private pen: PlanPen;
  private x: number;
  private y: number;
  private c: number;
  private n: number;
  private pose: Pose;
  private look: Look;

  /** `turn` is the way they face: 0 is east, a quarter turn is south. */
  constructor(pen: PlanPen, x: number, y: number, turn: number, pose: Pose, look: Look = {}) {
    this.pen = pen;
    this.x = x;
    this.y = y;
    this.c = Math.cos(turn);
    this.n = Math.sin(turn);
    this.pose = pose;
    this.look = look;
  }

  private to([f, r, z]: J): P3 {
    return [this.x + f * this.c - r * this.n, this.y + f * this.n + r * this.c, z];
  }

  private plus(a: J, b: J): J {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }

  legs() {
    const { hips, knees, feet, toes = [0.17, 0, -0.03] } = this.pose, p = this.pen;
    for (const i of [0, 1] as const) {
      const side = i ? 0.02 : -0.02;
      p.soft([[this.to(feet[i]), 0.048, this.to(this.plus(feet[i], [toes[0], toes[1] + side, toes[2]])), 0.042]]);
    }
    for (const i of [0, 1] as const) {
      const hip = this.plus(hips, [0, i ? 0.085 : -0.085, 0]);
      p.soft([[this.to(hip), 0.1, this.to(knees[i]), 0.075], [this.to(knees[i]), 0.075, this.to(feet[i]), 0.058]]);
    }
  }

  body() {
    const { hips, chest, head, elbows, hands } = this.pose, p = this.pen;
    const l = this.plus(chest, [0, -0.15, 0]), r = this.plus(chest, [0, 0.15, 0]);
    const hl = this.plus(hips, [0, -0.07, 0.04]), hr = this.plus(hips, [0, 0.07, 0.04]);
    p.soft([[this.to(l), 0.085, this.to(r), 0.085], [this.to(hl), 0.115, this.to(hr), 0.115], [this.to(hl), 0.115, this.to(l), 0.085], [this.to(hr), 0.115, this.to(r), 0.085], [this.to(hips), 0.12, this.to(chest), 0.14]]);
    for (const i of [0, 1] as const) {
      const shoulder = this.plus(chest, [0, i ? 0.185 : -0.185, -0.015]);
      const e = elbows[i], h = hands[i];
      p.soft([[this.to(h), 0.04, this.to(this.plus(h, [(h[0] - e[0]) * 0.22, (h[1] - e[1]) * 0.22, 0])), 0.028]]);
      p.soft([[this.to(shoulder), 0.068, this.to(e), 0.054], [this.to(e), 0.054, this.to(h), 0.043]]);
    }
    // the collar
    const [cx, cy, cz] = this.to(this.plus(chest, [0.01, 0, 0.05]));
    p.disc(cx, cy, cz, 0.066, 'fine');
    this.headAt(head);
  }

  private headAt(h: J) {
    const p = this.pen, { hair = 'short', ink, phones } = this.look;
    const up = h[2] > 0.4, crown = this.plus(h, up ? [-0.012, 0, 0.06] : [-0.05, 0, 0.02]);
    // ears, and a nose, then the hair over them
    p.soft([[this.to(this.plus(h, [0, -0.1, 0])), 0.022, this.to(this.plus(h, [0, 0.1, 0])), 0.022]], 'fine');
    p.soft([[this.to(this.plus(h, [0.02, 0, 0])), 0.092, this.to(this.plus(h, [0.045, 0, 0.005])), 0.078], [this.to(this.plus(h, [0.1, 0, 0])), 0.018, this.to(this.plus(h, [0.118, 0, 0])), 0.01]]);
    if (ink) {
      for (const r of [-0.042, 0.042]) p.disc(...this.to(this.plus(h, [0.112, r, 0.01])), 0.03, 'fine');
    }
    const fill = ink ? INK : PAPER;
    if (hair === 'long') p.soft([[this.to(this.plus(crown, [-0.02, -0.04, 0])), 0.085, this.to(this.plus(h, [-0.15, -0.03, -0.16])), 0.06], [this.to(this.plus(crown, [-0.02, 0.04, 0])), 0.085, this.to(this.plus(h, [-0.15, 0.03, -0.16])), 0.06]], 'line', fill);
    p.soft([[this.to(this.plus(crown, [-0.012, -0.018, 0])), 0.094, this.to(this.plus(crown, [-0.012, 0.018, 0])), 0.094], [this.to(crown), 0.07, this.to(this.plus(crown, [0.05, 0.02, 0])), 0.062]], 'line', fill);
    if (hair === 'bun') p.disc(...this.to(this.plus(crown, [-0.1, 0, 0.02])), 0.046);
    // the way it was combed: from the crown, forward and round
    const c = this.pen.ctx;
    c.beginPath();
    for (const [a, b] of [[-0.075, -0.05], [-0.045, -0.012], [-0.01, 0.03], [0.03, 0.062], [0.065, 0.078]] as const) {
      const s = p.at(...this.to(this.plus(crown, [-0.055, a * 0.25, 0.02])));
      const m = p.at(...this.to(this.plus(crown, [0.0, a, 0.02])));
      const e = p.at(...this.to(this.plus(crown, [0.07, b, 0.0])));
      c.moveTo(...s);
      c.quadraticCurveTo(...m, ...e);
    }
    p.stroke('fine');
    if (ink) c.strokeStyle = 'rgba(244, 241, 234, 0.75)';
    c.stroke();
    if (phones) {
      p.soft([[this.to(this.plus(crown, [0, -0.1, 0.02])), 0.013, this.to(this.plus(crown, [0, 0.1, 0.02])), 0.013]], 'fine');
      for (const r of [-0.11, 0.11]) p.soft([[this.to(this.plus(h, [-0.025, r, 0])), 0.03, this.to(this.plus(h, [0.025, r, 0])), 0.03]]);
    }
  }
}

export const SEATED: Pose = {
  hips: [0, 0, 0.52],
  chest: [0.03, 0, 1.0],
  head: [0.08, 0, 1.24],
  knees: [[0.42, -0.12, 0.5], [0.43, 0.13, 0.5]],
  feet: [[0.4, -0.13, 0.08], [0.48, 0.14, 0.08]],
  elbows: [[0.14, -0.3, 0.8], [0.14, 0.3, 0.8]],
  hands: [[0.38, -0.13, 0.8], [0.38, 0.12, 0.8]],
};

export const STANDING: Pose = {
  hips: [0, 0, 0.92],
  chest: [0.01, 0, 1.38],
  head: [0.05, 0, 1.62],
  knees: [[0.02, -0.1, 0.5], [0.03, 0.1, 0.5]],
  feet: [[0.06, -0.12, 0.07], [-0.02, 0.12, 0.07]],
  // hands behind the back, as in a gallery
  elbows: [[-0.1, -0.27, 1.1], [-0.1, 0.27, 1.1]],
  hands: [[-0.17, -0.05, 0.95], [-0.17, 0.05, 0.94]],
};

export const LEANING: Pose = {
  hips: [0, 0, 0.92],
  chest: [0.3, 0, 1.28],
  head: [0.5, 0, 1.42],
  knees: [[0.02, -0.1, 0.5], [-0.06, 0.1, 0.5]],
  feet: [[0.04, -0.12, 0.07], [-0.2, 0.12, 0.07]],
  elbows: [[0.4, -0.34, 1.02], [0.46, 0.29, 1.04]],
  hands: [[0.62, -0.28, 0.78], [0.74, 0.2, 0.8]],
};

/** On their back; “ahead” is toward the head. */
export const LYING: Pose = {
  hips: [0, 0, 0.12],
  chest: [0.46, 0, 0.14],
  head: [0.74, 0, 0.16],
  knees: [[-0.32, -0.16, 0.42], [-0.42, 0.09, 0.14]],
  feet: [[-0.52, -0.13, 0.07], [-0.84, 0.11, 0.09]],
  elbows: [[0.66, -0.36, 0.1], [0.24, 0.3, 0.12]],
  hands: [[0.84, -0.17, 0.12], [0.16, 0.1, 0.26]],
  toes: [-0.08, 0, 0.06],
};
