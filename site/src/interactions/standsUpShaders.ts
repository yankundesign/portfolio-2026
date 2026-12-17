/**
 * The shaders for StandsUp (standsUp.ts): a card model on a drawn plan, lit by
 * one lamp.
 *
 * Space is in modules of the plan: x across, y down the page, z up. The view is
 * parallel (an axonometric), so a module is the same length everywhere.
 */

/** The height that white stands for in the height map. */
const MAP_HEIGHT = 4;
const H = MAP_HEIGHT.toFixed(1);

const HEAD = `#version 300 es
precision highp float;
uniform vec4 uCam;    // the plan's centre in px, px per module, night (0 to 1)
uniform vec4 uTilt;   // cos and sin of the turn, sin and cos of the view's height
uniform vec2 uPlan;   // the plan's size
uniform vec2 uView;   // the canvas in px
`;

const PROJECT = `
vec4 project(vec3 p) {
  vec2 a = p.xy - uPlan * .5;
  vec2 r = vec2(a.x * uTilt.x - a.y * uTilt.y, a.x * uTilt.y + a.y * uTilt.x);
  vec2 s = uCam.xy + vec2(r.x, r.y * uTilt.z - p.z * uTilt.w) * uCam.z;
  float d = r.y * uTilt.w + p.z * uTilt.z;
  return vec4(s / uView * vec2(2, -2) + vec2(-1, 1), -d * .02, 1.);
}
`;

/* A wall's height where it stands: its own, and the swell under the cursor. */
const RISE = `
uniform vec3 uSwell;
float rise(vec2 p, float h) {
  vec2 d = p - uSwell.xy;
  return h * (1. + uSwell.z * exp(-dot(d, d) / 4.6));
}
`;

const LIGHT = `
uniform sampler2D uMap;
uniform vec4 uMapBox;
uniform vec3 uLamp;
const vec3 INK = vec3(.086, .149, .369), PAPER = vec3(.957, .945, .918), DEEP = vec3(.040, .071, .188);

float heightAt(vec2 p, float lod) { return textureLod(uMap, (p - uMapBox.xy) / uMapBox.zw, lod).r * ${H}; }
float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }

/* How much of the lamp reaches a point. It walks the height map toward the lamp
 * and keeps the narrowest gap; the further it has gone, the wider the cone it
 * looks through, so a shadow softens with distance. */
float shade(vec3 p, vec3 n) {
  vec3 o = p + n * .035 + vec3(0, 0, .012), v = uLamp - o;
  float top = 3.9, len = length(v.xy);
  vec3 d = v / max(len, .001);
  vec2 a = (vec2(-.3) - o.xy) / (d.xy + 1e-5), b = (uPlan + .3 - o.xy) / (d.xy + 1e-5), n0 = min(a, b), n1 = max(a, b);
  float t0 = max(max(n0.x, n0.y), 0.);
  float far = min(min(len, (top - o.z) / max(d.z, .02)), min(n1.x, n1.y));
  if (far <= t0) return 1.; // the way to the lamp never crosses the plan
  float j = dither(gl_FragCoord.xy), res = 1.;
  for (int i = 0; i < 36; i++) {
    float f = (float(i) + j) / 36., t = t0 + (far - t0) * f * (.25 + .75 * f) + .015;
    vec3 q = o + d * t;
    float w = .02 + t * .085, h = heightAt(q.xy, clamp(log2(w * 16.), 0., 2.5));
    res = min(res, smoothstep(-w * .62, w * .62, q.z - h + w * .12));
    if (res < .01) break;
  }
  return res;
}

/* The dark where a wall meets the ground. */
float contact(vec3 p, vec3 n) {
  vec3 q = p + n * .16;
  float a = clamp((heightAt(q.xy, 3.) - p.z) * .5, 0., 1.) * .5;
  a += clamp((heightAt(q.xy + n.xy * .35, 4.6) - p.z) * .5, 0., 1.) * .75;
  return 1. - clamp(a, 0., .72);
}
`;

/* 1. The walls' heights, drawn from above. */
export const MAP_VERT = `#version 300 es
layout(location=0) in vec3 aP;
layout(location=2) in vec4 aBox;
layout(location=3) in float aH;
uniform vec4 uMapBox;
out float h;
${RISE}
void main() {
  vec2 p = aBox.xy + aP.xy * aBox.zw;
  h = rise(p, aH) / ${H};
  gl_Position = vec4((p - uMapBox.xy) / uMapBox.zw * 2. - 1., 0., 1.);
}`;

export const MAP_FRAG = `#version 300 es
precision highp float;
in float h;
out vec4 o;
void main() { o = vec4(h, 0, 0, 1); }`;

/* 2. The model and the ground it stands on. */
export const MODEL_VERT = `${HEAD}${PROJECT}${RISE}
layout(location=0) in vec3 aP;
layout(location=1) in vec3 aN;
layout(location=2) in vec4 aBox;
layout(location=3) in float aH;
uniform float uGround;
out vec3 vP;
out vec3 vN;
void main() {
  if (uGround > .5) {
    vP = vec3((aP.xy - .5) * vec2(90, 70) + uPlan * .5, 0.);
    vN = vec3(0, 0, 1);
  } else {
    vec2 g = aBox.xy + aP.xy * aBox.zw;
    vP = vec3(g, aP.z * max(rise(g, aH), .0005));
    vN = aN;
    if (aN.z > .5) {
      const vec2 e = vec2(.05, 0);
      vN = normalize(vec3(rise(g - e, aH) - rise(g + e, aH), rise(g - e.yx, aH) - rise(g + e.yx, aH), .1));
    }
  }
  gl_Position = project(vP);
}`;

export const MODEL_FRAG = `${HEAD}${LIGHT}
in vec3 vP;
in vec3 vN;
out vec4 o;
uniform float uGround;
uniform vec3 uCat;   // where the figure lies, and how much of it is there
uniform float uDensity;
void main() {
  vec3 n = normalize(vN), v = uLamp - vP, c;
  float night = uCam.w, r = length(v), lam = max(dot(n, v / r), 0.);
  float lit = lam > 0. ? lam * shade(vP, n) : 0., ao = contact(vP, n);
  float pool = lit * (26. / (6. + r * r * 1.05)); // by night the lamp falls off
  if (uGround > .5) {
    // the light evens out under the foot's words, so they can always be read
    float y = gl_FragCoord.y / uDensity, open = smoothstep(120., 250., y) * smoothstep(60., 170., uView.y - y);
    pool *= mix(.34, 1., open);
    vec2 cat = (vP.xy - uCat.xy) / vec2(1.12, .34);
    float under = exp(-dot(cat, cat) * 1.6) * uCat.z;
    float k = (.42 + .66 * lit) * mix(1., ao, .62) * (1. - .4 * under);
    k = mix(max(k, .8), k, open);
    vec3 day = mix(INK, vec3(.890, .890, .888), clamp(.18 + .82 * k, 0., 1.));
    vec3 dark = mix(DEEP, vec3(.60, .65, .80), clamp(pool * .92 * (1. - .5 * under), 0., 1.));
    c = mix(day, dark, night);
    // the plan's grid, a module to a square, fading out past the walls
    vec2 g = abs(fract(vP.xy + .5) - .5) / fwidth(vP.xy);
    vec2 e = smoothstep(vec2(-3.4, -2.6), vec2(-.6, -.4), vP.xy) * (1. - smoothstep(uPlan + vec2(.6, .4), uPlan + vec2(3.4, 3.), vP.xy));
    c = mix(c, mix(INK, vec3(.55, .62, .85), night), (1. - min(min(g.x, g.y), 1.)) * .15 * e.x * e.y);
  } else if (n.z > .5) { // the cut: ink, as a wall is in a plan
    c = mix(INK * (.80 + .42 * lit), vec3(.105, .160, .370) + vec3(.27, .31, .40) * clamp(pool, 0., 1.1), night);
  } else { // the walls: card
    float k = (.50 + .62 * lit) * mix(1., ao, .72) * (.94 + .06 * smoothstep(0., 1.2, vP.z));
    vec3 day = mix(INK, PAPER, clamp(.12 + .88 * k, 0., 1.));
    c = mix(day, mix(DEEP * 1.15, PAPER, clamp(pool * 1.5 * mix(1., ao, .5) + .02, 0., 1.)), night);
  }
  o = vec4(c + (dither(gl_FragCoord.xy + 7.) + dither(gl_FragCoord.yx * 1.7 + 31.) - 1.) * .011, 1.);
}`;

/* 3. Yogurt, a drawing cut out of card, standing up to face the reader. */
export const CAT_VERT = `${HEAD}${PROJECT}
layout(location=0) in vec3 aP;
uniform vec4 uSeat; // where it stands, its width and height
out vec2 vT;
out vec3 vP;
void main() {
  vT = vec2(aP.x, 1. - aP.y);
  vP = vec3(uSeat.x + aP.x * uSeat.z, uSeat.y, aP.y * uSeat.w);
  vec2 s = aP.xy * uSeat.zw * uCam.z / uView * 2.;
  gl_Position = project(vec3(uSeat.xy, 0.)) + vec4(s, -.004 - aP.y * uSeat.w * .012, 0.);
}`;

export const CAT_FRAG = `${HEAD}${LIGHT}
in vec2 vT;
in vec3 vP;
out vec4 o;
uniform sampler2D uTex; // red: how light the drawing is; alpha: the card's outline
uniform float uShow;
void main() {
  vec4 t = texture(uTex, vT);
  float a = t.a * uShow;
  if (a < .02) discard;
  float r = length(uLamp - vP), sh = shade(vec3(vP.xy, vP.z * .5 + .2), vec3(0, .3, 0)), ao = contact(vP, vec3(0, 1, 0));
  float day = clamp((.62 + .46 * sh) * mix(1., ao, .35), 0., 1.), pool = clamp(sh * (28. / (6. + r * r * 1.05)) + .10, 0., 1.);
  vec3 card = mix(mix(INK * 1.6, PAPER, day), mix(DEEP * 1.4, PAPER, pool), uCam.w);
  o = vec4(mix(mix(INK, DEEP, uCam.w), card, t.r), 1.) * a;
}`;
