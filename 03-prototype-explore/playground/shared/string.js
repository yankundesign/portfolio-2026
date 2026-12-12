// [classic] Loaded with a plain <script>, not as a module, so the prototypes also
// work when opened straight from disk (file://), where browsers block modules.
//
// The site's string, taken out of site/src/interactions/pluckedLine.ts, with a
// voice. Publishes window.PG.
//
// One construction rule, the homepage's:
//  - The cursor crossing a line plucks it where it crosses, in the direction it
//    was moving, harder the faster it crossed.
//  - It rings with the cover line's spring, e^(−decay·t)·cos(2π·freq·t).
//  - The displacement falls off as a Gaussian around the pluck, and the string
//    is pinned at both ends.
// Heard, the same string is a delay line as long as one period of its note
// (Karplus–Strong): length sets the pitch, speed the loudness and brightness,
// and where it was plucked the tone.
(() => {
const SPRING = { decay: 4.4, freq: 3.2 };
/** How long a pluck is kept: until it has fallen to 0.2% (1.4 s at the cover's decay). */
const life = () => Math.min(4000, 6200 / SPRING.decay);

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

class PluckedLine {
  /** paths: the svg paths that take the line's shape. feel: { spread, gain, min, max, step }. */
  constructor(paths, feel) {
    this.paths = paths;
    this.feel = feel;
    this.left = 0; this.vy = 0; this.width = 0; this.y = 0;
    this.plucks = [];
    this.flat = false;
    /** Called with (x along the line, amplitude) on every pluck: the sound hangs here. */
    this.onPluck = null;
  }

  /** The line's start and its y in the viewport, its length, and its y inside its own svg. */
  place(left, vy, width, y) { this.left = left; this.vy = vy; this.width = width; this.y = y; this.flat = false; }

  get ringing() { return this.plucks.length > 0 || !this.flat; }

  /** The pointer moved from (x0, y0) to (x1, y1) in `ms`: pluck the line if it crossed it. */
  cross(x0, y0, x1, y1, ms, now) {
    if ((y0 - this.vy) * (y1 - this.vy) >= 0) return false;
    const x = x0 + ((x1 - x0) * (this.vy - y0)) / (y1 - y0) - this.left;
    if (x <= 0 || x >= this.width) return false;
    const v = Math.abs(y1 - y0) / Math.max(1, ms); // px per ms
    const { gain, min, max } = this.feel;
    this.pluck(x, Math.sign(y1 - y0) * clamp(v * gain, min, max), now);
    return true;
  }

  pluck(x, amp, now = performance.now()) {
    this.plucks.push({ x, amp, t0: now });
    if (this.plucks.length > 6) this.plucks.shift();
    if (this.onPluck) this.onPluck(x, amp);
  }

  /** Writes this frame's shape, or the flat line once, when it has stopped. */
  step(now) {
    if (!this.width) return;
    for (let i = this.plucks.length - 1; i >= 0; i--) if (now - this.plucks[i].t0 > life()) this.plucks.splice(i, 1);
    const W = this.width, y0 = this.y;
    if (this.plucks.length) {
      const { spread, step } = this.feel;
      const pin = Math.min(48, W / 4);
      let d = '';
      for (let x = 0; ; x = Math.min(W, x + step)) {
        let y = 0;
        for (const p of this.plucks) {
          const s = Math.max(0, now - p.t0) / 1000;
          y += p.amp * Math.exp(-SPRING.decay * s) * Math.cos(2 * Math.PI * SPRING.freq * s) * Math.exp(-(((x - p.x) / spread) ** 2));
        }
        y *= smooth(x / pin) * smooth((W - x) / pin);
        d += `${d ? ' L' : 'M'}${+x.toFixed(1)} ${(y0 + y).toFixed(2)}`;
        if (x >= W) break;
      }
      this.write(d);
      this.flat = false;
    } else if (!this.flat) {
      this.write(`M0 ${y0} L${+W.toFixed(1)} ${y0}`);
      this.flat = true;
    }
  }

  write(d) { for (const p of this.paths) p.setAttribute('d', d); }
}

/**
 * Strings: one pointer listener and one frame loop for every line on a page.
 * A line is added with a function that measures it; lines are measured again
 * after a scroll or a resize, never inside the write loop. The loop runs only
 * while something rings.
 */
class Strings {
  constructor() {
    this.items = [];
    this.last = null;
    this.dirty = true;
    this.raf = 0;
    this.frame = this.frame.bind(this);
    // A scroll or a resize moves every line: measure again on the next frame, which
    // also draws any line that has just come on screen.
    const soil = () => { this.dirty = true; this.last = null; this.kick(); };
    addEventListener('scroll', soil, { capture: true, passive: true });
    addEventListener('resize', soil);
    addEventListener('pointermove', (e) => this.move(e), { passive: true });
    addEventListener('pointerleave', () => { this.last = null; });
  }

  /** measure(): { left, vy, width, y } in viewport px, or null while the line is off screen. */
  add(paths, feel, measure) {
    const line = new PluckedLine(paths, feel);
    this.items.push({ line, measure });
    this.dirty = true;
    this.kick();
    return line;
  }

  /** Take lines away again (a paragraph that has been set anew). */
  drop(lines) { this.items = this.items.filter((it) => !lines.includes(it.line)); }

  measure() {
    for (const it of this.items) {
      const m = it.measure();
      if (m) it.line.place(m.left, m.vy, m.width, m.y); else it.line.width = 0;
    }
    this.dirty = false;
  }

  move(e) {
    if (e.pointerType === 'touch' || reduced()) return;
    const now = performance.now();
    const p = { x: e.clientX, y: e.clientY, t: now };
    if (this.dirty) this.measure();
    if (this.last) {
      let hit = false;
      for (const { line } of this.items) hit = line.cross(this.last.x, this.last.y, p.x, p.y, p.t - this.last.t, now) || hit;
      if (hit) this.kick();
    }
    this.last = p;
  }

  kick() { if (!this.raf) this.raf = requestAnimationFrame(this.frame); }

  frame(now) {
    this.raf = 0;
    if (this.dirty) this.measure();
    let ringing = false;
    for (const { line } of this.items) { line.step(now); ringing = ringing || line.plucks.length > 0; }
    if (ringing) this.kick();
  }
}

/* ── The voice ── */
const audio = {
  ctx: null,
  out: null,
  on: false,

  /** Must be called from a user gesture. */
  enable() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      this.ctx = new Ctx();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
      const master = this.ctx.createGain();
      master.gain.value = 0.5;
      master.connect(comp); comp.connect(this.ctx.destination);
      this.out = master;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.on = true;
    return true;
  },

  disable() { this.on = false; },

  /**
   * One pluck. freq in Hz; force 0–1 (how hard); at 0–1 (where along the string);
   * pan −1 to 1. Karplus–Strong: a burst of noise goes round a delay line one
   * period long and loses a little of its top on every pass.
   */
  pluck(freq, force = 0.6, at = 0.3, pan = 0) {
    if (!this.on || !this.ctx) return;
    const ctx = this.ctx, sr = ctx.sampleRate;
    const f = clamp(freq, 40, 2400);
    const T60 = clamp(260 / f + 1.1, 1.1, 3.6);            // low notes ring longer
    const n = Math.floor(sr * (T60 + 0.2));
    const buf = ctx.createBuffer(1, n, sr);
    const out = buf.getChannelData(0);
    // Each trip, the line loses some of its top: a two-point average, weighted `soft`.
    // High notes take less of it, or they would be gone before they are heard. The
    // average is itself `soft` samples of delay, so the line is that much shorter.
    const soft = clamp(0.5 * Math.sqrt(220 / f), 0.16, 0.5);
    const N = sr / f - soft, Ni = Math.floor(N), frac = N - Ni;
    // Excitation: one period of noise. A harder pluck is brighter (a wider low-pass),
    // and plucking at `at` cancels the harmonics that have a node there (a comb).
    const bright = 0.18 + 0.72 * clamp(force, 0, 1);
    const comb = Math.max(1, Math.round(clamp(at, 0.06, 0.5) * Ni));
    const ex = new Float32Array(Ni + 2);
    let lp = 0, mean = 0;
    for (let i = 0; i < ex.length; i++) { lp += bright * (Math.random() * 2 - 1 - lp); ex[i] = lp; mean += lp; }
    mean /= ex.length;
    for (let i = 0; i < ex.length; i++) out[i] = (ex[i] - mean) - (i >= comb ? ex[i - comb] - mean : 0);
    const g = Math.pow(10, -3 / (f * T60));                 // loss per trip, for the ring time
    for (let i = Ni + 2; i < n; i++) {
      const a = (1 - frac) * out[i - Ni] + frac * out[i - Ni - 1];
      const b = (1 - frac) * out[i - Ni - 1] + frac * out[i - Ni - 2];
      out[i] = g * ((1 - soft) * a + soft * b);
    }
    let peak = 0;
    for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
    const level = (0.25 + 0.6 * clamp(force, 0, 1)) / (peak || 1);
    const tail = Math.floor(sr * 0.15);
    for (let i = 0; i < n; i++) out[i] *= level * (i > n - tail ? (n - i) / tail : 1);

    const src = ctx.createBufferSource();
    src.buffer = buf;
    let node = src;
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      src.connect(p); node = p;
    }
    node.connect(this.out);
    src.start();
  },
};

/** Note name for a frequency, e.g. 220 → "A3". */
const NOTES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
function noteName(f) {
  const m = Math.round(69 + 12 * Math.log2(f / 440));
  return `${NOTES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
}

/**
 * The cover's line as an svg path: the spring over the first `len` px at `amp`,
 * then flat to `width`. mirror: the same line from the other side of the board
 * (flat first, ringing at the far end), which is the back cover's.
 */
function springPath({ width, len, amp, base, mirror = false, dx = 1.5 }) {
  const pts = [];
  for (let x = 0; x < len; x += dx) {
    const u = x / len;
    const y = base - amp * Math.exp(-SPRING.decay * u) * Math.cos(2 * Math.PI * SPRING.freq * u) * (1 - u * 0.02);
    pts.push([x, y]);
  }
  pts.push([len, base], [width, base]);
  const seq = mirror ? pts.map(([x, y]) => [width - x, y]).reverse() : pts;
  return `M${seq.map(([x, y]) => `${+x.toFixed(1)} ${y.toFixed(2)}`).join(' L')}`;
}

/** A spring as a CSS easing: 1 − e^(−decay·u)·cos(2π·freq·u), sampled at n + 1 points. */
function springEasing(decay, freq, n = 40) {
  const v = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    v.push(i === n ? 1 : +(1 - Math.exp(-decay * u) * Math.cos(2 * Math.PI * freq * u)).toFixed(4));
  }
  return `linear(${v.join(', ')})`;
}

window.PG = { SPRING, PluckedLine, Strings, audio, noteName, springPath, springEasing, clamp, lerp, smooth, reduced };
})();
