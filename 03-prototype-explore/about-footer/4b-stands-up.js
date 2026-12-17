/* Stands up, second round. No windows: a plain card model, and the light does the work.
 * The rule is the first round's: HELLO is a floor plan on a grid of modules, cut at the walls, and on
 * arrival the view tips and the walls go up. What is new is the lamp. It hangs over the cursor, and every
 * face is lit from there, and the roofline under it swells: walls shade by their angle to it, shadows fall away from it across the ground and
 * up the next wall, and go soft with distance. Lights off, and the cursor carries the only lamp.
 *
 * How: the walls are boxes in WebGL. Their heights are also drawn, from above, into a small map; each pixel
 * walks that map toward the lamp to find its shadow, reading a blurrier copy the further it has gone. */
(function () {
  const { FEET, frame, run, pointer, ease, clamp, reduced, EMAIL } = Foot;
  const T = 0.84, Y = [0, T, 1.46, 2.08, 2.92, 3.54, 4.16, 5], REST = 1.25, SWELL = 1.25;
  const col = (x) => Y.slice(0, 7).map((y, i) => [x, y, T, Y[i + 1] - y + (i < 6 ? 0.004 : 0)]);
  const bar = (x0, x1, k) => { const n = Math.max(1, Math.round((x1 - x0) / 0.62)), w = (x1 - x0) / n; return Array.from({ length: n }, (_, i) => [x0 + i * w - 0.004, Y[k], w + 0.008, Y[k + 1] - Y[k]]); };
  const GLYPH = { H: [3.5, (w) => [...col(0), ...col(w - T), ...bar(T, w - T, 3)]], E: [3.1, (w) => [...col(0), ...bar(T, w, 0), ...bar(T, w - 0.5, 3), ...bar(T, w, 6)]], L: [2.9, (w) => [...col(0), ...bar(T, w, 6)]], O: [3.8, (w) => [...col(0), ...col(w - T), ...bar(T, w - T, 0), ...bar(T, w - T, 6)]] };
  const PAD = 3, HMAX = 4; // the height map's margin round the plan, and the height its white stands for

  const COMMON = `#version 300 es
precision highp float;
uniform vec4 uCam; uniform vec4 uTilt; uniform vec2 uPlan;   /* px origin, px per module, night | cos/sin round, sin/cos up | plan size */
uniform vec2 uView;`;
  const PROJ = `vec4 proj(vec3 p){ vec2 a=p.xy-uPlan*.5; vec2 r=vec2(a.x*uTilt.x-a.y*uTilt.y, a.x*uTilt.y+a.y*uTilt.x);
  vec2 s=uCam.xy+vec2(r.x, r.y*uTilt.z-p.z*uTilt.w)*uCam.z; float d=r.y*uTilt.w+p.z*uTilt.z; return vec4(s/uView*vec2(2,-2)+vec2(-1,1), -d*.02, 1.); }`;
  const LIGHT = `
uniform sampler2D uMap; uniform vec4 uMapBox; uniform vec3 uLamp; uniform float uTime; uniform vec3 uCat;
float hAt(vec2 p, float lod){ return textureLod(uMap,(p-uMapBox.xy)/uMapBox.zw,lod).r*${HMAX.toFixed(1)}; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
/* a cone from the point to the lamp: the share of it that gets through */
float shade(vec3 p, vec3 n){
  vec3 o=p+n*.035+vec3(0,0,.012), v=uLamp-o; float top=3.9, len=length(v.xy); vec3 d=v/max(len,.001);
  vec2 a=(vec2(-.3)-o.xy)/(d.xy+1e-5), b=(uPlan+.3-o.xy)/(d.xy+1e-5), n0=min(a,b), n1=max(a,b);
  float t0=max(max(n0.x,n0.y),0.), far=min(min(len,(top-o.z)/max(d.z,.02)),min(n1.x,n1.y)), j=ign(gl_FragCoord.xy), res=1.; if(far<=t0) return 1.; /* the ray never crosses the plan */
  for(int i=0;i<36;i++){ float f=(float(i)+j)/36.; float t=t0+(far-t0)*f*(.25+.75*f)+.015; vec3 q=o+d*t; float w=.02+t*.085;
    float h=hAt(q.xy, clamp(log2(w*16.),0.,2.5)); res=min(res, smoothstep(-w*.62,w*.62,q.z-h+w*.12)); if(res<.01) break; }
  return res; }
float contact(vec3 p, vec3 n){ vec3 q=p+n*.16; float a=0.; a+=clamp((hAt(q.xy,3.)-p.z)*.5,0.,1.)*.5; a+=clamp((hAt(q.xy+n.xy*.35,4.6)-p.z)*.5,0.,1.)*.75; return 1.-clamp(a,0.,.72); }
vec3 grain(vec3 c){ float n=ign(gl_FragCoord.xy+7.)+ign(gl_FragCoord.yx*1.7+31.)-1.; return c+n*.011; }
const vec3 INK=vec3(.086,.149,.369), PAPER=vec3(.957,.945,.918), DEEP=vec3(.040,.071,.188);`;

  const SCENE_V = COMMON + PROJ + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aBox; layout(location=3) in float aH;
out vec3 vP; out vec3 vN; uniform float uGround; uniform vec3 uSwell; float rise(vec2 p, float h){ vec2 d=p-uSwell.xy; return h*(1.+uSwell.z*exp(-dot(d,d)/4.6)); }
void main(){ vec3 p; if(uGround>.5){ p=vec3((aP.xy-.5)*vec2(90,70)+uPlan*.5,0.); vN=vec3(0,0,1); } else { vec2 g=aBox.xy+aP.xy*aBox.zw; p=vec3(g, aP.z*max(rise(g,aH),.0005)); vN=aN; if(aN.z>.5) vN=normalize(vec3(rise(g-vec2(.05,0),aH)-rise(g+vec2(.05,0),aH),rise(g-vec2(0,.05),aH)-rise(g+vec2(0,.05),aH),.1)); } vP=p; gl_Position=proj(p); }`;
  const SCENE_F = COMMON + LIGHT + `
in vec3 vP; in vec3 vN; out vec4 o; uniform float uGround;
void main(){
  vec3 n=normalize(vN), v=uLamp-vP; float night=uCam.w, r=length(v); vec3 l=v/r;
  float lam=max(dot(n,l),0.), sh=lam>0.?shade(vP,n):0., ao=contact(vP,n);
  float day=lam*sh, pool=lam*sh*(26./(6.+r*r*1.05)); vec3 c;
  if(uGround>.5){
    vec2 cat=(vP.xy-uCat.xy)/vec2(1.12,.34); float under=exp(-dot(cat,cat)*1.6)*uCat.z;
    float k=(.42+.66*day)*mix(1.,ao,.62)*(1.-.4*under);
    c=mix(INK, vec3(.890,.890,.888), clamp(.18+.82*k,0.,1.));
    vec3 c2=mix(DEEP, vec3(.60,.65,.80), clamp(pool*.92*(1.-.5*under),0.,1.)); c=mix(c,c2,night);
    vec2 g=abs(fract(vP.xy+.5)-.5)/fwidth(vP.xy); float line=1.-min(min(g.x,g.y),1.); vec2 e=smoothstep(vec2(-3.4,-2.6),vec2(-.6,-.4),vP.xy)*(1.-smoothstep(uPlan+vec2(.6,.4),uPlan+vec2(3.4,3.),vP.xy));
    c=mix(c, mix(INK,vec3(.55,.62,.85),night), line*.15*e.x*e.y);
  } else if(n.z>.5){                                   /* the cut: ink, as a wall is in a plan */
    c=INK*(.80+.42*day); c=mix(c, vec3(.105,.160,.370)+vec3(.27,.31,.40)*clamp(pool,0.,1.1), night);
  } else {                                             /* card */
    float k=(.50+.62*day)*mix(1.,ao,.72); k*=.94+.06*smoothstep(0.,1.2,vP.z);
    c=mix(INK, PAPER, clamp(.12+.88*k,0.,1.));
    vec3 c2=mix(DEEP*1.15, PAPER, clamp(pool*1.5*mix(1.,ao,.5)+.02,0.,1.)); c=mix(c,c2,night); }
  o=vec4(grain(c),1.); }`;
  const MAP_V = `#version 300 es
layout(location=0) in vec3 aP; layout(location=2) in vec4 aBox; layout(location=3) in float aH; uniform vec4 uMapBox; out float h; uniform vec3 uSwell; float rise(vec2 p, float h){ vec2 d=p-uSwell.xy; return h*(1.+uSwell.z*exp(-dot(d,d)/4.6)); }
void main(){ vec2 p=aBox.xy+aP.xy*aBox.zw; h=rise(p,aH)/${HMAX.toFixed(1)}; gl_Position=vec4((p-uMapBox.xy)/uMapBox.zw*2.-1.,0.,1.); }`;
  const MAP_F = `#version 300 es
precision highp float; in float h; out vec4 o; void main(){ o=vec4(h,0,0,1); }`;
  const CAT_V = COMMON + PROJ + `
layout(location=0) in vec3 aP; uniform vec4 uSeat; out vec2 vT; out vec3 vP;
void main(){ vT=vec2(aP.x,1.-aP.y); vec4 a=proj(vec3(uSeat.xy,0.)); vP=vec3(uSeat.x+aP.x*uSeat.z,uSeat.y,aP.y*uSeat.w); gl_Position=a+vec4(aP.x*uSeat.z*uCam.z/uView.x*2., aP.y*uSeat.w*uCam.z/uView.y*2., -.004-aP.y*uSeat.w*.012, 0.); }`;
  const CAT_F = COMMON + LIGHT + `
in vec2 vT; in vec3 vP; out vec4 o; uniform sampler2D uTex; uniform float uShow;
void main(){ vec4 t=texture(uTex,vT); float a=t.a*uShow; if(a<.02) discard; vec3 v=uLamp-vP; float r=length(v), sh=shade(vec3(vP.xy,vP.z*.5+.2),vec3(0,.3,0)), ao=contact(vP,vec3(0,1,0));
  float day=clamp((.62+.46*sh)*mix(1.,ao,.35),0.,1.), pool=clamp(sh*(28./(6.+r*r*1.05))+.10,0.,1.);
  vec3 card=mix(mix(INK*1.6,PAPER,day), mix(DEEP*1.4,PAPER,pool), uCam.w); o=vec4(mix(mix(INK,DEEP,uCam.w),card,t.r),1.)*a; }`;

  function program(gl, vs, fs) {
    const p = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
  }

  function mount(root) {
    const f = frame(root, { id: 'up', ground: 'vellum', label: 'Hello, as a plan', colophon: 'Field notebook · About',
      play: `<div class="u-foot"><a class="say u-say" href="mailto:${EMAIL}">Say hello <span aria-hidden="true">→</span></a><button type="button" class="u-lights mono u" aria-pressed="false">Lights off</button></div>` });
    const cv = document.createElement('canvas'); cv.className = 'u-scene'; cv.setAttribute('aria-hidden', 'true'); f.foot.prepend(cv);
    const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) { cv.remove(); return () => {}; }
    const P = pointer(), lights = f.$('.u-lights'), play = f.play;
    const scene = program(gl, SCENE_V, SCENE_F), map = program(gl, MAP_V, MAP_F), cut = program(gl, CAT_V, CAT_F);

    /* a unit box: top and four sides (no floor). The ground and the cut-out use its top. */
    const q = (a, b, c, d, n) => [a, b, c, a, c, d].flatMap((v) => [...v, ...n]);
    const K = 5, cut_ = [...Array(K).keys()].map((i) => [i / K, (i + 1) / K]), face = []; cut_.forEach(([a, b]) => cut_.forEach(([c, d]) => face.push(...q([a, c, 1], [b, c, 1], [b, d, 1], [a, d, 1], [0, 0, 1])))); const TOP = face.length / 6;
    cut_.forEach(([a, b]) => face.push(...q([a, 1, 0], [b, 1, 0], [b, 1, 1], [a, 1, 1], [0, 1, 0]), ...q([1, b, 0], [1, a, 0], [1, a, 1], [1, b, 1], [1, 0, 0]), ...q([0, a, 0], [0, b, 0], [0, b, 1], [0, a, 1], [-1, 0, 0]), ...q([b, 0, 0], [a, 0, 0], [a, 0, 1], [b, 0, 1], [0, -1, 0])));
    const ALL = face.length / 6, FLAT = ALL; face.push(...q([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1])); const geo = new Float32Array(face);
    const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, geo, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(2, 1); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(3, 1);
    const tex = gl.createTexture(), fb = gl.createFramebuffer(); let mw = 1, mh = 1, box = [0, 0, 1, 1];
    const pic = gl.createTexture(); let picked = false; const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, pic); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); picked = true; }; im.src = CAT_CUTOUT;

    let boxes = [], size = [1, 1], rows = 1, data = new Float32Array(0), seat = [0, 0], V = { w: 0, h: 0, px: 0, py: 0, pw: 0, ph: 0 }, dens = Math.min(1.75, devicePixelRatio || 1), slow = 0;
    let up = false, tilt = 0, tv = 0, night = 0, dark = false, clock = 0, took = 0; const lamp = { x: 4, y: -2 }, hill = { x: 0, y: 0, h: 0, v: 0 };
    function plan() {
      const words = V.pw < 660 ? ['HEL', 'LO'] : ['HELLO'], old = boxes; rows = words.length; boxes = []; let W = 0;
      let g = -1; words.forEach((word, r) => { let x = 0; [...word].forEach((c) => { const [w, make] = GLYPH[c]; g++; make(w).forEach(([a, b, bw, bd]) => boxes.push({ g, l: c === 'L', x: x + a, y: r * 6.6 + b, w: bw, d: bd, h: 0, v: 0 })); x += w + 0.95; }); W = Math.max(W, x - 0.95); });
      if (old.length === boxes.length) boxes.forEach((b, i) => { b.h = old[i].h; b.v = old[i].v; }); size = [W, rows * 6.6 - 1.6]; seat = [boxes.find((b) => b.l).x + T + 0.14, 2.95]; data = new Float32Array(boxes.length * 5);
      box = [-PAD, -PAD, W + PAD * 2, size[1] + PAD * 2]; mw = Math.min(1024, Math.round(box[2] * 42)); mh = Math.round((mw * box[3]) / box[2]);
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, mw, mh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    function fit() { const a = f.foot.getBoundingClientRect(), b = play.getBoundingClientRect(); V = { w: a.width, h: a.height, px: b.left - a.left, py: b.top - a.top, pw: b.width, ph: b.height }; cv.width = Math.round(V.w * dens); cv.height = Math.round(V.h * dens); plan(); }
    const ro = new ResizeObserver(fit); ro.observe(f.foot); fit();

    const PSI = 0.21, PHI = 0.8; // where the view comes to rest: 12° round, 46° up
    function cam() {
      const ps = PSI * tilt, ph = Math.PI / 2 + (PHI - Math.PI / 2) * tilt, c = Math.cos(ps), s = Math.sin(ps), sp = Math.sin(ph), cp = Math.cos(ph), [W, D] = size;
      const high = (W * Math.sin(PSI) + D * Math.cos(PSI)) * Math.sin(PHI) + 3 * Math.cos(PHI), S = Math.min((V.pw * 0.97) / (W * Math.cos(PSI) + D * Math.sin(PSI)), (V.ph - 96) / Math.max(high, D * 1.15)), ox = V.px + V.pw / 2, oy = V.py + (V.ph - 70) / 2 + tilt * S * 0.7;
      return { c, s, sp, cp, S, ox, oy, un: (x, y) => { const X = (x - ox) / S, R = (y - oy) / S / sp; return [X * c + R * s + W / 2, -X * s + R * c + D / 2]; } };
    }
    function toggle() { dark = !dark; lights.setAttribute('aria-pressed', dark); lights.textContent = dark ? 'Lights on' : 'Lights off'; f.foot.toggleAttribute('data-night', dark); }
    lights.addEventListener('click', (e) => { e.stopPropagation(); toggle(); }); play.addEventListener('click', (e) => { if (!e.target.closest('a')) toggle(); });

    function step(dt, t) {
      const still = reduced.matches, q = P.on(f.foot), over = q.in;
      /* a slower machine gets fewer pixels, never fewer frames */
      slow = ease(slow, dt, 1, dt); if (t > 1.5 && slow > 0.022 && dens > 1) { dens = Math.max(1, dens - 0.25); slow = 0.016; cv.width = Math.round(V.w * dens); cv.height = Math.round(V.h * dens); }
      if (still) tilt = up ? 1 : 0; else { tv += ((up ? 1 : 0) - tilt) * 26 * dt - tv * 8.6 * dt; tilt += tv * dt; }
      night = still ? +dark : ease(night, dark ? 1 : 0, 4.5, dt);
      const M = cam(), [mx, my] = over ? M.un(q.x, q.y) : [-99, -99];
      const want = over ? [clamp(mx, -3, size[0] + 3), clamp(my, -3.5, size[1] + 3)] : [size[0] * (0.28 + (still ? 0 : 0.2 * Math.sin(t * 0.3))), dark ? size[1] + 0.6 : -1.6];
      lamp.x = ease(lamp.x, want[0], still ? 99 : 7, dt); lamp.y = ease(lamp.y, want[1], still ? 99 : 7, dt);
      if (up) clock += dt; let tall = 0;
      /* the swell follows the cursor with some weight, and sinks when it leaves */
      if (over && !still) { if (hill.h < 0.03) { hill.x = mx; hill.y = my + 0.9; } hill.x = ease(hill.x, mx, 9, dt); hill.y = ease(hill.y, my + 0.9, 9, dt); } hill.v += (((over && !still && took ? SWELL : 0) - hill.h) * 60 - hill.v * 10) * dt; hill.h = Math.max(0, hill.h + hill.v * dt);
      boxes.forEach((b, i) => {
        const go = up && clock > 0.25 + b.g * 0.12, h = go ? REST : 0; // a letter at a time
        if (still) b.h = up ? REST : 0; else { b.v += ((h - b.h) * 115 - b.v * 12.5) * dt; b.h = Math.max(0, b.h + b.v * dt); } if (go && b.h > REST - 0.1) tall++;
        data.set([b.x, b.y, b.w, b.d, b.h], i * 5);
      });
      if (up && !took && tall === boxes.length) took = clock;
      f.read(!up ? 'Plan' : still ? 'Standing' : took ? `Standing in <b>${took.toFixed(1)} s</b>, not eight years` : `Going up, <b>${Math.max(0, clock).toFixed(1)} s</b>`); // STAND-IN words; the time is measured

      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      /* 1. the walls' heights, from above */
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, mw, mh); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(map.p); gl.uniform4fv(map.u.uMapBox, box); gl.uniform3f(map.u.uSwell, hill.x, hill.y, hill.h); gl.drawArraysInstanced(gl.TRIANGLES, 0, TOP, boxes.length);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D);
      /* 2. the model, then the ground, then the figure */
      gl.viewport(0, 0, cv.width, cv.height); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const show = clamp(tilt * 1.5 - 0.5, 0, 1), set = ({ p, u }) => { gl.useProgram(p); gl.uniform4f(u.uCam, M.ox, M.oy, M.S, night); gl.uniform4f(u.uTilt, M.c, M.s, M.sp, M.cp); gl.uniform2fv(u.uPlan, size); gl.uniform2f(u.uView, V.w, V.h); gl.uniform1i(u.uMap, 0); gl.uniform4fv(u.uMapBox, box); gl.uniform3f(u.uLamp, lamp.x, lamp.y, 6.2 - 1.9 * night); if (u.uCat) gl.uniform3f(u.uCat, seat[0] + 1.2, seat[1], show); };
      set(scene); gl.uniform3f(scene.u.uSwell, hill.x, hill.y, hill.h); gl.uniform1f(scene.u.uGround, 0); gl.drawArraysInstanced(gl.TRIANGLES, 0, ALL, boxes.length); gl.uniform1f(scene.u.uGround, 1); gl.drawArraysInstanced(gl.TRIANGLES, FLAT, 6, 1);
      if (picked && show > 0) { const w = 2.45, br = still ? 1 : 1 + Math.sin(t * 1.6) * 0.016; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); set(cut); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pic); gl.uniform1i(cut.u.uTex, 1); gl.uniform4f(cut.u.uSeat, seat[0], seat[1], w, ((w * 208) / 368) * br); gl.uniform1f(cut.u.uShow, show); gl.drawArraysInstanced(gl.TRIANGLES, FLAT, 6, 1); gl.activeTexture(gl.TEXTURE0); }
    }
    const stop = run(f.foot, { step, at: 0.55, arrive() { up = true; clock = reduced.matches ? 9 : -0.5; took = 0; }, leave() { up = false; clock = took = tilt = tv = 0; boxes.forEach((b) => (b.h = b.v = 0)); } });
    return () => { stop(); P.off(); ro.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
  }
  FEET.push({ name: 'Stands up', mount });
})();
