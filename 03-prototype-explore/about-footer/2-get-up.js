/* 2. Get up. No clicks.
 * The rule: the footer is every letter on this page, once, in order. None is added and none is lost.
 * When the reader arrives they get up and go to stand in a drawing; each takes a place near its own. */
(function () {
  const { FEET, frame, run, pointer, canvas, ease, clamp, reduced, EMAIL } = Foot;
  /* the About page's own words, top to bottom, from site/src/data/about.ts and SitePlan.tsx */
  const TEXT = 'Hi, I’m Yankun. A product designer, trained as an architect. I build what I design. San Francisco. Product designer, Cisco Webex. Résumé, PDF. Yankun, 2026. I design AI products for people with real work to do. Since 2024 that has been the AI assistant inside Webex Control Hub. It is the work I’d point at first. Read the case study. Trained as: An architect. B.S. in Architecture, University of Michigan, 2018. Then: M.S. in Human–Computer Interaction, Michigan, 2020. Four years at SAP Fieldglass. Now: Product designer at Cisco Webex, on the AI assistant inside Control Hub. On my own: Ebb, an iOS app on the App Store, and ZAO, a design system for coding agents. Floor plans. I came to product design from architecture. I kept the part about thinking in floor plans. I let go of the part where you wait eight years to see anything stand up. This site, as a plan. Every room is a page, and the doors open. Plan of this site, on the page’s twelve columns. Point at a room and its door opens. Off the clock. Yogurt, my cat. Outside, sometimes. Off-hours. Say hello.';
  const WORDS = TEXT.split(' '), N = [...TEXT.replace(/ /g, '')].length;
  /* the plan's walls, in modules (SitePlan.tsx): x0 y0 x1 y1 */
  const WALLS = [[0, 0, 12, 0], [0, 0, 0, 3], [0, 3, 5, 3], [2, 3, 2, 5], [2, 5, 5.6, 5], [6.4, 5, 12, 5], [12, 0, 12, 5], [7, 3, 12, 3], [5, 0, 5, 1.1], [5, 1.9, 5, 3.6], [5, 4.4, 5, 5], [7, 0, 7, 1.1], [7, 1.9, 7, 3.9], [7, 4.7, 7, 5]];
  const ACTS = [{ id: 'text', say: 'sitting down' }, { id: 'cat', say: 'a cat, asleep', hold: 4.6 }, { id: 'plan', say: 'a floor plan', hold: 4.6 }, { id: 'hello', say: 'hello', hold: 1e9 }];

  function mount(root) {
    const f = frame(root, { id: 'getup', ground: 'paper', label: 'Every letter on this page', colophon: 'Field notebook · About',
      play: `<button class="g-stage" type="button" aria-label="Make the letters form the next drawing"><canvas></canvas></button><a class="say g-say" href="mailto:${EMAIL}">Say hello <span aria-hidden="true">→</span></a>` });
    const P = pointer(), stage = f.$('.g-stage');
    const L = []; WORDS.forEach((w, wi) => [...w].forEach((c, i) => L.push({ c, wi, i, x: 0, y: 0, vx: 0, vy: 0, a: 0, k: 1, tx: 0, ty: 0, ta: 0, tk: 1, wait: 0, seed: Math.random() * 6.28, fly: 0 })));
    let act = 0, clock = 0, ready = false, here = false, sprites = {}, size = 24, homes = null, C;

    const font = (px) => `300 ${px}px Fraunces`;
    function sprite(c) {
      if (sprites[c]) return sprites[c];
      const d = C.dpr, o = document.createElement('canvas'), n = Math.ceil(size * 2 * d); o.width = o.height = n; const g = o.getContext('2d');
      g.font = font(size * d); g.fillStyle = '#16265e'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(c, n / 2, n / 2 + size * d * 0.3);
      return (sprites[c] = o);
    }
    /* the text as it would be read: set to the stage's measure, at the largest size that fits */
    function setText() {
      const g = C.ctx; let lines;
      for (size = C.w < 700 ? 20 : 40; size > 10; size -= 0.5) {
        g.font = font(size); lines = [[]]; let x = 0; const sp = g.measureText(' ').width;
        WORDS.forEach((w, wi) => { const ww = g.measureText(w).width; if (x + ww > C.w && x) { lines.push([]); x = 0; } lines[lines.length - 1].push([wi, x]); x += ww + sp; });
        if (lines.length * size * 1.42 < C.h - 96) break;
      }
      sprites = {}; g.font = font(size); const at = {}; lines.forEach((ln, li) => ln.forEach(([wi, x]) => (at[wi] = [x, li])));
      homes = L.map((l) => { const w = WORDS[l.wi], chars = [...w], pre = g.measureText(chars.slice(0, l.i).join('')).width, cw = g.measureText(l.c).width, [x, li] = at[l.wi]; return [x + pre + cw / 2, 12 + size * 0.7 + li * size * 1.42, 0]; });
    }
    function places(id) {
      const w = C.w, h = C.h - 84, out = [];
      if (id === 'text') return { pts: homes, k: 1 };
      if (id === 'cat') { const W = Math.min(w * 0.92, h / CAT_RATIO, 980), x0 = (w - W) / 2, y0 = (h - W * CAT_RATIO) / 2; for (let i = 0; i < N; i++) { const p = CAT_POINTS[i]; out.push([x0 + p[0] * W, y0 + p[1] * W, p[2]]); } return { pts: out, k: clamp(W / 52 / size, 0.3, 0.8) }; }
      if (id === 'plan') { const u = Math.min((w * 0.96) / 12, (h * 0.94) / 5), x0 = (w - 12 * u) / 2, y0 = (h - 5 * u) / 2, len = WALLS.reduce((s, b) => s + Math.hypot(b[2] - b[0], b[3] - b[1]), 0), rows = 3; let i = 0; const gap = (len * rows) / N, off = Math.min(0.12, 0.11);
        for (let r = 0; r < rows; r++) { let s = gap * (r / rows); for (const b of WALLS) { const l = Math.hypot(b[2] - b[0], b[3] - b[1]), dx = (b[2] - b[0]) / l, dy = (b[3] - b[1]) / l; while (s < l && i < N) { const n = (r - 1) * off; out.push([x0 + (b[0] + dx * s - dy * n) * u, y0 + (b[1] + dy * s + dx * n) * u, dy ? Math.PI / 2 : 0]); s += gap; i++; } s -= l; } }
        while (out.length < N) out.push(out[(Math.random() * out.length) | 0].slice()); return { pts: out, k: clamp((gap * u * 1.9) / size, 0.28, 0.62) }; }
      /* hello: the word's own shape, filled evenly (the same farthest-point order) */
      const o = document.createElement('canvas'), sc = 0.25, g = o.getContext('2d', { willReadFrequently: true }); o.width = w * sc; o.height = h * sc;
      let px = 400; g.font = `italic 400 ${px}px Fraunces`; let m = g.measureText('hello'); px = Math.min((px * w * 0.94) / m.width, h * 1.12) * sc; g.font = `italic 400 ${px}px Fraunces`; g.textAlign = 'center'; m = g.measureText('hello');
      g.fillText('hello', o.width / 2, (o.height + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      const im = g.getImageData(0, 0, o.width, o.height).data, ink = []; for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) if (im[(y * o.width + x) * 4 + 3] > 120) ink.push(x, y);
      const n = ink.length / 2, d = new Float32Array(n).fill(1e9); let k = 0;
      for (let i = 0; i < N; i++) { const a = ink[k * 2], b = ink[k * 2 + 1]; out.push([a / sc, b / sc, 0]); let best = -1; for (let j = 0; j < n; j++) { const u = ink[j * 2] - a, v = ink[j * 2 + 1] - b, e = u * u + v * v; if (e < d[j]) d[j] = e; if (d[j] > best) { best = d[j]; k = j; } } }
      return { pts: out, k: clamp((Math.sqrt(n / N) / sc) * 1.75 / size, 0.28, 0.9) };
    }
    function go(i, now) {
      act = i; clock = 0; const { pts, k } = places(ACTS[i].id);
      let order = [...pts.keys()];
      if (i) { /* near its own place: begin left to right, then swap pairs while it shortens the walk */
        const by = [...L.keys()].sort((a, b) => L[a].x - L[b].x); const to = [...order].sort((a, b) => pts[a][0] - pts[b][0]); by.forEach((l, j) => (order[l] = to[j]));
        const c = (l, p) => (L[l].x - pts[p][0]) ** 2 + (L[l].y - pts[p][1]) ** 2;
        for (let n = 0; n < 60000; n++) { const a = (Math.random() * N) | 0, b = (Math.random() * N) | 0; if (c(a, order[a]) + c(b, order[b]) > c(a, order[b]) + c(b, order[a])) [order[a], order[b]] = [order[b], order[a]]; }
      }
      L.forEach((l, j) => { const p = pts[order[j]]; l.tx = p[0]; l.ty = p[1]; l.ta = p[2]; l.tk = k; l.wait = now ? 0 : (l.x / C.w) * 0.7 + Math.random() * 0.25; l.fly = now ? 0 : 1; if (now) { l.x = l.tx; l.y = l.ty; l.a = l.ta; l.k = k; l.vx = l.vy = 0; } });
      f.read(`<b>${N}</b> letters, ${ACTS[i].say}`);
    }
    const next = () => go(act === ACTS.length - 1 ? 0 : act + 1, reduced.matches);
    stage.addEventListener('click', () => ready && next());

    function step(dt, t) {
      if (!ready) return; const g = C.ctx, d = C.dpr, q = P.on(stage), still = reduced.matches; clock += dt;
      if (here && !still) { if (act === 0 && clock > 1.5) go(1); else if (act && act < ACTS.length - 1 && clock > ACTS[act].hold) go(act + 1); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      for (const l of L) {
        if (l.wait > 0) l.wait -= dt;
        else {
          const ex = l.tx - l.x, ey = l.ty - l.y, far = Math.min(1, Math.hypot(ex, ey) / 160), K = 34, D = 8.6;
          let ax = ex * K * (1 - far * 0.55) - l.vx * D, ay = ey * K * (1 - far * 0.55) - l.vy * D;
          /* on the way, one wind carries them all: a slow curl, so they move as a flock */
          if (far > 0.05 && clock < 4) { const far = Math.min(1, Math.hypot(ex, ey) / 160) * Math.exp(-clock / 1.3); const u = l.x * 0.006, v = l.y * 0.008; ax += (Math.cos(v * 2.1 + t * 0.9) + Math.sin(u + v)) * 1500 * far; ay += (Math.sin(u * 1.9 - t * 0.8) - Math.cos(u - v)) * 1500 * far; }
          if (!still && P.seen) { const mx = l.x - q.x, my = l.y - q.y, m = Math.hypot(mx, my), R = C.w < 700 ? 60 : 110; if (m < R) { const s = (1 - m / R) ** 2 * 15000; ax += (mx / (m || 1)) * s - my * 18 * (1 - m / R); ay += (my / (m || 1)) * s + mx * 18 * (1 - m / R); } }
          l.vx += ax * dt; l.vy += ay * dt; l.x += l.vx * dt; l.y += l.vy * dt;
          const sp = Math.hypot(l.vx, l.vy), lean = clamp(l.vx / 900, -1, 1) * Math.min(1, sp / 200); l.a = ease(l.a, l.ta + lean, 9, dt); l.k = ease(l.k, l.tk, 4, dt);
        }
        const c = Math.cos(l.a) * l.k, s = Math.sin(l.a) * l.k, im = sprite(l.c), o = size * d; g.setTransform(c, s, -s, c, l.x * d, l.y * d); g.drawImage(im, -o, -o);
      }
    }
    C = canvas(f.$('canvas'), (s) => { C = s; if (document.fonts.check(font(20))) { const was = ready; setText(); ready = true; go(was ? act : 0, true); } });
    Promise.all([document.fonts.load(font(20), 'a'), document.fonts.load('italic 400 20px Fraunces', 'a')]).then(() => { if (!ready || !homes) { setText(); ready = true; } else setText(); go(reduced.matches ? 3 : act, true); clock = 0; });
    const stop = run(f.foot, { step, arrive() { here = true; clock = 0; }, leave() { here = false; if (ready && !reduced.matches) go(0, true); } });
    return () => { stop(); P.off(); C.off(); };
  }
  FEET.push({ name: 'Get up', mount });
})();
