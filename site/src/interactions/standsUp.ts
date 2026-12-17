import { CAT_FRAG, CAT_VERT, MAP_FRAG, MAP_VERT, MODEL_FRAG, MODEL_VERT } from './standsUpShaders';

/**
 * StandsUp — the About page's foot: a floor plan that gets built.
 *
 * The construction rule: HELLO is a plan on a grid of modules, every wall
 * WALL thick, cut as an architect cuts one. When the foot arrives the view
 * tips from plan to axonometric and the walls go up, a letter at a time. The
 * cursor is the lamp: faces shade by their angle to it, shadows fall away from
 * it, and the roofline under it swells. With the lights off it is the only lamp.
 *
 * How: the walls are boxes in WebGL 2. Their heights are also drawn, from
 * above, into a small map, and each pixel walks that map toward the lamp to
 * find its shadow (standsUpShaders.ts). Nothing is loaded or compiled until the
 * foot is near, and frames run only while it is on screen.
 *
 * The canvas is made here, not in JSX: a context that has been let go can't be
 * had again from the same element.
 */

export interface StandsUpState {
  phase: 'plan' | 'rising' | 'standing';
  /** Seconds since the walls began to go up; the time it took, once standing. */
  seconds: number;
}

export interface StandsUpOptions {
  /** The foot: the canvas fills it, and the lamp follows the cursor over it. */
  host: HTMLElement;
  /** The part of the foot the model is fitted to. */
  stage: HTMLElement;
  /** The sleeping cat, cut out. */
  cat: { src: string; size: [number, number] };
  reducedMotion: boolean;
  onState: (s: StandsUpState) => void;
  /** No WebGL 2, or the context was lost: the foot does without the model. */
  onFail: () => void;
}

interface Wall { letter: number; x: number; y: number; w: number; d: number; h: number; v: number }
interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
type Rect = [x: number, y: number, w: number, d: number];

const WALL = 0.84;
/** The grid's lines down a letter: three bars, and two bays between each pair. */
const ROWS = [0, WALL, 1.46, 2.08, 2.92, 3.54, 4.16, 5];
const DEPTH = 5, LETTER_GAP = 0.95, LINE = 6.6;
const REST = 1.25;   // a wall's height, in modules
const SWELL = 1.25;  // how much taller, under the cursor
const PSI = 0.21, PHI = 0.8; // where the view comes to rest: 12° round, 46° up
const MAP_MARGIN = 3, MAP_DENSITY = 42;
const PARTS = 5;     // points along a box's sides, so a roof can bend
const LAP = 0.004;   // neighbouring boxes overlap by this: no cracks
const CAT_WIDTH = 2.45;
const PHONE = 660;

const column = (x: number): Rect[] => ROWS.slice(0, 7).map((y, i) => [x, y, WALL, ROWS[i + 1] - y + (i < 6 ? LAP : 0)]);
const bar = (x0: number, x1: number, row: number): Rect[] => {
  const n = Math.max(1, Math.round((x1 - x0) / 0.62)), w = (x1 - x0) / n;
  return Array.from({ length: n }, (_, i) => [x0 + i * w - LAP, ROWS[row], w + LAP * 2, ROWS[row + 1] - ROWS[row]]);
};
const GLYPHS: Record<string, { width: number; walls: Rect[] }> = {
  H: { width: 3.5, walls: [...column(0), ...column(3.5 - WALL), ...bar(WALL, 3.5 - WALL, 3)] },
  E: { width: 3.1, walls: [...column(0), ...bar(WALL, 3.1, 0), ...bar(WALL, 2.6, 3), ...bar(WALL, 3.1, 6)] },
  L: { width: 2.9, walls: [...column(0), ...bar(WALL, 2.9, 6)] },
  O: { width: 3.8, walls: [...column(0), ...column(3.8 - WALL), ...bar(WALL, 3.8 - WALL, 0), ...bar(WALL, 3.8 - WALL, 6)] },
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));

/** A unit box: its top, its four sides, and (last) its top again as one flat quad. */
function unitBox() {
  type P = [number, number, number];
  const out: number[] = [];
  const quad = (a: P, b: P, c: P, d: P, n: P) => { for (const p of [a, b, c, a, c, d]) out.push(...p, ...n); };
  const cuts = Array.from({ length: PARTS }, (_, i) => [i / PARTS, (i + 1) / PARTS]);
  for (const [a, b] of cuts) for (const [c, d] of cuts) quad([a, c, 1], [b, c, 1], [b, d, 1], [a, d, 1], [0, 0, 1]);
  const top = out.length / 6;
  for (const [a, b] of cuts) {
    quad([a, 1, 0], [b, 1, 0], [b, 1, 1], [a, 1, 1], [0, 1, 0]);
    quad([1, b, 0], [1, a, 0], [1, a, 1], [1, b, 1], [1, 0, 0]);
    quad([0, a, 0], [0, b, 0], [0, b, 1], [0, a, 1], [-1, 0, 0]);
    quad([b, 0, 0], [a, 0, 0], [a, 0, 1], [b, 0, 1], [0, -1, 0]);
  }
  const all = out.length / 6;
  quad([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]);
  return { data: new Float32Array(out), top, all };
}

function compile(gl: WebGL2RenderingContext, vert: string, frag: string): Program | null {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(p, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  const u: Program['u'] = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(p, i)?.name;
    if (name) u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

export class StandsUp {
  private o: StandsUpOptions;
  private canvas: HTMLCanvasElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private model!: Program;
  private map!: Program;
  private cat!: Program;
  private box = unitBox();
  private instances: WebGLBuffer | null = null;
  private mapTex: WebGLTexture | null = null;
  private mapFrame: WebGLFramebuffer | null = null;
  private catTex: WebGLTexture | null = null;
  private catReady = false;

  private walls: Wall[] = [];
  private data = new Float32Array(0);
  private plan: [number, number] = [1, 1];
  private seat: [number, number] = [0, 0];
  private mapBox: [number, number, number, number] = [0, 0, 1, 1];
  private mapSize: [number, number] = [1, 1];
  /** The foot, and the stage inside it, in px. */
  private view = { w: 0, h: 0, x: 0, y: 0, sw: 0, sh: 0 };
  private density = Math.min(1.75, window.devicePixelRatio || 1);
  private slow = 0;

  private near: IntersectionObserver;
  private seen: IntersectionObserver;
  private ro: ResizeObserver | null = null;
  private raf = 0;
  private last = 0;
  private t = 0;
  private dead = false;

  private pointer = { x: 0, y: 0, on: false };
  private up = false;
  private clock = 0;
  private took = 0;
  private tilt = 0;
  private tiltV = 0;
  private dark = false;
  private night = 0;
  private lamp = { x: 4, y: -2 };
  private hill = { x: 0, y: 0, h: 0, v: 0 };
  private said = '';

  constructor(o: StandsUpOptions) {
    this.o = o;
    this.near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      this.near.disconnect();
      this.start();
    }, { rootMargin: '75% 0px' });
    this.seen = new IntersectionObserver(([e]) => this.onSeen(e), { threshold: [0, 0.2, 0.4, 0.55, 0.7, 0.85, 1] });
    this.near.observe(o.host);
  }

  setDark(dark: boolean): void { this.dark = dark; }

  destroy(): void {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.near.disconnect();
    this.seen.disconnect();
    this.ro?.disconnect();
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerdown', this.onMove);
    window.removeEventListener('pointerup', this.onLift);
    window.removeEventListener('pointercancel', this.onLift);
    document.removeEventListener('pointerout', this.onOut);
    this.canvas?.removeEventListener('webglcontextlost', this.onLost);
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    this.canvas?.remove();
    this.gl = null;
  }

  /* ---- setting up ------------------------------------------------ */

  private start(): void {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
    const model = gl && compile(gl, MODEL_VERT, MODEL_FRAG);
    const map = gl && compile(gl, MAP_VERT, MAP_FRAG);
    const cat = gl && compile(gl, CAT_VERT, CAT_FRAG);
    if (!gl || !model || !map || !cat) { this.o.onFail(); return; }
    Object.assign(this, { canvas, gl, model, map, cat });
    canvas.addEventListener('webglcontextlost', this.onLost);
    this.o.host.prepend(canvas);

    gl.bindVertexArray(gl.createVertexArray());
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, this.box.data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    this.instances = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instances);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 20, 0);
    gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 20, 16);
    gl.vertexAttribDivisor(3, 1);
    this.mapTex = gl.createTexture();
    this.mapFrame = gl.createFramebuffer();
    this.loadCat(gl);

    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(this.o.host);
    this.ro.observe(this.o.stage);
    this.fit();

    window.addEventListener('pointermove', this.onMove, { passive: true });
    window.addEventListener('pointerdown', this.onMove, { passive: true });
    window.addEventListener('pointerup', this.onLift);
    window.addEventListener('pointercancel', this.onLift);
    document.addEventListener('pointerout', this.onOut);
    this.seen.observe(this.o.host);
  }

  private clampTexture(gl: WebGL2RenderingContext): void {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private loadCat(gl: WebGL2RenderingContext): void {
    this.catTex = gl.createTexture();
    const img = new Image();
    img.onload = () => {
      if (this.dead) return;
      gl.bindTexture(gl.TEXTURE_2D, this.catTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      this.clampTexture(gl);
      this.catReady = true;
    };
    img.src = this.o.cat.src;
  }

  private fit(): void {
    const a = this.o.host.getBoundingClientRect(), b = this.o.stage.getBoundingClientRect();
    if (!a.width || !b.width) return;
    this.view = { w: a.width, h: a.height, x: b.left - a.left, y: b.top - a.top, sw: b.width, sh: b.height };
    this.resize();
    this.draft();
  }

  private resize(): void {
    if (!this.canvas) return;
    this.canvas.width = Math.round(this.view.w * this.density);
    this.canvas.height = Math.round(this.view.h * this.density);
  }

  /** Set the plan out: one line, or HEL over LO on a phone. */
  private draft(): void {
    const gl = this.gl;
    if (!gl) return;
    const lines = this.view.sw < PHONE ? ['HEL', 'LO'] : ['HELLO'], was = this.walls;
    this.walls = [];
    let width = 0, letter = -1, yard = -1;
    lines.forEach((line, row) => {
      let x = 0;
      for (const c of line) {
        const glyph = GLYPHS[c];
        letter++;
        if (c === 'L' && yard < 0) yard = x; // he sleeps in the first L's corner
        for (const [wx, wy, w, d] of glyph.walls) this.walls.push({ letter, x: x + wx, y: row * LINE + wy, w, d, h: 0, v: 0 });
        x += glyph.width + LETTER_GAP;
      }
      width = Math.max(width, x - LETTER_GAP);
    });
    if (was.length === this.walls.length) this.walls.forEach((b, i) => { b.h = was[i].h; b.v = was[i].v; });
    this.plan = [width, (lines.length - 1) * LINE + DEPTH];
    this.seat = [yard + WALL + 0.14, 2.95];
    this.data = new Float32Array(this.walls.length * 5);

    this.mapBox = [-MAP_MARGIN, -MAP_MARGIN, this.plan[0] + MAP_MARGIN * 2, this.plan[1] + MAP_MARGIN * 2];
    const mw = Math.min(1024, Math.round(this.mapBox[2] * MAP_DENSITY));
    this.mapSize = [mw, Math.round((mw * this.mapBox[3]) / this.mapBox[2])];
    gl.bindTexture(gl.TEXTURE_2D, this.mapTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ...this.mapSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.clampTexture(gl);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mapFrame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.mapTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /* ---- events ------------------------------------------------------ */

  private onMove = (e: PointerEvent) => { this.pointer.x = e.clientX; this.pointer.y = e.clientY; this.pointer.on = true; };
  private onLift = (e: PointerEvent) => { if (e.pointerType !== 'mouse') this.pointer.on = false; };
  private onOut = (e: PointerEvent) => { if (!e.relatedTarget) this.pointer.on = false; };
  private onLost = () => { this.destroy(); this.o.onFail(); };

  private onSeen(e: IntersectionObserverEntry): void {
    cancelAnimationFrame(this.raf);
    if (e.isIntersecting) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
    const arrived = e.intersectionRatio >= 0.55 || e.intersectionRect.height > window.innerHeight * 0.6;
    if (arrived && !this.up) {
      this.up = true;
      this.clock = -0.5; // a beat as a plan first
      this.took = 0;
    } else if (!e.isIntersecting && this.up) { // gone from view: back to a plan, to be built again
      this.up = false;
      this.clock = this.took = this.tilt = this.tiltV = 0;
      for (const b of this.walls) b.h = b.v = 0;
    }
  }

  /* ---- a frame ------------------------------------------------------ */

  private frame = (now: number) => {
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    this.move(dt);
    this.draw();
    this.raf = requestAnimationFrame(this.frame);
  };

  /** The view: where the plan's centre is, its scale, and a screen point back on the ground. */
  private camera() {
    const { x, y, sw, sh } = this.view, [W, D] = this.plan;
    const turn = PSI * this.tilt, height = Math.PI / 2 + (PHI - Math.PI / 2) * this.tilt;
    const c = Math.cos(turn), s = Math.sin(turn), sp = Math.sin(height), cp = Math.cos(height);
    const tall = (W * Math.sin(PSI) + D * Math.cos(PSI)) * Math.sin(PHI) + 3 * Math.cos(PHI);
    const scale = Math.min((sw * 0.97) / (W * Math.cos(PSI) + D * Math.sin(PSI)), (sh - 96) / Math.max(tall, D * 1.15));
    const ox = x + sw / 2, oy = y + (sh - 70) / 2 + this.tilt * scale * 0.7;
    const ground = (px: number, py: number): [number, number] => {
      const a = (px - ox) / scale, b = (py - oy) / scale / sp;
      return [a * c + b * s + W / 2, -a * s + b * c + D / 2];
    };
    return { c, s, sp, cp, scale, ox, oy, ground };
  }

  private move(dt: number): void {
    const still = this.o.reducedMotion, [W, D] = this.plan, { hill, lamp, t } = this;

    // A slower machine gets fewer pixels, not fewer frames.
    this.slow = ease(this.slow, dt, 1, dt);
    if (t > 1.5 && this.slow > 0.022 && this.density > 1) {
      this.density = Math.max(1, this.density - 0.25);
      this.slow = 0.016;
      this.resize();
    }

    if (still) this.tilt = this.up ? 1 : 0;
    else {
      this.tiltV += ((this.up ? 1 : 0) - this.tilt) * 26 * dt - this.tiltV * 8.6 * dt;
      this.tilt += this.tiltV * dt;
    }
    this.night = still ? Number(this.dark) : ease(this.night, this.dark ? 1 : 0, 4.5, dt);

    const r = this.o.host.getBoundingClientRect(), px = this.pointer.x - r.left, py = this.pointer.y - r.top;
    const over = this.pointer.on && px >= 0 && py >= 0 && px <= r.width && py <= r.height;
    const [mx, my] = over ? this.camera().ground(px, py) : [0, 0];
    // Left alone, the lamp hangs at the top left, as everywhere on the site, and drifts.
    const lx = over ? clamp(mx, -3, W + 3) : W * (0.28 + (still ? 0 : 0.2 * Math.sin(t * 0.3)));
    const ly = over ? clamp(my, -3.5, D + 3) : this.dark ? D + 0.6 : -1.6;
    lamp.x = ease(lamp.x, lx, still ? 99 : 7, dt);
    lamp.y = ease(lamp.y, ly, still ? 99 : 7, dt);

    // The swell follows the cursor with some weight, and sinks when it leaves.
    const swell = over && !still && this.took > 0;
    if (swell) {
      if (hill.h < 0.03) { hill.x = mx; hill.y = my + 0.9; }
      hill.x = ease(hill.x, mx, 9, dt);
      hill.y = ease(hill.y, my + 0.9, 9, dt);
    }
    hill.v += (((swell ? SWELL : 0) - hill.h) * 60 - hill.v * 10) * dt;
    hill.h = Math.max(0, hill.h + hill.v * dt);

    if (this.up) this.clock += dt;
    let standing = 0;
    this.walls.forEach((b, i) => {
      const go = this.up && (still || this.clock > 0.25 + b.letter * 0.12);
      if (still) b.h = go ? REST : 0;
      else {
        b.v += (((go ? REST : 0) - b.h) * 115 - b.v * 12.5) * dt;
        b.h = Math.max(0, b.h + b.v * dt);
      }
      if (go && b.h > REST - 0.1) standing++;
      this.data.set([b.x, b.y, b.w, b.d, b.h], i * 5);
    });
    if (this.up && !this.took && standing === this.walls.length) this.took = Math.max(this.clock, 0.01);
    this.say();
  }

  private say(): void {
    const phase = !this.up ? 'plan' : this.took ? 'standing' : 'rising';
    const seconds = Math.round(Math.max(0, this.took || this.clock) * 10) / 10, key = `${phase}${seconds}`;
    if (key === this.said) return;
    this.said = key;
    this.o.onState({ phase, seconds });
  }

  private draw(): void {
    const { gl, canvas, model, map, cat, hill, box, plan, seat, view, lamp } = this;
    if (!gl || !canvas) return;
    const cam = this.camera(), count = this.walls.length, show = clamp(this.tilt * 1.5 - 0.5, 0, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instances);
    gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.DYNAMIC_DRAW);

    // 1. the heights, from above
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mapFrame);
    gl.viewport(0, 0, ...this.mapSize);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(map.p);
    gl.uniform4fv(map.u.uMapBox, this.mapBox);
    gl.uniform3f(map.u.uSwell, hill.x, hill.y, hill.h);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, box.top, count);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.mapTex);
    gl.generateMipmap(gl.TEXTURE_2D);

    const light = ({ p, u }: Program) => {
      gl.useProgram(p);
      gl.uniform4f(u.uCam, cam.ox, cam.oy, cam.scale, this.night);
      gl.uniform4f(u.uTilt, cam.c, cam.s, cam.sp, cam.cp);
      gl.uniform2fv(u.uPlan, plan);
      gl.uniform2f(u.uView, view.w, view.h);
      gl.uniform1i(u.uMap, 0);
      gl.uniform4fv(u.uMapBox, this.mapBox);
      gl.uniform3f(u.uLamp, lamp.x, lamp.y, 6.2 - 1.9 * this.night);
    };

    // 2. the model, then the ground
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    light(model);
    gl.uniform3f(model.u.uCat, seat[0] + CAT_WIDTH / 2, seat[1], this.catReady ? show : 0);
    gl.uniform3f(model.u.uSwell, hill.x, hill.y, hill.h);
    gl.uniform1f(model.u.uDensity, canvas.height / view.h);
    gl.uniform1f(model.u.uGround, 0);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, box.all, count);
    gl.uniform1f(model.u.uGround, 1);
    gl.drawArraysInstanced(gl.TRIANGLES, box.all, 6, 1);

    // 3. Yogurt, breathing
    if (!this.catReady || !show) return;
    const [cw, ch] = this.o.cat.size, breath = this.o.reducedMotion ? 1 : 1 + Math.sin(this.t * 1.6) * 0.016;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    light(cat);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.catTex);
    gl.uniform1i(cat.u.uTex, 1);
    gl.uniform4f(cat.u.uSeat, seat[0], seat[1], CAT_WIDTH, ((CAT_WIDTH * ch) / cw) * breath);
    gl.uniform1f(cat.u.uShow, show);
    gl.drawArraysInstanced(gl.TRIANGLES, box.all, 6, 1);
    gl.activeTexture(gl.TEXTURE0);
  }
}
