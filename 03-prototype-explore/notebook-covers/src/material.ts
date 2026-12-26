/**
 * The cover's one material: the real cloth board, what is on it, and the lamp.
 *
 * Four maps in board units (100 × 135.2):
 *  - paint: how hard the brush, pencil or stamp pressed. The weave decides what shows.
 *  - relief: how high the surface is. Under 0 is pressed in, over 0 stands up. The lamp lights it and it casts a shadow.
 *  - top: things laid on the cloth that are not cloth (paper, thread), with their own colour.
 * All seven covers are this material; they differ only in what they put in the maps.
 */
import clothUrl from '../../../site/public/notebook/cover-archive.webp?inline';
import { Brush } from './brush';

export const BW = 100;
export const BH = 135.2;
/** Map px to a board unit: the brush's, and the relief's. */
const KB = 6;
const KR = 7;

const VERT = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = vec2(a.x, 1. - a.y); gl_Position = vec4(a * 2. - 1., 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uCloth, uBrush, uType, uRelief, uTop;
uniform vec3 uLamp, uQuiet; uniform vec2 uRel; uniform float uPower;
in vec2 v; out vec4 o;
const vec2 B = vec2(100., 135.2);
const vec3 PAINT = vec3(.930, .910, .858);
float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
float H(vec2 p) { return texture(uRelief, p / B).r * uRel.x + uRel.y; }
float thread(vec2 q) { return lum(texture(uCloth, q).rgb) - lum(textureLod(uCloth, q, 3.5).rgb); }
void main() {
  vec4 c = texture(uCloth, v);
  vec2 p = v * B;
  // the weave: each thread, from the photograph itself
  float w = clamp(thread(v) * 34., -1., 1.);
  float h = H(p), pressed = smoothstep(.0, .30, -h);
  // the lamp
  vec3 L = vec3(uLamp.xy - p, uLamp.z);
  float d = length(L); vec3 l = L / d;
  float near = 1. / (1. + d * d / 4200.);
  // slopes of the relief
  float e = .17;
  vec2 g = vec2(H(p + vec2(e, 0.)) - H(p - vec2(e, 0.)), H(p + vec2(0., e)) - H(p - vec2(0., e))) / (2. * e);
  vec3 n = normalize(vec3(-g * .95, 1.));
  float lit = dot(n, l) - l.z;
  // what stands between here and the lamp
  vec2 dir = normalize(L.xy + 1e-4); float rise = max(.22, l.z / max(.15, length(l.xy))), hide = 0.;
  for (int i = 1; i <= 14; i++) { float s = float(i) * .24; hide = max(hide, H(p + dir * s) - h - s * rise); }
  float shade = 1. - .55 * smoothstep(.0, .26, hide);

  // the cloth: flatter and a little darker where it was pressed
  vec3 soft = textureLod(uCloth, v, 2.5).rgb;
  vec3 col = mix(c.rgb, soft * .70, pressed * .86);
  // paint sits on the threads first, then between them
  vec3 ty = texture(uType, v).rgb;
  float P = max(texture(uBrush, v).r, ty.r);
  float t = .40 - .30 * w, cover = smoothstep(t - .20, t + .24, P) * step(.02, P);
  float dense = smoothstep(.5, 1.05, P);
  // what is set in red is laid in the quiet colour, and comes up to paper under the lamp
  float under = uPower * exp(-dot(L.xy, L.xy) / 420.);
  vec3 pot = mix(PAINT, mix(uQuiet, PAINT, .62 * under), clamp((ty.r - ty.b) / max(ty.r, .004), 0., 1.));
  vec3 paint = pot * (.885 + .055 * w + .06 * dense);
  col = mix(col, paint, cover * mix(.90, .985, dense));
  // paper and thread
  vec4 top = texture(uTop, v);
  col = col * (1. - top.a) + top.rgb;
  float pale = max(cover, top.a);

  // light: the board lifts toward the lamp, slopes catch it, hollows keep their shadow
  float glow = uPower * near;
  col *= mix(1., .90 + .36 * near, uPower * (1. - .75 * pale));
  col *= mix(.94, 1., mix(1., near, uPower * pale));
  col *= clamp(1. + lit * mix(1.55, .85, pale), .4, 1.7);
  col += vec3(.135, .165, .26) * max(lit, 0.) * (1. - pale) * (.45 + .75 * glow);
  col *= mix(1., shade, mix(1., .75, pale));
  o = vec4(clamp(col, 0., 1.) * c.a, c.a);
}`;

let cloth: Promise<HTMLImageElement> | null = null;
const loadCloth = () => (cloth ??= (async () => { const i = new Image(); i.src = clothUrl; await i.decode(); return i; })());

const sheet = (w: number, h: number, k: number, back: string | null) => {
  const c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d', { willReadFrequently: back === '#808080' })!;
  if (back) { g.fillStyle = back; g.fillRect(0, 0, c.width, c.height); }
  g.scale(c.width / w, c.height / h);
  return g;
};

export class Board {
  readonly canvas: HTMLCanvasElement;
  /** Stamped or moving paint, white on black, in board units. */
  readonly type: CanvasRenderingContext2D;
  /** Mid grey is the cloth; darker is pressed in, lighter stands up. In board units. */
  readonly relief: CanvasRenderingContext2D;
  /** Paper and thread, in board units. */
  readonly top: CanvasRenderingContext2D;
  readonly brush: Brush;
  /** Where the lamp is, in board units, and how high. */
  lamp = { x: 22, y: -6, z: 30, on: 0.55 };
  /** The quiet paint: ink thinned into paper. Used for whatever is stamped in red. */
  quiet: [number, number, number] = [0.93, 0.91, 0.858];
  /** What handling has done to the brush's paint: how much is left of it, and what is rubbed up elsewhere. Map px of the brush. */
  wear: { left: Float32Array; up: Float32Array } | null = null;
  private moving = false;
  private gl: WebGL2RenderingContext;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private tex: WebGLTexture[] = [];
  private ready = false;

  constructor(canvas: HTMLCanvasElement, px: number, seed: number) {
    this.canvas = canvas;
    canvas.width = Math.round(px); canvas.height = Math.round((px * BH) / BW);
    const S = canvas.width / BW;
    this.type = sheet(BW, BH, S, '#000');
    this.relief = sheet(BW, BH, KR, '#808080');
    this.top = sheet(BW, BH, S, null);
    this.brush = new Brush({ k: KB, w: BW, h: BH, seed });
    const gl = (this.gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true })!);
    const p = gl.createProgram()!;
    for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const sh = gl.createShader(k)!;
      gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uCloth', 'uBrush', 'uType', 'uRelief', 'uTop', 'uLamp', 'uPower', 'uQuiet', 'uRel']) this.u[n] = gl.getUniformLocation(p, n);
    ['uCloth', 'uBrush', 'uType', 'uRelief', 'uTop'].forEach((n, i) => {
      gl.uniform1i(this.u[n], i);
      this.tex[i] = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[i]);
      for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    });
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  async load(): Promise<void> {
    const im = await loadCloth(), gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.ready = true;
    this.brushed(); this.typed(); if (this.moving) this.carved(); else this.shaped(); this.topped();
  }

  // ─── what changed ───

  private bytes: Uint8Array | null = null;
  brushed(): void {
    const { gl, brush } = this, n = brush.pressure.length, A = (this.bytes ??= new Uint8Array(n)), P = brush.pressure;
    const wear = this.wear;
    for (let i = 0; i < n; i++) { const p = wear ? Math.max(P[i] * wear.left[i], wear.up[i]) : P[i]; A[i] = p >= 1.18 ? 255 : p * 216; }
    gl.activeTexture(gl.TEXTURE1); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, brush.W, brush.H, 0, gl.RED, gl.UNSIGNED_BYTE, A);
  }

  typed(): void { this.put(2, this.type.canvas, false); }
  topped(): void { this.put(4, this.top.canvas, true); }

  private put(i: number, c: HTMLCanvasElement, pre: boolean) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  }

  /** The relief, from the grey sheet: ±1 unit high, its edges rounded by `r` map px. */
  shaped(r = 1): void {
    const { gl } = this, c = this.relief.canvas, W = c.width, H = c.height, A = this.relief.getImageData(0, 0, W, H).data;
    let a = new Float32Array(W * H), b = new Float32Array(W * H);
    for (let i = 0; i < a.length; i++) a[i] = (A[i * 4] - 128) / 127;
    for (let pass = 0; pass < (r ? 2 : 0); pass++) {
      for (let y = 0; y < H; y++) { const o = y * W; let s = 0; for (let x = -r; x <= r; x++) s += a[o + Math.max(0, x)]; for (let x = 0; x < W; x++) { b[o + x] = s / (2 * r + 1); s += a[o + Math.min(W - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
      for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[Math.max(0, y) * W + x]; for (let y = 0; y < H; y++) { a[y * W + x] = s / (2 * r + 1); s += b[Math.min(H - 1, y + r + 1) * W + x] - b[Math.max(0, y - r) * W + x]; } }
    }
    gl.activeTexture(gl.TEXTURE3);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, W, H, 0, gl.RED, gl.FLOAT, a);
    gl.uniform2f(this.u.uRel, 1, 0);
  }

  /** The relief as it stands on its sheet, edges already soft: cheap enough to do every frame. */
  carved(): void {
    this.moving = true;
    if (!this.ready) return;
    this.put(3, this.relief.canvas, false);
    this.gl.uniform2f(this.u.uRel, 255 / 127, -128 / 127);
  }

  draw(): void {
    if (!this.ready) return;
    const { gl, u, lamp } = this;
    gl.uniform3f(u.uLamp, lamp.x, lamp.y, lamp.z);
    gl.uniform1f(u.uPower, lamp.on);
    gl.uniform3f(u.uQuiet, ...this.quiet);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  destroy(): void { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }

  // ─── setting type ───

  /** Stamp a line of type on the cloth (or, with `g`, on another sheet). Sizes and places in board units. */
  set(text: string, x: number, y: number, font: string, size: number, o: { g?: CanvasRenderingContext2D; track?: number; align?: CanvasTextAlign; fill?: string } = {}): number {
    const { g = this.type, track = 0, align = 'left', fill = '#fff' } = o;
    g.save();
    // set large and scaled down: some browsers round small font sizes
    g.translate(x, y); g.scale(size / 100, size / 100);
    g.font = font.replace('$', '100px'); g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = fill;
    (g as unknown as { letterSpacing: string }).letterSpacing = `${track * 100}px`;
    (g as unknown as { fontKerning: string }).fontKerning = 'normal';
    g.fillText(text, 0, 0);
    const w = (g.measureText(text).width * size) / 100;
    g.restore();
    return w;
  }
}
