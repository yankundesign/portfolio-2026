/* What the four prototypes share: the works, a scope that cleans up after
 * itself, the paper's tooth, the crayon and charcoal that catch on it, and the pen.
 * Plain script, one global (SK), so the page opens from disk. */
(() => {
  const M = '../../site/public/canvas/mockups/';
  const LIVE = 'https://yankun.design';
  /* Words and figures are data/projects.ts, unchanged. `made` is what each case
   * study counts. `hue` is a colour taken from the cover itself. */
  const WORKS = [
    { n: '01', slug: 'control-hub-agentic', title: 'Control Hub Workflows', year: '2026', caption: 'The agentic experience admins set up and control', made: 'five prototypes', count: 5, hue: '#2f7be8',
      summary: 'Control Hub’s agentic experience: workflows admins build once, check, and run from the Assistant.',
      figures: [['WebexOne', 'Where the run was tested'], ['Adopted', 'The builder, by PM and engineering']], facts: ['Cisco Webex', 'Design lead', 'In progress'], img: M + 'control-hub-agentic-stack.png' },
    { n: '02', slug: 'chai', title: 'Control Hub AI Assistant', year: '2024–2026', caption: 'An AI assistant for IT admins', made: 'three releases', count: 3, hue: '#06a0b4',
      summary: 'Turned a low-adoption assistant into a task-aware admin workflow.',
      figures: [['3% → 18%', 'Monthly adoption'], ['86%', 'Drop in zero-result searches']], facts: ['Cisco Webex', 'Sole design lead', 'Shipped'], img: M + 'chai-v6.png' },
    { n: '03', slug: 'ebb', title: 'Ebb', year: '2026', caption: 'A pause between the tap and the feed', made: 'three breaths', count: 3, hue: '#5f8696',
      summary: 'A personal iOS app that inserts three breaths between opening TikTok or Instagram and entering the feed.',
      figures: [['12 s', 'Three breaths, every time'], ['18 s', 'When a loop is detected']], facts: ['iOS', 'Built by me', 'On the App Store'], img: M + 'ebb.png' },
    { n: '04', slug: 'zao', title: 'ZAO', year: '2026', caption: 'Learning design systems by building one with AI', made: 'sixteen components', count: 16, hue: '#8a8676', href: 'https://zaoui.dev/', ext: true,
      summary: 'An experimental design system at the boundary of 2D clarity and 3D presence, built for people and agents.',
      figures: [['16', 'Components, one construction'], ['7', 'Chart instruments, five rules']], facts: ['Design system', 'v0.1', 'In progress'], img: M + 'zao.png' },
    { n: '05', slug: 'sap-fieldglass', title: 'SAP Fieldglass', year: '2020–2024', caption: 'Simplified vendor management workflows', made: 'four roles', count: 4, hue: '#5b36f2',
      summary: 'Making a mission-critical workforce platform easier for occasional users.',
      figures: [['1,000+', 'Enterprise customers adopted the homepage'], ['4', 'Roles, each with its own template']], facts: ['Enterprise SaaS', 'UX designer', 'Shipped'], img: M + 'sap-fieldglass.png' },
    { n: '', slug: 'playground', title: 'Playground', year: '2025–2026', caption: 'A working shelf of AI tools, prompt systems, and team workflows', made: 'eight pieces', count: 8, hue: '#3049a6', href: LIVE + '/playground',
      summary: 'A working shelf of AI tools, prompt systems, and team workflows.', figures: [], facts: [], img: 'assets/playground.png' },
  ];
  WORKS.forEach((w) => { w.href = w.href || `${LIVE}/works/${w.slug}`; w.go = w.ext ? 'Visit ↗' : w.slug === 'playground' ? 'Open →' : 'Read →'; w.image = new Image(); w.image.src = w.img; w.ready = w.image.decode().catch(() => {}); });
  /* Links leave for the live pages in a new tab, so the prototype stays put. */
  const link = (w) => `href="${w.href}" target="_blank" rel="noopener"`;
  const HOME = `<a class="home mono" href="${LIVE}" target="_blank" rel="noopener">← Home</a>`;
  const notes = (w) => `<div class="notes"><div class="top"><h2>${w.title}</h2><span class="mono go">${w.go}</span></div><p class="sum">${w.summary}</p>${
    w.figures.length ? `<dl>${w.figures.map(([v, l]) => `<dt>${v}</dt><dd>${l}</dd>`).join('')}</dl>` : ''}<p class="mono facts">${[w.year, ...w.facts].map((f) => `<span>${f}</span>`).join(' · ')}</p></div>`;

  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ease = { out: (t) => 1 - (1 - t) ** 3, inOut: (t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), expo: (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)), settle: (t) => (t >= 1 ? 1 : 1 - Math.exp(-6.5 * t) * Math.cos(2 * Math.PI * 1.25 * t)) };
  const rng = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Everything a prototype starts, its scope stops. */
  const scope = () => {
    const offs = [], timers = new Set(); let frame = 0, loops = [], alive = true, last = 0;
    const run = (t) => { const dt = last ? Math.min(48, t - last) : 16; last = t; loops = loops.filter((f) => f(t, dt) !== false); frame = alive && loops.length ? requestAnimationFrame(run) : 0; if (!frame) last = 0; };
    return {
      on(el, ev, fn, opt) { el.addEventListener(ev, fn, opt); offs.push(() => el.removeEventListener(ev, fn, opt)); },
      later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; },
      cancel(id) { clearTimeout(id); timers.delete(id); },
      /* fn(time, dt) every frame until it returns false */
      loop(fn) { if (!loops.includes(fn)) loops.push(fn); if (!frame && alive) frame = requestAnimationFrame(run); },
      get alive() { return alive; },
      add(fn) { offs.push(fn); },
      off() { alive = false; cancelAnimationFrame(frame); timers.forEach(clearTimeout); offs.forEach((f) => f()); },
    };
  };

  /* Pointing, with a grace period: passing over something doesn't flash it, and
   * crossing a gap doesn't drop it. Focus counts as pointing, at once. */
  const intent = (s, change, { enter = 50, leave = 180 } = {}) => {
    let now = -1, id = 0;
    const set = (i, ev) => { if (i !== now) { const was = now; now = i; change(i, was, ev); } };
    return {
      point(i, ev) { s.cancel(id); if (i !== now) id = s.later(() => set(i, ev), now >= 0 ? enter * 1.6 : enter); },
      keep() { s.cancel(id); },
      focus(i) { s.cancel(id); set(i); },
      leave() { s.cancel(id); id = s.later(() => set(-1), leave); },
      get now() { return now; },
    };
  };

  /* ---- the paper's tooth: noise, blurred a little, then ranked, so that a
   * pressure of p covers exactly a fraction p of the paper ---- */
  const N = 256;
  const TOOTH = (() => {
    const r = rng(7), a = new Float32Array(N * N), b = new Float32Array(N * N), w = (i) => (i + N) % N;
    for (let i = 0; i < a.length; i++) a[i] = r();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let v = a[y * N + x] * 4;
      for (const [dx, dy, k] of [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 1], [-1, -1, 1], [1, -1, 1], [-1, 1, 1]]) v += a[w(y + dy) * N + w(x + dx)] * k;
      b[y * N + x] = v;
    }
    const order = Array.from(b.keys()).sort((i, j) => b[i] - b[j]);
    order.forEach((k, rank) => { a[k] = rank / order.length; });
    return a;
  })();
  const tooth = (x, y) => TOOTH[((y | 0) & (N - 1)) * N + ((x | 0) & (N - 1))];
  const hash = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const noise1 = (x) => { const i = Math.floor(x), f = x - i; return lerp(hash(i), hash(i + 1), f * f * (3 - 2 * f)); };

  /* A patch rubbed with the side of a stick: charcoal or pastel. `angle` is
   * the way the hand moved; streaks run along it, and the stick bites at its edges. */
  const rub = ({ w, h, press = .7, color = '#111a3d', angle = 0, seed = 1, soft = .16, edge = .16, streak = .42, ragged = 3, dust = .5 }) => {
    const d = Math.min(2, devicePixelRatio || 1), W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d));
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.style.width = w + 'px'; c.style.height = h + 'px';
    const g = c.getContext('2d'), im = g.createImageData(W, H), px = im.data, ca = Math.cos(angle), sa = Math.sin(angle);
    const col = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)), ox = hash(seed) * N, oy = hash(seed + .5) * N;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = x / d, Y = y / d, u = X * ca + Y * sa, v = -X * sa + Y * ca;
      const e = Math.min(X, w - X, Y, h - Y) - ragged * noise1((u + v) * .23 + seed * 9) - ragged * .6 * noise1(v * .9 + seed);
      if (e <= -2) continue;
      const band = noise1(v * .16 + seed * 31) * .6 + noise1(v * .8 + seed * 13) * .4;
      let p = press * (1 - streak + streak * 1.15 * band) + edge * Math.exp(-Math.max(0, e) / 2.6) - .14 * noise1(u * .03 + seed * 3);
      /* two sizes of grain: the paper's tooth, and the dust that fills it as the hand presses harder */
      const t = .62 * tooth(X * 1.9 + ox, Y * 1.9 + oy) + .38 * tooth(X * .83 + oy, Y * .83 + ox);
      const k = (y * W + x) * 4, grain = smooth(t - soft, t + soft, p), fill = dust * p * p;
      px[k] = col[0]; px[k + 1] = col[1]; px[k + 2] = col[2]; px[k + 3] = (1 - (1 - grain * .96) * (1 - fill)) * smooth(-2, 2, e) * 255;
    }
    g.putImageData(im, 0, 0); return c;
  };

  /* ---- the pen: a brush pen's line. Its width breathes with the hand, it
   * starts heavy, ends light, and runs a little past its corner ---- */
  const stroke = (pts, { w = 2, seed = 1, over = 0, curve = false, wob = 1, tail = .55 } = {}) => {
    const r = rng(seed * 97 + 3); let P = pts.map((p) => [p[0], p[1]]);
    if (over && P.length === 2) { const [a, b] = P, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, s = over * (.4 + r()), e = over * (.4 + r()); P = [[a[0] - ux * s, a[1] - uy * s], [b[0] + ux * e, b[1] + uy * e]]; }
    const X = [], Y = [];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.6));
      for (let k = i ? 1 : 0; k <= n; k++) {
        const t = k / n;
        if (!curve) { X.push(lerp(b[0], c[0], t)); Y.push(lerp(b[1], c[1], t)); continue; }
        const q = (p0, p1, p2, p3) => .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
        X.push(q(a[0], b[0], c[0], e[0])); Y.push(q(a[1], b[1], c[1], e[1]));
      }
    }
    const n = X.length, LX = [], LY = [], RX = [], RY = [], S = [0]; let s = 0;
    const len = X.reduce((q, _, i) => (i ? q + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]) : 0), 0), sd = r() * 400, bow = (r() - .5) * Math.min(len * .012, 2.4) * wob;
    for (let i = 0; i < n; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1); let nx = -(Y[i1] - Y[i0]), ny = X[i1] - X[i0]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
      if (i) s += Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]); S[i] = s;
      const off = bow * Math.sin(Math.PI * s / (len || 1)) + (noise1(s * .035 + sd) - .5) * 1.5 * wob, end = len - s;
      const hw = w / 2 * (.8 + .42 * noise1(s * .05 + sd * 2)) * (1 + .3 * Math.exp(-s / (w * 1.2))) * lerp(tail, 1, clamp(end / Math.max(8, len * .22))) ;
      LX.push(X[i] + nx * (off + hw)); LY.push(Y[i] + ny * (off + hw)); RX.push(X[i] + nx * (off - hw)); RY.push(Y[i] + ny * (off - hw));
    }
    return { len, draw(g, t = 1) {
      if (t <= 0) return; const stop = t * len; let m = n - 1; if (t < 1) { m = 1; while (m < n - 1 && S[m] < stop) m++; }
      g.beginPath(); g.moveTo(LX[0], LY[0]); for (let i = 1; i <= m; i++) g.lineTo(LX[i], LY[i]);
      const c = [(LX[m] + RX[m]) / 2, (LY[m] + RY[m]) / 2], a = Math.atan2(LY[m] - c[1], LX[m] - c[0]); g.arc(c[0], c[1], Math.hypot(LX[m] - c[0], LY[m] - c[1]), a, a - Math.PI, true);
      for (let i = m; i >= 0; i--) g.lineTo(RX[i], RY[i]);
      const o = [(LX[0] + RX[0]) / 2, (LY[0] + RY[0]) / 2], b = Math.atan2(RY[0] - o[1], RX[0] - o[0]); g.arc(o[0], o[1], Math.hypot(RX[0] - o[0], RY[0] - o[1]), b, b - Math.PI, true);
      g.fill();
    } };
  };

  const canvas = (w, h, cap = 2) => { const d = Math.min(cap, devicePixelRatio || 1), c = document.createElement('canvas'); c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.width = w + 'px'; c.style.height = h + 'px'; const g = c.getContext('2d'); g.scale(d, d); return { c, g, d }; };

  window.SK = { WORKS, VARIANTS: [], HOME, link, notes, clamp, lerp, smooth, ease, rng, still, scope, intent, tooth, hash, noise1, rub, stroke, canvas };
})();
