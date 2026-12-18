/* C · Trace roll. The real screens are on the page; each has a length of tracing
 * paper unrolled over it, the way an architect draws over a print.
 * Rule: one thing is drawn on each sheet, in pen and blue crayon, and it lies
 * exactly on the part of the screen the work is about. Point, and the paper
 * winds back up: the roll thickens by what it has wound, and the screen is bare. */
(() => {
  const { WORKS, link, lerp, clamp, ease, rub, stroke, canvas, hash, intent, scope } = SK;
  const SIDE = [0, 1, 0, 0, 1, 1];
  /* plate x y w; names go under. One large and two small to a page. */
  const PLATE = [[92, 98, 566], [778, 98, 566], [92, 566, 270], [388, 566, 270], [778, 566, 270], [1074, 566, 270]];
  /* what is drawn on the sheet, in cover units (192 × 120), measured on the covers */
  const r4 = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const MARKS = [
    [[[45.5, 36], [117.5, 6.5], [151.5, 30], [82, 60]]],
    [r4(110, 7, 79, 111)],
    [r4(40.6, 7.6, 46.6, 97), r4(100.2, 17, 46.6, 97)],
    [[[64.6, 81], [122.5, 58.8], [149, 76.5], [149, 98], [95, 119.5], [65.5, 101]]],
    [r4(123, 45.4, 63.3, 55)],
    [[[146.5, 21], [191, 31], [175.5, 108.5], [129.5, 98]]],
  ], DARK = [1, 0, 0, 1, 0, 1];                                                  // on a dark cover the crayon is a paler blue
  const ROLL = 11;

  /* crayon, held to a shape: a rubbed patch, cut to the outline with the stick's loose edge */
  const mass = (g, pts, u, press, color, seed) => {
    const xs = pts.map((p) => p[0] * u), ys = pts.map((p) => p[1] * u), x0 = Math.min(...xs) - 3, y0 = Math.min(...ys) - 3, w = Math.max(...xs) - x0 + 3, h = Math.max(...ys) - y0 + 3;
    const c = rub({ w, h, press, color, angle: -.3, seed, streak: .6, soft: .29, ragged: 1, edge: 0, dust: .7 }), q = c.getContext('2d'), d = c.width / w;
    q.setTransform(d, 0, 0, d, 0, 0); q.globalCompositeOperation = 'destination-in'; q.beginPath(); let n = 0;
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) * u, m = Math.max(2, Math.round(L / 5)); for (let j = 0; j < m; j++) { const t = j / m, o = (hash(seed * 7 + n++) - .5) * 2.6; q.lineTo(lerp(a[0], b[0], t) * u - x0 + o, lerp(a[1], b[1], t) * u - y0 + o); } });
    q.closePath(); q.fill(); g.drawImage(c, x0, y0, w, h);
  };

  SK.VARIANTS.push({ name: 'Trace roll', mount(stage, { settled }) {
    const s = scope(), still = SK.still();
    const B = SK.book(stage, 'tr', WORKS.map((w) => `<a class="tr-work" ${link(w)} aria-label="${w.title}. ${w.caption}"><span class="tr-plate"><img src="${w.img}" alt=""><span class="tr-paper"></span><i class="tr-roll"></i></span><span class="nb-name"><h2>${w.title} <i>→</i></h2><p>${w.caption}</p></span></a>`).join(''), [88, 872]), { px, put, type } = B, go = SK.goLabel(s, B.root), face = SK.facing(B, SIDE, { plates: (i) => PLATE[i][2] < 400 });
    const works = [...B.root.querySelectorAll('.tr-work')].map((el, i) => {
      const [x, y, w] = PLATE[i], h = w / 1.6, big = w > 400, PAD = big ? 13 : 8, plate = el.querySelector('.tr-plate'), paper = el.querySelector('.tr-paper'), roll = el.querySelector('.tr-roll'), name = el.querySelector('.nb-name');
      put(el, [x - 6, y - 12, w + 12, h + (big ? 100 : 118)]); put(plate, [6, 12, w, h]); put(name, [6, h + 12 + (big ? 32 : 26), w], type); put(paper, [-PAD, -PAD, w + PAD * 2, h + PAD * 2]);
      const W = px(w + PAD * 2), H = px(h + PAD * 2), u = px(w) / 192, dr = canvas(W, H); dr.g.translate(px(PAD), px(PAD));
      /* what shows through is the screen: soft, because the paper does not quite touch it, with
       * its darks lifted to ink, as a print's are under trace. Worked out once, onto the sheet itself. */
      const draw = () => { const im = WORKS[i].image, pw = px(w), ph = px(h); dr.g.clearRect(-px(PAD), -px(PAD), W, H);
        if (im.naturalWidth) { const q = document.createElement('canvas'); q.width = Math.round(pw * 1.1); q.height = Math.round(ph * 1.1); const g = q.getContext('2d'), z = Math.max(q.width / im.naturalWidth, q.height / im.naturalHeight), iw = im.naturalWidth * z, ih = im.naturalHeight * z; g.imageSmoothingQuality = 'high'; g.drawImage(im, (q.width - iw) / 2, (q.height - ih) / 2, iw, ih); g.globalCompositeOperation = 'screen'; g.fillStyle = '#1f2f6b'; g.fillRect(0, 0, q.width, q.height); dr.g.globalAlpha = .68; dr.g.drawImage(q, 0, 0, pw, ph); dr.g.globalAlpha = 1; }
        MARKS[i].forEach((pts, j) => { mass(dr.g, pts, u, .56, DARK[i] ? '#a9bcf6' : '#4a6fd0', i * 20 + j + 1); dr.g.fillStyle = DARK[i] ? '#0b1233' : 'rgba(13,22,56,.88)';
        pts.forEach((a, n) => { const b = pts[(n + 1) % pts.length]; stroke([[a[0] * u, a[1] * u], [b[0] * u, b[1] * u]], { w: big ? 1.9 : 1.4, seed: i * 30 + j * 9 + n, over: big ? 14 : 8 }).draw(dr.g); }); }); };
      draw(); if (!WORKS[i].image.naturalWidth) WORKS[i].ready.then(() => s.alive && draw());
      paper.append(dr.c);
      /* t: how much paper is out, 1 is all of it */
      const o = { el, t: settled ? 1 : 0, want: 1, wait: 260 + i * 130, place() {
        const out = H * o.t, d = px(ROLL) * (big ? 1 : .8) * Math.sqrt(1 + 1.5 * (1 - o.t));
        paper.style.height = out + 'px'; roll.style.height = d + 'px'; roll.style.width = W + px(6) + 'px'; roll.style.transform = `translate(${-px(PAD + 3)}px,${out - px(PAD) - d / 2}px)`; } };
      o.place(); return o;
    });
    let t0 = 0;
    const step = (t, dt) => { if (!t0) t0 = t; let busy = false; works.forEach((o) => { if (!settled && t - t0 < o.wait && o.want && !o.begun) { busy = true; return; } o.begun = true; const was = o.t; o.t = still ? o.want : o.t + (o.want - o.t) * (1 - Math.exp(-dt / (o.want ? 190 : 125))); if (Math.abs(o.want - o.t) < .0015) o.t = o.want; else busy = true; if (was !== o.t || busy) o.place(); }); return busy; };
    const point = intent(s, (i, was, ev) => { if (was >= 0) { works[was].want = 1; works[was].el.removeAttribute('data-on'); } if (i >= 0) { works[i].want = 0; works[i].begun = true; works[i].el.setAttribute('data-on', ''); } face.set(i); go(i, !!ev); s.loop(step); }, { enter: 60, leave: 150 });
    works.forEach(({ el }, i) => { s.on(el, 'pointerenter', (e) => point.point(i, e)); s.on(el, 'pointerleave', () => point.leave()); s.on(el, 'focus', () => el.matches(':focus-visible') && point.focus(i)); s.on(el, 'blur', () => point.leave()); });
    s.loop(step); return () => s.off();
  } });
})();
