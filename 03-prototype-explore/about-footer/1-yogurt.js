/* 1. Yogurt. No clicks.
 * The rule: the cat sits behind the footer's hairline, and the head turns as a solid would. Each part
 * moves toward the cursor by its depth (ears back, nose front), so a flat drawing reads as a head.
 * Distance drives the pupils; the tail is a pendulum. Pet the head and the hairline purrs. */
(function () {
  const { FEET, frame, run, pointer, ease, clamp, reduced, EMAIL } = Foot;
  const FUR = '#e6e2d8', GREY = '#b4b8c6', DARK = '#7f88a5', INK = '#0f1a40';

  const eye = (id, cx) => `<g data-eye="${id}"><clipPath id="y-${id}"><circle cx="${cx}" cy="212" r="37"/></clipPath>
      <path data-shut d="M${cx - 38} 208 Q${cx} 250 ${cx + 38} 208" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><g data-open><circle cx="${cx}" cy="212" r="41" fill="${INK}"/><circle cx="${cx}" cy="212" r="37" fill="#c6cde0"/>
      <g clip-path="url(#y-${id})"><g data-pupil><circle cx="${cx}" cy="212" r="20" fill="${INK}"/></g>
        <circle data-lid cx="${cx}" cy="212" r="44" fill="${GREY}" stroke="${INK}" stroke-width="7"/></g>
      <circle data-glint cx="${cx - 12}" cy="198" r="7" fill="#f4f1ea"/></g></g>`;
  const whisk = (s) => [[-8, -30], [4, -4], [18, 24]].map(([y0, y1]) => `<path data-w="${s}" d="M${300 + s * 78} ${292 + y0 * 0.6} Q${300 + s * 165} ${276 + y0} ${300 + s * 236} ${300 + y1 * 1.4}"/>`).join('');

  const svg = `<svg class="y-cat" viewBox="0 0 600 660" role="img" aria-label="Yogurt, a grey and white cat, sitting behind the line and watching the cursor" data-cat>
    <g data-body>
      <path d="M62 548 C54 410 140 318 300 318 C460 318 546 410 538 548 Z" fill="${GREY}"/>
      <path d="M196 548 C186 430 226 350 300 350 C374 350 414 430 404 548 Z" fill="${FUR}"/>
      <g fill="none" stroke="${DARK}" stroke-width="13" stroke-linecap="round" opacity=".7"><path d="M104 470 q26 -18 48 -14"/><path d="M118 420 q24 -14 42 -8"/><path d="M496 470 q-26 -18 -48 -14"/><path d="M482 420 q-24 -14 -42 -8"/></g>
    </g>
    <g data-head>
      <g data-ears><g data-ear="l"><path d="M98 206 C76 150 66 98 74 56 C122 70 178 98 214 134 Z" fill="${GREY}"/><path d="M112 170 C98 136 92 108 96 86 C126 98 156 116 178 136 Z" fill="${DARK}"/></g>
        <g data-ear="r"><path d="M502 206 C524 150 534 98 526 56 C478 70 422 98 386 134 Z" fill="${GREY}"/><path d="M488 170 C502 136 508 108 504 86 C474 98 444 116 422 136 Z" fill="${DARK}"/></g></g>
      <path data-skull d="M300 90 C436 90 520 164 524 252 C528 342 424 380 300 380 C176 380 72 342 76 252 C80 164 164 90 300 90 Z" fill="${GREY}"/>
      <g data-marks fill="none" stroke="${DARK}" stroke-width="14" stroke-linecap="round"><path d="M300 96 V150"/><path d="M262 102 Q256 126 264 148"/><path d="M338 102 Q344 126 336 148"/><path d="M96 262 q22 -8 40 2" opacity=".75"/><path d="M504 262 q-22 -8 -40 2" opacity=".75"/></g>
      <g data-face>
        <path d="M300 236 C330 236 344 258 384 262 C430 266 476 262 478 290 C480 342 392 374 300 374 C208 374 120 342 122 290 C124 262 170 266 216 262 C256 258 270 236 300 236 Z" fill="${FUR}"/>
        ${eye('l', 212)}${eye('r', 388)}
      </g>
      <g data-muzzle>
        <g fill="none" stroke="#f4f1ea" stroke-width="2.5" stroke-linecap="round">${whisk(-1)}${whisk(1)}</g>
        <path d="M281 258 Q300 250 319 258 Q315 276 300 282 Q285 276 281 258 Z" fill="${INK}"/>
        <path data-mouth d="M300 282 V298 M300 298 Q290 314 268 320 M300 298 Q310 314 332 320" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
      </g>
    </g>
    <path data-tail fill="none" stroke="${GREY}" stroke-width="46" stroke-linecap="round"/>
    <path data-tip fill="none" stroke="${DARK}" stroke-width="46" stroke-linecap="round"/>
    <g data-paw="l"><rect x="168" y="512" width="104" height="66" rx="33" fill="${FUR}"/><path d="M203 556 v16 M237 556 v16" stroke="${DARK}" stroke-width="6" stroke-linecap="round"/></g>
    <g data-paw="r"><rect x="328" y="512" width="104" height="66" rx="33" fill="${FUR}"/><path d="M363 556 v16 M397 556 v16" stroke="${DARK}" stroke-width="6" stroke-linecap="round"/></g>
  </svg>`;

  /* STAND-IN words */
  const SAYS = { asleep: ['Yogurt is', 'asleep.'], watching: ['Yogurt', 'sees you.'], near: ['That is', 'close enough.'], petting: ['Correct.', 'Carry on.'], link: ['Yes.', 'That one.'] };

  function mount(root) {
    const f = frame(root, { id: 'yogurt', ground: 'cloth', label: 'Yogurt, head of reception', colophon: 'Field notebook · About',
      play: `<div class="y-cells mono"><span>Gaze<b data-gaze>0°</b></span><span>Pupils<b data-pup>40%</b></span><span>Purr<b data-purr>0 Hz</b></span></div>
        <div class="y-words"><p class="y-mood" aria-live="off"><span></span> <em></em></p><a class="say y-say" href="mailto:${EMAIL}" aria-label="Say hello: write to ${EMAIL}">Say <br>hello</a></div>
        <div class="y-seat">${svg}</div><svg class="y-line" aria-hidden="true"><path/></svg>` });
    const P = pointer(), q = (s) => f.$(`[data-${s}]`), cat = q('cat'), seat = f.$('.y-seat'), say = f.$('.y-say'), mood = f.$('.y-mood');
    const el = { head: q('head'), ears: q('ears'), skull: q('skull'), marks: q('marks'), face: q('face'), muzzle: q('muzzle'), body: q('body'), tail: q('tail'), tip: q('tip') };
    const eyes = f.$$('[data-eye]').map((g) => ({ g, pupil: g.querySelector('[data-pupil]'), disc: g.querySelector('[data-pupil] circle'), lid: g.querySelector('[data-lid]'), glint: g.querySelector('[data-glint]'), wide: g.querySelector('[data-open]'), shut: g.querySelector('[data-shut]'), cx: g.dataset.eye === 'l' ? 212 : 388 }));
    const ear = { l: f.$('[data-ear="l"]'), r: f.$('[data-ear="r"]') }, paw = { l: f.$('[data-paw="l"]'), r: f.$('[data-paw="r"]') };
    const line = f.$('.y-line'), path = line.firstElementChild, out = { gaze: q('gaze'), pup: q('pup'), purr: q('purr') };
    const s = { x: 0, y: 0, open: 0, pup: 14, pet: 0, hot: 0, tilt: 0, blink: 0, nextBlink: 2, twitch: 0, nextTwitch: 3, side: 1, tail: 0, tv: 0, say: '', awake: 0, boop: 0, read: 0 };
    let link = false, lastX = 0;
    say.addEventListener('pointerenter', () => (link = true)); say.addEventListener('pointerleave', () => (link = false));
    say.addEventListener('focus', () => (link = true)); say.addEventListener('blur', () => (link = false));
    /* one click on the cat: a slow blink, and a press of the head into your hand */
    cat.addEventListener('click', () => { s.boop = 1; s.pet = 1; });

    function speak(k) { if (s.say === k) return; s.say = k; mood.firstElementChild.textContent = SAYS[k][0]; mood.lastElementChild.textContent = SAYS[k][1]; mood.getAnimations({ subtree: true }).forEach((a) => a.cancel()); if (!reduced.matches) [...mood.children].forEach((c, i) => c.animate([{ transform: 'translateY(.5em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: i * 50, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' })); }

    function step(dt, t) {
      const r = cat.getBoundingClientRect(), k = r.width / 600, hx = r.left + 300 * k, hy = r.top + 230 * k;
      const touch = !P.seen, dx = P.x - hx, dy = P.y - hy, dist = Math.hypot(dx, dy) / k;
      const focusLink = link && document.activeElement === say && touch;
      const asleep = !link && s.boop <= 0 && s.pet < 0.05 && (touch ? s.awake <= 0 : P.idle > 7);
      if (s.awake > 0) s.awake -= dt;
      /* where the eyes go: the cursor, the link by keyboard, or a slow look about */
      let gx = 0, gy = 0;
      if (focusLink) { const b = say.getBoundingClientRect(); gx = clamp((b.left + b.width / 2 - hx) / 500, -1, 1); gy = clamp((b.top + b.height / 2 - hy) / 400, -1, 1); }
      else if (!touch) { const m = Math.hypot(dx, dy) || 1, reach = 1 - Math.exp(-dist / 260); gx = (dx / m) * reach; gy = (dy / m) * reach; }
      else if (!reduced.matches) { gx = Math.sin(t * 0.7) * 0.7; gy = Math.sin(t * 0.43 + 1) * 0.35; }
      if (asleep) { gx *= 0.15; gy = 0.75; }
      const overHead = !touch && dist < 190;
      if (overHead) s.pet = clamp(s.pet + Math.abs(P.x - lastX) / k / 1500, 0, 1); lastX = P.x;
      s.pet = Math.max(0, s.pet - dt * (overHead ? 0.16 : 0.5)); s.boop = Math.max(0, s.boop - dt * 0.7);
      const petting = s.pet > 0.22;
      s.hot = ease(s.hot, link ? 1 : 0, 9, dt);
      const turn = asleep ? 2 : 8;
      s.x = ease(s.x, gx, turn, dt); s.y = ease(s.y, gy, turn, dt); s.tilt = ease(s.tilt, petting ? clamp(dx / k / 190, -1, 1) * 9 : 0, 5, dt);
      /* blinks and ear twitches come at their own times */
      if ((s.nextBlink -= dt) < 0) { s.blink = 1; s.nextBlink = 2.2 + Math.random() * 4; } s.blink = Math.max(0, s.blink - dt * 6);
      if ((s.nextTwitch -= dt) < 0) { s.twitch = 1; s.side = -s.side; s.nextTwitch = 2 + Math.random() * 5; } s.twitch = Math.max(0, s.twitch - dt * 2.6);
      const want = asleep ? 0 : petting ? 0.06 : 1; s.open = ease(s.open, want, asleep ? 1.6 : 9, dt);
      const open = s.open * (1 - Math.sin(s.blink * Math.PI));
      const near = 1 - clamp((dist - 150) / 650, 0, 1);
      s.pup = ease(s.pup, 14 + (touch ? 6 : near * 13) + s.hot * 14, 6, dt); const pr = Math.min(32, s.pup);
      const breathe = reduced.matches ? 0 : Math.sin(t * (asleep ? 1.5 : 2.3)) * (asleep ? 5 : 2.4), purr = petting && !reduced.matches ? Math.sin(t * 157) * 1.2 * s.pet : 0;
      const wig = s.hot > 0.3 && !reduced.matches ? Math.sin(t * 26) * 5 * s.hot * (0.5 + 0.5 * Math.sin(t * 2.6)) : 0; // the wiggle before a pounce
      const X = s.x * 30, Y = s.y * 22 + s.boop * -16, set = (e, v) => e.setAttribute('transform', v);
      set(el.body, `translate(${wig} ${-breathe * 0.6}) `);
      set(el.head, `translate(${X * 0.35 + purr} ${Y * 0.3 - breathe + (1 - s.open) * (petting ? 4 : 26)}) rotate(${s.x * 3 + s.tilt} 300 330)`);
      set(el.ears, `translate(${-X * 0.35} ${-Y * 0.45})`);
      set(ear.l, `rotate(${-s.hot * 5 - (s.side < 0 ? Math.sin(s.twitch * 12) * 9 * s.twitch : 0)} 180 150)`); set(ear.r, `rotate(${s.hot * 5 + (s.side > 0 ? Math.sin(s.twitch * 12) * 9 * s.twitch : 0)} 420 150)`);
      set(el.marks, `translate(${X * 0.7} ${Y * 0.55})`); set(el.face, `translate(${X * 0.85} ${Y * 0.85})`); set(el.muzzle, `translate(${X * 1.3} ${Y * 1.2})`);
      for (const e of eyes) {
        const near = 1 - Math.max(0, e.cx < 300 ? -s.x : s.x) * 0.12; // the far eye narrows as the head turns
        set(e.g, `translate(${e.cx * (1 - near)} 0) scale(${near} 1)`);
        set(e.pupil, `translate(${s.x * 15} ${s.y * 13})`); e.disc.setAttribute('r', pr);
        const w = clamp(open * 7 - 0.5, 0, 1); e.wide.setAttribute('opacity', w); e.shut.setAttribute('opacity', 1 - w); // shut, an eye is one curve
        set(e.lid, `translate(0 ${-92 * open})`); e.glint.setAttribute('opacity', clamp((open - 0.35) * 3, 0, 1)); set(e.glint, `translate(${s.x * 7} ${s.y * 6})`);
      }
      /* the tail: a pendulum over the line, stirred by whatever has his attention */
      const drive = (asleep ? 0.1 : 0.45 + s.hot * 1.1) * Math.sin(t * (asleep ? 0.9 : 2.1 + s.hot * 3)); s.tv += (-(s.tail - drive) * 22 - s.tv * 4) * dt; s.tail += s.tv * dt;
      const a = reduced.matches ? 0.2 : s.tail, x1 = 520 + a * 22, y1 = 596, x2 = 506 + a * 96, y2 = 640;
      el.tail.setAttribute('d', `M484 506 Q508 520 512 556 Q${x1} ${y1} ${x2} ${y2}`); el.tip.setAttribute('d', `M${x2 - (x2 - x1) * 0.2} ${y2 - 9} L${x2} ${y2}`);
      const knead = petting && !reduced.matches; set(paw.l, `translate(0 ${knead ? Math.max(0, Math.sin(t * 5)) * -10 : 0})`); set(paw.r, `translate(0 ${knead ? Math.max(0, -Math.sin(t * 5)) * -10 : 0})`); // kneading
      /* the hairline he sits behind carries the purr */
      const W = line.clientWidth, amp = petting && !reduced.matches ? 9 * s.pet : 0, cx = hx - line.getBoundingClientRect().left;
      if (amp > 0.2) { let d = ''; for (let x = 0; x <= W; x += 5) { const g = Math.exp(-(((x - cx) / (W * 0.3)) ** 2)) * Math.sin((x / W) * Math.PI); d += `${x ? 'L' : 'M'}${x} ${(20 + Math.sin(x * 0.09 - t * 34) * amp * g).toFixed(1)}`; } path.setAttribute('d', d); s.flat = false; } else if (!s.flat || s.W !== W) { path.setAttribute('d', `M0 20H${W}`); s.flat = true; s.W = W; }
      speak(link ? 'link' : petting ? 'petting' : asleep ? 'asleep' : !touch && dist < 330 ? 'near' : 'watching');
      if ((s.read -= dt) < 0) { s.read = 0.12; out.gaze.textContent = Math.round(s.x * 40) + '°'; out.pup.textContent = Math.round((pr / 32) * 100) + '%'; out.purr.textContent = petting ? '25 Hz' : '0 Hz'; f.read(petting ? 'Do not stop' : 'Pet the cat'); }
    }
    const stop = run(f.foot, { step, arrive() { s.awake = 1e9; s.nextBlink = 0.5; P.at = Math.max(P.at, performance.now()); }, leave() { s.awake = 0; } });
    return () => { stop(); P.off(); };
  }
  FEET.push({ name: 'Yogurt', mount });
})();
