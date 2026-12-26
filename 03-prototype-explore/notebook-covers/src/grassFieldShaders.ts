/** Shaders for the notebook's cover (grassField.ts): the blades, then the cloth they are painted on. */

const NOISE = `
float hash(float n) { return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
float noise(float x) { float i = floor(x), f = x - i; return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); float n = i.x + i.y * 57.;
  return mix(mix(hash(n), hash(n + 1.), f.x), mix(hash(n + 57.), hash(n + 58.), f.x), f.y);
}`;

/** A blade: a strip walked up from its foot, turning a little more at every step. */
export const BLADE_VERT = `#version 300 es
in vec2 aAt;      // across (−1 to 1), and up the blade (0 to 1)
in vec4 aFoot;    // where it stands, its height, half its width (board units)
in vec4 aPose;    // its angle at the root and at the tip, its bow toward the reader, how much of it is drawn
in vec2 aHand;    // its place in the noise, how far it is bent
uniform vec2 uBoard; uniform float uPx;
out vec2 vAt; out float vSeed, vBent, vHalf, vTall;
void main() {
  float up = aAt.y * 1.03 - .015, step = up / 10.;
  vec2 p = vec2(0.), way = vec2(0., -1.);
  for (int i = 0; i <= 10; i++) {
    float m = i == 10 ? up : (float(i) + .5) * step, a = mix(aPose.x, aPose.y, m), z = aPose.z * (.15 + 1.35 * m);
    way = vec2(sin(a) * cos(z), -cos(a) * cos(z) + .28 * sin(z));
    if (i < 10) p += way * step;
  }
  way = normalize(way + vec2(0., -1e-4));
  float tall = aFoot.z * aPose.w, reach = aFoot.w * 1.3 + 1. / uPx;
  vec2 at = aFoot.xy + p * tall + vec2(-way.y, way.x) * aAt.x * reach;
  vAt = vec2(aAt.x * reach / aFoot.w, up * tall / aFoot.w);
  vSeed = aHand.x; vBent = aHand.y; vHalf = aFoot.w * uPx; vTall = tall / aFoot.w;
  gl_Position = vec4(at / uBoard * 2. - 1., 0., 1.);
}`;

/** The brush that made it: set down blunt, lifted dry. Red is how hard it pressed, green how far the blade is bent. */
export const BLADE_FRAG = `#version 300 es
precision highp float;
in vec2 vAt; in float vSeed, vBent, vHalf, vTall; out vec4 o;
${NOISE}
void main() {
  float x = vAt.x, y = vAt.y, t = clamp(y / max(vTall, .001), 0., 1.), side = x > 0. ? 40. : 0.;
  float half_ = mix(1.02, .70, smoothstep(.1, 1., t)) * (.93 + .14 * noise(y * .22 + vSeed));
  float edge = half_ * (.90 + .17 * noise(y * .8 + vSeed + side));
  float p = clamp((edge - abs(x)) * vHalf + .5, 0., 1.);
  p *= clamp((y - .5 * x * x) * vHalf + .5, 0., 1.);
  float hair = noise(x * 4.5 + vSeed * 3.), end = vTall - .2 - 2. * hair * hair;
  p *= 1. - smoothstep(end - .5, end + .5, y);
  float gap = noise(vec2(x * 5. + vSeed, y * .12)), dry = .56 * smoothstep(.55, 1., t);
  p *= 1. - .8 * smoothstep(gap, gap + .25, dry);
  p *= (.98 - .30 * t) * (.86 + .22 * noise(y * .15 + vSeed * 5.));
  o = vec4(p, p * vBent, 0., 1.);
}`;

export const BOARD_VERT = `#version 300 es
in vec2 aAt; out vec2 v;
void main() { v = vec2(aAt.x * .5 + .5, 1. - aAt.y); gl_Position = vec4(aAt.x, aAt.y * 2. - 1., 0., 1.); }`;

/** The cloth, from its photograph: paint sits on the threads first, then between them, and the cursor is the lamp. */
export const BOARD_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uCloth, uBlades, uType; uniform vec2 uBoard; uniform vec3 uLamp; uniform float uPower;
in vec2 v; out vec4 o;
const vec3 PAPER = vec3(.930, .910, .858), QUIET = vec3(.520, .565, .690);
float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
void main() {
  vec4 c = texture(uCloth, v);
  float thread = clamp((lum(c.rgb) - lum(textureLod(uCloth, v, 3.5).rgb)) * 34., -1., 1.);
  vec3 L = vec3(uLamp.xy - v * uBoard, uLamp.z);
  float near = 1. / (1. + dot(L, L) / 4200.), under = uPower * exp(-dot(L.xy, L.xy) / 420.);
  vec2 blade = texture(uBlades, vec2(v.x, v.y)).rg;
  float type = texture(uType, v).r, press = max(blade.r, type);
  float bare = .40 - .30 * thread, cover = smoothstep(bare - .20, bare + .24, press) * step(.02, press), dense = smoothstep(.5, 1.05, press);
  // the blades are ink thinned with paper; they come up to paper under the lamp, and a little where they are bent
  float lit = clamp(.62 * under + .42 * blade.g / max(blade.r, .05), 0., .85);
  vec3 paint = mix(mix(QUIET, PAPER, lit), PAPER, smoothstep(.0, .12, type - blade.r)) * (.885 + .055 * thread + .06 * dense);
  vec3 col = mix(c.rgb, paint, cover * mix(.90, .985, dense));
  col *= mix(1., .90 + .36 * near, uPower * (1. - .75 * cover));
  col *= mix(.94, 1., mix(1., near, uPower * cover));
  o = vec4(clamp(col, 0., 1.) * c.a, c.a);
}`;
