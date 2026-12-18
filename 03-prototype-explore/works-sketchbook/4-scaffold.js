/* 4 · Scaffold, after Junya Ishigami's drawings.
 * Rule: one true perspective. The plates hang in the plane of the window, so
 * they scroll as a page does; every line of the tower is projected from the
 * reader's eye, which is as high as they have scrolled. A floor is seen from
 * below, then edge on, then from above. One floor, one work. People are 1.7 m,
 * and the floors are about 40 m apart. */
(() => {
  const { WORKS, HOME, link, notes, clamp, lerp, smooth, hash, rng, canvas, scope } = SK;
  SK.VARIANTS.push({ name: 'Scaffold', mount(stage, { settled }) {
    const s = scope(), still = SK.still(), W = document.documentElement.clientWidth, H = innerHeight, slim = W < 1080;
    const PW = Math.min(W * (slim ? .5 : .405), (H - 300) * 1.6, 800), PH = PW / 1.6, SIDE = 58, NEAR = 1.15, LEAN = 20, half = (PW / 2 + SIDE) * NEAR + LEAN, cx = slim ? 84 + half : Math.max(262 + half, W * .478), F = Math.max(PH + 226, 560), TOP = Math.round(H * .5 - PH / 2 - 92), N = WORKS.length, total = TOP + F * N + H * .2;
    const X0 = cx - PW / 2 - SIDE, X1 = cx + PW / 2 + SIDE, ZF = -150, ZB = 560, D = 1150, PERSON = 25, floorY = (i) => TOP + F * i, plateY = (i) => floorY(i) + 92;
    const tx = cx + half + 22, tw = Math.min(330, W - tx - 28);
    stage.innerHTML = `<main class="sf" style="height:${total}px"><div class="sf-sky"><i></i></div>${HOME}<h1>Works</h1><div class="sf-flow" style="height:${total}px">${WORKS.map((w, i) => `<a class="sf-plate" ${link(w)} tabindex="-1" aria-hidden="true" style="left:${cx - PW / 2}px;top:${plateY(i)}px;width:${PW}px;height:${PH}px"><img src="${w.img}" alt=""></a><a class="sf-text" ${link(w)} style="left:${tx}px;top:${plateY(i) - 6}px;width:${tw}px">${notes(w)}</a>`).join('')}</div><div class="sf-front"></div><div class="sf-index"><nav aria-label="Works"><ol></ol></nav></div></main>`;
    const root = stage.firstElementChild, back = canvas(W, H), front = canvas(W, H); root.querySelector('.sf-sky').append(back.c); root.querySelector('.sf-front').append(front.c);
    /* the link's own arrow goes under the notes here, where the eye ends up */
    root.querySelectorAll('.sf-text .notes').forEach((n) => n.append(n.querySelector('.go')));

    /* the tower in elevation, as the contents */
    const ol = root.querySelector('.sf-index ol'), RH = 58; ol.innerHTML = WORKS.map((w, i) => `<li><button type="button" data-i="${i}"><span>${w.title}</span></button></li>`).join('');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('height', RH * N + 2); svg.setAttribute('viewBox', `0 0 30 ${RH * N + 2}`); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<g fill="none" stroke="#fff" stroke-width="1.25"><path d="M3 1V${RH * N + 1}M27 1V${RH * N + 1}"/>${Array.from({ length: N + 1 }, (_, i) => `<path stroke-width="2.4" d="M0 ${1 + i * RH}H30"/>`).join('')}${Array.from({ length: N }, (_, i) => `<path opacity=".8" d="M${i % 2 ? 3 : 27} ${1 + i * RH}L${i % 2 ? 27 : 3} ${1 + i * RH + RH}"/>`).join('')}</g><g class="lift"><path stroke="#16265e" stroke-width=".8" d="M15 -400V0"/><rect x="10.5" y="0" width="9" height="12" fill="#16265e"/></g>`;
    const clip = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ol.prepend(svg); clip.remove(); const lift = svg.querySelector('.lift'), cable = lift.querySelector('path'), tabs = [...ol.querySelectorAll('button')];
    tabs.forEach((b, i) => s.on(b, 'click', () => scrollTo({ top: floorY(i) - TOP, behavior: still ? 'instant' : 'smooth' })));

    /* ---- the eye ---- */
    const eye = { x: cx, y: H * .46, tx: cx, ty: H * .46 }; let scroll = scrollY, speed = 0, swing = 0, sv = 0, grown = settled ? 1 : 0, t0 = 0, now = -1;
    s.on(window, 'pointermove', (e) => { if (e.pointerType === 'touch') return; eye.tx = cx + (e.clientX - W / 2) / (W / 2) * LEAN / (NEAR - 1); eye.ty = H * .46 + (e.clientY - H / 2) * .22; });
    const pr = (x, y, z) => { const q = D / (D + z); return [eye.x + (x - eye.x) * q, eye.y + (y - scroll - eye.y) * q, q]; };

    /* ---- people: each has a floor, a way they are going, and a reason to stop ---- */
    const r = rng(19), people = []; for (let i = 0; i <= N; i++) { const n = i === N ? 10 : 7; for (let j = 0; j < n; j++) people.push({ f: i, x: lerp(X0 + 20, X1 - 20, r()), z: j % 4 === 3 ? lerp(488, 545, r()) : lerp(-138, -52, r()), gx: 0, gz: 0, wait: r() * 4000, v: 15 + r() * 9, walk: 0, sit: i < N && j === 4, seat: r() < .5 ? X0 : X1, h: PERSON * (.92 + .16 * r()), ph: r() * 9, coat: r() < .34 }); }
    people.forEach((p) => { p.gx = p.x; p.gz = p.z; if (p.sit) { p.x = lerp(X0 + 40, X1 - 40, hash(p.f * 3 + 2)); p.z = ZF; } });
    const person = (g, p, t) => {
      const base = floorY(p.f), [x, y, q] = pr(p.x, base, p.z); if (y < -60 || y > H + 80) return; const h = p.h * q, a = p.walk ? Math.sin(t * .012 + p.ph) : 0;
      g.strokeStyle = g.fillStyle = '#16265e'; g.lineWidth = Math.max(.9, 1.5 * q); g.beginPath(); g.arc(x, y - h * (p.sit ? .52 : .93), h * .085, 0, 7); g.fill();
      if (p.sit) { const k = Math.sin(t * .0016 + p.ph) * h * .05; g.beginPath(); g.moveTo(x, y - h * .42); g.lineTo(x, y); g.lineTo(x + h * .05, y + h * .02); g.moveTo(x - h * .06, y); g.lineTo(x - h * .07 + k, y + h * .36); g.moveTo(x + h * .06, y); g.lineTo(x + h * .05 - k, y + h * .36); g.stroke(); g.lineWidth *= 1.9; g.beginPath(); g.moveTo(x, y - h * .38); g.lineTo(x, y - 1); g.stroke(); return; }
      g.beginPath(); g.moveTo(x, y - h * .46); g.lineTo(x - h * (.07 + a * .12), y); g.moveTo(x, y - h * .46); g.lineTo(x + h * (.07 + a * .12), y); g.stroke();
      if (p.coat) { g.beginPath(); g.moveTo(x - h * .05, y - h * .82); g.lineTo(x + h * .05, y - h * .82); g.lineTo(x + h * .15, y - h * .3); g.lineTo(x - h * .15, y - h * .3); g.fill(); } else { g.lineWidth *= 2.1; g.beginPath(); g.moveTo(x, y - h * .8); g.lineTo(x, y - h * .44); g.stroke(); }
    };
    const think = (p, dt) => {
      if (p.sit || still) return; const dx = p.gx - p.x, dz = p.gz - p.z, L = Math.hypot(dx, dz); p.walk = 0;
      if (L > 2) { const v = p.v * (p.come ? 2.3 : 1) * dt * .001; p.x += dx / L * Math.min(L, v); p.z += dz / L * Math.min(L, v); p.walk = 1; return; }
      p.wait -= dt; if (p.wait < 0 && !p.come) { p.wait = 2500 + hash(p.x) * 6000; p.gx = lerp(X0 + 24, X1 - 24, hash(p.x + p.z)); p.gz = p.z > 100 ? lerp(488, 545, hash(p.x * 2)) : lerp(-138, -52, hash(p.z * 3 + p.x)); }
    };
    /* The floor you stop at draws its people to the plate. They stand on the slab it hangs over. */
    const gather = (i) => people.forEach((p, j) => { if (p.sit || p.z > 100) return; const on = p.f === i + 1 && i < N; if (on && !p.come) { p.come = true; p.gx = cx + (hash(j * 7 + 1) - .5) * PW * .84; p.gz = -52 - hash(j * 3 + 5) * 84; } else if (!on && p.come) { p.come = false; p.wait = 600 + hash(j) * 2500; } });

    /* ---- the drawing ---- */
    const path = (g, P, close) => { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); };
    const wire = (g, a, b, w, al = 1) => { const A = pr(...a), B = pr(...b); if (Math.max(A[1], B[1]) < -40 || Math.min(A[1], B[1]) > H + 40) return; g.globalAlpha = al; g.lineWidth = w; path(g, [A, B]); g.stroke(); g.globalAlpha = 1; };
    const BAND = 30;                                                                                    // the floors are frames: a walkway round an open middle
    const slab = (y, half) => { const g = half === 'front' ? front.g : back.g, o = [[X0, ZF], [X1, ZF], [X1, ZB], [X0, ZB]], q = [[X0 + BAND * 1.4, ZF + 120], [X1 - BAND * 1.4, ZF + 120], [X1 - BAND * 1.4, ZB - 90], [X0 + BAND * 1.4, ZB - 90]];
      const top = pr(X0, y, ZF)[1]; if (pr(X0, y, ZB)[1] < -60 && top < -60 || top > H + 200 && pr(X0, y, ZB)[1] > H + 60) return;
      if (half === 'front') { const a = pr(X0, y, ZF), b = pr(X1, y, ZF); g.fillStyle = '#fff'; g.fillRect(a[0], a[1], b[0] - a[0], 5.5); g.fillStyle = 'rgba(22,38,94,.16)'; g.fillRect(a[0], a[1] + 5.5, b[0] - a[0], 1); return; }
      const P = o.map(([x, z]) => pr(x, y, z)), Q = q.map(([x, z]) => pr(x, y, z)), below = y - scroll < eye.y; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); Q.slice().reverse().forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = below ? 'rgba(233,236,241,.97)' : 'rgba(255,255,255,.94)'; g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 1.2; path(g, P, true); g.stroke(); path(g, Q, true); g.stroke(); };
    const ground = floorY(N), trees = Array.from({ length: 26 }, (_, i) => ({ x: lerp(-W * .9, W * 1.9, hash(i + 4)), z: 300 + hash(i * 3) * 2600, h: 46 + hash(i * 7) * 60 })).filter((p) => p.z > 700 || p.x < X0 - 90 || p.x > X1 + 90).sort((a, b) => b.z - a.z);
    const draw = (t) => {
      const b = back.g, f = front.g; b.clearRect(0, 0, W, H); f.clearRect(0, 0, W, H); b.lineCap = f.lineCap = 'round'; b.lineJoin = f.lineJoin = 'round';
      const gy = pr(0, ground, 3600)[1]; if (gy < H + 40) { const gr = b.createLinearGradient(0, gy, 0, H); gr.addColorStop(0, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(255,255,255,.55)'); b.fillStyle = gr; b.fillRect(0, gy, W, H - gy + 2); b.strokeStyle = '#fff'; b.lineWidth = 1; path(b, [[0, gy], [W, gy]]); b.stroke();
        trees.forEach((p) => { const [x, y, q] = pr(p.x, ground, p.z), h = p.h * 1.8 * q; if (x < 300 && !slim) return; b.strokeStyle = '#fff'; b.lineWidth = Math.max(.7, 1.3 * q); path(b, [[x, y], [x, y - h]]); b.stroke(); for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .3, o = y - h * (.45 + .06 * (i % 3)); path(b, [[x, o], [x + Math.cos(a) * h * .34, o + Math.sin(a) * h * (.5 + .1 * (i % 2))]]); b.stroke(); } }); }
      b.strokeStyle = f.strokeStyle = '#fff'; const order = people.slice().sort((a, c) => c.z - a.z), under = (i) => floorY(i) - scroll < eye.y, reach = grown >= 1 ? Infinity : scroll + H * 1.15 * grown;                 // it is put up from the top down, once
      for (let i = 0; i <= N; i++) { const y = floorY(i); if (y > reach) break; const y1 = Math.min(floorY(i + 1), reach);
        if (i < N) { wire(b, [X0, y, ZB], [X0, y1, ZB], 1); wire(b, [X1, y, ZB], [X1, y1, ZB], 1); wire(b, [X0, y, 205], [X0, y1, 205], 1); wire(b, [X1, y, 205], [X1, y1, 205], 1); if (y1 === floorY(i + 1)) { const m = (y + y1) / 2; wire(b, [X0, i % 2 ? y : y1, ZB], [X1, i % 2 ? y1 : y, ZB], 1, .75); wire(b, [X0, y, ZB], [X0, m, 205], 1, .75); wire(b, [X0, m, 205], [X0, y1, ZF], 1, .75); wire(b, [X1, y1, ZB], [X1, m, 205], 1, .75); wire(b, [X1, m, 205], [X1, y, ZF], 1, .75);
          [-1, 1].forEach((q) => wire(b, [cx + q * PW * .36, y, 0], [cx + q * PW * .36, plateY(i), 0], .9)); } }
        if (under(i)) order.forEach((p) => { if (p.f === i && !p.sit) person(b, p, t); });                                            // seen from below, the floor hides their feet
        slab(y); }
      order.forEach((p) => { if (floorY(p.f) <= reach && !p.sit && !under(p.f)) person(p.z > -4 ? b : f, p, t); });
      for (let i = 0; i <= N; i++) { const y = floorY(i); if (y > reach) break; if (i < N) { f.strokeStyle = '#fff'; wire(f, [X0, y, ZF], [X0, Math.min(floorY(i + 1), reach), ZF], 1.5); wire(f, [X1, y, ZF], [X1, Math.min(floorY(i + 1), reach), ZF], 1.5); } slab(y, 'front'); }
      people.forEach((p) => { if (p.sit && floorY(p.f) <= reach) person(f, p, t); });
      /* the lift: it hangs where you are, and lags a little when you move */
      const lx = pr(X0 + 27, scroll, ZF)[0], ly = H * .46, a = swing; f.save(); f.translate(lx, -20); f.rotate(a); f.strokeStyle = '#fff'; f.lineWidth = 1.1; path(f, [[0, 0], [0, ly]]); f.stroke(); f.translate(0, ly); f.rotate(a * 1.6); f.fillStyle = '#7c8399'; f.fillRect(-14, 0, 28, 38); f.fillStyle = 'rgba(255,255,255,.2)'; f.fillRect(-14, 0, 28, 3); f.fillStyle = f.strokeStyle = '#16265e'; f.beginPath(); f.arc(-3, 14, 2.2, 0, 7); f.fill(); f.lineWidth = 3.1; path(f, [[-3, 18.5], [-3, 26]]); f.stroke(); f.lineWidth = 1.4; path(f, [[-3, 26], [-5, 37]]); f.stroke(); path(f, [[-3, 26], [-1, 37]]); f.stroke();
      f.fillStyle = '#fff'; f.beginPath(); f.ellipse(7, 35, 4.2, 2.7, 0, 0, 7); f.fill(); f.beginPath(); f.arc(4, 32.4, 2, 0, 7); f.fill(); path(f, [[2.4, 31.4], [2.8, 28.6], [4, 30.6], [5.2, 28.8], [5.7, 31.6]], true); f.fill(); f.restore();
    };
    s.loop((t, dt) => {
      if (!t0) t0 = t; if (!settled) { const a = clamp((t - t0 - 100) / 1300); grown = a >= 1 ? 1 : 1 - (1 - a) ** 2.4; }
      const y = scrollY, dy = y - scroll; scroll = y; speed = dy / dt; const e = still ? 1 : 1 - Math.exp(-dt / 130); if (!still) { eye.x += (eye.tx - eye.x) * e; eye.y += (eye.ty - eye.y) * e; }
      const pull = clamp(-speed * .02, -.07, .07); sv += ((pull - swing) * 46 - sv * 3.2) * dt * .001; swing = still ? 0 : swing + sv * dt * .001;
      const at = clamp((scroll + TOP - TOP) / F, 0, N - 1), i = Math.round(at); if (i !== now && !(Math.abs(at - now) < .58)) { now = i; gather(i); tabs.forEach((b, j) => (j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); }
      const ly = 1 + at * RH + RH * .4; lift.setAttribute('transform', `translate(0 ${ly})`); cable.setAttribute('d', `M15 ${-ly}V0`);
      if (document.hidden) return true; people.forEach((p) => think(p, dt)); draw(t); return true;
    });
    return () => s.off();
  } });
})();
