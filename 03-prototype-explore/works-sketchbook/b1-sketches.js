/* A · Sketches. Block plan's notebook with Crayon's drawings, three to a page.
 * Rule: a page is three rows and always full. Point at a row and it takes
 * height from the other two; they shrink and keep their names, so every work
 * is always in sight. A row only ever grows around the pointer, never away from it.
 * Nothing here is laid out again as it moves: every part is placed once and then
 * only moved, scaled and faded, so a frame costs the compositor and not the page. */
(() => {
  const { WORKS, link, notes, lerp, clamp, intent, scope, sheet } = SK;
  const X = [92, 776], COL = 566, TOP = 95, FULL = 810, REST = FULL / 3, W0 = 344, W1 = 540, PH = W1 / 1.6, PAD = 26, GAP = 22, FOOT = 34, SIDE = 24, EDGE = 4;
  const ORDER = [0, 1, 3, 2, 4, 5], PLAY = 5;                                    // which work is in which place: ZAO closes the left page, Ebb opens the right; the playground's place
  const cloth = new Image(); cloth.src = '../../site/public/notebook/cloth-navy.webp';

  /* The playground's six cards, as on the site's works page today: one mark each, in paper, blueprint or steel. */
  const S = 'class="s"', F = 'class="f"';
  const MARKS = [
    ['', [0, 1, 2, 3, 4, 5].map((i) => `<rect ${i === 4 ? F : S} x="${9.5 + (i % 3) * 14.5}" y="${i < 3 ? 13 : 35}" width="12" height="17" rx="2"/>`).join('')],
    ['blue', Array.from({ length: 42 }, (_, k) => { const c = k / 7 | 0, r = k % 7, g = Math.exp(-(((r - (3 + 1.7 * Math.sin(c * 1.15))) / 1.15) ** 2)); return `<circle ${F} cx="${10 + c * 8}" cy="${9 + r * 8}" r="${(.8 + 2.5 * g).toFixed(2)}"/>`; }).join('')],
    ['soft', `<path ${S} d="M14 15h32a4 4 0 0 1 4 4v21a4 4 0 0 1-4 4H27l-9 8v-8h-4a4 4 0 0 1-4-4V19a4 4 0 0 1 4-4z"/><circle ${F} cx="21" cy="29.5" r="2.7"/><circle ${F} cx="30" cy="29.5" r="2.7"/><circle ${F} cx="39" cy="29.5" r="2.7"/>`],
    ['steel', `<path ${S} d="M9 52h42"/><path ${S} d="M9 31h42" stroke-dasharray="1.5 3" opacity=".7"/>` + [[12, 20], [22, 27], [32, 38], [42, 13]].map(([x, h], i) => `<rect ${i === 2 ? F : S} x="${x}" y="${52 - h}" width="7" height="${h}" rx="1"/>`).join('')],
    ['', `<text ${F} x="27" y="44" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-style="italic" font-weight="400" font-size="32">Aa</text><path ${S} d="M50 17v32"/>`],
    ['blue', `<rect ${S} x="9" y="23" width="42" height="17" rx="4.5"/><path ${F} d="M13.5 23H34v17H13.5a4.5 4.5 0 0 1-4.5-4.5v-8a4.5 4.5 0 0 1 4.5-4.5z"/>` + Array.from({ length: 10 }, (_, k) => `<path ${S} d="M${(11 + k * 4.22).toFixed(2)} 45.5v5"${k > 5 ? ' opacity=".3"' : ''}/>`).join('')],
  ];
  const FAN = `<span class="sk-fan" aria-hidden="true">${MARKS.map(([m, mark]) => `<span class="pc ${m}"><svg viewBox="0 0 60 95"><rect x="5" y="5" width="50" height="56" rx="3" fill="currentColor" opacity=".08"/>${mark}<path ${S} d="M6 72h28M6 81h15" opacity=".6"/></svg></span>`).join('')}</span>`;
  /* The hand, by the site's own rule (playgroundHand.ts): card i is turned (i − 2.5) · 5.4° about one point below the picture, the
   * cursor's angle about that point picks a card, and the card it picks rises by a Gaussian of how far its angle is from the cursor's.
   * Here the cards are also dealt: when the row opens each comes up into its place, first card first. */
  const STEP = 5.4, PICK = 4.2, LIFT = .17, CW = .262, RHO = 1.26, UP = .14, AR = 95 / 60;
  const hand = (s, host, W, H, still, moving) => {
    const els = [...host.children], n = els.length, st = els.map(() => ({ up: 0, vu: 0, d: 0, vd: 0 })), ch = W * CW * AR, py = H * UP + ch + W * RHO; let on = false, inside = false, mx = 0, my = 0, since = 0, r = null;             // r: where the picture is on screen, measured only while its row is moving
    host.style.setProperty('--sw', (60 / (W * CW)).toFixed(3));
    els.forEach((el, i) => { el.style.width = W * CW + 'px'; el.style.left = W * (1 - CW) / 2 + 'px'; el.style.top = H * UP + 'px'; el.style.transformOrigin = `50% ${ch + W * RHO}px`; });
    const draw = () => st.forEach((c, i) => { els[i].style.transform = `rotate(${((i - (n - 1) / 2) * STEP).toFixed(2)}deg) translateY(${((1 - c.d) * ch * .2 - c.up).toFixed(2)}px)`; els[i].style.opacity = clamp(c.d * 1.6).toFixed(3); });
    const step = (t, dt) => { if (!r || moving()) r = host.getBoundingClientRect(); if (!r.width) return false; const k = W / r.width, phi = Math.atan2((mx - r.left) * k - W / 2, py - (my - r.top) * k) * 180 / Math.PI, h = Math.min(dt, 34) * .001; let busy = false;
      st.forEach((c, i) => { const to = on && t - since >= 130 + i * 34 ? 1 : 0, aim = (i - (n - 1) / 2) * STEP - (i < n - 1 ? 2 : 0), lift = inside && to && !still ? ch * LIFT * Math.exp(-(((phi - aim) / PICK) ** 2)) : 0; if (on && !to) busy = true;
        if (still) { c.d = to; c.up = 0; return; }
        c.vd += ((to - c.d) * (to ? 178 : 420) - c.vd * (to ? 28.7 : 44)) * h; c.d += c.vd * h; c.vu += ((lift - c.up) * 500 - c.vu * 21.4) * h; c.up += c.vu * h;
        if (Math.abs(c.vd) > .002 || Math.abs(to - c.d) > .001 || Math.abs(c.vu) > .05 || Math.abs(lift - c.up) > .03) busy = true; else { c.d = to; c.up = lift; } });
      draw(); return busy; };
    draw();
    return { set(v) { if (v === on) return; on = v; r = null; since = performance.now(); if (!v) inside = false; s.loop(step); }, at(x, y, v) { mx = x; my = y; inside = v && on; if (on) s.loop(step); } };
  };
  const STIFF = 700, DAMP = 48;                                                  // the rows' spring: there in about 160 ms, no bounce to speak of

  SK.VARIANTS.push({ name: 'Sketches', mount(stage, { settled }) {
    const s = scope(), still = SK.still();
    const name = (w, cls, hide) => `<span class="${cls}"${hide ? ' aria-hidden="true"' : ''}><span class="nb-name"><h2>${w.title}</h2><p>${w.caption}</p></span></span>`;
    const B = SK.book(stage, 'sk', ORDER.map((o) => WORKS[o]).map((w) => `<a class="sk-row" ${link(w)} aria-label="${w.title}. ${w.caption}"><span class="sk-hit"></span><span class="sk-sheet"><i></i></span><span class="sk-pic"></span>${name(w, 'sk-name')}${name(w, 'sk-small', true)}<span class="sk-notes">${notes(w)}</span></a>`).join(''), null), { px, put, type, k } = B;
    const pw = px(W1), nz = Math.min(1.05, pw / 440), rows = [...B.root.querySelectorAll('.sk-row')].map((el, i) => {
      const p = i / 3 | 0, [hit, leaf, pic, nm, sm, note] = el.children, o = ORDER[i], st = sheet(s, o, pw, { settled, wait: 200 + i * 150, picture: o === PLAY ? cloth : null }); put(el, [X[p], TOP, COL]);
      hit.style.left = px(-20) + 'px'; hit.style.width = px(COL + 40) + 'px'; pic.append(st.c); st.c.style.left = st.c.style.top = -st.B + 'px'; pic.style.width = pw + 'px'; pic.style.height = pw / 1.6 + 'px';
      nm.firstChild.style.zoom = sm.firstChild.style.zoom = type; nm.firstChild.style.width = px(COL - W0 - 26) / type + 'px';
      const words = note.firstChild; words.style.zoom = nz; words.style.width = pw / nz + 'px';
      sm.firstChild.style.width = px(COL - 172 - 22) / type + 'px';
      if (o === PLAY) pic.insertAdjacentHTML('beforeend', FAN);
      return { el, p, w: WORKS[o], st, hit, leaf, pic, nm, sm, note, tall: words.getBoundingClientRect().height / k, u: 0, v: 0 };
    });
    /* an open row is one size wherever it is: the size the longest notes need. The other two share what is left. */
    const OPEN = Math.min(FULL - 176, PAD + PH + GAP + Math.max(...rows.map((r) => r.tall)) + FOOT), SHUT = (FULL - OPEN) / 2, THUMB = clamp((SHUT - 18) * 1.6, 90, 172);
    /* under the open row, a sheet of paper: the picture and its notes are one thing on it. It is cut once, at the open row's size. */
    const torn = B.trace.style.clipPath;
    rows.forEach((r) => { r.leaf.style.width = px(W1 + SIDE * 2) + 'px'; r.leaf.style.height = px(OPEN - EDGE * 2) + 'px'; r.leaf.firstChild.style.clipPath = torn; r.open = OPEN; r.shut = SHUT; r.thumb = THUMB; r.words = Math.min(r.tall, OPEN - PAD - PH - GAP); });
    /* the playground's picture is the cover's cloth, and on it the cards themselves, which play as they do on the site */
    const PL = ORDER.indexOf(PLAY), fan = hand(s, rows[PL].pic.lastChild, pw, pw / 1.6, still, () => rows[PL].u !== 1 || rows[PL].v !== 0);
    const page = (p) => rows.slice(p * 3, p * 3 + 3), T = (x, y) => `translate3d(${px(x).toFixed(2)}px,${px(y).toFixed(2)}px,0)`;
    const lay = (p) => { const R = page(p); let y = 0;
      R.forEach((r) => { let h = REST, w = W0, o = 0; R.forEach((q) => { if (!q.u) return; if (q === r) { h += q.u * (q.open - REST); w += q.u * (W1 - W0); } else { h += q.u * (q.shut - REST); w += q.u * (q.thumb - W0); o += q.u; } });
        const u = clamp(r.u), ph = w / 1.6, py = lerp((h - ph) / 2, PAD, u);
        r.leaf.style.transform = `${T(-SIDE, y + EDGE)} scale(1,${(Math.max(h - EDGE * 2, 1) / (OPEN - EDGE * 2)).toFixed(4)})`; r.leaf.style.opacity = clamp(u * 2.5);
        r.pic.style.transform = `${T(0, y + py)} scale(${(w / W1).toFixed(4)})`;
        r.nm.style.transform = T(w + 26, y + h / 2); r.nm.style.opacity = clamp(1 - u * 4) * clamp(1 - o * 3.4);
        r.sm.style.transform = T(w + 22, y + h / 2); r.sm.style.opacity = clamp((o - .62) / .3);
        const top = py + ph + GAP;
        r.note.style.transform = T(0, y + top); r.note.style.opacity = clamp(1 + (h - top - r.words) / 16); y += h; }); };       // the notes come in as their room does, and never over the row below
    /* where the rows are going: what is pointed at is worked out from this, and what can be clicked is put here at once */
    const going = (p, open) => page(p).map((r, j) => (open < 0 ? REST : j === open ? r.open : page(p)[open].shut));
    let now = -1;
    const aim = () => [0, 1].forEach((p) => { let y = 0; going(p, now >= 0 && (now / 3 | 0) === p ? now % 3 : -1).forEach((h, j) => { const { hit } = rows[p * 3 + j]; hit.style.top = px(y) + 'px'; hit.style.height = px(h) + 'px'; y += h; }); });
    const step = (t, dt) => { const busy = [false, false];
      rows.forEach((r, i) => { const want = i === now ? 1 : 0; if (r.u === want && !r.v) return; busy[r.p] = true; if (still) { r.u = want; return; }
        r.v += ((want - r.u) * STIFF - r.v * DAMP) * dt * .001; r.u += r.v * dt * .001; if (Math.abs(want - r.u) < .0006 && Math.abs(r.v) < .004) { r.u = want; r.v = 0; } });
      if (busy[0]) lay(0); if (busy[1]) lay(1); return !still && (busy[0] || busy[1]); };
    const point = intent(s, (i, was, ev) => { if (was >= 0) { const r = rows[was]; r.el.removeAttribute('data-on'); r.st.want = 0; r.st.run(); } now = i; if (i >= 0) { const r = rows[i]; r.el.setAttribute('data-on', ''); r.st.enter(ev); r.st.want = 1; r.st.run(); } aim(); fan.set(i === PL); s.loop(step); }, { enter: 0, leave: 110 });
    /* Which row a point is on, in the page as it is going to be. A pointer that is only passing opens
     * nothing: a row opens when the pointer will still be on it in AHEAD ms at the speed it has now,
     * when it stops, or when it has been on the row a moment. */
    const box = B.book.getBoundingClientRect(), AHEAD = 90, SETTLE = 40, HELD = 180;             // ms
    const rowAt = (cx, cy) => { const x = (cx - box.left) / k, y = (cy - box.top) / k - TOP, p = x < 718 ? 0 : 1; if (x < X[p] - 20 || x > X[p] + COL + 20 || y < 0 || y > FULL) return -1;
      const H = going(p, point.now >= 0 && (point.now / 3 | 0) === p ? point.now % 3 : -1); let a = 0; for (let j = 0; j < 3; j++) { a += H[j]; if (y < a) return p * 3 + j; } return p * 3 + 2; };
    /* Over a work the cursor is the label: it says what a click does, centred on the pointer, and the arrow is put away.
     * It goes by the row the pointer is over, open yet or not, which is the row a click would take. */
    const cur = B.root.querySelector('.nb-go'); let said = -1;
    const say = (i, e) => { if (e) cur.style.translate = `${e.clientX}px ${e.clientY}px`; if (i === said) return; said = i;
      if (i >= 0) cur.textContent = rows[i].w.go; cur.toggleAttribute('data-on', i >= 0); B.root.toggleAttribute('data-cursor', i >= 0); };
    let lx = 0, ly = 0, lt = 0, vx = 0, vy = 0, cand = -1, since = 0, wait = 0;
    s.on(B.book, 'pointermove', (e) => { if (e.pointerType === 'touch') return; const x = e.clientX, y = e.clientY, i = rowAt(x, y), t = e.timeStamp, dt = t - lt;
      /* its speed, in px a ms, over the last few events: two events can carry the same time, and one alone is noise */
      if (dt >= 60) vx = vy = 0; else if (dt >= 1) { vx += ((x - lx) / dt - vx) * .6; vy += ((y - ly) / dt - vy) * .6; } if (dt >= 1) { lx = x; ly = y; lt = t; }
      const passing = rowAt(x + vx * AHEAD, y + vy * AHEAD) !== i; s.cancel(wait); say(i, e); fan.at(x, y, i === PL); if (i !== cand) { cand = i; since = t; } if (i < 0) return point.leave();
      if (i === point.now || !passing || t - since > HELD) point.point(i, e); else { point.keep(); wait = s.later(() => point.point(i, e), SETTLE); } });
    s.on(B.book, 'pointerleave', () => { s.cancel(wait); cand = -1; say(-1); fan.at(0, 0, false); point.leave(); });
    s.on(B.book, 'pointerdown', (e) => e.pointerType === 'touch' && say(-1));
    rows.forEach((r, i) => { s.on(r.el, 'focus', () => r.el.matches(':focus-visible') && point.focus(i)); s.on(r.el, 'blur', () => point.leave()); });
    lay(0); lay(1); aim(); return () => s.off();
  } });
})();
