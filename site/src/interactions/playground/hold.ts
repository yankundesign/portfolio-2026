import { $, $$, clamp, reduced, Scope, stage } from './kit';

interface Req { n: number; unit: string; title: string; scope: string; undo: boolean }
type RowState = 'idle' | 'holding' | 'done' | 'approved' | 'declined';
interface Row {
  r: Req; T: number; el: HTMLElement; btn: HTMLElement; no: HTMLElement; lab: HTMLElement; t: HTMLElement; note: HTMLElement;
  rc: HTMLElement; ticks: HTMLElement[]; state: RowState; p: number; vp: number; press: number; shown: string; on: number; timer: number;
}

/**
 * Hold to approve
 *
 * Each row has two numbers. p: 0 is untouched, 1 is approved; held, it runs to
 * 1 in the request's hold time, and let go it springs back to 0. press: how far
 * down the key is on its lip. The fill, the ticks, the count and the time left
 * are all read from p. */
export function mountHold(): () => void {
  const life = new Scope();
  const root = $('#hold'), list = $('#holdList'), nEl = $('#holdN'), again = $('#holdReset'), head = $('#holdHead');
  list.textContent = '';
  // Made up, to show the rule at four sizes.
  const REQS: Req[] = [
    { n: 1, unit: 'workspace', title: 'Rename 1 workspace', scope: 'Name only', undo: true },
    { n: 12, unit: 'devices', title: 'Move 12 devices', scope: 'To another location', undo: true },
    { n: 320, unit: 'users', title: 'Remove 320 inactive users', scope: 'No sign-in for 90 days', undo: true },
    { n: 3000, unit: 'recordings', title: 'Delete 3,000 recordings', scope: 'Older than 12 months', undo: false },
  ];
  const secs = (r: Req) => 0.45 * (1 + Math.log10(r.n)) * (r.undo ? 1 : 2);
  const fmt = (n: number) => n.toLocaleString('en-US');
  const MARK: Record<'approved' | 'declined', string> = { approved: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" /><path pathLength="1" d="M5.8 10.4l2.8 2.8 5.6-6" /></svg>', declined: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9.4" /><path pathLength="1" d="M6.6 10h6.8" /></svg>' };
  let raf = 0, last = 0, seen = false;

  const rows: Row[] = REQS.map((r) => {
    const T = secs(r), n = Math.max(3, Math.round(T * 10));          // one tick per tenth of a second
    const li = document.createElement('li');
    li.className = 'rq'; li.dataset.state = 'idle';
    li.innerHTML = `<div><p class="rq-title">${r.title}</p>
      <p class="rq-meta"><span class="rq-note" role="status"></span><span class="rq-m"><span>${r.scope}</span>${r.undo ? '<span class="rq-sep" aria-hidden="true">·</span><span>Can be undone</span>' : '<span class="rq-tag">Can’t be undone</span>'}</span></p></div>
      <div class="rq-side"><button type="button" class="gb" aria-label="Decline: ${r.title}">Decline</button>
      <button type="button" class="hb" aria-label="Hold to approve: ${r.title}. Hold for ${T.toFixed(1)} seconds."><span class="hb-fill"></span><span class="hb-ticks" aria-hidden="true">${'<i></i>'.repeat(n)}</span><span class="hb-lab" aria-hidden="true"><span data-lab></span><span class="hb-t" data-t></span></span></button>
      <p class="rc"></p></div>`;
    list.appendChild(li);
    const o: Row = { r, T, el: li, btn: $('.hb', li), no: $('.gb', li), lab: $('[data-lab]', li), t: $('[data-t]', li), note: $('.rq-note', li), rc: $('.rc', li), ticks: $$('.hb-ticks i', li), state: 'idle', p: 0, vp: 0, press: 0, shown: '', on: -1, timer: 0 };
    life.on(o.btn, 'pointerdown', (e) => { if (e.button) return; try { o.btn.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ } down(o); });
    (['pointerup', 'pointercancel', 'lostpointercapture', 'blur'] as const).forEach((t) => life.on(o.btn, t, () => up(o)));
    life.on(o.btn, 'keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down(o); } });
    life.on(o.btn, 'keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up(o); } });
    life.on(o.btn, 'click', (e) => e.preventDefault());
    life.on(o.btn, 'contextmenu', (e) => e.preventDefault());
    life.on(o.no, 'click', () => { if (o.state === 'idle') settle(o, 'declined', 'Declined', 'one click'); });
    return o;
  });

  function say(o: Row, text: string) {
    clearTimeout(o.timer);
    o.note.textContent = text;
    if (text) o.timer = life.later(() => { o.note.textContent = ''; }, 2600);
  }
  function paint(o: Row) {
    const q = clamp(o.p, 0, 1), held = o.state === 'holding' || o.state === 'done' || q > 0.004;
    o.btn.style.setProperty('--p', q.toFixed(4));
    o.btn.style.setProperty('--press', o.press.toFixed(3));
    const text = o.state === 'done' ? 'Approved' : held ? `${fmt(Math.round(o.r.n * q))} of ${fmt(o.r.n)}` : 'Hold to approve';
    const t = o.state === 'done' ? '' : `${(o.T * (1 - q)).toFixed(1)} s`;
    if (text + t !== o.shown) { o.shown = text + t; o.lab.textContent = text; o.t.textContent = t; }
    const k = Math.floor(q * o.ticks.length + 1e-6);
    if (k !== o.on) { o.on = k; o.ticks.forEach((el, i) => el.classList.toggle('on', i < k)); }
  }
  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    let busy = false;
    rows.forEach((o) => {
      const want = o.state === 'holding' || o.state === 'done' ? 1 : 0;
      o.press += (want - o.press) * 0.4;
      if (Math.abs(want - o.press) < 0.004) o.press = want; else busy = true;
      if (o.state === 'holding') { o.p = Math.min(1, o.p + dt / o.T); busy = true; if (o.p >= 1) finish(o); }
      else if (o.state === 'idle' && (o.p !== 0 || o.vp !== 0)) {
        o.vp += (0 - o.p) * 0.14; o.vp *= 0.74; o.p += o.vp;             // let go: it springs back
        if (Math.abs(o.p) < 0.0008 && Math.abs(o.vp) < 0.0008) o.p = o.vp = 0; else busy = true;
      }
      paint(o);
    });
    if (busy && seen && stage.live && !raf) raf = life.frame(frame);
  }
  function kick() { if (!raf) { last = performance.now(); raf = life.frame(frame); } }
  function down(o: Row) {
    if (o.state !== 'idle') return;
    o.state = 'holding'; o.el.dataset.state = 'holding'; o.vp = 0; say(o, '');
    kick();
  }
  function up(o: Row) {
    if (o.state !== 'holding') return;
    o.state = 'idle'; o.el.dataset.state = 'idle';
    say(o, `Let go at ${fmt(Math.round(o.r.n * o.p))} of ${fmt(o.r.n)}. Nothing happened.`);
    if (reduced()) o.p = o.vp = 0;
    kick();
  }
  function finish(o: Row) {
    o.state = 'done'; o.p = 1;
    life.later(() => { if (o.state === 'done') settle(o, 'approved', 'Approved', `held ${o.T.toFixed(1)} s`); }, reduced() ? 0 : 320);
  }
  // A request is settled: the buttons give way to a receipt, and focus moves to the next request that is waiting.
  function settle(o: Row, state: 'approved' | 'declined', word: string, how: string) {
    const had = o.el.contains(document.activeElement);
    o.state = state; o.el.dataset.state = state; o.el.setAttribute('data-in', '');
    o.rc.innerHTML = `${MARK[state]}<span>${word}</span><span class="mono">${how}</span>`;
    say(o, '');
    count(true);
    if (had) { const next = rows.find((x) => x.state === 'idle'); (next ? next.btn : again).focus(); }
  }
  function count(moved: boolean) {
    const left = rows.filter((o) => o.state === 'idle' || o.state === 'holding' || o.state === 'done').length;
    nEl.textContent = String(left); nEl.setAttribute('aria-label', `${left} request${left === 1 ? '' : 's'} waiting`);
    nEl.toggleAttribute('data-zero', left === 0);
    head.textContent = left ? 'Waiting for you' : 'All settled';
    const all = left === rows.length;
    again.toggleAttribute('data-off', all); again.tabIndex = all ? -1 : 0;
    if (moved && !reduced()) { nEl.classList.remove('tick'); void nEl.offsetWidth; nEl.classList.add('tick'); }
  }
  function reset() {
    rows.forEach((o) => { o.state = 'idle'; o.p = o.vp = o.press = 0; o.el.dataset.state = 'idle'; o.el.removeAttribute('data-in'); o.rc.textContent = ''; say(o, ''); paint(o); });
    count(true);
  }
  life.on(again, 'click', () => { const had = document.activeElement === again; reset(); if (had) rows[0].btn.focus(); });
  life.seen(root, 0.05, (on) => { seen = on; if (seen) kick(); else rows.forEach(up); });
  rows.forEach(paint); count(false);
  life.add(stage.watch(() => { if (stage.live) kick(); else rows.forEach(up); }));
  return life.end;
}
