import { silhouette } from './inky';
import { $, $$, arrow, clamp, lerp, reduced, Scope, stage } from './kit';

/**
 * Rewind
 *
 * One number, x: how many seconds of the run are kept, 0 to 48. Each step's p
 * is how much of it x covers, and everything on the card is read from the six
 * p's: the strip's fills, the list, the name being typed, the people on their
 * way. x can't go below the end of the step that can't be undone. Let go, and
 * x settles on the nearest step's edge. Left alone, the run plays once. */
export function mountRewind(): () => void {
  const life = new Scope();
  const root = $('#rewind'), list = $('#rwSteps'), rowsEl = $('#rwRows'), track = $('#rwTrack'), handle = $('#rwHandle'), faceEl = $<SVGSVGElement>('#rwFace');
  const status = $('#rwStatus'), mail = $('#rwMail'), again = $('#rwReset'), stop = $('#rwStop'), stopL = $('#rwStopL');
  // Made up, to show the rule.
  const STEPS: { s: number; what: string; more?: string; lock?: boolean }[] = [
    { s: 6, what: 'Read 5 workspaces', more: 'Nothing changed' },
    { s: 5, what: 'Emailed 3 owners', more: 'A heads-up', lock: true },
    { s: 4, what: 'Renamed Mktg-Q3', more: 'to Marketing 2026' },
    { s: 12, what: 'Moved 4 people', more: 'out of Brand-old' },
    { s: 10, what: 'Archived Brand-old' },
    { s: 11, what: 'Archived Launch 2023' },
  ];
  const SPACES: [string, number][] = [['Design', 9], ['Mktg-Q3', 8], ['Brand-old', 4], ['Launch 2023', 0], ['Sales', 14]];
  const OLD = 'Mktg-Q3', NEW = 'Marketing 2026', N = STEPS.length;
  const B = [0]; STEPS.forEach((st) => B.push(B[B.length - 1] + st.s));
  const END = B[N], LOCK = STEPS.findIndex((st) => st.lock), FLOOR = B[LOCK + 1];
  let x = 0, ran = false, held = false, blocked = false, bump = 0, look = 0, tw = 0, seen = false, played = false, segs: { l: number; w: number }[] = [], pitch = 9, rowH = 36, drawn = '', timer = 0;

  list.innerHTML = STEPS.map((st) => `<li class="rw-step" data-state="todo"><svg class="rw-mark" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" /><path d="M6.4 10.4l2.4 2.4 4.9-5.2" pathLength="1" /></svg><span class="rw-what"><b>${st.what}</b>${st.more ? `<span>${st.more}</span>` : ''}</span>${st.lock ? '<span class="rq-tag">Can’t be undone</span>' : `<span class="rw-t mono">${st.s} s</span>`}</li>`).join('');
  rowsEl.innerHTML = SPACES.map(([name, n]) => `<li class="rw-row"><span class="rw-name">${name}</span><span class="rw-dots" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i style="--k: ${k}"></i>`).join('')}</span><span class="rw-n">${n}</span></li>`).join('');
  $$('.rw-seg', track).forEach((el) => el.remove());
  stop.insertAdjacentHTML('beforebegin', STEPS.map((st, i) => `<span class="rw-seg${i === N - 1 ? ' last' : ''}" style="flex: ${st.s}"><i></i></span>`).join(''));
  const items = $$('.rw-step', list), rows = $$('.rw-row', rowsEl), names = $$('.rw-name', rowsEl), counts = $$('.rw-n', rowsEl);
  const fills = $$('.rw-seg i', track), segEls = $$('.rw-seg', track), movers = $$('.rw-dots i', rows[2]);
  const ease = (q: number) => q * q * (3 - 2 * q);

  // Seconds to pixels along the strip, and back. The gaps between steps hold no time.
  const idx = (v: number) => { let i = 0; while (i < N - 1 && v >= B[i + 1]) i++; return i; };
  const pos = (v: number) => { if (!segs.length) return 0; const i = idx(v); return segs[i].l + clamp((v - B[i]) / STEPS[i].s, 0, 1) * segs[i].w; };
  const inv = (px: number) => { for (let i = 0; i < N; i++) if (px < segs[i].l + segs[i].w || i === N - 1) return B[i] + clamp((px - segs[i].l) / segs[i].w, 0, 1) * STEPS[i].s; return END; };
  function fit() {
    segs = segEls.map((el) => ({ l: el.offsetLeft, w: el.offsetWidth }));
    if (!segs[0].w) return;
    const cs = getComputedStyle(root);
    pitch = parseFloat(cs.getPropertyValue('--pt')) || 9; rowH = parseFloat(cs.getPropertyValue('--row')) || 36;
    stop.style.left = stopL.style.left = `${segs[LOCK + 1].l}px`;
    paint();
  }

  // The handle is the character: a cog while it moves, a pebble when everything is kept, an egg when something is undone, the crumpled sheet at the stop.
  function face() {
    const moving = held || tw, k = blocked ? 4 : moving ? 3 : x >= END - 0.01 ? 5 : 2, m = blocked ? 2 : !moving && x >= END - 0.01 ? 1 : 0, key = `${k}${m}${look}`;
    if (key === drawn) return;
    drawn = key;
    const ex = look * 1.7, mouth = ['M17 25.2h6', 'M16 24.2q4 3.2 8 0', 'M15.8 25.6q1.4-1.6 2.8 0t2.8 0 2.8 0'][m];
    faceEl.innerHTML = `<path class="sil" pathLength="100" d="${silhouette(k, 20, 20.4, 15.6)}" /><circle class="f" cx="${15.4 + ex}" cy="18.4" r="1.9" /><circle class="f" cx="${24.6 + ex}" cy="18.4" r="1.9" /><path class="s" d="${mouth}" />`;
  }
  let P = STEPS.map(() => 0);
  function paint() {
    P = STEPS.map((st, i) => clamp((x - B[i]) / st.s, 0, 1));
    const kept = P.filter((p) => p >= 1).length, undone = N - kept, locked = P[LOCK] >= 1;
    fills.forEach((el, i) => { el.style.transform = `scaleX(${P[i].toFixed(4)})`; });
    segEls.forEach((el, i) => el.toggleAttribute('data-lock', locked && i <= LOCK));
    stop.toggleAttribute('data-on', locked); stopL.toggleAttribute('data-on', locked);
    stop.toggleAttribute('data-hit', blocked); stopL.toggleAttribute('data-hit', blocked);
    handle.style.transform = `translateX(${(pos(x) + bump).toFixed(2)}px)`;
    items.forEach((li, i) => {
      const st = P[i] >= 1 ? 'done' : P[i] > 0 ? 'doing' : ran ? 'undone' : 'todo';
      if (li.dataset.state === st) return;
      li.dataset.state = st;
      const t = li.querySelector('.rw-t'); if (t) t.textContent = st === 'undone' ? 'Undone' : `${STEPS[i].s} s`;
    });
    // The workspaces, as far as the run has got.
    const scan = P[0] > 0 && P[0] < 1 ? Math.min(4, Math.floor(P[0] * 5)) : -1;
    rows.forEach((r, k) => r.toggleAttribute('data-scan', k === scan));
    mail.style.opacity = P[1].toFixed(3);
    const nm = NEW.slice(0, Math.round(P[2] * NEW.length)) + OLD.slice(Math.round(P[2] * OLD.length));
    if (names[1].textContent !== nm) names[1].textContent = nm;
    let moved = 0;
    movers.forEach((m, j) => {
      const o = movers.length - 1 - j, q = ease(clamp(P[3] * movers.length - o, 0, 1));   // the one on the end goes first, and takes the next free place
      if (q >= 0.5) moved++;
      m.style.transform = q ? `translate(${(q * (8 + o - j) * pitch).toFixed(2)}px, ${(-q * rowH - Math.sin(Math.PI * q) * 7).toFixed(2)}px)` : '';
    });
    const put = (el: Element, v: string | number) => { if (el.textContent !== String(v)) el.textContent = String(v); };
    put(counts[1], 8 + moved); put(counts[2], P[4] >= 0.5 ? 'Archived' : 4 - moved); put(counts[3], P[5] >= 0.5 ? 'Archived' : 0);
    rows[2].style.setProperty('--arch', P[4].toFixed(3)); rows[3].style.setProperty('--arch', P[5].toFixed(3));
    const txt = !ran ? `Running · step ${Math.min(N, kept + 1)} of ${N}`
      : blocked ? 'The email is out. It can’t be unsent.'
        : undone === 0 ? `Done · ${N} steps · ${END} s`
          : `Back to step ${kept} · ${undone} ${undone === 1 ? 'step' : 'steps'} undone`;
    put(status, txt);
    handle.setAttribute('aria-valuenow', String(kept)); handle.setAttribute('aria-valuetext', txt);
    again.toggleAttribute('data-off', !ran);
    face();
  }

  function go(to: number, ms: number, done?: () => void, linear?: boolean) {
    cancelAnimationFrame(tw); tw = 0;
    if (reduced() || !ms) { x = to; paint(); if (done) done(); return; }
    const from = x, start = performance.now();
    const step = (now: number) => {
      const p = clamp((now - start) / ms, 0, 1);
      x = lerp(from, to, linear ? p : 1 - (1 - p) ** 3);
      tw = p < 1 ? life.frame(step) : 0;
      if (!tw) look = 0;
      paint();
      if (!tw && done) done();
    };
    tw = life.frame(step);
  }
  const hop = (dx: number, ms = 380) => { if (!reduced()) handle.animate([{ translate: `${dx}px 0` }, { translate: '0 0' }], { duration: ms, easing: 'cubic-bezier(0.34, 1.5, 0.64, 1)' }); };
  // Left alone: the run plays (eleven times as fast), then the handle leans back once to show it moves.
  function play() {
    clearTimeout(timer); cancelAnimationFrame(tw); tw = 0;
    handle.removeAttribute('data-hint');
    if (reduced()) { ran = true; x = END; paint(); return; }
    ran = false; x = 0; look = 1; blocked = false; bump = 0; paint();
    go(END, 4400, () => {
      ran = true; paint(); handle.animate([{ translate: '0 -5px' }, { translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(0.34, 1.5, 0.64, 1)' });
      timer = life.later(() => { look = -1; go(END - 6, 560, () => { look = 1; go(END, 460, () => handle.setAttribute('data-hint', '')); }); }, 700);
    }, true);
  }
  // The reader's hand takes over from whatever was playing.
  function wake() {
    clearTimeout(timer); cancelAnimationFrame(tw); tw = 0;
    handle.removeAttribute('data-hint');
    if (!ran) { ran = true; x = END; }
  }
  const nearest = () => B.reduce((best, b) => (b >= FLOOR && Math.abs(b - x) < Math.abs(best - x) ? b : best), END);
  function move(e: PointerEvent) {
    const px = e.clientX - track.getBoundingClientRect().left, want = inv(px), wall = pos(FLOOR);
    if (Math.abs(want - x) > 0.05) look = want < x ? -1 : 1;
    if (px < wall - 1) { blocked = true; look = -1; bump = -Math.min(16, (wall - px) * 0.22); x = FLOOR; } else { blocked = false; bump = 0; x = clamp(want, FLOOR, END); }
    paint();
  }
  life.on(track, 'pointerdown', (e) => {
    if (e.button) return;
    wake(); held = true; track.setPointerCapture(e.pointerId); handle.focus({ preventScroll: true }); e.preventDefault(); move(e);
  });
  life.on(track, 'pointermove', (e) => { if (held) move(e); });
  const up = () => {
    if (!held) return;
    held = false;
    const was = bump; blocked = false; bump = 0;
    if (was) hop(was);
    go(nearest(), 240);
    paint();
  };
  life.on(track, 'pointerup', up); life.on(track, 'pointercancel', up);
  life.on(handle, 'keydown', (e) => {
    const d = arrow(e.key);
    if (!d && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault(); wake();
    const at = B.indexOf(nearest()), to = e.key === 'Home' ? FLOOR : e.key === 'End' ? END : B[clamp(at + d, 0, N)];
    if (to < FLOOR || (e.key !== 'End' && d !== 1 && x <= FLOOR + 0.01)) {       // at the stop: it leans on it and comes back
      blocked = true; look = -1; paint(); hop(-12, 420);
      timer = life.later(() => { blocked = false; look = 0; paint(); }, 1400);
      return;
    }
    blocked = false; look = to < x ? -1 : to > x ? 1 : 0;
    go(to, 300);
  });
  life.on(again, 'click', play);

  const kick = () => { if (seen && stage.live && !played) { played = true; play(); } };
  life.seen(root, 0.35, (on) => { seen = on; if (seen) kick(); });
  life.on(window, 'resize', fit);
  life.add(stage.watch(() => { if (stage.live) { fit(); kick(); } }));
  fit();
  return life.end;
}
