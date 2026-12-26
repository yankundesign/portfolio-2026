/**
 * Round four's engine: a cover drawn in marks on the real cloth, and what moves them.
 *
 * It is Field (grassField.ts) made general. A mark can be rooted like grass,
 * held by its middle like a dash, or loose like a dot; the same air and the same hand move all of them. With no
 * hand the cover is still and no frames are drawn. What each cover draws is in round4.ts.
 */
import clothUrl from '../../../site/public/notebook/cover-archive.webp?inline';
import { CLOTH_FRAG, CLOTH_VERT, MARK_FRAG, MARK_VERT } from './landShaders';

export const BW = 100, BH = 135.2;
/** The title's left edge, the years' right edge, and as far from the bottom as from the right. Every cover keeps to them. */
export const LEFT = 15.1, RIGHT = 92.2, FOOT = BH - (BW - RIGHT), WORDS = 16.4;

/** What made the mark (landShaders.ts). */
export const BRUSH = 0, DAB = 1, LOADED = 2, PEN = 4, EAR = 5, COAT = 6, SHADE = 7, GRAINS = 8, LIFT = 9;

export interface Mark {
  kind: number;
  x: number; y: number;
  tall: number; half: number;
  /** Its angle where it starts (0 is up, to the right is positive), and how much it has turned by its end. */
  rest: number; bow: number;
  /** How full its ink is: 0 is thinned, 1 is paper. */
  tone: number;
  /** Held by its foot, by its middle, or not at all. */
  hold: 'foot' | 'middle' | 'loose';
  /** How much it gives, its own pace (rad/s), how near it is. */
  give: number; pace: number; near: number;
  /** When it is drawn, 0 to 1. */
  when: number;
  seed: number;
  /** LOADED: how far up one load of paint goes. GRAINS: how much of it is the ear. */
  load: number;
}

export interface Land {
  marks: Mark[];
  /** Thinned paint soaked into the cloth, 0 to 1, by place. */
  wash?: (x: number, y: number) => number;
  /** How far the hand reaches, at a height on the board. */
  reach: (y: number) => [rx: number, ry: number];
  /** Where the years are set; at the top right if not given. */
  years?: { x: number; y: number; size: number; weight?: number; align: CanvasTextAlign; turn?: number; down?: number };
  /** Where there is ground for a shadow to fall on. */
  land?: (x: number, y: number) => boolean;
  /** Marks cover the ones before them, in their order. If not, two that cross are one coat. */
  over?: boolean;
  /** How long it takes to draw (s). */
  takes?: number;
  /** Runs each frame while the hand is about: more to move than the marks' own way. True while it is not done. */
  also?: (a: { dt: number; age: number; hand: Hand; lamp: { x: number; y: number }; set: Moved; tip: Tip }) => boolean;
}
export interface Hand { x: number; y: number; vx: number; vy: number; is: number }
/** Put a mark somewhere else: where it starts, its angle, its bend, how much of it shows. */
/** Where a mark is now, some way up it, and which way it goes there. */
export type Tip = (i: number, up: number) => [x: number, y: number, angle: number];
export type Moved = (i: number, m: { x?: number; y?: number; rest?: number; bow?: number; tall?: number; shown?: number }) => void;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const hash = (i: number) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
export const noise = (x: number) => { const i = Math.floor(x), f = x - i; return lerp(hash(i), hash(i + 1), f * f * (3 - 2 * f)); };
export const noise2 = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), n = i + j * 57;
  return lerp(lerp(hash(n), hash(n + 1), u), lerp(hash(n + 57), hash(n + 58), u), w);
};
const toward = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);

let photo: Promise<HTMLImageElement> | null = null;
/** The cloth, kept inside the script so WebGL may read it from disk too. */
export const cloth = () => (photo ??= (async () => { const i = new Image(); i.src = clothUrl; await i.decode(); return i; })());

// ─── the air ───

const AW = 26, AH = 28, AX = BW / (AW - 1), AY0 = 18, AY = 118 / (AH - 1);
class Air {
  u = new Float32Array(AW * AH); v = new Float32Array(AW * AH); most = 0;
  private u2 = new Float32Array(AW * AH); private v2 = new Float32Array(AW * AH);
  drag(x: number, y: number, rx: number, ry: number, vx: number, vy: number, k: number): void {
    for (let j = 0; j < AH; j++) for (let i = 0; i < AW; i++) {
      const dx = (i * AX - x) / rx, dy = (AY0 + j * AY - y) / ry, w = k * Math.exp(-dx * dx - dy * dy), o = j * AW + i;
      if (w < 0.002) continue;
      this.u[o] += (vx - this.u[o]) * w; this.v[o] += (vy - this.v[o]) * w;
      this.most = Math.max(this.most, Math.abs(this.u[o]), Math.abs(this.v[o]));
    }
  }
  step(dt: number): void {
    if (this.most < 0.4) { if (this.most) { this.u.fill(0); this.v.fill(0); this.most = 0; } return; }
    const { u, v, u2, v2 } = this, keep = Math.exp(-dt / 0.62), mixed = toward(dt, 0.22);
    let most = 0;
    for (let j = 0; j < AH; j++) for (let i = 0; i < AW; i++) {
      const o = j * AW + i, l = i ? o - 1 : o, r = i < AW - 1 ? o + 1 : o, a = j ? o - AW : o, b = j < AH - 1 ? o + AW : o;
      const x = i - (u[o] * 0.62 * dt) / AX, y = j - (v[o] * 0.62 * dt) / AY;
      u2[o] = lerp(this.read(u, x, y), (u[l] + u[r] + u[a] + u[b]) / 4, mixed) * keep;
      v2[o] = lerp(this.read(v, x, y), (v[l] + v[r] + v[a] + v[b]) / 4, mixed) * keep;
      most = Math.max(most, Math.abs(u2[o]), Math.abs(v2[o]));
    }
    this.u = u2; this.v = v2; this.u2 = u; this.v2 = v; this.most = most;
  }
  at(f: Float32Array, x: number, y: number): number { return this.read(f, x / AX, (y - AY0) / AY); }
  private read(f: Float32Array, x: number, y: number): number {
    const X = clamp(x, 0, AW - 1.001), Y = clamp(y, 0, AH - 1.001), i = X | 0, j = Y | 0, a = X - i, b = Y - j, o = j * AW + i;
    return lerp(lerp(f[o], f[o + 1], a), lerp(f[o + AW], f[o + AW + 1], a), b);
  }
}

// ─── the cover ───

interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
const compile = (gl: WebGL2RenderingContext, vert: string, frag: string, attributes: string[]): Program => {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    gl.attachShader(p, s);
  }
  attributes.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  const u: Program['u'] = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
};

const PIECES = 16, POSE = 8, WAIT = 0.25, ONE = 0.7;

export class LandCover {
  private air = new Air();
  private lean: Float32Array; private leanV: Float32Array; private bow: Float32Array; private bowV: Float32Array; private lag: Float32Array; private lagV: Float32Array;
  private wet: Float32Array;
  private pose: Float32Array;
  private canvas = document.createElement('canvas');
  private gl!: WebGL2RenderingContext;
  private mark!: Program; private board!: Program;
  private markVao: WebGLVertexArrayObject | null = null; private boardVao: WebGLVertexArrayObject | null = null;
  private poseBuffer: WebGLBuffer | null = null; private frameBuffer: WebGLFramebuffer | null = null;
  private sheet: WebGLTexture | null = null;
  private dead = false; private raf = 0; private last = 0; private age = 0; private wind = 0; private stir = 0;
  private pointer = { x: 0, y: 0, seen: false, on: false };
  private hand: Hand = { x: 50, y: 100, vx: 0, vy: 0, is: 0 };
  private lamp = { x: 22, y: -6, on: 0.55 };
  private takes: number;
  private host: HTMLElement; private land: Land; private still: boolean;
  private ro: ResizeObserver;

  constructor(host: HTMLElement, land: Land, still: boolean) {
    this.host = host; this.land = land; this.still = still; this.takes = land.takes ?? 1.5;
    const n = land.marks.length, make = () => new Float32Array(n);
    this.lean = make(); this.leanV = make(); this.bow = make(); this.bowV = make(); this.lag = make(); this.lagV = make(); this.wet = make();
    this.pose = new Float32Array(n * POSE);
    this.ro = new ResizeObserver(() => { if (this.gl && this.fit()) this.draw(); });
    void this.start().catch((e) => console.error(e));
  }

  destroy(): void {
    this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect();
    window.removeEventListener('pointermove', this.onMove); window.removeEventListener('pointerup', this.onLift); window.removeEventListener('pointercancel', this.onLift);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.canvas.remove();
  }

  private async start() {
    const im = await cloth();
    await Promise.all(['500 40px Geist', '400 40px Geist'].map((f) => document.fonts.load(f)));
    if (this.dead) return;
    if (this.still) this.age = 60;
    this.build(im); this.write(); this.draw();
    this.ro.observe(this.host);
    if (this.still) return;
    window.addEventListener('pointermove', this.onMove, { passive: true }); window.addEventListener('pointerup', this.onLift); window.addEventListener('pointercancel', this.onLift);
    document.documentElement.addEventListener('pointerleave', this.onLeave);
    this.wake();
  }

  private build(im: HTMLImageElement) {
    const { canvas, land } = this, gl = (this.gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false })!);
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    this.mark = compile(gl, MARK_VERT, MARK_FRAG, ['aAt', 'aFoot', 'aKind', 'aPose', 'aHand']); this.board = compile(gl, CLOTH_VERT, CLOTH_FRAG, ['aAt']);
    const buffer = (data: Float32Array, use: number) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b; };
    const point = (i: number, size: number, stride: number, from: number, each: number) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, from * 4); gl.vertexAttribDivisor(i, each); };
    this.markVao = gl.createVertexArray(); gl.bindVertexArray(this.markVao);
    buffer(new Float32Array(Array.from({ length: PIECES + 1 }, (_, i) => [-1, i / PIECES, 1, i / PIECES]).flat()), gl.STATIC_DRAW); point(0, 2, 2, 0, 0);
    buffer(new Float32Array(land.marks.flatMap((m) => [m.x, m.y, m.tall, m.half, m.kind, m.tone, m.seed, m.load])), gl.STATIC_DRAW); point(1, 4, 8, 0, 1); point(2, 4, 8, 4, 1);
    this.poseBuffer = buffer(this.pose, gl.DYNAMIC_DRAW); point(3, 4, POSE, 0, 1); point(4, 4, POSE, 4, 1);
    this.boardVao = gl.createVertexArray(); gl.bindVertexArray(this.boardVao);
    buffer(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), gl.STATIC_DRAW); point(0, 2, 2, 0, 0);
    const texture = (unit: number) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    texture(0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.sheet = texture(1); this.frameBuffer = gl.createFramebuffer(); texture(2);
    texture(3);
    const K = land.wash ? 5 : 0.02, w = Math.round(BW * K), h = Math.round(BH * K), A = new Uint8Array(w * h * 2);
    if (land.wash) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = (i + 0.5) / K, y = (j + 0.5) / K, o = (j * w + i) * 2; A[o] = clamp(land.wash(x, y)) * 255; A[o + 1] = land.land?.(x, y) ? 255 : 0; }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, w, h, 0, gl.RG, gl.UNSIGNED_BYTE, A);
    gl.useProgram(this.board.p);
    ['uCloth', 'uMarks', 'uType', 'uWash'].forEach((n, i) => gl.uniform1i(this.board.u[n], i));
    gl.uniform2f(this.board.u.uBoard, BW, BH);
    gl.useProgram(this.mark.p); gl.uniform2f(this.mark.u.uBoard, BW, BH);
    this.fit();
    this.host.append(canvas);
  }

  private fit(): boolean {
    const { gl, canvas } = this, k = Math.min(2, window.devicePixelRatio || 1), w = Math.max(320, Math.round(this.host.clientWidth * k)), h = Math.round((w * BH) / BW);
    if (canvas.width === w && canvas.height === h) return false;
    canvas.width = w; canvas.height = h;
    gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.sheet, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const c = document.createElement('canvas'), g = c.getContext('2d')!;
    c.width = w; c.height = h; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.scale(w / BW, h / BH);
    const set = (text: string, x: number, y: number, size: number, weight: number, track: number, align: CanvasTextAlign, turn = 0, down = 0) => {
      g.save(); g.translate(x, y); g.rotate(turn); g.translate(0, down); g.scale(size / 100, size / 100);
      g.font = `${weight} 100px Geist, sans-serif`; g.textAlign = align; g.fillStyle = '#fff'; g.letterSpacing = `${track * 100}px`; g.fillText(text, 0, 0); g.restore();
    };
    const y: NonNullable<Land['years']> = this.land.years ?? { x: RIGHT, y: WORDS, size: 3.6, align: 'right' };
    set('Field Notebook', LEFT, WORDS, 5.3, 500, -0.015, 'left'); set('2024–2026', y.x, y.y, y.size, y.weight ?? 400, 0.01, y.align, y.turn, y.down);
    gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    return true;
  }

  // ─── the hand ───

  private onMove = (e: PointerEvent) => { const p = this.pointer; p.x = e.clientX; p.y = e.clientY; p.seen = p.on = true; this.wake(); };
  private onLeave = () => { this.pointer.on = false; this.wake(); };
  private onLift = (e: PointerEvent) => { if (e.pointerType !== 'mouse') this.onLeave(); };
  private wake() { if (this.raf || this.dead || this.still) return; this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); }

  private frame = (now: number) => {
    this.raf = 0;
    if (this.dead) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    this.last = now; this.age += dt;
    const lit = this.follow(dt), n = Math.ceil(dt / 0.012);
    let moving = false;
    for (let i = 0; i < n; i++) moving = this.blow(dt / n);
    this.write();
    if (this.land.also?.({ dt, age: this.age - WAIT - this.takes - ONE, hand: this.hand, lamp: this.lamp, set: this.moved, tip: this.tip })) moving = true;
    this.draw();
    if (moving || lit || this.age < WAIT + this.takes + ONE + 0.2) this.raf = requestAnimationFrame(this.frame);
  };

  private follow(dt: number): boolean {
    const { pointer: p, hand, lamp } = this;
    let x = hand.x, y = hand.y, over = false;
    if (p.seen) {
      const r = this.host.getBoundingClientRect();
      x = ((p.x - r.left) / r.width) * BW; y = ((p.y - r.top) / r.height) * BH;
      over = p.on && x > -3 && x < BW + 3 && y > -3 && y < BH + 3;
      const k = toward(dt, 0.09);
      lamp.x += (x - lamp.x) * k; lamp.y += (y - lamp.y) * k; lamp.on += (1 - lamp.on) * k;
    }
    if (over && hand.is < 0.02) { hand.x = x; hand.y = y; hand.vx = hand.vy = 0; }
    if (over) {
      const k = toward(dt, 0.06), nx = hand.x + (x - hand.x) * k, ny = hand.y + (y - hand.y) * k, q = toward(dt, 0.05);
      hand.vx += ((nx - hand.x) / dt - hand.vx) * q; hand.vy += ((ny - hand.y) / dt - hand.vy) * q; hand.x = nx; hand.y = ny;
    } else { hand.vx *= 1 - toward(dt, 0.08); hand.vy *= 1 - toward(dt, 0.08); }
    hand.is += ((over ? 1 : 0) - hand.is) * toward(dt, over ? 0.16 : 0.3);
    if (!over && hand.is < 0.004) hand.is = 0;
    this.stir += ((over ? 1 : 0) - this.stir) * toward(dt, 0.9);
    if (!over && this.stir < 0.01) this.stir = 0;
    return over || hand.is > 0 || this.stir > 0 || (p.seen && Math.hypot(x - lamp.x, y - lamp.y) > 0.05);
  }

  /** The air, then every mark in it. True while anything is still moving. */
  private blow(dt: number): boolean {
    const { air, hand, lean, leanV, bow, bowV, lag, lagV, wet } = this, marks = this.land.marks;
    this.wind += dt;
    const [rx, ry] = this.land.reach(hand.y), speed = Math.hypot(hand.vx, hand.vy);
    if (hand.is > 0.02 && speed > 2) { const cap = Math.min(1, 170 / speed); air.drag(hand.x, hand.y, rx * 1.15, ry * 1.15, hand.vx * cap, hand.vy * cap, hand.is * clamp(speed / 40) * toward(dt, 0.05)); }
    air.step(dt);
    const t = this.wind, blowing = air.most > 0;
    let most = 0;
    for (let i = 0; i < marks.length; i++) {
      const b = marks[i];
      if (!b.give) continue;
      const free = b.hold === 'foot', y = free ? b.y - b.tall * 0.5 * Math.cos(b.rest) : b.y;
      let side = 0, down = 0;
      if (blowing) { side = 0.95 * Math.tanh(air.at(air.u, b.x, y) / 85); down = 0.8 * Math.tanh(air.at(air.v, b.x, y) / 85); }
      if (this.stir) side += this.stir * (0.15 * (noise(b.x * 0.045 + b.near * 2.2 - t * 0.62) - 0.42) + 0.05 * (noise(b.seed + t * 1.3) - 0.5));
      let there = 0;
      if (hand.is) {
        const long = b.kind === LOADED, dx = (b.x - hand.x) / rx, dy = long ? 0 : (y - hand.y) / ry, d = dx * dx + dy * dy;
        if (d < 7) { const f = hand.is * Math.exp(-d); there = f; side += (long ? 0.2 : 1.5) * dx * f; if (!long) down += 1.3 * dy * f - (free ? 0.55 * hand.is * Math.exp(-2.2 * d) : 0); }
      }
      if (b.kind === LOADED) { // the hand loads the brush again; it dries slowly
        const goal = there * clamp((FOOT + 6 - hand.y) / 100, 0.1, 1);
        wet[i] += (goal - wet[i]) * toward(dt, goal > wet[i] ? 0.22 : 1.5);
        if (wet[i] > 0.004) most = Math.max(most, wet[i]); else wet[i] = 0;
      }
      side *= b.give; down *= b.give;
      const k = b.pace;
      leanV[i] += (k * k * (side - lean[i]) - 0.56 * k * leanV[i]) * dt; lean[i] += leanV[i] * dt;
      bowV[i] += (k * k * (down - bow[i]) - 0.9 * k * bowV[i]) * dt; bow[i] += bowV[i] * dt;
      const q = k * 1.9;
      lagV[i] += (q * q * (-0.15 * leanV[i] - lag[i]) - 0.8 * q * lagV[i]) * dt; lag[i] += lagV[i] * dt;
      most = Math.max(most, Math.abs(leanV[i]), Math.abs(bowV[i]), Math.abs(lean[i] - side) * 2, Math.abs(bow[i] - down) * 2);
    }
    if (most < 0.014 && !blowing) { for (const f of [lean, leanV, bow, bowV, lag, lagV]) f.fill(0); return false; }
    return true;
  }

  private tip: Tip = (i, up) => {
    const o = i * POSE, b = this.land.marks[i], p = this.pose, step = up / 10;
    let x = 0, y = 0, a = 0;
    for (let k = 0; k < 10; k++) { const m = (k + 0.5) * step, z = p[o + 2] * (0.15 + 1.35 * m); a = lerp(p[o], p[o + 1], b.kind === GRAINS ? m ** 2.6 : m); x += Math.sin(a) * Math.cos(z) * step; y += (-Math.cos(a) * Math.cos(z) + 0.28 * Math.sin(z)) * step; }
    return [b.x + p[o + 4] + x * b.tall, b.y + p[o + 5] + y * b.tall, a];
  };

  private moved: Moved = (i, m) => {
    const o = i * POSE, b = this.land.marks[i], p = this.pose;
    if (m.rest !== undefined) { p[o] = m.rest; p[o + 1] = m.rest + (m.bow ?? b.bow); }
    if (m.tall !== undefined) p[o + 3] *= m.tall / b.tall;
    if (m.shown !== undefined) p[o + 3] *= m.shown;
    if (m.x !== undefined) p[o + 4] = m.x - b.x;
    if (m.y !== undefined) p[o + 5] = m.y - b.y;
  };

  private write() {
    const { pose, lean, bow, lag, wet, age, takes } = this;
    this.land.marks.forEach((b, i) => {
      const o = i * POSE, up = clamp((age - WAIT - b.when * takes) / ONE), a = lean[i], drawn = 1 - (1 - up) ** 3;
      let r0 = b.rest, r1 = b.rest + b.bow, x = 0, y = 0, z = 0;
      if (b.hold === 'foot') { r0 += 0.16 * a; r1 += clamp(1.5 * a + lag[i], -1.75, 1.75); z = clamp(bow[i], -0.95, 0.95); } else if (b.hold === 'middle') {
        // it turns about its middle: where it started goes the other way
        const m = b.rest + b.bow / 2, turn = clamp(0.9 * a + 0.5 * lag[i], -1.2, 1.2), h = b.tall / 2;
        r0 += turn; r1 += turn; x = (Math.sin(m) - Math.sin(m + turn)) * h + 0.5 * a * b.near; y = (Math.cos(m + turn) - Math.cos(m)) * h + 0.5 * bow[i] * b.near;
      } else { x = 5.2 * a * b.near; y = 4.6 * bow[i] * b.near; }
      pose[o] = r0; pose[o + 1] = r1; pose[o + 2] = z; pose[o + 3] = drawn; pose[o + 4] = x; pose[o + 5] = y;
      pose[o + 6] = clamp(Math.abs(a) * 1.1 + Math.abs(bow[i]) * 0.7); pose[o + 7] = wet[i];
    });
    if (this.still) this.land.also?.({ dt: 0, age: 60, hand: this.hand, lamp: this.lamp, set: this.moved, tip: this.tip });
  }

  private draw() {
    const { gl, canvas, mark, board, lamp } = this;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(mark.p); gl.uniform1f(mark.u.uPx, canvas.width / BW); gl.uniform1f(mark.u.uOver, this.land.over ? 1 : 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.poseBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pose);
    gl.enable(gl.BLEND);
    if (this.land.over) { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else { gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); }
    gl.bindVertexArray(this.markVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (PIECES + 1) * 2, this.land.marks.length); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(board.p);
    gl.uniform3f(board.u.uLamp, lamp.x, lamp.y, 30); gl.uniform1f(board.u.uPower, lamp.on); gl.uniform1f(board.u.uWet, this.land.wash ? clamp((this.age - 0.1) / 0.9) : 0);
    gl.bindVertexArray(this.boardVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
