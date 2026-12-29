import { BH, BW, clamp, DAB, type Drawing, drawWheat, GRAINS, type Hand, LEFT, lerp, LIFT, NECK, noise, type Now, reachAt, RIGHT } from './wheatDrawing';
import { BOARD_FRAG, BOARD_VERT, MARK_FRAG, MARK_VERT } from './wheatFieldShaders';

/**
 * WheatField — the Field Notebook's cover: a field of wheat, a train behind the
 * hill, a butterfly. What is drawn, and by what rules, is in wheatDrawing.ts;
 * this puts it on the cloth and lets the hand and the air at it.
 *
 * How it moves: a plant is rooted. It bends more the further up it goes, its
 * ear trails behind it, and a near one is slower than a far one. The hand does
 * two things to it. Where it is, it presses the plants aside and down. Where it
 * goes, it drags the air along: a coarse grid of wind that runs on ahead,
 * spreads and dies, so the wheat goes on moving after the hand has passed.
 * While the hand is on the cover there is a light breeze and the train runs;
 * with no hand the train pulls up where all of it can be seen, everything comes
 * to rest, and no frames are drawn.
 *
 * Drawn in WebGL 2 on the photograph of the cloth (wheatFieldShaders.ts). The
 * canvas is made here, not in JSX: a context that has been let go can't be had
 * again from the same element.
 */

export interface WheatFieldOptions {
  /** The board: the canvas fills it. */
  host: HTMLElement;
  /** The photograph of the cloth. */
  cloth: HTMLImageElement;
  title: string;
  years: string;
  reducedMotion: boolean;
  /** The drawing is on the board. */
  onReady: () => void;
}

/** Where the words stand. */
const WORDS = 16.4;
/** A mark is drawn in this many pieces, so it can bend. */
const PIECES = 16;
/** The first time: when it starts, how long the last mark waits after the first, how long a mark takes (s). */
const WAIT = 0.25, FIELD = 1.7, MARK = 0.7;

/** How far to go toward a goal in `dt`, for a time constant. */
const toward = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);

// ─── the air over the field ───

const AW = 26, AH = 28, AX = BW / (AW - 1), AY0 = 18, AY = 118 / (AH - 1);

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

/** What a mark carries to the GPU each frame: its angle at the foot and at the tip, its bow toward the reader, how much is drawn; how far it is moved, how far it is bent. */
const POSE = 7;

export class WheatField {
  private o: WheatFieldOptions;
  private drawing: Drawing = drawWheat();
  private air = new Air();
  /** Each mark's lean, its bow toward the reader and its tip's lag, and how fast each is going. */
  private lean: Float32Array; private leanV: Float32Array;
  private bow: Float32Array; private bowV: Float32Array;
  private lag: Float32Array; private lagV: Float32Array;
  private pose: Float32Array;

  private canvas: HTMLCanvasElement | null = null;
  /** The still picture, up only while there is no WebGL. */
  private still: HTMLCanvasElement | null = null;
  private raiseT = 0;
  private gl: WebGL2RenderingContext | null = null;
  private mark!: Program;
  private board!: Program;
  private markVao: WebGLVertexArrayObject | null = null;
  private boardVao: WebGLVertexArrayObject | null = null;
  private poseBuffer: WebGLBuffer | null = null;
  private sheet: WebGLTexture | null = null;
  private frameBuffer: WebGLFramebuffer | null = null;
  private typeTex: WebGLTexture | null = null;

  private active = true;
  private dead = false;
  private raf = 0;
  private last = 0;
  /** How long it has been drawn (s). */
  private age = 0;
  private wind = 0;
  private pointer = { x: 0, y: 0, seen: false, on: false };
  /** The hand on the board: where it is, a little behind the cursor, how fast it goes, how much it is there. */
  private hand: Hand = { x: 50, y: 100, vx: 0, vy: 0, is: 0 };
  private stir = 0;
  private lamp = { x: 22, y: -6, on: 0.55 };
  private ro: ResizeObserver;
  private resizeT = 0;
  /** How large the words were last set (`--type` on the board: larger on a phone). */
  private type = 0;

  constructor(options: WheatFieldOptions) {
    this.o = options;
    const n = this.drawing.marks.length, make = () => new Float32Array(n);
    this.lean = make(); this.leanV = make(); this.bow = make(); this.bowV = make(); this.lag = make(); this.lagV = make();
    this.pose = new Float32Array(n * POSE);
    this.ro = new ResizeObserver(this.onResize);
    void this.start();
  }

  /** The book is shut and in front: the hand can reach the cover. */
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
    window.removeEventListener('resize', this.onResize);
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
    const faces = Promise.all(['400 40px Geist', '300 40px Geist'].map((f) => document.fonts.load(f)));
    const late = await Promise.race([faces.then(() => false, () => false), new Promise<boolean>((r) => window.setTimeout(() => r(true), 1500))]);
    if (this.dead) return;
    if (reducedMotion) { this.age = 60; this.drawing.settle(); }
    this.raise();
    this.o.onReady();
    if (late) void faces.then(() => { if (!this.dead && this.gl) { this.letter(); this.draw(); } });
    this.ro.observe(this.o.host);
    window.addEventListener('resize', this.onResize); // the words can change size when the board doesn't
    if (reducedMotion) return;
    window.addEventListener('pointermove', this.onMove, { passive: true });
    window.addEventListener('pointerup', this.onLift);
    window.addEventListener('pointercancel', this.onLift);
    document.documentElement.addEventListener('pointerleave', this.onLeave);
  }

  /**
   * Put it up. A busy machine can take the GPU away, and refuse it for a
   * while after: the still picture stands in, and it is asked for a few more times.
   */
  private raise(tries = 0) {
    if (this.dead) return;
    if (this.build()) { this.still?.remove(); this.still = null; this.write(); this.go(0); this.draw(); this.wake(); return; }
    this.plain();
    if (tries < 4) this.raiseT = window.setTimeout(() => this.raise(tries + 1), 400 * 3 ** tries);
  }

  private build(): boolean {
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
    if (!gl) return false;
    const mark = compile(gl, MARK_VERT, MARK_FRAG, ['aAt', 'aFoot', 'aKind', 'aPose', 'aHand']), board = compile(gl, BOARD_VERT, BOARD_FRAG, ['aAt']);
    if (!mark || !board) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return false; }
    this.canvas = canvas; this.gl = gl; this.mark = mark; this.board = board;
    canvas.addEventListener('webglcontextlost', this.onLost);

    const buffer = (data: Float32Array, use: number) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b; };
    const point = (i: number, size: number, stride: number, from: number, each: number) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, from * 4); gl.vertexAttribDivisor(i, each); };
    this.markVao = gl.createVertexArray(); gl.bindVertexArray(this.markVao);
    buffer(new Float32Array(Array.from({ length: PIECES + 1 }, (_, i) => [-1, i / PIECES, 1, i / PIECES]).flat()), gl.STATIC_DRAW);
    point(0, 2, 2, 0, 0);
    buffer(new Float32Array(this.drawing.marks.flatMap((m) => [m.x, m.y, m.tall, m.half, m.kind, m.tone, m.seed, m.ear])), gl.STATIC_DRAW);
    point(1, 4, 8, 0, 1); point(2, 4, 8, 4, 1);
    this.poseBuffer = buffer(this.pose, gl.DYNAMIC_DRAW);
    point(3, 4, POSE, 0, 1); point(4, 3, POSE, 4, 1);
    this.boardVao = gl.createVertexArray(); gl.bindVertexArray(this.boardVao);
    buffer(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), gl.STATIC_DRAW);
    point(0, 2, 2, 0, 0);

    const texture = (unit: number) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    texture(0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.o.cloth);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.sheet = texture(1); this.frameBuffer = gl.createFramebuffer();
    this.typeTex = texture(2);
    gl.useProgram(board.p);
    gl.uniform1i(board.u.uCloth, 0); gl.uniform1i(board.u.uMarks, 1); gl.uniform1i(board.u.uType, 2);
    gl.uniform2f(board.u.uBoard, BW, BH);
    gl.useProgram(mark.p); gl.uniform2f(mark.u.uBoard, BW, BH);
    this.fit();
    this.o.host.append(canvas);
    return true;
  }

  private onResize = () => {
    window.clearTimeout(this.resizeT);
    this.resizeT = window.setTimeout(() => { if (this.gl && this.fit()) this.draw(); }, 120);
  };

  private typeSize(): number { return parseFloat(getComputedStyle(this.o.host).getPropertyValue('--type')) || 1; }

  /** The canvas at the board's own size in screen pixels, and the words at theirs. True if either changed. */
  private fit(): boolean {
    const { gl, canvas } = this, k = Math.min(2, window.devicePixelRatio || 1), w = Math.max(320, Math.round(this.o.host.clientWidth * k)), h = Math.round((w * BH) / BW);
    if (!gl || !canvas) return false;
    if (canvas.width === w && canvas.height === h) {
      if (this.type === this.typeSize()) return false;
      this.letter();
      return true;
    }
    canvas.width = w; canvas.height = h;
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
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
    const k = this.type = this.typeSize();
    const set = (text: string, x: number, size: number, weight: number, track: number, align: CanvasTextAlign) => {
      g.save(); g.translate(x, WORDS); g.scale(size / 100, size / 100); // set large and scaled down: some browsers round small sizes
      g.font = `${weight} 100px Geist, sans-serif`; g.textAlign = align; g.fillStyle = ink; g.letterSpacing = `${track * 100}px`;
      g.fillText(text, 0, 0); g.restore();
    };
    set(this.o.title, LEFT, 4.24 * k, 400, -0.015, 'left');
    set(this.o.years, RIGHT, 2.88 * k, 300, 0.01, 'right');
  }

  /** No WebGL 2: the drawing once, still, as plain strokes on the photograph. */
  private plain() {
    if (this.still) return;
    const c = document.createElement('canvas'), g = c.getContext('2d'), k = Math.min(2, window.devicePixelRatio || 1);
    if (!g) return;
    c.width = Math.round(this.o.host.clientWidth * k); c.height = Math.round((c.width * BH) / BW);
    g.scale(c.width / BW, c.height / BH);
    if (!this.age) this.drawing.settle();
    this.write(true); this.go(0);
    this.drawing.marks.forEach((m, i) => {
      if (this.pose[i * POSE + 3] < 0.01) return;
      const quiet = [120, 131, 160], paper = [224, 218, 205], ink = `rgb(${quiet.map((q, n) => Math.round(lerp(q, paper[n], m.tone)))})`;
      const stroke = (from: number, to: number, wide: number, cap: CanvasLineCap) => {
        g.lineWidth = wide; g.lineCap = cap; g.beginPath();
        for (let n = 0; n <= 8; n++) { const [x, y] = this.tip(i, lerp(from, to, n / 8)); if (n) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke();
      };
      g.strokeStyle = g.fillStyle = ink;
      if (m.kind === LIFT) { g.globalCompositeOperation = 'destination-out'; stroke(0, 1, m.half * 2, 'butt'); g.globalCompositeOperation = 'source-over'; return; }
      if (m.kind !== GRAINS) { const round = Math.min(0.49, m.kind === DAB ? m.half / m.tall : 0); stroke(round, 1 - round, m.half * (m.kind === DAB ? 1.7 : 1.8), round ? 'round' : 'butt'); return; }
      // an ear: clear the ground for it, then its stem, then its grains, a side at a time
      const neck = 1 - m.ear, grain = (1.06 * m.half) / m.tall;
      g.globalCompositeOperation = 'destination-out'; stroke(neck, 1, m.half * 2.1, 'round'); g.globalCompositeOperation = 'source-over';
      stroke(0, neck, 0.17, 'butt');
      for (let up = neck + grain * 0.5, side = -1; up < 1; up += grain / 2, side = -side) {
        const [x, y, a] = this.tip(i, up);
        g.beginPath(); g.ellipse(x + Math.cos(a) * side * 0.4 * m.half, y + Math.sin(a) * side * 0.4 * m.half, 0.33 * m.half, 0.68 * m.half, a + side * 0.4, 0, 7); g.fill();
      }
    });
    this.words(g, '#dad3c5');
    g.globalCompositeOperation = 'destination-over'; g.drawImage(this.o.cloth, 0, 0, BW, BH);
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
    // small steps: a slow frame must not throw the wheat about
    const n = Math.ceil(dt / 0.012), h = dt / n;
    let moving = false;
    for (let i = 0; i < n; i++) moving = this.blow(h);
    this.write();
    const busy = this.go(dt);
    this.draw();
    if (moving || lit || busy || this.age < WAIT + FIELD + MARK + 0.2) this.raf = requestAnimationFrame(this.frame);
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

  /** The air, then every mark in it. True while anything is still moving. */
  private blow(dt: number): boolean {
    const { air, hand, lean, leanV, bow, bowV, lag, lagV } = this, { marks } = this.drawing;
    this.wind += dt;
    // a hand lies on the wheat: it covers more of what is near, and less of what is far
    const [rx, ry] = reachAt(hand.y), speed = Math.hypot(hand.vx, hand.vy);
    if (hand.is > 0.02 && speed > 2) {
      const cap = Math.min(1, 170 / speed);
      air.drag(hand.x, hand.y, rx * 1.15, ry * 1.15, hand.vx * cap, hand.vy * cap, hand.is * clamp(speed / 40) * toward(dt, 0.05));
    }
    air.step(dt);

    const t = this.wind, blowing = air.most > 0;
    let most = 0;
    for (let i = 0; i < marks.length; i++) {
      const m = marks[i];
      if (!m.give) continue;
      const rooted = m.hold === 'foot', y = rooted ? m.y - m.tall * 0.5 * Math.cos(m.rest) : m.y;
      let side = 0, down = 0;
      if (blowing) { side = 0.95 * Math.tanh(air.at(air.u, m.x, y) / 85); down = 0.8 * Math.tanh(air.at(air.v, m.x, y) / 85); }
      if (this.stir) side += this.stir * (0.15 * (noise(m.x * 0.045 + m.near * 2.2 - t * 0.62) - 0.42) + 0.05 * (noise(m.seed + t * 1.3) - 0.5));
      if (hand.is) {
        const dx = (m.x - hand.x) / rx, dy = (y - hand.y) / ry, d = dx * dx + dy * dy;
        if (d < 7) { const f = hand.is * Math.exp(-d); side += 1.5 * dx * f; down += 1.3 * dy * f - (rooted ? 0.55 * hand.is * Math.exp(-2.2 * d) : 0); }
      }
      side *= m.give; down *= m.give;
      // slow to come back: it sways past its place once or twice
      const k = m.pace;
      leanV[i] += (k * k * (side - lean[i]) - 0.56 * k * leanV[i]) * dt; lean[i] += leanV[i] * dt;
      bowV[i] += (k * k * (down - bow[i]) - 0.9 * k * bowV[i]) * dt; bow[i] += bowV[i] * dt;
      // the tip follows the rest of it
      const q = k * 1.9;
      lagV[i] += (q * q * (-0.15 * leanV[i] - lag[i]) - 0.8 * q * lagV[i]) * dt; lag[i] += lagV[i] * dt;
      most = Math.max(most, Math.abs(leanV[i]), Math.abs(bowV[i]), Math.abs(lean[i] - side) * 2, Math.abs(bow[i] - down) * 2);
    }
    if (most < 0.014 && !blowing) { // under a tenth of a pixel
      for (const f of [lean, leanV, bow, bowV, lag, lagV]) f.fill(0);
      return false;
    }
    return true;
  }

  /** What moves by itself: the train, its steam, the butterfly. True while it is not done. */
  private go(dt: number): boolean {
    return this.drawing.move({ dt, hand: this.hand, active: this.active, set: this.set, tip: this.tip });
  }

  private set: Now['set'] = (i, { x, y, rest, bow, tall, shown = 1 }) => {
    const o = i * POSE, m = this.drawing.marks[i], p = this.pose;
    if (rest !== undefined) { p[o] = rest; p[o + 1] = rest + (bow ?? m.bow); }
    p[o + 3] *= (shown * (tall ?? m.tall)) / m.tall;
    if (x !== undefined) p[o + 4] = x - m.x;
    if (y !== undefined) p[o + 5] = y - m.y;
  };

  private tip: Now['tip'] = (i, up) => {
    const o = i * POSE, m = this.drawing.marks[i], p = this.pose, step = up / 10, tall = m.tall * p[o + 3];
    let x = 0, y = 0, a = p[o];
    for (let k = 0; k < 10; k++) {
      const at = (k + 0.5) * step, z = p[o + 2] * (0.15 + 1.35 * at);
      a = lerp(p[o], p[o + 1], m.kind === GRAINS ? at ** NECK : at);
      x += Math.sin(a) * Math.cos(z) * step; y += (-Math.cos(a) * Math.cos(z) + 0.28 * Math.sin(z)) * step;
    }
    return [m.x + p[o + 4] + x * tall, m.y + p[o + 5] + y * tall, a];
  };

  /** How every mark stands now, for the GPU. `whole`: as if it had all been drawn. */
  private write(whole = false) {
    const { pose, lean, bow, lag, age } = this;
    this.drawing.marks.forEach((m, i) => {
      const o = i * POSE, up = whole ? 1 : clamp((age - WAIT - m.when * FIELD) / MARK), a = lean[i];
      let from = m.rest, to = m.rest + m.bow, x = 0, y = 0, z = 0;
      if (m.hold === 'foot') { from += 0.16 * a; to += clamp(1.5 * a + lag[i], -1.75, 1.75); z = clamp(bow[i], -0.95, 0.95); }
      else if (m.hold === 'loose') { x = 5.2 * a * m.near; y = 4.6 * bow[i] * m.near; }
      pose[o] = from; pose[o + 1] = to; pose[o + 2] = z;
      pose[o + 3] = 1 - (1 - up) ** 3;
      pose[o + 4] = x; pose[o + 5] = y;
      pose[o + 6] = clamp(Math.abs(a) * 1.1 + Math.abs(bow[i]) * 0.7);
    });
  }

  private draw() {
    const { gl, canvas, mark, board, lamp } = this;
    if (!gl || !canvas) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    // the marks on their own sheet, each over the ones before it
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(mark.p); gl.uniform1f(mark.u.uPx, canvas.width / BW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.poseBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pose);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.markVao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (PIECES + 1) * 2, this.drawing.marks.length);
    gl.disable(gl.BLEND);
    // then the cloth
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(board.p);
    gl.uniform3f(board.u.uLamp, lamp.x, lamp.y, 30); gl.uniform1f(board.u.uPower, lamp.on);
    gl.bindVertexArray(this.boardVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
