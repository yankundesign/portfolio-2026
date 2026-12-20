import { $, $$, arrow, clamp, lerp, reduced, Scope, stage, type Stage } from './kit';

type Mat = 'paper' | 'cloth' | 'steel' | 'blueprint' | 'lacquer';
interface Locks { all: number[]; i: number; best: number }
interface Point { x: number; y: number }
/** The sound, once it has been switched on: one context, a gain for each source. */
interface Rig {
  ctx: AudioContext; t0: number; master: GainNode; gStatic: GainNode; gKeys: GainNode; gTide: GainNode;
  gTick: GainNode; tickF: BiquadFilterNode; voice: HTMLAudioElement;
}

/**
 * Radio
 *
 * One number, the frequency, 88 to 108. Three stations sit on the band, and
 * each is a different kind of sound: Keys is music (sixteen notes, one every
 * half second, on a loop), Indigo a voice (the station's intro), Tide the
 * sea. How much of one you receive is a Gaussian of your distance from it,
 * 0.45 MHz wide, and the rest is static.
 * The screen is an oscilloscope, as on a music player: it draws the sound
 * itself, 24 ms of it a sweep, and each sweep starts where the wave crosses
 * zero going up, so a held note stands still. Notes are smooth and repeat; a
 * voice is a burst for every pulse of the vocal cords; the sea is slow and
 * has no shape; static is fuzz.
 * The speaker is a grid of dots. Sound leaves its centre and takes 0.9 s to
 * reach the corner, and each dot shows how loud the sound was when the wave
 * now passing it set out. The cursor pushes the dots aside, and a tap sends a
 * ring out from under it, as on a drum skin.
 * Both show what is on air at the volume set; the Sound switch is only whether
 * the browser plays it. Keys is heard from the same formula the screen draws.
 * The voice's loudness was measured from the recording, 25 times a second,
 * and its wave is modelled: a pulse train through three formants.
 *
 * `plinth` is what the receiver stands on, with the receiver and its swatches
 * in it. Everything is found inside it: going back from /radio, the two pages'
 * radios are both in the document for a moment. `page` says when it may run:
 * the playground by default, or the radio's own page. */
export function mountRadio(plinth: HTMLElement, page: Stage = stage): () => void {
  const life = new Scope();
  const part = <T extends Element = HTMLElement>(sel: string) => $<T>(sel, plinth);
  const radio = part('#radio'), speaker = part('#rSpeaker');
  const gr = part<HTMLCanvasElement>('#grille'), gx = gr.getContext('2d')!, sc = part<HTMLCanvasElement>('#scope'), sx = sc.getContext('2d')!;
  const knob = part('#rKnob'), volEl = part('#rVol'), sndBtn = part('#rSound');
  const STATIONS = [
    { f: 91.5, name: 'Keys', say: 'Music · sixteen notes, on a loop' },
    { f: 98.6, name: 'Indigo', say: "A voice · the station's intro" },
    { f: 104.3, name: 'Tide', say: 'The sea · a wave every six seconds' },
  ];
  const MATS: Mat[] = ['paper', 'cloth', 'steel', 'blueprint', 'lacquer'];
  const TICK: Record<Mat, number> = { paper: 900, cloth: 500, steel: 4200, blueprint: 2400, lacquer: 1500 };   // each material's detent, Hz
  const TAU = Math.PI * 2, SWEEP = 0.024, TRAVEL = 0.9, STILL = 0.3;
  let f = 98.6, vol = 0.7, mat: Mat = 'paper', raf = 0, t0 = performance.now(), seen = false, glide = 0;
  let ink = { c: '', on: '', hi: '', lo: '', trace: '', thi: '', glow: '', glass: '' };
  let ptr: Point | null = null, ripples: (Point & { t: number })[] = [];
  let rig: Rig | null = null, sounding = false;

  // The dial's ring: a tick each MHz over 270°, a longer one every four.
  let ticks = '';
  for (let i = 0; i <= 20; i++) {
    const a = ((-135 + i * 13.5 - 90) * Math.PI) / 180, r0 = i % 4 === 0 ? 72 : 77, r1 = 83;
    ticks += `M${(88 + r0 * Math.cos(a)).toFixed(2)} ${(88 + r0 * Math.sin(a)).toFixed(2)}L${(88 + r1 * Math.cos(a)).toFixed(2)} ${(88 + r1 * Math.sin(a)).toFixed(2)}`;
  }
  part('#rTicks').setAttribute('d', ticks);

  const locks = () => {
    const all = STATIONS.map((s) => Math.exp(-(((f - s.f) / 0.45) ** 2)));
    const i = all.indexOf(Math.max(...all));
    return { all, i, best: all[i] };
  };

  /* What each station sends: the sound, −1 to 1, and how loud it is, 0 to 1. */
  // Keys: A minor 9, then F major 7. Each note is struck and rings off (half gone in 0.35 s), with two overtones.
  const LOOP = 8;
  const NOTES = [57, 64, 69, 72, 71, 69, 64, 60, 53, 60, 65, 69, 67, 65, 60, 57].map((m, j) => ({ at: j * 0.5, hz: 440 * 2 ** ((m - 69) / 12), v: j % 8 === 0 ? 1 : j % 2 ? 0.62 : 0.8 }));
  const struck = (age: number) => (1 - Math.exp(-age / 0.006)) * Math.exp(-age / 0.5);
  const age = (t: number, n: { at: number }) => (((t - n.at) % LOOP) + LOOP) % LOOP;
  const keys = (t: number) => {
    let y = 0;
    for (const n of NOTES) { const a = age(t, n); if (a < 2.4) { const w = TAU * n.hz * a; y += n.v * struck(a) * (Math.sin(w) + 0.32 * Math.sin(2 * w) + 0.1 * Math.sin(3 * w)); } }
    return y * 0.82;
  };
  const keysLoud = (t: number) => { let e = 0; for (const n of NOTES) { const a = age(t, n); if (a < 2.4) e += n.v * struck(a); } return Math.min(1, e * 0.72); };
  // Indigo: the recording's loudness, 25 values a second (0 to z), and a voice's wave under it.
  const SAID = '015axye227mb5mpjigh6gheb887400000000013bvwl63237hxui622fjkbbfhhdcb822211almlgfgb322irkmmld38ajnlimkkmmjh55hnmehgefd9883210000000012iwzh7uzptustrqrpmk89qvwvrnquqqnjgffakieb8632215mlkjgggfe95gkloe7c86531222211000000012235vt6314214eqnljgcefc6111111299mnvpf8738ahnopic665322221000000012iq5aeclsqji8aeltom8221lun8255gnjh99kjgdcglmosslmllnjec972311dghc57gjf422nmgefecbba866850000000111654qvxod52qvorplg4134did964222111000000000mruxn9tzwric732221110000016kpljsphuqpoosoc4dihfdcdc61210000000';
  const SAID_S = 19.344;
  const said = (t: number) => {
    const u = ((((t % SAID_S) + SAID_S) % SAID_S) * 25) % SAID.length, i = Math.floor(u), a = parseInt(SAID[i], 36), b = parseInt(SAID[(i + 1) % SAID.length], 36);
    return (a + (b - a) * (u - i)) / 35;
  };
  const voice = (t: number) => {
    const e = said(t);
    if (e < 0.02) return 0;
    const bend = 0.1 * Math.sin(TAU * 0.7 * t) + 0.05 * Math.sin(TAU * 1.9 * t), hz = 172 * (1 + bend);
    const turns = 172 * (t - (0.1 / (TAU * 0.7)) * Math.cos(TAU * 0.7 * t) - (0.05 / (TAU * 1.9)) * Math.cos(TAU * 1.9 * t));
    const since = (turns - Math.floor(turns)) / hz;                                  // seconds since the cords last closed
    const f1 = 520 + 240 * Math.sin(TAU * 1.3 * t), f2 = 1500 + 500 * Math.sin(TAU * 0.9 * t + 1);
    return e * 1.1 * (Math.sin(TAU * f1 * since) * Math.exp(-since * 420) + 0.5 * Math.sin(TAU * f2 * since) * Math.exp(-since * 560) + 0.2 * Math.sin(TAU * 2600 * since) * Math.exp(-since * 700));
  };
  // Tide: sixteen low tones with nothing in common, under a swell that comes every six seconds.
  let seed = 5;
  const lcg = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const SEA = Array.from({ length: 16 }, () => { const hz = 70 + 830 * lcg() ** 1.5; return { hz, ph: TAU * lcg(), a: (70 / hz) ** 0.3 }; });
  const SEA_N = Math.sqrt(SEA.reduce((s, w) => s + w.a * w.a, 0) / 2) * 1.9;
  const swell = (t: number) => 0.5 + 0.5 * Math.sin((TAU * t) / 6);
  const tide = (t: number) => { let y = 0; for (const w of SEA) y += w.a * Math.sin(TAU * w.hz * t + w.ph); return (y / SEA_N) * (0.12 + 0.88 * swell(t)); };

  // One clock for what is drawn and what is heard: the sound's own once it is on.
  const now = () => (rig && sounding ? rig.ctx.currentTime - rig.t0 : (performance.now() - t0) / 1000);
  const wave = (t: number, L: Locks, dv: number) => (L.all[0] > 0.01 ? L.all[0] * keys(t) : 0) + (L.all[1] > 0.01 ? L.all[1] * voice(t + dv) : 0) + (L.all[2] > 0.01 ? L.all[2] * tide(t) : 0);
  const loud = (t: number, L: Locks, dv: number) => L.all[0] * keysLoud(t) + L.all[1] * said(t + dv) + L.all[2] * swell(t) * 0.85;

  function read() {
    const cs = getComputedStyle(radio), v = (k: string) => { const s = cs.getPropertyValue(k).trim(); return s === 'none' ? '' : s; };
    ink = { c: v('--dot-c'), on: v('--dot-on'), hi: v('--dot-hi'), lo: v('--dot-lo'), trace: v('--trace'), thi: v('--trace-hi'), glow: v('--trace-glow'), glass: v('--glass-ink') };
  }
  function fit() {
    const d = Math.min(devicePixelRatio || 1, 2);
    for (const cv of [gr, sc]) { const r = cv.getBoundingClientRect(); if (r.width) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); } }
  }
  function drawScope(T: number, L: Locks, dv: number, still: boolean) {
    const W = sc.width, H = sc.height, d = W / (sc.clientWidth || W), mid = H / 2, A = H * 0.43;
    if (!W) return;
    sx.clearRect(0, 0, W, H);
    sx.globalAlpha = 0.16; sx.strokeStyle = ink.glass; sx.lineWidth = d;
    sx.beginPath(); sx.moveTo(0, mid); sx.lineTo(W, mid);
    for (let i = 1; i < 8; i++) { sx.moveTo((W * i) / 8, mid - 4 * d); sx.lineTo((W * i) / 8, mid + 4 * d); }
    sx.stroke(); sx.globalAlpha = 1;
    const N = Math.round(W / d / 1.5), dt = SWEEP / N, hiss = (1 - L.best) * 0.5, pts: number[] = [];
    // The trigger: the first rising zero crossing in the 14 ms before the sweep.
    let start = T - SWEEP - 0.014;
    if (L.best > 0.25) {
      let prev = wave(start, L, dv);
      for (let i = 1; i <= 140; i++) {
        const tt = start + i * 0.0001, y = wave(tt, L, dv);
        if (prev <= 0 && y > 0 && wave(tt + 0.0005, L, dv) > y) { start = tt - (0.0001 * y) / (y - prev); break; }
        prev = y;
      }
    }
    let sd = 7;
    const rnd = () => (still ? ((sd = (sd * 16807) % 2147483647) / 2147483647) : Math.random());
    const knee = (y: number) => { const m = Math.abs(y); return m < 0.8 ? y : Math.sign(y) * (0.8 + 0.26 * Math.tanh((m - 0.8) / 0.26)); };   // the glass has an edge: the loudest peaks round off against it
    for (let i = 0; i <= N; i++) pts.push(mid - knee((wave(start + i * dt, L, dv) + hiss * (rnd() - 0.5) * 2) * vol * 1.3) * A);
    const line = (dy: number, color: string, blur: boolean) => {
      sx.beginPath();
      pts.forEach((y, i) => { const x = (i / N) * W; if (i) sx.lineTo(x, y + dy); else sx.moveTo(x, y + dy); });
      sx.strokeStyle = color; sx.lineWidth = 1.5 * d; sx.lineJoin = 'round';
      sx.shadowColor = blur ? ink.glow : 'transparent'; sx.shadowBlur = blur ? 9 * d : 0;
      sx.stroke(); sx.shadowBlur = 0;
    };
    if (ink.thi) line(1.2 * d, ink.thi, false);     // pressed into paper: a lit lower edge
    line(0, ink.trace, !!ink.glow);
  }
  function drawGrille(T: number, L: Locks, dv: number, still: boolean) {
    const W = gr.width, H = gr.height, d = W / (gr.clientWidth || W);
    if (!W) return;
    gx.clearRect(0, 0, W, H);
    const cols = Math.max(6, Math.round(W / d / 13)), rows = Math.max(6, Math.round(H / d / 13));
    const gxs = W / cols, gys = H / rows, r0 = Math.min(gxs, gys) * 0.42, off = d, R = Math.hypot(W, H) / 2;
    // How loud it was, at 29 moments from now back to 0.9 s ago: one for each distance from the centre.
    const BINS = 28, was = [];
    for (let b = 0; b <= BINS; b++) was.push(loud(T - (b / BINS) * TRAVEL, L, dv));
    const hiss = still ? 0 : 1 - L.best, clockS = performance.now() / 1000, reach = 58 * d;
    ripples = ripples.filter((rp) => clockS - rp.t < 2.2);
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      let x = (c + 0.5) * gxs, y = (r + 0.5) * gys, size = 1;
      const dist = Math.hypot(x - W / 2, y - H / 2) / R, u = dist * BINS, b = Math.min(BINS - 1, Math.floor(u));
      let a = vol * (was[b] + (was[b + 1] - was[b]) * (u - b)) * (1.12 - 0.5 * dist) + vol * hiss * Math.random() * 0.5;
      for (const rp of ripples) {                       // a tap's ring: 240 px a second, 18 px wide, gone in two seconds
        const old = clockS - rp.t, far = Math.hypot(x - rp.x, y - rp.y), q = (far - old * 240 * d) / (18 * d);
        if (q > -2 && q < 2) { const k = Math.exp(-q * q) * Math.exp(-old * 1.6); a += k; if (far > 0.01) { x += ((x - rp.x) / far) * k * 3.5 * d; y += ((y - rp.y) / far) * k * 3.5 * d; } }
      }
      if (ptr) {                                        // the cursor: the dots make room for it
        const far = Math.hypot(x - ptr.x, y - ptr.y);
        if (far < reach) { const k = (1 - far / reach) ** 2, s = far || 1; x += ((x - ptr.x) / s) * k * 10 * d; y += ((y - ptr.y) / s) * k * 10 * d; size = 1 - 0.35 * k; }
      }
      a = clamp(a, 0, 1);
      const rad = r0 * (0.4 + 0.6 * a) * size;
      if (ink.hi) { gx.fillStyle = ink.hi; gx.beginPath(); gx.arc(x - off, y - off, rad, 0, 7); gx.fill(); }
      if (ink.lo) { gx.fillStyle = ink.lo; gx.beginPath(); gx.arc(x + off, y + off, rad, 0, 7); gx.fill(); }
      gx.fillStyle = ink.c; gx.beginPath(); gx.arc(x, y, rad, 0, 7); gx.fill();
      if (a > 0.02) { gx.globalAlpha = a; gx.fillStyle = ink.on; gx.beginPath(); gx.arc(x, y, rad, 0, 7); gx.fill(); gx.globalAlpha = 1; }
    }
  }
  function draw(still: boolean) {
    const T = still ? STILL : now(), L = locks(), dv = rig && sounding && !still ? rig.voice.currentTime - T : 0;
    drawScope(T, L, dv, still); drawGrille(T, L, dv, still);
  }
  function loop() {
    raf = 0;
    if (!seen || !page.live || reduced()) return;
    draw(false);
    raf = life.frame(loop);
  }
  const kick = () => { if (reduced()) draw(true); else if (!raf) raf = life.frame(loop); };


  /* Sound. Built on the first switch-on (a gesture), suspended when off. */
  function build(): Rig | null {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    const c = new AC(), buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    const t0 = c.currentTime;
    const noise = () => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
    const gain = (v: number) => { const g = c.createGain(); g.gain.value = v; return g; };
    const filter = (type: BiquadFilterType, hz: number, q?: number) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = hz; if (q) b.Q.value = q; return b; };
    const master = gain(vol); master.connect(c.destination);
    const gStatic = gain(0); noise().connect(filter('bandpass', 2200, 0.5)).connect(gStatic).connect(master);
    // Keys: the loop, written out by the formula the screen draws.
    const kb = c.createBuffer(1, Math.round(c.sampleRate * LOOP), c.sampleRate), kd = kb.getChannelData(0);
    for (let i = 0; i < kd.length; i++) kd[i] = keys(i / c.sampleRate) * 0.6;
    const ks = c.createBufferSource(); ks.buffer = kb; ks.loop = true;
    const gKeys = gain(0); ks.connect(gKeys).connect(master); ks.start(t0);
    // Tide: low noise under the same six-second swell.
    const sw = gain(0.56), lfo = c.createOscillator(); lfo.frequency.value = 1 / 6; lfo.connect(gain(0.44)).connect(sw.gain); lfo.start(t0);
    const gTide = gain(0); noise().connect(filter('lowpass', 600)).connect(sw).connect(gTide).connect(master);
    const tickF = filter('bandpass', TICK[mat], 4), gTick = gain(0); noise().connect(tickF).connect(gTick).connect(master);
    const voice = new Audio('/radio/intro.mp3'); voice.loop = true; voice.volume = 0;
    return { ctx: c, t0, master, gStatic, gKeys, gTide, gTick, tickF, voice };
  }
  function mix() {
    if (!rig || !sounding) return;
    const at = rig.ctx.currentTime, L = locks();
    rig.master.gain.setTargetAtTime(vol, at, 0.03);
    rig.gStatic.gain.setTargetAtTime((1 - L.best) * 0.2, at, 0.04);
    rig.gKeys.gain.setTargetAtTime(L.all[0] * 0.3, at, 0.04);
    rig.gTide.gain.setTargetAtTime(L.all[2] * 0.6, at, 0.04);
    rig.voice.volume = clamp(L.all[1] * vol, 0, 1);
  }
  function detent() {
    if (!rig || !sounding) return;
    const at = rig.ctx.currentTime;
    rig.tickF.frequency.value = TICK[mat];
    rig.gTick.gain.cancelScheduledValues(at); rig.gTick.gain.setValueAtTime(0.5, at); rig.gTick.gain.exponentialRampToValueAtTime(0.001, at + 0.03);
  }
  // A tap on the speaker, heard: a low thump, 120 Hz falling to 48.
  function thump() {
    if (!rig || !sounding) return;
    const c = rig.ctx, at = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(120, at); o.frequency.exponentialRampToValueAtTime(48, at + 0.16);
    g.gain.setValueAtTime(0.5, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.2);
    o.connect(g).connect(rig.master); o.start(at); o.stop(at + 0.22);
  }
  function sound(on: boolean) {
    rig ??= on ? build() : null;
    if (!rig) return;
    sounding = on;
    sndBtn.setAttribute('aria-checked', String(on));
    if (on) { void rig.ctx.resume(); rig.voice.play().catch(() => {}); mix(); } else { void rig.ctx.suspend(); rig.voice.pause(); t0 = performance.now() - (rig.ctx.currentTime - rig.t0) * 1000; }
    if (reduced()) draw(true);
  }
  const quiet = () => { if (sounding) sound(false); };
  life.on(sndBtn, 'click', () => sound(!sounding));
  life.add(() => { if (rig) { rig.voice.pause(); void rig.ctx.close(); } });


  function show() {
    const L = locks(), u = (f - 88) / 20, on = L.best > 0.5, name = on ? STATIONS[L.i].name : 'Static', say = on ? STATIONS[L.i].say : 'Between stations';
    radio.style.setProperty('--tune', u.toFixed(4));
    radio.style.setProperty('--turn', `${((u - 0.5) * 270).toFixed(2)}deg`);
    part('#rFreq').textContent = f.toFixed(1);
    if (part('#rName').textContent !== name) { part('#rName').textContent = name; part('#rSay').textContent = say; }
    part('#rLamp').toggleAttribute('data-on', on);
    $$('#rMeter i', radio).forEach((b, i) => b.toggleAttribute('data-on', L.best * 5 > i + 0.5));
    $$('.r-key', radio).forEach((k) => k.toggleAttribute('data-on', Math.abs(Number(k.dataset.f) - f) < 0.05));
    knob.setAttribute('aria-valuenow', f.toFixed(1));
    knob.setAttribute('aria-valuetext', `${f.toFixed(1)} MHz, ${name}`);
    mix();
    if (reduced()) draw(true);
  }
  function tune(to: number) {
    const was = f;
    f = Math.round(clamp(to, 88, 108) * 10) / 10;
    if (Math.floor(f) !== Math.floor(was)) detent();
    show();
  }
  // A station key carries the needle there, through whatever lies between.
  function go(to: number) {
    cancelAnimationFrame(glide);
    if (reduced()) return tune(to);
    const from = f, start = performance.now(), ms = 240 + Math.abs(to - from) * 45;
    const step = (at: number) => { const p = clamp((at - start) / ms, 0, 1); tune(lerp(from, to, p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2)); if (p < 1) glide = life.frame(step); };
    glide = life.frame(step);
  }
  $$('.r-key', radio).forEach((k) => life.on(k, 'click', () => go(Number(k.dataset.f))));

  // The speaker under the hand: the dots part for the cursor, and a tap rings.
  const onGrille = (e: PointerEvent) => { const r = gr.getBoundingClientRect(), d = gr.width / (r.width || 1); return { x: (e.clientX - r.left) * d, y: (e.clientY - r.top) * d }; };
  life.on(speaker, 'pointermove', (e) => { if (e.pointerType !== 'touch') { ptr = onGrille(e); if (reduced()) draw(true); } });
  life.on(speaker, 'pointerleave', () => { ptr = null; if (reduced()) draw(true); });
  function tap(at: Point) {
    if (reduced()) return;
    ripples.push({ ...at, t: performance.now() / 1000 });
    if (ripples.length > 6) ripples.shift();
    thump();
  }
  life.on(speaker, 'pointerdown', (e) => { if (!e.button) tap(onGrille(e)); });
  life.on(speaker, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap({ x: gr.width / 2, y: gr.height / 2 }); } });

  // The dial: its mark points at the pointer. 270° of travel, 88 to 108.
  function drag(el: HTMLElement, move: (e: PointerEvent) => void) {
    let held = false;
    life.on(el, 'pointerdown', (e) => { if (e.button) return; el.setPointerCapture(e.pointerId); held = true; cancelAnimationFrame(glide); move(e); e.preventDefault(); el.focus({ preventScroll: true }); });
    life.on(el, 'pointermove', (e) => { if (held) move(e); });
    const up = () => { held = false; };
    life.on(el, 'pointerup', up); life.on(el, 'pointercancel', up);
  }
  drag(knob, (e: PointerEvent) => {
    const r = knob.getBoundingClientRect();
    const a = (Math.atan2(e.clientX - (r.left + r.width / 2), r.top + r.height / 2 - e.clientY) * 180) / Math.PI;
    tune(88 + ((clamp(a, -135, 135) + 135) / 270) * 20);
  });
  life.on(knob, 'keydown', (e) => {
    const d = arrow(e.key);
    if (d) { e.preventDefault(); tune(f + d * (e.shiftKey ? 1 : 0.1)); }
  });
  function setVol(v: number) {
    vol = clamp(v, 0, 1);
    radio.style.setProperty('--vol', vol.toFixed(3));
    volEl.setAttribute('aria-valuenow', String(Math.round(vol * 100)));
    mix();
    if (reduced()) draw(true);
  }
  drag(volEl, (e: PointerEvent) => { const r = volEl.getBoundingClientRect(); setVol((e.clientX - r.left - 9) / (r.width - 18)); });
  life.on(volEl, 'keydown', (e) => {
    const d = arrow(e.key);
    if (d) { e.preventDefault(); setVol(vol + d * 0.05); }
  });

  function setMat(m: Mat) {
    mat = m; radio.dataset.mat = m;
    $$('.sw', plinth).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mat === m)));
    part('#matName').textContent = m[0].toUpperCase() + m.slice(1);
    part('#matNo').textContent = `0${MATS.indexOf(m) + 1}/0${MATS.length}`;
    read(); detent();
    if (reduced()) draw(true);
    else radio.animate([{ transform: 'scale(0.985)', opacity: 0.55 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  }
  $$('.sw', plinth).forEach((b) => life.on(b, 'click', () => setMat(b.dataset.mat as Mat)));

  // The lamp: the cursor, as on the homepage. The sheen and the dial's highlight follow it.
  life.on(plinth, 'pointermove', (e) => {
    const r = radio.getBoundingClientRect(), k = knob.getBoundingClientRect();
    radio.style.setProperty('--lx', clamp((e.clientX - r.left) / r.width, -0.2, 1.2).toFixed(3));
    radio.style.setProperty('--ly', clamp((e.clientY - r.top) / r.height, -0.2, 1.2).toFixed(3));
    radio.style.setProperty('--la', `${((Math.atan2(e.clientY - (k.top + k.height / 2), e.clientX - (k.left + k.width / 2)) * 180) / Math.PI + 90).toFixed(1)}deg`);
  });

  life.seen(plinth, 0.15, (on) => { seen = on; if (seen) kick(); else quiet(); });
  const size = () => { fit(); read(); show(); draw(true); kick(); };
  life.on(window, 'resize', size);
  life.add(page.watch(() => { if (!page.live || page.opened) quiet(); if (page.live) size(); }));
  size();
  return life.end;
}
