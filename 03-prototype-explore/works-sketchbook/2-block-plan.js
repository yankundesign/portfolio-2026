/* 2 · Block plan, after Peter Zumthor's studies for the baths at Vals.
 * Rule: one block is one thing made: five prototypes, three releases, three
 * breaths, sixteen components, four role homepages, eight pieces. Later ones
 * are pressed harder. Blue is the room they stand around: point at it and the
 * blocks move out, and the room is the work. */
(() => {
  const { WORKS, HOME, link, notes, lerp, clamp, ease, rub, stroke, canvas, hash, intent, scope } = SK;
  const BW = 1435, BH = 1000;                                                   // the open spread, in its own units
  /* side of the room a block stands on, then x y w h. They keep that side as the room opens. */
  const PLAN = [
    { room: [150, 214, 300, 187.5], page: 0, tag: [556, 216, 150], blocks: [['n', 176, 136, 112, 66], ['n', 300, 108, 150, 94], ['e', 462, 198, 74, 122], ['s', 318, 413, 150, 72], ['w', 72, 300, 66, 152]] },
    { room: [376, 584, 300, 187.5], page: 0, tag: [72, 606, 176], blocks: [['n', 516, 496, 160, 76], ['w', 262, 606, 102, 166], ['s', 430, 783, 186, 84]] },
    { room: [770, 124, 230, 143.75], page: 1, tag: [1018, 126, 250], blocks: [['s', 770, 279, 70, 70], ['s', 850, 279, 70, 70], ['s', 930, 279, 70, 70]] },
    { room: [1112, 296, 220, 137.5], page: 1, tag: [906, 386, 156], blocks: [
      ...[0, 1, 2, 3, 4].map((i) => ['n', 1112 + i * 46.5, 250, 34, 34]), ...[0, 1, 2].map((i) => ['e', 1344, 296 + i * 51.7, 34, 34]), ...[4, 3, 2, 1, 0].map((i) => ['s', 1112 + i * 46.5, 445.5, 34, 34]), ...[2, 1, 0].map((i) => ['w', 1066, 296 + i * 51.7, 34, 34])] },
    { room: [850, 558, 230, 143.75], page: 1, tag: [1180, 562, 200], blocks: [['n', 892, 480, 146, 66], ['e', 1092, 559, 66, 142], ['s', 892, 714, 146, 66], ['w', 772, 559, 66, 142]] },
    { room: [1190, 740, 150, 93.75], page: 1, tag: [968, 800, 150], right: true, blocks: [['n', 1190, 700, 44, 28], ['n', 1244, 676, 36, 52], ['n', 1290, 700, 50, 28], ['e', 1352, 740, 28, 42], ['e', 1352, 792, 28, 42], ['s', 1262, 846, 78, 30], ['s', 1190, 846, 62, 46], ['w', 1148, 756, 30, 64]] },
  ];
  const OPEN = [[130, 190, 504, 315], [800, 190, 504, 315]], NOTE = [[130, 634, 504], [800, 634, 504]];

  SK.VARIANTS.push({ name: 'Block plan', mount(stage, { settled }) {
    const s = scope(), still = SK.still();
    const bh = Math.min(innerHeight - 92, (innerWidth - 72) / (BW / BH)), k = Math.max(.5, bh / BH), px = (v) => v * k;
    const type = Math.max(.86, Math.min(1.12, k * 1.18));
    stage.innerHTML = `<main class="bp">${HOME}<div class="bp-book" style="width:${px(BW)}px;height:${px(BH)}px"><img src="../../site/public/notebook/open-notebook-v2.webp" alt=""><div class="bp-trace"></div><h1 style="left:${px(72)}px;top:${px(856)}px">Works</h1><div class="bp-lines"></div>${WORKS.map((w, i) => `<div class="bp-work" data-page="${PLAN[i].page}"><a class="bp-hot" ${link(w)} tabindex="-1" aria-hidden="true"></a><a class="bp-tag" ${link(w)} aria-label="${w.title}. ${w.caption}"><h2>${w.title}</h2><p>${w.made}</p></a></div>`).join('')}<div class="bp-fold"></div>${WORKS.map((w) => `<div class="bp-note">${notes(w)}</div>`).join('')}</div></main>`;
    const root = stage.querySelector('.bp'), book = root.querySelector('.bp-book'), put = (el, [x, y, w, h]) => { el.style.left = px(x) + 'px'; el.style.top = px(y) + 'px'; if (w) el.style.width = px(w) + 'px'; if (h) el.style.height = px(h) + 'px'; };
    const trace = root.querySelector('.bp-trace'); put(trace, [52, 66, 1332, 866]);
    { const pts = [], n = 60; for (let i = 0; i <= n; i++) pts.push([i / n * 100, hash(i) * .22]); for (let i = 1; i <= 30; i++) pts.push([100 - hash(i + 70) * .16, i / 30 * 100]); for (let i = n - 1; i >= 0; i--) pts.push([i / n * 100, 100 - hash(i + 120) * .25]); for (let i = 29; i > 0; i--) pts.push([hash(i + 200) * .16, i / 30 * 100]); trace.style.clipPath = `polygon(${pts.map((p) => p[0].toFixed(2) + '% ' + p[1].toFixed(2) + '%').join(',')})`; }
    put(root.querySelector('.bp-fold'), [BW / 2 - 45 / k, 40, 0, 920]);

    /* The setting-out lines: every room's edges, run on across both pages until they meet the next room's. */
    const L = canvas(px(BW), px(BH)); root.querySelector('.bp-lines').append(L.c); L.g.fillStyle = 'rgba(22,38,94,.26)';
    const setting = []; PLAN.forEach(({ room: [x, y, w, h] }, i) => { const x0 = i < 2 ? 70 : 760, x1 = i < 2 ? 676 : 1366, r = (j) => 26 + 46 * hash(i * 9 + j); [[y, 1], [y + h, 2]].forEach(([Y, j]) => setting.push([[Math.max(x0, x - 70 - r(j)), Y], [Math.min(x1, x + w + 70 + r(j + 4)), Y]])); [[x, 5], [x + w, 6]].forEach(([X, j]) => setting.push([[X, Math.max(84, y - 80 - r(j))], [X, Math.min(914, y + h + 80 + r(j + 3))]])); });
    setting.push([[480, 401.5], [900, 401.5]], [[676, 558], [850, 558]], [[690, 771.5], [900, 771.5]]);
    const setLines = setting.map((p, i) => stroke(p.map(([x, y]) => [px(x), px(y)]), { w: .9, seed: i + 11, tail: .8, wob: .5 }));

    const works = PLAN.map((P, i) => {
      const w = WORKS[i], el = root.querySelectorAll('.bp-work')[i], note = root.querySelectorAll('.bp-note')[i], [rx, ry, rw, rh] = P.room, [ox, oy, ow, oh] = OPEN[P.page];
      const tag = el.querySelector('.bp-tag'); put(tag, P.tag); if (P.right) tag.style.textAlign = 'right'; tag.style.fontSize = '16px'; tag.style.zoom = type; tag.style.left = px(P.tag[0]) / type + 'px'; tag.style.top = px(P.tag[1]) / type + 'px'; tag.style.width = px(P.tag[2]) / type + 'px';
      const nz = Math.min(1, px(504) / 430); note.style.zoom = nz; note.style.left = px(NOTE[P.page][0]) / nz + 'px'; note.style.top = px(NOTE[P.page][1]) / nz + 'px'; note.style.width = px(NOTE[P.page][2]) / nz + 'px';
      const pool = document.createElement('div'); pool.className = 'bp-pool';
      const water = rub({ w: px(rw), h: px(rh), press: .56, color: '#4a6fd0', angle: -.06, seed: i + 3, streak: .6, soft: .3, ragged: 4, edge: 0, dust: .9 }); pool.append(water);
      /* steps down into the water: ruled along one side, at one tread's spacing */
      const st = canvas(px(rw), px(rh)), tread = 7.6, n = Math.min(12, w.count + 3), right = i % 2 === 0; st.g.fillStyle = 'rgba(13,22,56,.8)'; for (let j = 0; j < n; j++) { const x = right ? rw - 10 - j * tread : 10 + j * tread; stroke([[px(x), px(rh * (.1 + .07 * hash(j + i * 7)))], [px(x), px(rh * (.62 + .3 * hash(j * 3 + i)))]], { w: 1.15, seed: j + i * 20, wob: .5 }).draw(st.g); } pool.append(st.c);
      const img = document.createElement('img'); img.src = w.img; img.alt = ''; pool.append(img);
      const blocks = P.blocks.map(([side, x, y, bw, bh2], j) => { const b = document.createElement('div'); b.className = 'bp-block'; const along = side === 'n' || side === 's';
        b.append(rub({ w: px(bw), h: px(bh2), press: lerp(.56, .97, P.blocks.length > 1 ? j / (P.blocks.length - 1) : 1), color: '#0f1735', angle: along ? .03 : Math.PI / 2 + .03, seed: i * 40 + j + 1, streak: .4, soft: .27, dust: .72, ragged: bw < 40 ? 1.8 : 3.4 }));
        el.insertBefore(b, el.firstChild); return { b, side, x, y, w: bw, h: bh2 }; });
      el.insertBefore(pool, el.firstChild);
      const hot = el.querySelector('.bp-hot'), xs = P.blocks.flatMap((b) => [b[1], b[1] + b[3]]).concat(rx, rx + rw), ys = P.blocks.flatMap((b) => [b[2], b[2] + b[4]]).concat(ry, ry + rh), bb = [Math.min(...xs), Math.min(...ys)]; bb.push(Math.max(...xs) - bb[0], Math.max(...ys) - bb[1]); put(hot, bb); hot.style.pointerEvents = 'auto';
      const o = { el, note, tag, t: 0, want: 0, draw: settled ? 1 : 0, bb };
      o.place = () => {
        const e = o.want ? ease.out(o.t) : 1 - ease.inOut(1 - o.t), R = [lerp(rx, ox, e), lerp(ry, oy, e), lerp(rw, ow, e), lerp(rh, oh, e)];
        pool.style.transform = `translate(${px(R[0])}px,${px(R[1])}px)`; pool.style.width = px(R[2]) + 'px'; pool.style.height = px(R[3]) + 'px';
        const sc = `scale(${R[2] / rw},${R[3] / rh})`; [water, st.c].forEach((c) => { c.style.transformOrigin = '0 0'; c.style.transform = sc; });
        const wipe = clamp((o.t - .12) / .6); img.style.clipPath = `inset(0 ${(1 - ease.out(wipe)) * 100}% 0 0)`; pool.style.boxShadow = o.t > .9 ? `0 0 0 1px rgba(22,38,94,${(o.t - .9) * 2.2})` : 'none';
        blocks.forEach(({ b, side, x, y, w: bw, h: bh2 }) => { let X, Y;
          if (side === 'n' || side === 's') { X = R[0] + (x + bw / 2 - rx) / rw * R[2] - bw / 2; Y = side === 'n' ? R[1] - (ry - y) : R[1] + R[3] + (y - ry - rh); } else { Y = R[1] + (y + bh2 / 2 - ry) / rh * R[3] - bh2 / 2; X = side === 'w' ? R[0] - (rx - x) : R[0] + R[2] + (x - rx - rw); }
          b.style.transform = `translate(${px(X)}px,${px(Y)}px)`; });
      };
      /* drawn on: each block is one rub of the stick, then the water, then its steps */
      o.reveal = (t) => { blocks.forEach(({ b, side }, j) => { const a = clamp((t - j * (blocks.length > 8 ? 34 : 80)) / 260), q = (1 - ease.out(a)) * 100; b.style.clipPath = a >= 1 ? 'none' : side === 'n' || side === 's' ? `inset(-2px ${q}% -2px -2px)` : `inset(-2px -2px ${q}% -2px)`; }); const a = clamp((t - 260) / 420), q = (1 - ease.out(a)) * 100; water.style.clipPath = a >= 1 ? 'none' : `inset(0 ${q}% 0 0)`; st.c.style.opacity = clamp((t - 560) / 200); tag.style.opacity = a >= 1 ? '' : clamp((t - 300) / 260); };
      o.step = (t, dt) => { if (o.t === o.want) return false; o.t = still ? o.want : clamp(o.t + (o.want ? dt / 560 : -dt / 380)); o.place(); return o.t !== o.want; };
      o.place(); if (!settled) o.reveal(-1); return o;
    });
    const lines = (t) => { L.g.clearRect(0, 0, px(BW), px(BH)); setLines.forEach((l, i) => l.draw(L.g, clamp((t - i * 22) / 420))); works.forEach((o) => { const a = o.tag.getBoundingClientRect(), b = book.getBoundingClientRect(); L.g.clearRect(a.left - b.left - 8, a.top - b.top - 4, a.width + 12, a.height + 8); }); };
    if (settled) lines(1e5); else { let t0 = 0; lines(0); s.loop((t) => { if (!t0) t0 = t; const a = t - t0; lines(a); works.forEach((o, i) => o.reveal(a - 420 - i * 210)); return a < 3400; }); }

    const point = intent(s, (i, was) => {
      if (was >= 0) { const o = works[was]; o.el.removeAttribute('data-on'); o.note.removeAttribute('data-on'); o.el.style.zIndex = ''; o.want = 0; s.loop(o.step); }
      if (i >= 0) { const o = works[i]; if (!settled) o.reveal(1e5); o.el.setAttribute('data-on', ''); o.note.setAttribute('data-on', ''); o.el.style.zIndex = 2; o.want = 1; s.loop(o.step); root.setAttribute('data-open', PLAN[i].page); } else root.removeAttribute('data-open');
    }, { enter: 90, leave: 160 });
    /* Pointing is worked out from where the cursor is, not from what is under it, because the rooms move. */
    const inside = (x, y, [a, b, c, d], m = 0) => x > a - m && x < a + c + m && y > b - m && y < b + d + m;
    s.on(book, 'pointermove', (e) => {
      if (e.pointerType === 'touch') return; const r = book.getBoundingClientRect(), x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k, now = point.now;
      if (now >= 0) { const P = PLAN[now], page = OPEN[P.page]; if (inside(x, y, [page[0] - 70, 84, page[2] + 140, 830])) return point.keep(); }
      const i = PLAN.findIndex((P, j) => inside(x, y, works[j].bb, 4) || inside(x, y, [P.tag[0], P.tag[1] - 4, P.tag[2], 76])); if (i >= 0) point.point(i); else point.leave();
    });
    s.on(book, 'pointerleave', () => point.leave());
    /* While a page is open, all of it leads to the work. */
    s.on(book, 'click', (e) => { if (point.now < 0 || e.target.closest('.bp-tag')) return; e.preventDefault(); window.open(WORKS[point.now].href, '_blank', 'noopener'); });
    works.forEach((o, i) => { const tag = o.el.querySelector('.bp-tag'); s.on(tag, 'focus', () => tag.matches(':focus-visible') && point.focus(i)); s.on(tag, 'blur', () => point.leave()); });
    s.loop(() => { book.style.cursor = point.now >= 0 ? 'pointer' : ''; return true; });
    return () => s.off();
  } });
})();
