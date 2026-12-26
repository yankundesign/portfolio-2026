/** Shaders for the notebook's cover (wheatField.ts): the marks, then the cloth they are painted on. */

const NOISE = `
float hash(float n) { return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
float noise(float x) { float i = floor(x), f = x - i; return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); float n = i.x + i.y * 57.;
  return mix(mix(hash(n), hash(n + 1.), f.x), mix(hash(n + 57.), hash(n + 58.), f.x), f.y);
}`;

/** A mark: a strip walked from its foot, turning a little more at every step. An ear (kind 3) turns near its top. */
export const MARK_VERT = `#version 300 es
in vec2 aAt;      // across (−1 to 1), and along the mark (0 to 1)
in vec4 aFoot;    // where it starts, its length, half its width (board units)
in vec4 aKind;    // what made it, how full its ink is, its place in the noise, how much of it is the ear
in vec4 aPose;    // its angle at the foot and at the tip, its bow toward the reader, how much of it is drawn
in vec3 aHand;    // how far it is moved, how far it is bent
uniform vec2 uBoard; uniform float uPx;
out vec2 vAt; flat out int vKind; flat out float vTone, vSeed, vBent, vHalf, vTall, vEar;
void main() {
  float up = aAt.y * 1.03 - .015, step = up / 10.;
  bool ear = aKind.x > 2.5 && aKind.x < 3.5;
  vec2 p = vec2(0.), way = vec2(0., -1.);
  for (int i = 0; i <= 10; i++) {
    float m = i == 10 ? up : (float(i) + .5) * step, a = mix(aPose.x, aPose.y, ear ? pow(max(m, 0.), 2.6) : m), z = aPose.z * (.15 + 1.35 * m);
    way = vec2(sin(a) * cos(z), -cos(a) * cos(z) + .28 * sin(z));
    if (i < 10) p += way * step;
  }
  way = normalize(way + vec2(0., -1e-4));
  vKind = int(aKind.x + .5);
  float tall = aFoot.z * aPose.w, reach = aFoot.w * 1.3 + 1.2 / uPx;
  vec2 at = aFoot.xy + aHand.xy + p * tall + vec2(-way.y, way.x) * aAt.x * reach;
  vAt = vec2(aAt.x * reach / aFoot.w, up * tall / aFoot.w);
  vTone = aKind.y; vSeed = aKind.z; vEar = aKind.w; vBent = aHand.z; vHalf = aFoot.w * uPx; vTall = tall / aFoot.w;
  if (aPose.w < .004) at = vec2(-50.);
  gl_Position = vec4(at / uBoard * 2. - 1., 0., 1.);
}`;

/**
 * What a mark looks like. Red: how hard it pressed. Green: how far it is bent. Blue: how full its ink is.
 * Alpha: what it covers, which for an ear is a little more than itself, so a thin line of cloth shows around it.
 * 0 a dry brush · 1 a dab · 2 a pen · 3 an ear drawn grain by grain, on its stem · 4 no paint: it lifts what is under it
 */
export const MARK_FRAG = `#version 300 es
precision highp float; precision highp int;
in vec2 vAt; flat in int vKind; flat in float vTone, vSeed, vBent, vHalf, vTall, vEar; out vec4 o;
${NOISE}
void main() {
  float x = vAt.x, y = vAt.y, t = clamp(y / max(vTall, .001), 0., 1.), p = 0., halo = 0.;
  float foot = clamp((y - .5 * x * x) * vHalf + .5, 0., 1.);
  if (vKind == 0) {
    float w = mix(1.02, .70, smoothstep(.1, 1., t)) * (.93 + .14 * noise(y * .22 + vSeed));
    float edge = w * (.90 + .17 * noise(y * .8 + vSeed + (x > 0. ? 40. : 0.)));
    p = clamp((edge - abs(x)) * vHalf + .5, 0., 1.) * foot;
    float hair = noise(x * 4.5 + vSeed * 3.), end = vTall - .2 - 2. * hair * hair;
    p *= 1. - smoothstep(end - .5, end + .5, y);
    float gap = noise(vec2(x * 5. + vSeed, y * .12)), dry = .56 * smoothstep(.55, 1., t);
    p *= 1. - .8 * smoothstep(gap, gap + .25, dry);
    p *= (.98 - .30 * t) * (.86 + .22 * noise(y * .15 + vSeed * 5.));
  } else if (vKind == 1) {
    vec2 q = vec2(x, y / max(vTall, .001) * 2. - 1.);
    float r = length(q) / (.80 + .34 * noise(q / max(length(q), .01) * 1.2 + vSeed * 3.));
    p = clamp((1. - r) * vHalf * .9 + .5, 0., 1.) * (.84 + .22 * noise(vSeed * 7.));
  } else if (vKind == 2) {
    float w = .95 * (.80 + .36 * noise(y * .12 + vSeed));
    p = clamp((w - abs(x)) * vHalf + .55, 0., 1.) * foot * clamp((vTall - y) * vHalf + .5, 0., 1.);
    p *= (.96 - .22 * t) * (.80 + .3 * noise(y * .07 + vSeed * 5.));
  } else if (vKind == 3) {
    float up = y - (1. - vEar) * vTall, ear = vTall * vEar, stem = max(.095, .62 / vHalf), g = abs(x), below = step(up, .5);
    p = clamp((stem - g) * vHalf + .5, 0., 1.) * foot * (.70 + .2 * noise(y * .1 + vSeed)) * below;
    halo = clamp((stem + .2 - g) * vHalf + .5, 0., 1.) * foot * below;
    if (up > -.6) {
      const float P = 1.06; // from one grain to the next on its side, in half widths
      for (int q = 0; q < 6; q++) {
        float s = q < 3 ? -1. : 1., late = q < 3 ? 0. : .5, k = floor(up / P - late) + float(q % 3 - 1), cy = (k + .5 + late) * P;
        if (cy < .2 || cy > ear - .5) continue;
        float h = hash(k * 3.1 + s * 7. + floor(vSeed * 11.)), h2 = hash(h * 91.), at = cy / ear;
        float big = mix(.74, 1., smoothstep(0., .22, at)) * mix(1., .62, smoothstep(.5, 1., at)) * (.88 + .24 * h2), a = s * (.40 + .34 * (h - .5));
        vec2 d = vec2(x, up) - vec2(s * (.42 + .1 * (h2 - .5)) * big, cy + .24 * (h - .5)), way = vec2(sin(a), cos(a));
        float r = length(vec2(dot(d, way) / .72, dot(d, vec2(way.y, -way.x)) / .37)) / big;
        p = max(p, clamp((1. - r) * .37 * big * vHalf + .5, 0., 1.) * (.80 + .22 * h));
      }
      vec2 d = vec2(x, up - ear + .5); // the last grain, at the tip
      p = max(p, clamp((1. - length(d / vec2(.26, .62))) * .26 * vHalf + .5, 0., 1.) * .9);
      float w = 1.22 * mix(.80, 1., smoothstep(0., .25, up / ear)) * mix(1., .60, smoothstep(.5, 1., up / ear));
      halo = max(halo, clamp((w - g) * vHalf + .5, 0., 1.) * smoothstep(-.3, 0., up) * (1. - smoothstep(.1, .4, up - ear)));
    }
  } else {
    halo = clamp((1. - abs(x)) * vHalf + .5, 0., 1.) * clamp(y * vHalf + .5, 0., 1.) * clamp((vTall - y) * vHalf + .5, 0., 1.);
  }
  o = vec4(p, p * vBent, p * vTone, max(p, halo));
}`;

export const BOARD_VERT = `#version 300 es
in vec2 aAt; out vec2 v;
void main() { v = vec2(aAt.x * .5 + .5, 1. - aAt.y); gl_Position = vec4(aAt.x, aAt.y * 2. - 1., 0., 1.); }`;

/** The cloth, from its photograph: paint sits on the threads first, then between them, and the cursor is the lamp. */
export const BOARD_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uCloth, uMarks, uType; uniform vec2 uBoard; uniform vec3 uLamp; uniform float uPower;
in vec2 v; out vec4 o;
const vec3 PAPER = vec3(.930, .910, .858), QUIET = vec3(.520, .565, .690);
float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
void main() {
  vec4 c = texture(uCloth, v);
  float thread = clamp((lum(c.rgb) - lum(textureLod(uCloth, v, 3.5).rgb)) * 34., -1., 1.);
  vec3 L = vec3(uLamp.xy - v * uBoard, uLamp.z);
  float near = 1. / (1. + dot(L, L) / 4200.), under = uPower * exp(-dot(L.xy, L.xy) / 420.);
  vec3 mark = texture(uMarks, v).rgb;
  float type = texture(uType, v).r, press = max(mark.r, type);
  float bare = .40 - .30 * thread, cover = smoothstep(bare - .20, bare + .24, press) * step(.02, press), dense = smoothstep(.5, 1.05, press);
  // the marks are ink thinned with paper, some less than others; they come up to paper under the lamp, and a little where they are bent
  float over = 1. / max(mark.r, .05), lit = clamp(mark.b * over + .62 * under + .42 * mark.g * over, 0., .92);
  vec3 paint = mix(mix(QUIET, PAPER, lit), PAPER, smoothstep(.0, .12, type - mark.r)) * (.885 + .055 * thread + .06 * dense);
  vec3 col = mix(c.rgb, paint, cover * mix(.90, .985, dense));
  col *= mix(1., .90 + .36 * near, uPower * (1. - .75 * cover));
  col *= mix(.94, 1., mix(1., near, uPower * cover));
  o = vec4(clamp(col, 0., 1.) * c.a, c.a);
}`;
