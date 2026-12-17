/* 4. Stands up. No clicks; one for the lights.
 * The rule: HELLO is a floor plan on a grid of modules, cut at the walls, as the plan of this site above
 * it is. On arrival the view tips from plan to axonometric and the walls go up. The cursor is the lamp:
 * shadows fall away from it, and the walls under it rise, as the letters of the titles do. */
(function () {
  const { FEET, frame, run, pointer, canvas, ease, clamp, reduced, EMAIL } = Foot;
  const T = 0.84, Y = [0, T, 1.46, 2.08, 2.92, 3.54, 4.16, 5];
  const col = (x, a = 0, b = 7) => Y.slice(a, b).map((y, i) => [x, y, T, Y[a + i + 1] - y]);
  const bar = (x0, x1, k) => { const n = Math.max(1, Math.round((x1 - x0) / 0.8)), w = (x1 - x0) / n; return Array.from({ length: n }, (_, i) => [x0 + i * w, Y[k], w, Y[k + 1] - Y[k]]); };
  const G = { H: [3.5, (w) => [...col(0), ...col(w - T), ...bar(T, w - T, 3)]], E: [3.1, (w) => [...col(0), ...bar(T, w, 0), ...bar(T, w - 0.5, 3), ...bar(T, w, 6)]], L: [2.9, (w) => [...col(0), ...bar(T, w, 6)]], O: [3.8, (w) => [...col(0), ...col(w - T), ...bar(T, w - T, 0), ...bar(T, w - T, 6)]] };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = (c) => `rgb(${c.map(Math.round)})`;
  const INK = hex('#16265e'), PAPER = hex('#f4f1ea'), NIGHT = hex('#0f1a40'), LIFT = hex('#7e96d7');

  function mount(root) {
    const f = frame(root, { id: 'up', ground: 'vellum', label: 'Hello, as a plan', colophon: 'Field notebook · About',
      play: `<canvas aria-hidden="true"></canvas><div class="u-foot"><a class="say u-say" href="mailto:${EMAIL}">Say hello <span aria-hidden="true">→</span></a><button type="button" class="u-lights mono u" aria-pressed="false">Lights on</button></div>` });
    const P = pointer(), lights = f.$('.u-lights'), cat = { ink: new Image(), paper: new Image() }; cat.ink.src = 'assets/cat-ink.png'; cat.paper.src = 'assets/cat-paper.png';
    let C, boxes = [], size = [0, 0], rows = 1, up = false, tilt = 0, tv = 0, night = 0, dark = false, clock = 0, took = 0, lamp = { x: -0.6, y: -0.5 }, S = 40, seatCat = [0, 0];

    function plan() {
      const words = C.w < 720 ? ['HEL', 'LO'] : ['HELLO'], old = boxes; rows = words.length; boxes = []; let W = 0;
      words.forEach((word, r) => { let x = 0; [...word].forEach((c) => { const [w, make] = G[c]; make(w).forEach(([bx, by, bw, bd]) => boxes.push({ l: c === 'L', x: x + bx, y: by + r * 6.6, w: bw, d: bd, h: 0, v: 0, seed: (Math.sin(boxes.length * 91.7) + 1) / 2 })); x += w + 0.95; }); W = Math.max(W, x - 0.95); });
      seatCat = [boxes.find((b) => b.l).x + T + 0.16, 2.86]; // the first L's courtyard
      size = [W, rows * 6.6 - 1.6]; if (old.length === boxes.length) boxes.forEach((b, i) => (b.h = old[i].h));
    }
    const PSI = 0.21, PHI = 0.82; // where the view comes to rest: 12° round, 47° up
    function cam() { const ps = PSI * tilt, ph = Math.PI / 2 + (PHI - Math.PI / 2) * tilt, c = Math.cos(ps), s = Math.sin(ps), sp = Math.sin(ph), cp = Math.cos(ph), [W, D] = size;
      const fitW = (C.w * (rows > 1 ? 0.96 : 0.94)) / (W * Math.cos(PSI) + D * Math.sin(PSI)), hgt = (W * Math.sin(PSI) + D * Math.cos(PSI)) * Math.sin(PHI) + 3.1 * Math.cos(PHI); S = Math.min(fitW, (C.h - 120) / Math.max(hgt, D * 1.15));
      const ox = C.w / 2, oy = (C.h - 86) / 2 + tilt * S * 0.75; return { c, s, p: (x, y, z) => { const a = x - W / 2, b = y - D / 2; return [ox + (a * c - b * s) * S, oy + ((a * s + b * c) * sp - z * cp) * S]; }, depth: (x, y) => x * s + y * c, un: (mx, my) => { const X = (mx - ox) / S, Yy = (my - oy) / S / sp; return [X * c + Yy * s + W / 2, -X * s + Yy * c + D / 2]; } }; }
    const quad = (g, pts) => { g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); };

    function toggle() { dark = !dark; lights.setAttribute('aria-pressed', dark); lights.textContent = dark ? 'Lights off' : 'Lights on'; f.foot.toggleAttribute('data-night', dark); }
    lights.addEventListener('click', (e) => { e.stopPropagation(); toggle(); }); f.play.addEventListener('click', (e) => { if (!e.target.closest('a')) toggle(); });

    function step(dt, t) {
      const still = reduced.matches, g = C.ctx, q = P.on(f.play), over = q.in && !still;
      if (still) { tilt = up ? 1 : 0; } else { tv += ((up ? 1 : 0) - tilt) * 26 * dt - tv * 8.4 * dt; tilt += tv * dt; }
      night = still ? +dark : ease(night, dark ? 1 : 0, 5, dt);
      const M = cam(), [mx, my] = over ? M.un(q.x, q.y + S * 0.9) : [-99, -99];
      /* the lamp: at the cursor; with no cursor, a slow day */
      const want = over ? { x: clamp((mx - size[0] / 2) / (size[0] / 2), -1, 1), y: clamp((my - size[1] / 2) / 4, -1, 1) } : { x: -0.7 + (still ? 0 : 0.35 * Math.sin(t * 0.25)), y: -0.6 };
      lamp.x = ease(lamp.x, want.x, 4, dt); lamp.y = ease(lamp.y, want.y, 4, dt); const sx = -lamp.x * 0.95, sy = -lamp.y * 0.55 + 0.12;
      if (up) clock += dt; let tall = 0;
      for (const b of boxes) {
        const cx = b.x + b.w / 2, cy = b.y + b.d / 2, go = up && clock > 0.25 + (cx / size[0]) * 0.55, f2 = over ? Math.exp(-(((cx - mx) ** 2 + (cy - my) ** 2) / 5.2)) : 0, h = go ? 1.15 + 1.9 * f2 : 0;
        if (still) b.h = up ? 1.15 : 0; else { b.v += ((h - b.h) * 120 - b.v * 12.5) * dt; b.h = Math.max(0, b.h + b.v * dt); } if (go && b.h > 1.05) tall++;
      }
      if (up && !took && tall === boxes.length) took = clock;
      /* STAND-IN words; the time is measured */
      f.read(!up ? 'Plan' : still ? 'Standing' : took ? `Standing in <b>${took.toFixed(1)} s</b>, not eight years` : `Going up, <b>${Math.max(0, clock).toFixed(1)} s</b>`);

      g.setTransform(C.dpr, 0, 0, C.dpr, 0, 0); g.clearRect(0, 0, C.w, C.h); g.lineJoin = 'round';
      /* the grid the plan is drawn on, one line to a module */
      g.strokeStyle = rgb(mix(INK, LIFT, night)); g.globalAlpha = 0.13; g.lineWidth = 1; g.beginPath(); const [W, D] = size;
      for (let x = -2; x <= Math.ceil(W) + 2; x++) { const a = M.p(x, -1.5, 0), b = M.p(x, D + 2, 0); g.moveTo(...a); g.lineTo(...b); } for (let y = -1; y <= D + 2; y++) { const a = M.p(-2, y, 0), b = M.p(Math.ceil(W) + 2, y, 0); g.moveTo(...a); g.lineTo(...b); } g.stroke();
      /* shadows: each wall's footprint swept away from the lamp, filled as one shape */
      g.globalAlpha = 0.24 + night * 0.2; g.fillStyle = rgb(mix(INK, NIGHT, night)); g.beginPath();
      for (const b of boxes) { if (b.h < 0.02) continue; const x0 = b.x, x1 = b.x + b.w, y0 = b.y, y1 = b.y + b.d, ux = sx * b.h, uy = sy * b.h, A = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
        const i = ux >= 0 ? (uy >= 0 ? 0 : 3) : uy >= 0 ? 1 : 2, at = (n, o) => { const p = A[(i + n) % 4]; return M.p(p[0] + o * ux, p[1] + o * uy, 0); }, H = [at(0, 0), at(1, 0), at(1, 1), at(2, 1), at(3, 1), at(3, 0)]; H.forEach((p, k) => (k ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); } g.fill('nonzero');
      /* lit rooms spill on the ground in front of them, and it fades with distance */
      if (night > 0.01) for (const b of boxes) { const on = (b.seed * 13) % 1 < 0.72 ? clamp(night * 2.4 - ((b.seed * 7.3) % 1) * 1.4, 0, 1) : 0; if (on <= 0 || b.h < 0.5) continue;
        const y = b.y + b.d, a = M.p(b.x + b.w / 2, y, 0), z = M.p(b.x + b.w / 2, y + 1.5, 0), gr = g.createLinearGradient(a[0], a[1], z[0], z[1]); gr.addColorStop(0, 'rgba(244,241,234,.34)'); gr.addColorStop(1, 'rgba(244,241,234,0)'); g.globalAlpha = on; g.fillStyle = gr; quad(g, [M.p(b.x + b.w * 0.2, y, 0), M.p(b.x + b.w * 0.8, y, 0), M.p(b.x + b.w * 1.05, y + 1.5, 0), M.p(b.x - b.w * 0.05, y + 1.5, 0)]); g.fill(); }
      g.globalAlpha = 1;
      const top = mix(INK, mix(LIFT, INK, 0.28), night), lx = -sx, ly = -sy, len = Math.hypot(lx, ly, 0.9);
      const face = (nx, ny) => { const l = clamp((nx * lx + ny * ly) / len, -1, 1); return mix(mix(PAPER, INK, 0.2 - l * 0.2), mix(INK, NIGHT, 0.45 - l * 0.3), night); };
      const front = face(0, 1), side = mix(face(1, 0), INK, 0.12);
      const draw = (pts, c) => { const s = rgb(c); quad(g, pts); g.fillStyle = s; g.fill(); g.strokeStyle = s; g.lineWidth = 0.7; g.stroke(); };
      /* the scale figure: Yogurt, at no scale at all, asleep in the L's courtyard */
      const yogurt = () => { if (!cat.ink.complete || !cat.ink.naturalWidth) return; const w = S * 2.5, [cx, cy] = M.p(seatCat[0], seatCat[1], 0), hh = (w * 212) / 372 * (still ? 1 : 1 + Math.sin(t * 1.6) * 0.014), a = clamp(tilt * 1.4 - 0.4, 0, 1); for (const [im, o] of [[cat.ink, a * (1 - night)], [cat.paper, a * night]]) if (o > 0.01) { g.globalAlpha = o; g.drawImage(im, cx, cy - hh, w, hh); } g.globalAlpha = 1; };
      const sitting = M.depth(seatCat[0] + 1.2, seatCat[1] + 0.2); let sat = false;
      for (const b of [...boxes].sort((a, b) => M.depth(a.x + a.w / 2, a.y + a.d / 2) - M.depth(b.x + b.w / 2, b.y + b.d / 2))) {
        if (!sat && M.depth(b.x + b.w / 2, b.y + b.d / 2) > sitting) { sat = true; yogurt(); }
        const x0 = b.x, x1 = b.x + b.w, y0 = b.y, y1 = b.y + b.d, h = b.h;
        if (h > 0.01 && tilt > 0.01) { draw([M.p(x0, y1, 0), M.p(x1, y1, 0), M.p(x1, y1, h), M.p(x0, y1, h)], front); draw([M.p(x1, y0, 0), M.p(x1, y1, 0), M.p(x1, y1, h), M.p(x1, y0, h)], side);
          /* windows: a storey is 0.56 of a module; a storey that isn't built yet has none */
          for (let k = 0; k < 6; k++) { const z = 0.2 + k * 0.56, zt = z + 0.28; if (zt > h - 0.08) break; const on = clamp(night * 2.4 - ((b.seed * 7.3 + k * 0.37) % 1) * 1.4, 0, 1), c = mix(mix(front, INK, 0.62), PAPER, ((b.seed * 13 + k * 0.61) % 1 < 0.72 ? on : 0)), c2 = mix(mix(side, INK, 0.5), PAPER, ((b.seed * 17 + k * 0.43) % 1 < 0.6 ? on : 0)); const a = x0 + b.w * 0.3, e = x0 + b.w * 0.7, m = y0 + b.d * 0.3, n = y0 + b.d * 0.7; draw([M.p(a, y1, z), M.p(e, y1, z), M.p(e, y1, zt), M.p(a, y1, zt)], c); draw([M.p(x1, m, z), M.p(x1, n, z), M.p(x1, n, zt), M.p(x1, m, zt)], c2); } }
        draw([M.p(x0, y0, h), M.p(x1, y0, h), M.p(x1, y1, h), M.p(x0, y1, h)], mix(top, PAPER, clamp(h - 1.15, 0, 1.9) * 0.05));
      }
    }
    C = canvas(f.$('canvas'), (s) => { C = s; plan(); });
    const stop = run(f.foot, { step, at: 0.55, arrive() { up = true; clock = reduced.matches ? 9 : -0.5; took = 0; }, leave() { up = false; clock = 0; took = 0; tilt = tv = 0; boxes.forEach((b) => (b.h = b.v = 0)); } });
    return () => { stop(); P.off(); C.off(); };
  }
  FEET.push({ name: 'Stands up', mount });
})();
