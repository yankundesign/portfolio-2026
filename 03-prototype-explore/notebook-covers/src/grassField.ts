import { BLADE_FRAG, BLADE_VERT, BOARD_FRAG, BOARD_VERT } from './grassFieldShaders';

/**
 * GrassField — the Field Notebook's cover: a field, in one short brush stroke repeated.
 *
 * The construction rule: the strokes stand in rows, each row a step nearer the
 * horizon, and a stroke is as tall and as wide as it is near. Every row runs
 * from the title's left edge to the years' right edge, and the first one stands
 * whole, as far from the bottom edge as from the right. The words are the sky.
 *
 * How it moves: a blade is rooted. It bends more the further up it goes, its
 * tip trails behind it, and a tall one is slower than a short one. The hand
 * does two things to it. Where it is, it presses the blades aside and down.
 * Where it goes, it drags the air along: a coarse grid of wind that runs on
 * ahead, spreads and dies, so the grass goes on moving after the hand has
 * passed. While the hand is over the field there is a light breeze; with no
 * hand the field is still, and no frames are drawn.
 *
 * Drawn in WebGL 2 on the photograph of the cloth (grassFieldShaders.ts). The
 * canvas is made here, not in JSX: a context that has been let go can't be had
 * again from the same element.
 */

export interface GrassFieldOptions {
  /** The board: the canvas fills it. */
  host: HTMLElement;
  /** The photograph of the cloth. */
  cloth: HTMLImageElement;
  title: string;
  years: string;
  reducedMotion: boolean;
  /** The field is on the board. */
  onReady: () => void;
}

/** The board, in its own units: 100 wide at its 0.7395 aspect. */
const BW = 100, BH = 135.2;
/** The title's left edge and the years' right edge. The field keeps to them too. */
const LEFT = 15.1, RIGHT = 92.2, WORDS = 16.4;
/** The view: how near the first row is, how far each next one steps back, where the last one stands. */
const NEAR = 1.155, STEP = 1.19, FAR = 0.17, HORIZON = 38.5;
/** The first row stands as far from the bottom edge as the rows end from the right one. */
const FOOT = BH - (BW - RIGHT), DEPTH = (FOOT - HORIZON) / NEAR;
/** Between blades, and a blade's height, at nearness 1. */
const APART = 6.7, TALL = 12;
/** A blade is drawn in this many pieces, so it can bend. */
const PIECES = 12;
/** The first field: when it starts, how long a row takes to come after the last, how long a blade takes (s). */
const WAIT = 0.25, ROWS = 1.4, BLADE = 0.75;
/** One breath of wind crosses it when it is done. */
const BREATH = { at: 1.55, takes: 1.1 };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hash = (i: number) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x: number) => { const i = Math.floor(x), f = x - i; return lerp(hash(i), hash(i + 1), f * f * (3 - 2 * f)); };
/** How far to go toward a goal in `dt`, for a time constant. */
const toward = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);

interface Blade {
  x: number; y: number; tall: number; half: number;
  /** How near: 1 at the front, small at the horizon. */
  near: number;
  /** Its angle at rest (0 is upright, to the right is positive), and how much more its tip leans. */
  rest: number; bow: number;
  /** Its own pace (rad/s), its place in the noise, when it is drawn (0 to 1). */
  pace: number; seed: number; when: number;
}

function plant(): Blade[] {
  const out: Blade[] = [];
  for (let near = NEAR, row = 0; near > FAR; near /= STEP, row++) {
    const n = Math.round((RIGHT - LEFT) / (APART * near)), gap = (RIGHT - LEFT) / n, foot = HORIZON + DEPTH * near;
    for (let i = 0; i <= n; i++) {
      const seed = row * 97 + i * 13, end = i === 0 || i === n, x = LEFT + i * gap + (end ? 0 : 0.3 * gap * (hash(seed + 5) - 0.5));
      const tall = TALL * near * (0.84 + 0.32 * hash(seed + 1)), rest = 0.46 * (noise(x * 0.035 + foot * 0.05 + 7) - 0.42) + 0.12 * (hash(seed) - 0.5);
      const bow = 0.5 * rest + 0.22 * (hash(seed + 3) - 0.5), half = 0.43 * (0.42 + 1.05 * near), reach = tall * Math.sin(rest + bow / 2);
      out.push({
        // it stands a little against its lean, and the last in a row keep foot and tip inside the margins
        x: clamp(x - 0.38 * tall * Math.sin(rest), LEFT + half - Math.min(0, reach), RIGHT - half - Math.max(0, reach)), y: foot + 0.7 * near * (hash(seed + 9) - 0.5), tall, half, near,
        rest, bow,
        pace: lerp(8.2, 4.7, clamp(near / NEAR)) * (0.86 + 0.28 * hash(seed + 7)), seed: hash(seed + 2) * 60, when: (NEAR - near) / NEAR,
      });
    }
  }
  return out.reverse(); // the near ones over the far
}

// ─── the air over the field ───

const AW = 26, AH = 24, AX = BW / (AW - 1), AY0 = 35, AY = 104 / (AH - 1);

/** Wind on a coarse grid (board units a second): the hand drags it, it carries itself along, spreads and dies. */
class Air {
  u = new Float32Array(AW * AH);
  v = new Float32Array(AW * AH);
  /** The strongest wind anywhere. */
  most = 0;
  private u2 = new Float32Array(AW * AH);
  private v2 = new Float32Array(AW * AH);

  /** Something passes at x, y, this wide, going vx, vy: the air there comes along. */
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
      // from where this air was, a moment ago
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

// ─── the field ───

interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }

function compile(gl: WebGL2RenderingContext, vert: string, frag: string, attributes: string[]): Program | null {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src); gl.compileShader(shader);
    gl.attachShader(p, shader); gl.deleteShader(shader);
  }
  attributes.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  const u: Program['u'] = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(p, i)?.name;
    if (name) u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

/** What a blade carries to the GPU each frame: root, tip, bow, drawn; its seed, how far it is bent. */
const POSE = 6;

export class GrassField {
  private o: GrassFieldOptions;
  private blades = plant();
  private air = new Air();
  /** Each blade's lean, its bow toward the reader and its tip's lag, and how fast each is going. */
  private lean: Float32Array; private leanV: Float32Array;
  private bow: Float32Array; private bowV: Float32Array;
  private lag: Float32Array; private lagV: Float32Array;
  private pose: Float32Array;

  private canvas: HTMLCanvasElement | null = null;
  /** The still picture, up only while there is no WebGL. */
  private still: HTMLCanvasElement | null = null;
  private raiseT = 0;
  private gl: WebGL2RenderingContext | null = null;
  private blade!: Program;
  private board!: Program;
  private bladeVao: WebGLVertexArrayObject | null = null;
  private boardVao: WebGLVertexArrayObject | null = null;
  private poseBuffer: WebGLBuffer | null = null;
  private sheet: WebGLTexture | null = null;
  private frameBuffer: WebGLFramebuffer | null = null;
  private typeTex: WebGLTexture | null = null;

  private active = true;
  private dead = false;
  private raf = 0;
  private last = 0;
  /** How long the field has been growing (s). */
  private age = 0;
  private wind = 0;
  private pointer = { x: 0, y: 0, seen: false, on: false };
  /** The hand on the board: where it is, a little behind the cursor, how fast it goes, how much it is there. */
  private hand = { x: 50, y: 100, vx: 0, vy: 0, is: 0 };
  private stir = 0;
  private lamp = { x: 22, y: -6, on: 0.55 };
  private ro: ResizeObserver;
  private resizeT = 0;

  constructor(options: GrassFieldOptions) {
    this.o = options;
    const n = this.blades.length, make = () => new Float32Array(n);
    this.lean = make(); this.leanV = make(); this.bow = make(); this.bowV = make(); this.lag = make(); this.lagV = make();
    this.pose = new Float32Array(n * POSE);
    this.ro = new ResizeObserver(() => { window.clearTimeout(this.resizeT); this.resizeT = window.setTimeout(() => { if (this.gl && this.fit()) this.draw(); }, 120); });
    void this.start();
  }

  /** The book is shut and in front: the hand can reach the field. */
  setActive(on: boolean): void {
    this.active = on;
    if (!on) this.pointer.on = false;
    this.wake();
  }

  destroy(): void {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.resizeT);
    window.clearTimeout(this.raiseT);
    this.still?.remove();
    this.ro.disconnect();
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onLift);
    window.removeEventListener('pointercancel', this.onLift);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    this.canvas?.removeEventListener('webglcontextlost', this.onLost);
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    this.canvas?.remove();
  }

  // ─── setting up ───

  private async start() {
    const { cloth, reducedMotion } = this.o;
    try { await cloth.decode(); } catch { return; }
    // the title is part of the picture: wait for its face, but not for long
    const faces = Promise.all(['500 40px Geist', '400 40px Geist'].map((f) => document.fonts.load(f)));
    const late = await Promise.race([faces.then(() => false, () => false), new Promise<boolean>((r) => window.setTimeout(() => r(true), 1500))]);
    if (this.dead) return;
    if (reducedMotion) this.age = 60;
    this.raise();
    this.o.onReady();
    if (late) void faces.then(() => { if (!this.dead && this.gl) { this.letter(); this.draw(); } });
    this.ro.observe(this.o.host);
    if (reducedMotion) return;
    window.addEventListener('pointermove', this.onMove, { passive: true });
    window.addEventListener('pointerup', this.onLift);
    window.addEventListener('pointercancel', this.onLift);
    document.documentElement.addEventListener('pointerleave', this.onLeave);
  }

  /**
   * Put the field up. A busy machine can take the GPU away, and refuse it for a
   * while after: the still picture stands in, and it is asked for a few more times.
   */
  private raise(tries = 0) {
    if (this.dead) return;
    if (this.build()) { this.still?.remove(); this.still = null; this.write(); this.draw(); this.wake(); return; }
    this.plain();
    if (tries < 4) this.raiseT = window.setTimeout(() => this.raise(tries + 1), 400 * 3 ** tries);
  }

  private build(): boolean {
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
    if (!gl) return false;
    const blade = compile(gl, BLADE_VERT, BLADE_FRAG, ['aAt', 'aFoot', 'aPose', 'aHand']), board = compile(gl, BOARD_VERT, BOARD_FRAG, ['aAt']);
    if (!blade || !board) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return false; }
    this.canvas = canvas; this.gl = gl; this.blade = blade; this.board = board;
    canvas.addEventListener('webglcontextlost', this.onLost);

    const buffer = (data: Float32Array, use: number) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b; };
    const point = (i: number, size: number, stride: number, from: number, each: number) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, from * 4); gl.vertexAttribDivisor(i, each); };
    this.bladeVao = gl.createVertexArray(); gl.bindVertexArray(this.bladeVao);
    buffer(new Float32Array(Array.from({ length: PIECES + 1 }, (_, i) => [-1, i / PIECES, 1, i / PIECES]).flat()), gl.STATIC_DRAW);
    point(0, 2, 2, 0, 0);
    buffer(new Float32Array(this.blades.flatMap((b) => [b.x, b.y, b.tall, b.half])), gl.STATIC_DRAW);
    point(1, 4, 4, 0, 1);
    this.poseBuffer = buffer(this.pose, gl.DYNAMIC_DRAW);
    point(2, 4, POSE, 0, 1); point(3, 2, POSE, 4, 1);
    this.boardVao = gl.createVertexArray(); gl.bindVertexArray(this.boardVao);
    buffer(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), gl.STATIC_DRAW);
    point(0, 2, 2, 0, 0);

    const texture = (unit: number, wrap = gl.CLAMP_TO_EDGE) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    texture(0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.o.cloth);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.sheet = texture(1); this.frameBuffer = gl.createFramebuffer();
    this.typeTex = texture(2);
    gl.useProgram(board.p);
    gl.uniform1i(board.u.uCloth, 0); gl.uniform1i(board.u.uBlades, 1); gl.uniform1i(board.u.uType, 2);
    gl.uniform2f(board.u.uBoard, BW, BH);
    gl.useProgram(blade.p); gl.uniform2f(blade.u.uBoard, BW, BH);
    this.fit();
    this.o.host.append(canvas);
    return true;
  }

  /** The canvas at the board's own size in screen pixels. True if it changed. */
  private fit(): boolean {
    const { gl, canvas } = this, k = Math.min(2, window.devicePixelRatio || 1), w = Math.max(320, Math.round(this.o.host.clientWidth * k)), h = Math.round((w * BH) / BW);
    if (!gl || !canvas || (canvas.width === w && canvas.height === h)) return false;
    canvas.width = w; canvas.height = h;
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, w, h, 0, gl.RG, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.sheet, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.letter();
    return true;
  }

  /** The two lines of type, white on black, for the paint to follow. */
  private letter() {
    const { gl, canvas } = this;
    if (!gl || !canvas) return;
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = canvas.width; c.height = canvas.height;
    if (!g) return;
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    g.scale(c.width / BW, c.height / BH);
    this.words(g, '#fff');
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.typeTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  }

  private words(g: CanvasRenderingContext2D, ink: string) {
    const set = (text: string, x: number, size: number, weight: number, track: number, align: CanvasTextAlign) => {
      g.save(); g.translate(x, WORDS); g.scale(size / 100, size / 100); // set large and scaled down: some browsers round small sizes
      g.font = `${weight} 100px Geist, sans-serif`; g.textAlign = align; g.fillStyle = ink; g.letterSpacing = `${track * 100}px`;
      g.fillText(text, 0, 0); g.restore();
    };
    set(this.o.title, LEFT, 5.3, 500, -0.015, 'left');
    set(this.o.years, RIGHT, 3.6, 400, 0.01, 'right');
  }

  /** No WebGL 2: the field once, still, as plain strokes on the photograph. */
  private plain() {
    if (this.still) return;
    const c = document.createElement('canvas'), g = c.getContext('2d'), k = Math.min(2, window.devicePixelRatio || 1);
    if (!g) return;
    c.width = Math.round(this.o.host.clientWidth * k); c.height = Math.round((c.width * BH) / BW);
    g.scale(c.width / BW, c.height / BH);
    g.strokeStyle = 'rgb(118, 129, 162)'; g.lineCap = 'round';
    for (const b of this.blades) {
      const tall = b.tall * 0.86;
      g.lineWidth = b.half * 1.5; g.beginPath(); g.moveTo(b.x, b.y);
      g.quadraticCurveTo(b.x + Math.sin(b.rest) * tall * 0.5, b.y - Math.cos(b.rest) * tall * 0.5, b.x + Math.sin(b.rest + b.bow * 0.5) * tall, b.y - Math.cos(b.rest + b.bow * 0.5) * tall);
      g.stroke();
    }
    this.words(g, '#dad3c5');
    this.still = c; this.o.host.append(c);
  }

  /** The GPU let go of it (a phone in the background can): stand the picture in, and make it again as it was. */
  private onLost = (e: Event) => {
    e.preventDefault();
    if (this.dead) return;
    this.canvas?.remove(); this.canvas = null; this.gl = null;
    this.plain();
    window.clearTimeout(this.raiseT);
    this.raiseT = window.setTimeout(() => this.raise(), 60);
  };

  // ─── the hand ───

  private onMove = (e: PointerEvent) => {
    const p = this.pointer;
    p.x = e.clientX; p.y = e.clientY; p.seen = true;
    // under the playground's window the page is inert: the hand is not on this board
    p.on = this.active && !this.o.host.closest('[inert]');
    this.wake();
  };
  private onLeave = () => { this.pointer.on = false; this.wake(); };
  /** A finger lifted is a hand gone; a mouse button let go is not. */
  private onLift = (e: PointerEvent) => { if (e.pointerType !== 'mouse') this.onLeave(); };

  private wake() {
    if (this.raf || this.dead || !this.gl || this.o.reducedMotion) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  // ─── the frame ───

  private frame = (now: number) => {
    this.raf = 0;
    if (this.dead || !this.gl) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    this.age += dt;
    const lit = this.reach(dt);
    // small steps: a slow frame must not throw the grass about
    const n = Math.ceil(dt / 0.012), h = dt / n;
    let moving = false;
    for (let i = 0; i < n; i++) moving = this.blow(h);
    this.write(); this.draw();
    if (moving || lit || this.age < BREATH.at + BREATH.takes + 0.2) this.raf = requestAnimationFrame(this.frame);
  };

  /** Where the hand and the lamp are now. True while either is on its way. */
  private reach(dt: number): boolean {
    const { pointer: p, hand, lamp } = this;
    let x = hand.x, y = hand.y, over = false;
    if (p.seen) {
      const r = this.o.host.getBoundingClientRect();
      x = ((p.x - r.left) / r.width) * BW; y = ((p.y - r.top) / r.height) * BH;
      over = p.on && x > -3 && x < BW + 3 && y > -3 && y < BH + 3;
      const k = toward(dt, 0.09);
      if (this.active) { lamp.x += (x - lamp.x) * k; lamp.y += (y - lamp.y) * k; lamp.on += (1 - lamp.on) * k; }
    }
    if (over && hand.is < 0.02) { hand.x = x; hand.y = y; hand.vx = hand.vy = 0; } // it comes down where it is
    if (over) {
      const k = toward(dt, 0.06), nx = hand.x + (x - hand.x) * k, ny = hand.y + (y - hand.y) * k, q = toward(dt, 0.05);
      hand.vx += ((nx - hand.x) / dt - hand.vx) * q; hand.vy += ((ny - hand.y) / dt - hand.vy) * q;
      hand.x = nx; hand.y = ny;
    } else { hand.vx *= 1 - toward(dt, 0.08); hand.vy *= 1 - toward(dt, 0.08); }
    hand.is += ((over ? 1 : 0) - hand.is) * toward(dt, over ? 0.16 : 0.3);
    if (!over && hand.is < 0.004) hand.is = 0;
    this.stir += ((over ? 1 : 0) - this.stir) * toward(dt, 0.9);
    if (!over && this.stir < 0.01) this.stir = 0;
    return over || hand.is > 0 || this.stir > 0 || (p.seen && this.active && Math.hypot(x - lamp.x, y - lamp.y) > 0.05);
  }

  /** The air, then every blade in it. True while anything is still moving. */
  private blow(dt: number): boolean {
    const { air, hand, blades, lean, leanV, bow, bowV, lag, lagV } = this;
    this.wind += dt;
    const near = clamp((hand.y - HORIZON) / DEPTH, 0.12, NEAR), speed = Math.hypot(hand.vx, hand.vy);
    if (hand.is > 0.02 && speed > 2) {
      const cap = Math.min(1, 170 / speed);
      air.drag(hand.x, hand.y, 6 + 9 * near, 5 + 8 * near, hand.vx * cap, hand.vy * cap, hand.is * clamp(speed / 40) * toward(dt, 0.05));
    }
    const breath = (this.age - BREATH.at) / BREATH.takes;
    if (breath > 0 && breath < 1) air.drag(lerp(-14, 114, breath), 104, 15, 60, 58, 0, 0.8 * toward(dt, 0.06));
    air.step(dt);

    // a hand lies on the grass: it covers more of what is near, and less of what is far
    const rx = 4.5 + 9 * near, ry = 4 + 7.5 * near, t = this.wind, blowing = air.most > 0;
    let most = 0;
    for (let i = 0; i < blades.length; i++) {
      const b = blades[i], y = b.y - b.tall * 0.5;
      let side = 0, down = 0;
      if (blowing) { side = 0.95 * Math.tanh(air.at(air.u, b.x, y) / 85); down = 0.8 * Math.tanh(air.at(air.v, b.x, y) / 85); }
      if (this.stir) side += this.stir * (0.15 * (noise(b.x * 0.045 + b.near * 2.2 - t * 0.62) - 0.42) + 0.05 * (noise(b.seed + t * 1.3) - 0.5));
      if (hand.is) {
        const dx = (b.x - hand.x) / rx, dy = (y - hand.y) / ry, d = dx * dx + dy * dy;
        if (d < 7) { const f = hand.is * Math.exp(-d); side += 1.5 * dx * f; down += 1.3 * dy * f - 0.55 * hand.is * Math.exp(-2.2 * d); }
      }
      // rooted, and slow to come back: it sways past its place once or twice
      const k = b.pace;
      leanV[i] += (k * k * (side - lean[i]) - 0.56 * k * leanV[i]) * dt; lean[i] += leanV[i] * dt;
      bowV[i] += (k * k * (down - bow[i]) - 0.9 * k * bowV[i]) * dt; bow[i] += bowV[i] * dt;
      // the tip follows the rest of the blade
      const q = k * 1.9;
      lagV[i] += (q * q * (-0.15 * leanV[i] - lag[i]) - 0.8 * q * lagV[i]) * dt; lag[i] += lagV[i] * dt;
      most = Math.max(most, Math.abs(leanV[i]), Math.abs(bowV[i]), Math.abs(lean[i] - side) * 2, Math.abs(bow[i] - down) * 2);
    }
    if (most < 0.014 && !blowing) { // under a tenth of a pixel
      lean.fill(0); leanV.fill(0); bow.fill(0); bowV.fill(0); lag.fill(0); lagV.fill(0);
      return false;
    }
    return true;
  }

  /** How every blade stands now, for the GPU. */
  private write() {
    const { blades, pose, lean, bow, lag, age } = this;
    blades.forEach((b, i) => {
      const o = i * POSE, up = clamp((age - WAIT - b.when * ROWS) / BLADE), a = lean[i];
      pose[o] = b.rest + 0.16 * a;
      pose[o + 1] = b.rest + b.bow + clamp(1.5 * a + lag[i], -1.75, 1.75);
      pose[o + 2] = clamp(bow[i], -0.95, 0.95);
      pose[o + 3] = 1 - (1 - up) ** 3;
      pose[o + 4] = b.seed;
      pose[o + 5] = clamp(Math.abs(a) * 1.1 + Math.abs(bow[i]) * 0.7);
    });
  }

  private draw() {
    const { gl, canvas, blade, board, lamp } = this;
    if (!gl || !canvas) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    // the blades on their own sheet: where two cross there is one coat, not two
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(blade.p); gl.uniform1f(blade.u.uPx, canvas.width / BW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.poseBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pose);
    gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(this.bladeVao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (PIECES + 1) * 2, this.blades.length);
    gl.disable(gl.BLEND);
    // then the cloth
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(board.p);
    gl.uniform3f(board.u.uLamp, lamp.x, lamp.y, 30); gl.uniform1f(board.u.uPower, lamp.on);
    gl.bindVertexArray(this.boardVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
