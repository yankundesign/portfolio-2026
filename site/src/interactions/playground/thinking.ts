import { SHAPES, type Silhouette } from './inky';
import { $, $$, clamp, lerp, reduced, Scope, smooth, stage } from './kit';

type Draw = 'brush' | 'cut';
/** What eases from state to state: where it looks, its eyes, brows and mouth, how it stands. */
type Values = Record<string, number>;
interface Pose { rs: Float32Array; v: Values; scale: number; blink: number; t: number; ph: number[] }
/** A state at one moment: its mouth (a cubic, four points), and whatever differs from rest. */
interface Moment {
  m: number[];
  gx?: number; gy?: number; eL?: number; eR?: number; eS?: number; joy?: number; bOp?: number; bL?: number; bR?: number; bY?: number;
  tilt?: number; bob?: number; shx?: number; leg?: number; knee?: number; marks?: number; pw?: number;
}
interface State { name: string; line: string; pose: number; act?: string; to?: number; spin?: number; shape: Silhouette; at: (t: number) => Moment }

/**
 * Thinking states
 *
 * A pose is the curve (rs: r(θ) at N angles, as a share of R), the face and the
 * rest (v), and what rides on springs. Every number eases toward the state's
 * own, so one state grows out of the last. Two functions draw a pose: brush
 * and cut. The whole drawing is written again each frame. */
export function mountThinking(): () => void {
  const life = new Scope();
  // Where the cursor is: waiting, the character looks at it.
  let mx = innerWidth / 2, my = innerHeight * 0.4;
  life.on(window, 'pointermove', (e) => { mx = e.clientX; my = e.clientY; });
  const root = $('#think'), svg = $<SVGSVGElement>('#thinkFace'), drawBtns = $$('.th-draw button', root);
  const nameEl = $('#thinkName'), lineEl = $('#thinkLine'), ixEl = $('#thinkIx'), act = $('#thinkAct'), dock = $('#thinkDock'), hi = $('.th-hi', dock);
  const TAU = Math.PI * 2, N = 168, R = 50, CX = 100, CY = 100, DUR = 3.6, INK = '#16265e', PAPER = '#f4f1ea';
  let seed = 11;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const f2 = (x: number) => x.toFixed(2);

  const SH = SHAPES;   // six silhouettes, shared with the team's faces
  const M: Record<string, number[]> = {
    rest: [-4, 0, -1.5, 1.6, 1.5, 1.6, 4, 0], hmm: [0, 1, 2.5, 0.5, 5, -0.5, 7.5, -2.2], smile: [-7, -1, -3.5, 4.6, 3.5, 4.6, 7, -1],
    set: [-6, 0, -2, 0, 2, 0, 6, 0], wavy: [-8.5, 1, -3.5, -6, 3.5, 7, 8.5, -1], grin: [-10.5, -2.5, -6, 9.5, 6, 9.5, 10.5, -2.5],
  };
  const ZERO = { gx: 0, gy: 0, eL: 1, eR: 1, eS: 1, joy: 0, bOp: 0, bL: 0, bR: 0, bY: 0, tilt: 0, bob: 0, shx: 0, leg: 0, knee: 0, marks: 0, pw: 0 };
  // STAND-IN COPY: the six lines. `pose` is the moment drawn in the dock and when motion is reduced.
  const STATES: State[] = [
    { name: 'Reading', line: 'Going through what you gave it.', pose: 0.5,
      shape: SH[0],   // a page, standing
      at: (t) => ({ gx: lerp(-7, 7, smooth(clamp(((t % 1.6) / 1.6) * 1.2, 0, 1))), gy: -2.5 + (Math.floor(t / 1.6) % 3) * 2.5, tilt: -0.03, m: M.rest }) },
    { name: 'Planning', line: 'Working out the steps before it starts.', pose: 1.2,
      shape: SH[1],   // a cloud of five
      at: (t) => ({ gx: 4 * Math.sin(0.9 * t), gy: -7, bOp: 1, bR: -10, bY: 3, bob: 2.5 * Math.sin(1.4 * t), m: M.hmm }) },
    { name: 'Waiting on you', line: 'It needs an answer before it goes on.', pose: 0.45, act: 'Go ahead', to: 3,
      shape: SH[2],   // an egg
      at: (t) => { const u = (t % 2.6) / 0.9; return { eS: 1.25, pw: 1, marks: u < 1 ? Math.sin(Math.PI * u) : 0, m: M.smile }; } },
    { name: 'Acting', line: 'Making the changes it planned.', pose: 0.3, spin: 1.8,
      shape: SH[3],   // a cog of eight, turning
      at: (t) => ({ gy: 2, eL: 0.72, eR: 0.72, bOp: 1, bL: 16, bR: -16, bY: -1.5, leg: 1, bob: 0.8 * Math.sin(TAU * 4 * t), m: M.set }) },
    { name: 'Stuck', line: 'It tried twice and can’t get through.', pose: 0.9, act: 'Try again', to: 5,
      shape: SH[4],   // the sheet, crumpled
      at: (t) => ({ gx: 6 * Math.tanh(2 * Math.sin(1.3 * t) + 1.4 * Math.sin(2.9 * t)), eR: 0.4, bOp: 1, bL: -16, bR: 16, knee: 1, shx: 1.1 * Math.sin(31 * t) * (0.5 + 0.5 * Math.sin(1.3 * t)), m: M.wavy }) },
    { name: 'Done', line: 'Finished. Nothing left to do.', pose: 0.35,
      shape: SH[5],   // a pebble, at rest
      at: (t) => ({ gy: -1, joy: 1, bob: 3, marks: t < 0.7 ? Math.sin((Math.PI * t) / 0.7) : 0, m: M.grin }) },
  ];
  const target = (i: number, t: number): Values => { const { m, ...rest } = STATES[i].at(t), o: Values = { ...ZERO, ...rest }; m.forEach((x, k) => { o[`m${k}`] = x; }); return o; };

  // Drawing a pose.
  const boilAt = (th: number, ph: number[]) => 0.011 * (Math.sin(2 * th + ph[0]) + Math.sin(3 * th + ph[1]) + Math.sin(5 * th + ph[2]));
  function points(P: Pose) {
    const v = P.v, out: [number, number][] = [];
    for (let i = 0; i < N; i++) {
      const th = (i / N) * TAU, r = R * P.scale * (P.rs[i] + boilAt(th, P.ph));
      out.push([CX + v.shx + r * Math.cos(th + v.tilt), CY + v.bob + r * Math.sin(th + v.tilt)]);
    }
    return out;
  }
  const closed = (pts: [number, number][]) => `${pts.map((p, i) => `${i ? 'L' : 'M'}${f2(p[0])} ${f2(p[1])}`).join('')}Z`;
  function features(P: Pose, c: string, er: number, mw: number) {
    const v = P.v, fx = CX + v.shx + v.gx, fy = CY - 6 + v.bob + v.gy;
    let s = '';
    for (const sg of [-1, 1]) {
      const ex = fx + sg * 15, k = sg < 0 ? v.eL : v.eR, rr = er * v.eS;
      if (v.joy < 0.98) s += `<ellipse cx="${f2(ex)}" cy="${f2(fy)}" rx="${f2(rr)}" ry="${f2(Math.max(0.7, rr * k * P.blink))}" fill="${c}" opacity="${f2(1 - v.joy)}" />`;
      if (v.joy > 0.02) s += `<path d="M${f2(ex - 6)} ${f2(fy + 2)}Q${f2(ex)} ${f2(fy - 6.5)} ${f2(ex + 6)} ${f2(fy + 2)}" fill="none" stroke="${c}" stroke-width="${mw + 0.4}" stroke-linecap="round" opacity="${f2(v.joy)}" />`;
      if (v.bOp > 0.02) {
        const a = ((sg < 0 ? v.bL : v.bR) * Math.PI) / 180, by = fy - 10.5 - (sg > 0 ? v.bY : 0) - Math.max(0, v.bY) * 0.3, dx = 5.5 * Math.cos(a), dy = 5.5 * Math.sin(a);
        s += `<path d="M${f2(ex - dx)} ${f2(by - dy)}L${f2(ex + dx)} ${f2(by + dy)}" fill="none" stroke="${c}" stroke-width="${mw}" stroke-linecap="round" opacity="${f2(v.bOp)}" />`;
      }
    }
    const my0 = fy + 18;
    return `${s}<path d="M${f2(fx + v.m0)} ${f2(my0 + v.m1)}C${f2(fx + v.m2)} ${f2(my0 + v.m3)} ${f2(fx + v.m4)} ${f2(my0 + v.m5)} ${f2(fx + v.m6)} ${f2(my0 + v.m7)}" fill="none" stroke="${c}" stroke-width="${mw}" stroke-linecap="round" />`;
  }
  // Marks round the head: three at the upper right while it waits, nine over the top once when it is done.
  function marks(P: Pose, w: number) {
    const v = P.v;
    if (v.marks < 0.03) return '';
    const done = v.joy > 0.5, n = done ? 9 : 3, a0 = done ? -170 : -72, a1 = done ? -10 : -28;
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = (lerp(a0, a1, i / (n - 1)) * Math.PI) / 180, r0 = R * 1.3, r1 = R * (1.3 + 0.17 * v.marks);
      s += `<path d="M${f2(CX + v.shx + r0 * Math.cos(a))} ${f2(CY + v.bob + r0 * Math.sin(a))}L${f2(CX + v.shx + r1 * Math.cos(a))} ${f2(CY + v.bob + r1 * Math.sin(a))}" />`;
    }
    return `<g fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" opacity="${f2(Math.min(1, v.marks * 1.6))}">${s}</g>`;
  }
  const DRAW: Record<Draw, (P: Pose) => string> = {
    // One loaded stroke: it starts at the upper left, goes round clockwise, and runs out of ink before it closes.
    brush(P) {
      const a = points(P), outer: [number, number][] = [], inner: [number, number][] = [], c = [CX + P.v.shx, CY + P.v.bob];
      for (let i = 0; i < N; i++) {
        const u = ((((i / N) * TAU + 2.3) / TAU) % 1 + 1) % 1, w = u > 0.965 ? 0 : 7.2 * Math.min(1, u / 0.03) * (1 - 0.72 * smooth(clamp((u - 0.45) / 0.5, 0, 1)));
        const dx = a[i][0] - c[0], dy = a[i][1] - c[1], d = Math.hypot(dx, dy) || 1;
        outer.push([a[i][0] + (dx / d) * w * 0.5, a[i][1] + (dy / d) * w * 0.5]); inner.push([a[i][0] - (dx / d) * w * 0.5, a[i][1] - (dy / d) * w * 0.5]);
      }
      return `<g filter="url(#thinkRough)">${marks(P, 3.4)}<path d="${closed(outer)}${closed(inner)}" fill="${INK}" fill-rule="evenodd" />${features(P, INK, 4.4, 3.6)}</g>`;
    },
    // A solid shape on two legs; the face is the paper showing. The legs run while it acts and buckle when it is stuck.
    cut(P) {
      const pts = points(P), v = P.v, foot = pts.reduce((m, p) => Math.max(m, p[1]), 0), sw = v.leg * 7 * Math.sin(TAU * 4 * P.t);
      const leg = (sg: number) => { const x = CX + v.shx + sg * 12, fx = x + sg * sw - sg * v.knee * 7; return `<path d="M${f2(x)} ${f2(foot - 8)}L${f2(fx)} ${f2(foot + 12)}h${sg * 6.5}" />`; };
      return `${marks(P, 2.8)}<g fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${leg(-1)}${leg(1)}</g><path d="${closed(pts)}" fill="${INK}" />${features(P, PAPER, 3.9, 3)}`;
    },
  };

  // The dock: each state's silhouette, small, with its eyes.
  $$('button, .th-div', dock).forEach((el) => el.remove());
  const btns = STATES.map((S, i) => {
    const b = document.createElement('button');
    let d = '';
    for (let k = 0; k < 64; k++) { const th = (k / 64) * TAU, r = 9.2 * S.shape(th, 0.2); d += `${k ? 'L' : 'M'}${f2(12 + r * Math.cos(th))} ${f2(12 + r * Math.sin(th))}`; }
    const eyes = i === 5 ? '<path class="g-joy" d="M8 11.6q1.4 -2.2 2.8 0M13.2 11.6q1.4 -2.2 2.8 0" />' : `<ellipse class="g-eye" cx="9.3" cy="11" rx="1.15" ry="${i === 3 ? 0.8 : 1.15}" /><ellipse class="g-eye" cx="14.7" cy="11" rx="1.15" ry="${i === 3 ? 0.8 : i === 4 ? 0.5 : 1.15}" />`;
    b.type = 'button'; b.title = S.name; b.setAttribute('aria-label', S.name); b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="g-body" d="${d}Z" />${eyes}</svg>`;
    life.on(b, 'click', () => { auto = false; sync(); set(i, true); });
    dock.appendChild(b);
    return b;
  });
  dock.insertAdjacentHTML('beforeend', '<span class="th-div" aria-hidden="true"></span><button type="button" class="th-run" id="thinkRun"></button>');
  const run = $('#thinkRun');
  const P: Pose = { rs: new Float32Array(N).fill(1), v: target(0, 0), scale: 1, blink: 1, t: 0, ph: [0, 0, 0] }, gz = [0, 0];
  let cur = 0, auto = true, draw: Draw = 'brush', t = 0, total = 0, rot = 0, om = 0, vs = 0, boilT = 0, raf = 0, last = 0, seen = false;
  function sync() {
    const still = reduced();
    run.innerHTML = auto && !still ? '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="1.5" width="3" height="9" rx="1" /><rect x="7" y="1.5" width="3" height="9" rx="1" /></svg>' : '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.6v8.8a.6.6 0 0 0 .9.5l7-4.4a.6.6 0 0 0 0-1L3.9 1.1a.6.6 0 0 0-.9.5z" /></svg>';
    run.setAttribute('aria-label', still ? 'Next state' : auto ? 'Pause the run' : 'Play the run');   // with motion reduced there is no run: it steps
  }
  life.on(run, 'click', () => {
    if (reduced()) { set((cur + 1) % STATES.length, true); return; }
    auto = !auto; sync(); if (auto) set((cur + 1) % STATES.length, true);
  });
  life.on(act, 'click', () => { const had = document.activeElement === act; set(STATES[cur].to ?? cur, true); if (had) btns[cur].focus(); });
  function setDraw(d: Draw) {
    draw = d; root.dataset.draw = d;
    drawBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.draw === d)));
    vs += 0.02; kick();
  }
  drawBtns.forEach((b) => life.on(b, 'click', () => setDraw(b.dataset.draw as Draw)));

  function set(i: number, flick: boolean) {
    cur = i; t = 0;
    const S = STATES[i];
    nameEl.textContent = S.name; lineEl.textContent = S.line;
    ixEl.textContent = `0${i + 1} / 0${STATES.length}`; ixEl.hidden = !!S.act;
    act.hidden = !S.act; if (S.act) act.textContent = S.act;
    btns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    hi.style.setProperty('--i', String(i));
    if (flick) vs += i === 5 ? 0.05 : 0.022;
    kick();
  }
  function frame(now: number) {
    raf = 0;
    const still = reduced(), dt = Math.min(0.05, (now - last) / 1000 || 0.016), ease = (k: number) => (still ? 1 : k);
    last = now; t += dt; total += dt; P.t = total;
    const S = STATES[cur], to = target(cur, still ? S.pose : t);
    if (still) to.marks = cur === 2 || cur === 5 ? 1 : 0;
    for (const k in to) P.v[k] += (to[k] - P.v[k]) * ease(k === 'marks' || k === 'shx' ? 0.5 : 0.18);
    om += ((still ? 0 : S.spin || 0) - om) * 0.08; rot += om * dt;
    for (let i = 0; i < N; i++) P.rs[i] += (S.shape((i / N) * TAU, still ? 0.2 : rot) - P.rs[i]) * ease(0.14);
    vs += (1 - P.scale) * 0.14; vs *= 0.8; P.scale += vs;
    if (still) { P.scale = 1; vs = 0; }
    P.blink += ((!still && P.v.joy < 0.5 && total % 3.4 < 0.13 ? 0.1 : 1) - P.blink) * 0.5;
    if (!still && (boilT += dt) > 0.15) { boilT = 0; P.ph = [rnd() * TAU, rnd() * TAU, rnd() * TAU]; }   // the line is drawn again
    // Waiting, it looks at the cursor and leans that way.
    const b = svg.getBoundingClientRect(), dx = mx - (b.left + b.width / 2), dy = my - (b.top + b.height / 2), d = Math.hypot(dx, dy) || 1, m = still ? 0 : Math.min(8, d / 14);
    gz[0] += ((dx / d) * m - gz[0]) * 0.2; gz[1] += ((dy / d) * m - gz[1]) * 0.2;
    const v = P.v, keep = [v.gx, v.gy, v.tilt];
    v.gx += v.pw * gz[0]; v.gy += v.pw * gz[1]; v.tilt += (v.pw * gz[0] * 0.14) / 8;
    svg.innerHTML = DRAW[draw](P);
    [v.gx, v.gy, v.tilt] = keep;
    if (auto && !still && t > DUR) set((cur + 1) % STATES.length, true);
    if (seen && stage.live && !still && !raf) raf = life.frame(frame);   // set() above may already have asked for one
  }
  function kick() { if (!raf) { last = performance.now(); raf = life.frame(frame); } }
  life.seen(root, 0.05, (on) => { seen = on; if (seen) kick(); });
  sync(); set(0, false);
  life.add(stage.watch(() => { if (stage.live) kick(); }));
  return life.end;
}
