/* Round two: the open notebook all three variants are drawn in, the sheet laid
 * over the page you are not pointing at, and the label the pointer carries.
 * Every measure is in the book's own units, 1435 × 1000, as in 2-block-plan.js. */
(() => {
  const { WORKS, HOME, notes, hash } = SK, BW = 1435, BH = 1000;
  const PAGE = [[52, 66, 666, 866], [718, 66, 666, 866]];                       // the two halves of the tracing paper
  const torn = (n = 60, m = 30) => { const p = []; for (let i = 0; i <= n; i++) p.push([i / n * 100, hash(i) * .22]); for (let i = 1; i <= m; i++) p.push([100 - hash(i + 70) * .16, i / m * 100]); for (let i = n - 1; i >= 0; i--) p.push([i / n * 100, 100 - hash(i + 120) * .25]); for (let i = m - 1; i > 0; i--) p.push([hash(i + 200) * .16, i / m * 100]); return `polygon(${p.map((q) => q[0].toFixed(2) + '% ' + q[1].toFixed(2) + '%').join(',')})`; };

  SK.book = (stage, cls, inside, works = [72, 862]) => {
    const bh = Math.min(innerHeight - 92, (innerWidth - 72) / (BW / BH)), k = Math.max(.5, bh / BH), px = (v) => v * k, type = Math.max(.84, Math.min(1.16, k * 1.2));
    stage.innerHTML = `<main class="nb ${cls}">${HOME}<div class="nb-book" style="width:${px(BW)}px;height:${px(BH)}px"><img src="../../site/public/notebook/open-notebook-v2.webp" alt=""><div class="nb-trace"></div>${works ? `<h1 style="left:${px(works[0])}px;top:${px(works[1])}px;font-size:${34 * type}px">Works</h1>` : '<h1 class="nb-unseen">Works</h1>'}${inside}<div class="nb-fold" style="left:${px(BW / 2) - 45}px;top:${px(40)}px;height:${px(920)}px"></div></div><span class="nb-go mono" aria-hidden="true"></span></main>`;
    const root = stage.firstElementChild, book = root.querySelector('.nb-book');
    /* z: a zoom for type, so small windows get smaller type and not more lines */
    const put = (el, [x, y, w, h], z = 1) => { if (z !== 1) el.style.zoom = z; el.style.left = px(x) / z + 'px'; el.style.top = px(y) / z + 'px'; if (w) el.style.width = px(w) / z + 'px'; if (h) el.style.height = px(h) / z + 'px'; };
    const trace = root.querySelector('.nb-trace'); put(trace, [52, 66, 1332, 866]); trace.style.clipPath = torn();
    return { root, book, trace, k, px, put, type };
  };

  /* The label under the pointer says what a click does. It is there only over a work. */
  SK.goLabel = (s, root) => {
    const el = root.querySelector('.nb-go'); let x = 0, y = 0;
    const at = () => { el.style.translate = `${Math.min(x + 16, innerWidth - 96)}px ${y + 18}px`; };
    s.on(window, 'pointermove', (e) => { x = e.clientX; y = e.clientY; at(); }, { passive: true });
    return (i, byPointer = true) => { if (i >= 0 && byPointer && x) { el.textContent = WORKS[i].go; el.setAttribute('data-on', ''); } else el.removeAttribute('data-on'); };
  };

  /* The facing sheet: point at a work and its plate and notes are laid over the
   * other page, so nothing on the page you are reading moves or hides. */
  SK.facing = (B, side, { plates = () => true } = {}) => {
    const sheets = [0, 1].map((p) => { const el = document.createElement('div'); el.className = 'nb-facing'; el.dataset.page = p; el.setAttribute('aria-hidden', 'true'); B.put(el, PAGE[p]); B.book.insertBefore(el, B.root.querySelector('.nb-fold')); return el; });
    const items = WORKS.map((w, i) => { const p = 1 - side[i], plate = plates(i), el = document.createElement('div'); el.className = plate ? 'nb-item' : 'nb-item nb-words'; el.innerHTML = (plate ? `<img src="${w.img}" alt="">` : '') + notes(w); sheets[p].append(el);
      const x = p ? 70 : 64, z = Math.min(1.12, B.px(526) / 430); if (plate) B.put(el.firstChild, [0, 0, 526, 329]); B.put(el, [x, plate ? 92 : 236, 526]); const n = el.querySelector('.notes'); n.style.zoom = z; if (plate) n.style.marginTop = B.px(30) / z + 'px'; return el; });
    return { sheets, set: (i) => { items.forEach((el, j) => el.toggleAttribute('data-on', j === i)); sheets.forEach((el, p) => el.toggleAttribute('data-on', i >= 0 && p === 1 - side[i])); } };
  };
})();
