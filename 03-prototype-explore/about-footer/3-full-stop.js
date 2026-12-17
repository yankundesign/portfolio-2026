/* 3. Full stop. No clicks.
 * The rule: the full stop has weight, the line under it is a string pinned at both ends, and nothing
 * else moves by itself. The cursor lifts or presses the string (two straight runs to the pins, as a real
 * string makes), and the stop bounces off whatever slope it finds. Each letter it touches inks in. With
 * all eight inked it goes home to the end of the sentence. Left alone, the string plays it through. */
(function () {
  const { FEET, frame, run, pointer, canvas, ease, clamp, reduced, EMAIL } = Foot;
  const LINE = 'Say hello';
  function mount(root) {
    const f = frame(root, { id: 'stop', ground: 'haze', label: 'One full stop, loose', colophon: 'Field notebook · About',
      play: `<canvas aria-hidden="true"></canvas><a class="say s-say" href="mailto:${EMAIL}" aria-label="Say hello: write to ${EMAIL}">${[...LINE].map((c) => (c === ' ' ? '<i class="sp"></i>' : `<i data-l>${c}</i>`)).join('')}<i data-dot>.</i></a><button type="button" class="s-again mono u">Drop it again ↺</button>` });
    const P = pointer(), say = f.$('.s-say'), dotEl = f.$('[data-dot]'), again = f.$('.s-again');
    const L = f.$$('[data-l]').map((el) => ({ el, c: el.textContent, hit: false, y: 0, v: 0, a: 0, av: 0 }));
    const rings = []; let C, fs = 200, baseY = 0, strY = 0, home = { x: 0, y: 0 }, r = 12, G = 1500;
    const b = { x: 0, y: 0, vx: 0, vy: 0, mode: 'home', t: 0, sq: 0, trail: [] }; let n = 0, best = null, tent = { x: 0, h: 0 }, ready = false, here = false, wait = 0;
    try { best = +localStorage.getItem('full-stop-best') || null; } catch (e) { /* a page from disk may have no storage */ }

    function measure() {
      const o = f.play.getBoundingClientRect(), g = C.ctx;
      fs = Math.min(C.w / 3.42, C.h * 0.5, 420); say.style.fontSize = fs + 'px';
      g.font = `italic 300 ${fs}px Fraunces`; const m = g.measureText('.'); r = Math.max(4, ((m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 2) * 1.02);
      const dr = dotEl.getBoundingClientRect(), mk = document.createElement('i'); mk.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; say.append(mk); baseY = mk.getBoundingClientRect().bottom - o.top; mk.remove();
      home = { x: dr.left - o.left + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, y: baseY - r };
      for (const l of L) { const q = l.el.getBoundingClientRect(); l.x0 = q.left - o.left + fs * 0.02; l.x1 = q.right - o.left - fs * 0.02; l.cx = (l.x0 + l.x1) / 2; l.bot = baseY + (l.c === 'y' ? fs * 0.2 : 0); l.top = baseY - fs * (/[ye ao]/.test(l.c) ? 0.46 : 0.72); }
      strY = C.h - Math.max(54, C.h * 0.11); G = fs * 8.2; tent.x = C.w / 2; ready = true;
      if (b.mode === 'home') { b.x = home.x; b.y = home.y; }
    }
    const tentAt = (x) => (x < tent.x ? (tent.h * x) / Math.max(1, tent.x) : (tent.h * (C.w - x)) / Math.max(1, C.w - tent.x));
    const ringAt = (x, t) => { let y = 0; for (const q of rings) { const a = t - q.t; y += q.a * Math.exp(-4.4 * a) * Math.cos(2 * Math.PI * 3.2 * a) * Math.exp(-(((x - q.x) / q.w) ** 2)); } return y * Math.min(1, Math.sin((Math.PI * clamp(x, 0, C.w)) / C.w) * 2.4); };
    const lineAt = (x, t) => strY - tentAt(x) + ringAt(x, t);

    function reset() { L.forEach((l) => { l.hit = false; l.el.removeAttribute('data-hit'); }); n = 0; say.removeAttribute('data-done'); again.hidden = true; say.setAttribute('data-loose', ''); b.x = home.x; b.y = home.y; b.vx = -fs * 0.16; b.vy = 0; b.mode = 'loose'; b.t = 0; b.trail = []; }
    again.addEventListener('click', () => ready && reset()); again.hidden = true;
    function ink(l) { if (l.hit) return; l.hit = true; l.el.setAttribute('data-hit', ''); }
    /* the launch that takes the stop from where it is to (tx, ty), `over` px past it at the top */
    function aim(tx, ty, over, descend) { const H = Math.max(10, b.y - ty), v = Math.sqrt(2 * G * (H + over)), up = v / G, down = Math.sqrt((2 * over) / G), T = descend ? up + down : up - down; return { vx: (tx - b.x) / T, vy: -v }; }

    function bounce(t) {
      n++; const left = L.filter((l) => !l.hit), hit = Math.abs(b.vy);
      rings.push({ x: b.x, t, a: Math.min(34, 10 + hit * 0.018), w: 60 + C.w * 0.06 }); if (rings.length > 8) rings.shift(); b.sq = 1;
      if (!left.length) { const a = aim(home.x, home.y, fs * 0.34, true); b.vx = a.vx; b.vy = a.vy; b.mode = 'homing'; b.T = performance.now(); return; }
      const e = 6, slope = (lineAt(b.x + e, t) - lineAt(b.x - e, t)) / (2 * e), playing = P.on(f.foot).in && Math.abs(tent.h) > 5;
      /* steered: the slope throws it. Then, a little, the string helps: it leans to the nearest letter that way. */
      const want = playing ? b.x + b.vx * 0.12 + slope * fs * 9 : null;
      const goal = left.reduce((m, l) => { const c = Math.abs(l.cx - (want ?? b.x + (b.n2 || 1) * fs)); return c < m[0] ? [c, l] : m; }, [1e9, null])[1]; b.n2 = -(b.n2 || 1);
      const a = aim(goal.cx, goal.bot, fs * 0.12, false); if (playing) { const free = aim(want, goal.bot, fs * 0.12 + Math.max(0, tent.h) * 1.2, false); const near = clamp(1 - Math.abs(goal.cx - want) / (fs * 0.9), 0, 1); b.vx = a.vx * near + free.vx * (1 - near); b.vy = free.vy; } else { b.vx = a.vx; b.vy = a.vy; }
    }
    function physics(dt, t) {
      const py = b.y; b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx) * 0.8; } if (b.x > C.w - r) { b.x = C.w - r; b.vx = -Math.abs(b.vx) * 0.8; } if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy) * 0.4; }
      if (b.mode === 'homing') { if (b.vy > 0 && b.y >= home.y) { b.x = home.x; b.y = home.y; b.mode = 'home'; b.sq = 1; done(); } return; }
      if (b.mode === 'play') for (const l of L) { if (b.x + r * 0.6 < l.x0 || b.x - r * 0.6 > l.x1) continue;
        if (b.vy < 0 && py - r >= l.bot - 2 && b.y - r <= l.bot) { b.y = l.bot + r; l.v -= Math.min(900, -b.vy * 0.7); l.av += (b.x - l.cx) * 0.9; b.vy = Math.abs(b.vy) * 0.25 + fs * 0.2; b.vx *= 0.55; ink(l); break; }
        if (b.y > l.top && b.y < l.bot) ink(l); }
      const s = lineAt(b.x, t); if (b.vy > 0 && b.y + r >= s) { b.y = s - r; if (b.mode === 'loose') b.mode = 'play'; bounce(t); }
    }
    function done() { say.setAttribute('data-done', ''); say.removeAttribute('data-loose'); again.hidden = false; L.forEach((l, i) => setTimeout(() => (l.v -= 420), (L.length - i) * 45)); const rec = best === null || n < best; if (rec) { best = n; try { localStorage.setItem('full-stop-best', n); } catch (e) { /* none */ } } f.read(`Home in <b>${n}</b> bounces · best <b>${best}</b>`); }

    function step(dt, t) {
      if (!ready) return; const g = C.ctx, q = P.on(f.play);
      const dy = strY - q.y, play = q.in || P.on(f.foot).in, pull = play && Math.abs(dy) < C.h * 0.6 ? clamp(dy, -52, 96) * clamp(1.25 - Math.abs(dy) / (C.h * 0.55), 0, 1) : 0;
      tent.h = ease(tent.h, pull, 16, dt); if (play) tent.x = ease(tent.x, clamp(q.x, 30, C.w - 30), 26, dt);
      while (rings.length && t - rings[0].t > 1.6) rings.shift();
      b.t += dt;
      if (b.mode === 'home' && here && !say.hasAttribute('data-done') && !reduced.matches && (wait += dt) > 0.9) { wait = 0; reset(); }
      if (b.mode !== 'home') { if (b.mode === 'loose' && b.t < 0.5) { b.x = home.x + Math.sin(b.t * 50) * r * 0.16 * (b.t / 0.5); b.y = home.y; } else for (let i = 0; i < 4; i++) if (b.mode !== 'home') physics(dt / 4, t); if (b.mode !== 'home') f.read(`<b>${L.filter((l) => l.hit).length}</b> / 8 letters · <b>${n}</b> bounce${n === 1 ? '' : 's'}`); }
      b.sq = ease(b.sq, 0, 12, dt);
      for (const l of L) { l.v += (-l.y * 420 - l.v * 15) * dt; l.y += l.v * dt; l.av += (-l.a * 420 - l.av * 13) * dt; l.a += l.av * dt; l.el.style.transform = Math.abs(l.y) + Math.abs(l.a) > 0.05 ? `translateY(${l.y.toFixed(2)}px) rotate(${l.a.toFixed(2)}deg)` : ''; }
      g.setTransform(C.dpr, 0, 0, C.dpr, 0, 0); g.clearRect(0, 0, C.w, C.h);
      g.strokeStyle = '#f4f1ea'; g.lineWidth = 1.5; g.lineJoin = 'round'; g.beginPath(); for (let x = 0; x <= C.w; x += 4) g.lineTo(x, lineAt(x, t)); g.lineTo(C.w, strY); g.stroke();
      g.fillStyle = '#f4f1ea'; for (const x of [2.5, C.w - 2.5]) { g.beginPath(); g.arc(x, strY, 3, 0, 7); g.fill(); }
      b.trail.push(b.x, b.y); if (b.trail.length > 28) b.trail.splice(0, 2);
      if (b.mode !== 'home') for (let i = 0; i < b.trail.length; i += 4) { g.globalAlpha = (i / b.trail.length) * 0.28; g.beginPath(); g.arc(b.trail[i], b.trail[i + 1], r * (0.35 + (0.5 * i) / b.trail.length), 0, 7); g.fill(); } g.globalAlpha = 1;
      const sp = Math.min(0.22, Math.abs(b.vy) / (fs * 22)), sy = b.mode === 'home' ? 1 - b.sq * 0.3 : 1 + sp - b.sq * 0.5; g.save(); g.translate(b.x, b.y + r * (1 - sy) * 0.6); g.scale(1 / Math.sqrt(sy), sy); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore();
    }
    C = canvas(f.$('canvas'), (s) => { C = s; measure(); });
    document.fonts.load('italic 300 40px Fraunces', 'S').then(() => { measure(); if (reduced.matches) { L.forEach(ink); say.setAttribute('data-done', ''); f.read('Home'); } });
    const stop = run(f.foot, { step, arrive() { here = true; wait = 0; }, leave() { here = false; } });
    return () => { stop(); P.off(); C.off(); };
  }
  FEET.push({ name: 'Full stop', mount });
})();
