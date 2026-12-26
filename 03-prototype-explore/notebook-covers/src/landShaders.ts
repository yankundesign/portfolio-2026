/** Shaders for round four (land.ts): the marks, then the cloth they are painted on. After grassFieldShaders.ts. */

const NOISE = `
float hash(float n) { return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
float noise(float x) { float i = floor(x), f = x - i; return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); float n = i.x + i.y * 57.;
  return mix(mix(hash(n), hash(n + 1.), f.x), mix(hash(n + 57.), hash(n + 58.), f.x), f.y);
}`;

/** A mark: a strip walked from its foot, turning a little more at every step. */
export const MARK_VERT = `#version 300 es
in vec2 aAt;      // across (−1 to 1), and along the mark (0 to 1)
in vec4 aFoot;    // where it starts, its length, half its width (board units)
in vec4 aKind;    // what made it, how full its ink is, its place in the noise, how far one load of paint goes
in vec4 aPose;    // its angle at the foot and at the tip, its bow toward the reader, how much of it is drawn
in vec4 aHand;    // how far it is moved, how far it is bent, how wet it is
uniform vec2 uBoard; uniform float uPx;
out vec2 vAt; flat out int vKind; flat out float vTone, vSeed, vBent, vHalf, vTall, vLoad;
void main() {
  float up = aAt.y * 1.03 - .015, step = up / 10.;
  vec2 p = vec2(0.), way = vec2(0., -1.);
  for (int i = 0; i <= 10; i++) {
    float m = i == 10 ? up : (float(i) + .5) * step, a = mix(aPose.x, aPose.y, aKind.x > 7.5 && aKind.x < 8.5 ? pow(max(m, 0.), 2.6) : m), z = aPose.z * (.15 + 1.35 * m);
    way = vec2(sin(a) * cos(z), -cos(a) * cos(z) + .28 * sin(z));
    if (i < 10) p += way * step;
  }
  way = normalize(way + vec2(0., -1e-4));
  vKind = int(aKind.x + .5);
  float tall = aFoot.z * aPose.w, reach = aFoot.w * 1.3 + 1.2 / uPx;
  vec2 at = aFoot.xy + aHand.xy + p * tall + vec2(-way.y, way.x) * aAt.x * reach;
  vAt = vec2(aAt.x * reach / aFoot.w, up * tall / aFoot.w);
  vTone = aKind.y; vSeed = aKind.z; vBent = aHand.z; vHalf = aFoot.w * uPx; vTall = tall / aFoot.w; vLoad = aKind.w + aHand.w;
  if (aPose.w < .004) at = vec2(-50.);
  gl_Position = vec4(at / uBoard * 2. - 1., 0., 1.);
}`;

/**
 * What a mark looks like. Red: how hard it pressed. Green: how far it is bent. Blue: how full its ink is. Alpha: shade.
 * 0 the brush (as on Field) · 1 a dab · 2 a loaded stroke, pulled until it is dry · 4 a pen · 5 an ear of wheat on its stem · 6 a coat · 7 a shadow
 * 8 an ear drawn grain by grain · 9 no paint: it lifts what is under it
 * With uOver, a mark covers the ones before it, and an ear keeps a thin line of cloth around itself.
 */
export const MARK_FRAG = `#version 300 es
precision highp float; precision highp int;
in vec2 vAt; flat in int vKind; flat in float vTone, vSeed, vBent, vHalf, vTall, vLoad; uniform float uOver; out vec4 o;
${NOISE}
void main() {
  float x = vAt.x, y = vAt.y, t = clamp(y / max(vTall, .001), 0., 1.), side = x > 0. ? 40. : 0., p = 0., halo = 0.;
  float foot = clamp((y - .5 * x * x) * vHalf + .5, 0., 1.);
  if (vKind == 0) {
    float w = mix(1.02, .70, smoothstep(.1, 1., t)) * (.93 + .14 * noise(y * .22 + vSeed));
    float edge = w * (.90 + .17 * noise(y * .8 + vSeed + side));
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
    float w = .97 * (.975 + .05 * noise(y * .16 + vSeed)) * (.965 + .07 * noise(y * .7 + vSeed + side));
    p = clamp((w - abs(x)) * vHalf + .5, 0., 1.);
    float hair = noise(x * 7. + vSeed * 3.), fine = noise(x * 21. + vSeed * 7.), hold = .55 * hair + .45 * fine;
    // set down round, a bristle or two ahead of the rest
    p *= clamp((y - .95 * x * x - .12 * fine) * vHalf * .8 + .5, 0., 1.);
    // every bristle carries its own load; what is left of it goes on the threads, then only on their tops
    float run = vLoad * (.62 + 1.05 * hold), left = 1. - smoothstep(.09 + run * .22, .16 + run * 1.2, t);
    float streak = .75 + .25 * noise(vec2(x * 16. + vSeed, y * .05));
    float ghost = (.40 * hold + .10) * (1. - smoothstep(.45, .99, t + .16 * (fine - .5)));
    p *= max(left * (1.04 - .12 * hold), ghost) * mix(streak, 1., left);
    float end = .985 - .08 * fine - .05 * hair; p *= 1. - smoothstep(end - .03, end, t);
  } else if (vKind == 4) {
    float w = .95 * (.80 + .36 * noise(y * .12 + vSeed));
    p = clamp((w - abs(x)) * vHalf + .55, 0., 1.) * foot * clamp((vTall - y) * vHalf + .5, 0., 1.);
    p *= (.96 - .22 * t) * (.80 + .3 * noise(y * .07 + vSeed * 5.));
  } else if (vKind == 5) {
    float from = .56 + .1 * hash(floor(vSeed * 13.)), e = (t - from) / (1. - from), stem = max(.115, .75 / vHalf);
    p = clamp((stem - abs(x)) * vHalf + .5, 0., 1.) * foot * .86 * step(e, .97);
    if (e > 0.) {
      float w = .96 * pow(sin(3.1416 * pow(clamp(e, 0., 1.), .72)), .62), g = abs(x);
      float grain = fract(e * 6.5 - g * .95 + (x > 0. ? .5 : 0.)), cut = smoothstep(.0, .14, grain) * (1. - smoothstep(.80, .97, grain));
      float ear = clamp((w * (.86 + .22 * grain) - g) * vHalf + .5, 0., 1.) * mix(cut, 1., .12 + .5 * smoothstep(5., 2., vHalf));
      p = max(p * step(e, .4), ear);
    }
  } else if (vKind == 6) {
    float w = mix(.98, .60, smoothstep(0., .86, t)) * (1. - .75 * smoothstep(.86, 1.04, t));
    p = clamp((w - abs(x)) * vHalf + .5, 0., 1.) * clamp(y * vHalf + .5, 0., 1.);
  } else if (vKind == 8) {
    float up = y - (1. - vLoad) * vTall, ear = vTall * vLoad, stem = max(.095, .62 / vHalf), g = abs(x);
    p = clamp((stem - g) * vHalf + .5, 0., 1.) * foot * (.70 + .2 * noise(y * .1 + vSeed)) * step(up, .5);
    halo = clamp((stem + .2 - g) * vHalf + .5, 0., 1.) * foot * step(up, .5);
    if (up > -.6) {
      const float P = 1.06;
      for (int q = 0; q < 6; q++) {
        float s = q < 3 ? -1. : 1., half_ = q < 3 ? 0. : .5, k = floor(up / P - half_) + float(q % 3 - 1), cy = (k + .5 + half_) * P;
        if (cy < .2 || cy > ear - .5) continue;
        float h = hash(k * 3.1 + s * 7. + floor(vSeed * 11.)), h2 = hash(h * 91.), at = cy / ear;
        float big = mix(.74, 1., smoothstep(0., .22, at)) * mix(1., .62, smoothstep(.5, 1., at)) * (.88 + .24 * h2), a = s * (.40 + .34 * (h - .5));
        vec2 d = vec2(x, up) - vec2(s * (.42 + .1 * (h2 - .5)) * big, cy + .24 * (h - .5)), way = vec2(sin(a), cos(a));
        float r = length(vec2(dot(d, way) / .72, dot(d, vec2(way.y, -way.x)) / .37)) / big, in_ = (1. - r) * .37 * big * vHalf;
        p = max(p, clamp(in_ + .5, 0., 1.) * (.80 + .22 * h));
      }
      vec2 d = vec2(x, up - ear + .5); p = max(p, clamp((1. - length(d / vec2(.26, .62))) * .26 * vHalf + .5, 0., 1.) * .9);
      float w = 1.22 * mix(.80, 1., smoothstep(0., .25, up / ear)) * mix(1., .60, smoothstep(.5, 1., up / ear));
      halo = max(halo, clamp((w - g) * vHalf + .5, 0., 1.) * smoothstep(-.3, 0., up) * smoothstep(.4, .1, up - ear));
    }
  } else if (vKind == 9) {
    o = vec4(0., 0., 0., uOver * clamp((1. - abs(x)) * vHalf + .5, 0., 1.) * clamp(y * vHalf + .5, 0., 1.) * clamp((vTall - y) * vHalf + .5, 0., 1.)); return;
  } else {
    float w = mix(.95, .5, t);
    p = clamp((w - abs(x)) * vHalf * .6 + .5, 0., 1.) * foot * (1. - smoothstep(.55, 1., t));
    o = vec4(0., 0., 0., p); return;
  }
  o = vec4(p, p * vBent, p * vTone, uOver * max(p, halo));
}`;

export const CLOTH_VERT = `#version 300 es
in vec2 aAt; out vec2 v;
void main() { v = vec2(aAt.x * .5 + .5, 1. - aAt.y); gl_Position = vec4(aAt.x, aAt.y * 2. - 1., 0., 1.); }`;

/** The cloth, from its photograph: a wash soaks in, paint sits on the threads first and then between them, and the cursor is the lamp. */
export const CLOTH_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uCloth, uMarks, uType, uWash; uniform vec2 uBoard; uniform vec3 uLamp; uniform float uPower, uWet;
in vec2 v; out vec4 o;
const vec3 PAPER = vec3(.930, .910, .858), QUIET = vec3(.520, .565, .690);
float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
void main() {
  vec4 c = texture(uCloth, v);
  float thread = clamp((lum(c.rgb) - lum(textureLod(uCloth, v, 3.5).rgb)) * 34., -1., 1.);
  vec3 L = vec3(uLamp.xy - v * uBoard, uLamp.z);
  float near = 1. / (1. + dot(L, L) / 4200.), under = uPower * exp(-dot(L.xy, L.xy) / 420.);
  vec4 mark = texture(uMarks, v);
  float type = texture(uType, v).r, press = max(mark.r, type);
  vec3 ground = c.rgb;
  if (uWet > 0.) {
    vec2 soak = texture(uWash, v).rg; float wash = soak.r * uWet;
    wash *= (1. - .82 * mark.a * soak.g) * (.86 + .26 * thread);
    ground = mix(ground, mix(QUIET, PAPER, .22 * under), wash);
  }
  float bare = .40 - .30 * thread, cover = smoothstep(bare - .20, bare + .24, press) * step(.02, press), dense = smoothstep(.5, 1.05, press);
  // the marks are ink thinned with paper, some less than others; they come up to paper under the lamp, and a little where they are bent
  float over = 1. / max(mark.r, .05), lit = clamp(mark.b * over + .62 * under + .42 * mark.g * over, 0., .92);
  vec3 paint = mix(mix(QUIET, PAPER, lit), PAPER, smoothstep(.0, .12, type - mark.r)) * (.885 + .055 * thread + .06 * dense);
  vec3 col = mix(ground, paint, cover * mix(.90, .985, dense));
  col *= mix(1., .90 + .36 * near, uPower * (1. - .75 * cover));
  col *= mix(.94, 1., mix(1., near, uPower * cover));
  o = vec4(clamp(col, 0., 1.) * c.a, c.a);
}`;
