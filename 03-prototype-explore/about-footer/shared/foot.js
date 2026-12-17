/* What the four footers share: the frame, the pointer, one frame loop that runs only on screen. */
(function () {
  const FEET = (window.FEET = []);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const EMAIL = 'yankunux@gmail.com';

  /* A footer: a mono row, the place to play, a mono row. `read` sets the top right. */
  function frame(root, { id, ground, label, colophon, play }) {
    root.innerHTML = `<footer class="foot foot--${ground} foot-${id}"><div class="wrap">
      <div class="row mono"><span>${label}</span><span class="read"></span></div>
      <div class="play">${play}</div>
      <div class="row mono"><span class="links"><a class="u" href="mailto:${EMAIL}">${EMAIL}</a><a class="u" href="../../site/public/Yankun-Wang-CV-2026.pdf" target="_blank">Résumé, PDF ↗</a></span><span class="colophon">${colophon}</span></div>
    </div></footer>`;
    const foot = root.firstElementChild, read = foot.querySelector('.read');
    let said = '';
    return { foot, play: foot.querySelector('.play'), $: (s) => foot.querySelector(s), $$: (s) => [...foot.querySelectorAll(s)], read(html) { if (html !== said) read.innerHTML = said = html; } };
  }

  /* Runs `step(dt, t)` while `el` is on screen. `arrive` is called when enough of it is. */
  function run(el, { step, arrive, leave, at = 0.45 }) {
    let raf = 0, last = 0, t = 0, on = false, here = false;
    const tick = (now) => { const dt = Math.min(0.033, (now - last) / 1000); last = now; t += dt; step(dt, t); raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting !== on) { on = e.isIntersecting; cancelAnimationFrame(raf); if (on) { last = performance.now(); raf = requestAnimationFrame(tick); } }
      const r = e.intersectionRatio, seen = r >= at || e.intersectionRect.height > innerHeight * 0.6;
      if (seen && !here) { here = true; arrive && arrive(); }
      else if (!e.isIntersecting && here) { here = false; leave && leave(); }
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.45, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }

  /* The pointer, read against any element; `idle` is seconds since it last moved. */
  function pointer() {
    const p = { x: -1e4, y: -1e4, at: -1e9, seen: false, kind: 'none', speed: 0,
      on(el) { const r = el.getBoundingClientRect(); return { x: p.x - r.left, y: p.y - r.top, w: r.width, h: r.height, in: p.seen && p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom }; },
      get idle() { return (performance.now() - p.at) / 1000; } };
    const move = (e) => { if (p.seen) p.speed = Math.hypot(e.clientX - p.x, e.clientY - p.y); p.x = e.clientX; p.y = e.clientY; p.at = performance.now(); p.seen = true; p.kind = e.pointerType; };
    const out = (e) => { if (!e.relatedTarget) p.seen = false; };
    const up = (e) => { if (e.pointerType !== 'mouse') p.seen = false; };
    addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', move, { passive: true });
    addEventListener('pointerup', up); addEventListener('pointercancel', up); document.addEventListener('pointerout', out);
    p.off = () => { removeEventListener('pointermove', move); removeEventListener('pointerdown', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); document.removeEventListener('pointerout', out); };
    return p;
  }

  /* A canvas that fills its parent at the screen's density. */
  function canvas(el, onSize) {
    const ctx = el.getContext('2d'), s = { ctx, w: 0, h: 0, dpr: 1 };
    const fit = () => { const r = el.parentElement.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width || (s.w === r.width && s.h === r.height && s.dpr === d)) return; s.w = r.width; s.h = r.height; s.dpr = d; el.width = Math.round(s.w * d); el.height = Math.round(s.h * d); el.style.width = s.w + 'px'; el.style.height = s.h + 'px'; onSize(s); };
    const ro = new ResizeObserver(fit); ro.observe(el.parentElement); fit();
    s.off = () => ro.disconnect();
    return s;
  }
  const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  window.Foot = { FEET, frame, run, pointer, canvas, ease, clamp, reduced, EMAIL };
})();
