/* 3 · Small city, after the mountain-city spread.
 * Rule: the land is a contour model. Each dashed line is one layer, cut to its
 * contour and laid on the one below, so what is behind is hidden because it is
 * behind. The left page is seen from the side and the right page from above;
 * point at a hill and its layers rise. Each building is drawn from what its
 * work is made of: five floors, three houses, three rings, sixteen windows, four of a kind. */
(() => {
  const { WORKS, HOME, link, notes, clamp, lerp, ease, hash, noise1, canvas, scope, intent } = SK;
  const DW = 1440, DH = 900, TAU = Math.PI * 2, INK = '#1b2a62', SKY = '#f8f6ef', A = '#6d88cf', B = '#8fa56f';
  /* x, y: the middle of the foot. R: its reach. sq: how flat we see it. n layers, each `up` high. */
  const LAND = [
    { w: 0, x: 262, y: 362, R: 176, sq: .34, n: 11, up: 9.6, s: 3 },
    { w: 1, x: 468, y: 676, R: 184, sq: .34, n: 9, up: 8.6, s: 8 },
    { w: 2, x: 902, y: 236, R: 132, sq: .62, lake: true, s: 5 },
    { w: 3, x: 1212, y: 316, R: 150, sq: .6, n: 9, up: 1.6, s: 21 },
    { w: 4, x: 946, y: 606, R: 178, sq: .56, n: 9, up: 1.6, s: 13 },
    { w: 5, x: 1272, y: 682, R: 124, sq: .6, n: 7, up: 1.6, s: 31 },
    { x: 66, y: 254, R: 92, sq: .32, n: 6, up: 8, s: 41 }, { x: 596, y: 330, R: 86, sq: .34, n: 6, up: 8, s: 44, tree: 2 }, { x: 96, y: 640, R: 112, sq: .33, n: 7, up: 8, s: 47, tree: 3 },
    { x: 206, y: 846, R: 96, sq: .32, n: 5, up: 8, s: 52, cat: true }, { x: 640, y: 876, R: 84, sq: .34, n: 5, up: 8, s: 55 }, { x: 1420, y: 150, R: 84, sq: .6, n: 6, up: 1.4, s: 58 }, { x: 1040, y: 850, R: 88, sq: .52, n: 6, up: 1.4, s: 61, tree: 2 }, { x: 1440, y: 500, R: 80, sq: .62, n: 6, up: 1.4, s: 66 },
  ];
  const ROADS = [
    [[-30, 520], [120, 512], [270, 506], [400, 512], [500, 480], [600, 422], [720, 424], [820, 440], [930, 420], [1016, 440], [1076, 520], [1100, 640], [1150, 756], [1178, 840], [1190, 940]],
    [[560, 440], [640, 396], [700, 300], [690, 180], [640, 90], [650, -30]],
    [[300, 514], [280, 590], [200, 700], [300, 780], [420, 850], [430, 940]],
  ];
  const curve = (P) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 24; k++) { const t = k / 24, q = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.push([q(0), q(1)]); } } o.push(P[P.length - 1]); const S = [0]; for (let i = 1; i < o.length; i++) S.push(S[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1])); return { p: o, S, len: S[S.length - 1], at(s) { let i = 1; while (i < o.length - 1 && S[i] < s) i++; const t = clamp((s - S[i - 1]) / (S[i] - S[i - 1] || 1)), a = o[i - 1], b = o[i]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.atan2(b[1] - a[1], b[0] - a[0])]; } }; };

  const CARS = [{ r: 0, s: 260, v: 17, hue: '#c0563f' }, { r: 0, s: 1180, v: -14, hue: WORKS[1].hue }, { r: 1, s: 160, v: 12, hue: '#5b36f2' }, { r: 2, s: 250, v: -11, hue: WORKS[0].hue }], WALK = [{ r: 0, s: 560, v: 5 }, { r: 0, s: 574, v: 5 }, { r: 0, s: 900, v: -4.4 }, { r: 2, s: 130, v: 4 }, { r: 0, s: 1420, v: -5 }];
  /* The land and all that moves on it, on one canvas. `set(i, on)` raises a work's hill. */
  const city = SK.city = (s, { W, H, k, ox, oy, land: LAND, roads: ROADS, cars, walk, across: DW, sky: SKY, grow = 1, settled }) => {
    const still = SK.still(), { c, g, d } = canvas(W, H);

    /* ---- the hand: lines that bow a little and run past their corners ---- */
    let seed = 1; const j = (a) => (hash(seed++) - .5) * a;
    const line = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L * .9, uy = (y1 - y0) / L * .9; g.beginPath(); g.moveTo(x0 - ux + j(.5), y0 - uy + j(.5)); g.quadraticCurveTo((x0 + x1) / 2 + j(1.1), (y0 + y1) / 2 + j(1.1), x1 + ux + j(.5), y1 + uy + j(.5)); g.stroke(); };
    const face = (P, fill = SKY) => { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } P.forEach((p, i) => { const q = P[(i + 1) % P.length]; line(p[0], p[1], q[0], q[1]); }); };
    /* a roof is ruled in its own colour, along its slope */
    const roof = (P, hue, gap = 2.6) => { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = SKY; g.fill(); g.save(); g.strokeStyle = hue; g.lineWidth = 1.25; const [a, b, c2, e] = P, n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap)); for (let i = 0; i <= n; i++) { const t = i / n; line(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(e[0], c2[0], t), lerp(e[1], c2[1], t)); } g.restore(); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; line(p[0], p[1], q[0], q[1]); }); };
    const pane = (x, y, w, h, lit, hue) => { if (lit > 0) { g.globalAlpha = lit; g.fillStyle = hue; g.fillRect(x, y, w, h); g.globalAlpha = 1; } g.strokeRect(x + j(.4), y + j(.4), w, h); };
    const house = (x, y, w, h, r, dx, hue, lit, win = 2) => { const dy = dx * .36; face([[x + w, y], [x + w + dx, y - dy], [x + w + dx, y - h - dy], [x + w, y - h]]); roof([[x + w, y - h], [x + w / 2, y - h - r], [x + w / 2 + dx, y - h - r - dy], [x + w + dx, y - h - dy]], hue); face([[x, y], [x + w, y], [x + w, y - h], [x + w / 2, y - h - r], [x, y - h]]); pane(x + w * .14, y - h * .58, w * .26, h * .58, 0, hue); for (let i = 0; i < win; i++) pane(x + w * (.54 + (i % 2) * .2), y - h * (.62 + (i >> 1) * .3), w * .15, h * .2, lit, hue); pane(x + w + dx * .34, y - h * .62 - dy * .5, dx * .26, h * .24, lit, hue); };
    const person = (x, y, t = 0, walk = 0, h = 11) => { const a = Math.sin(t * .011) * walk * 2.1; g.beginPath(); g.arc(x, y - h + 1.5, 1.5, 0, TAU); g.fillStyle = INK; g.fill(); line(x, y - h + 3, x, y - h * .42); line(x, y - h * .42, x - 1.3 - a * .6, y); line(x, y - h * .42, x + 1.3 + a * .6, y); line(x - 2, y - h * .5 + a * .3, x, y - h + 4); line(x + 2, y - h * .5 - a * .3, x, y - h + 4); };
    const tree = (x, y, h) => { line(x, y, x, y - h * .5); g.beginPath(); for (let i = 0; i <= 34; i++) { const a = i / 34 * TAU * 2.2, r = h * .3 * (.55 + .45 * noise1(i * .9 + x)); g.lineTo(x + Math.cos(a) * r, y - h * .68 + Math.sin(a) * r * 1.1); } g.strokeStyle = B; g.stroke(); g.strokeStyle = INK; };
    const car = (x, y, dir, hue) => { const q = dir < 0 ? -1 : 1; g.save(); g.translate(x, y); g.scale(q, 1); face([[-10, -2], [-10, -6], [-6, -6.5], [-4, -10], [4, -10], [7, -6.2], [10.5, -5.6], [10.5, -2]]); g.strokeStyle = hue; for (let i = 0; i < 5; i++) line(-8.6 + i * 4, -5.2, -8.6 + i * 4, -2.8); g.strokeStyle = INK; g.fillStyle = SKY; [-6, 6].forEach((a) => { g.beginPath(); g.arc(a, -1.6, 2.1, 0, TAU); g.fill(); g.stroke(); }); g.restore(); };

    /* ---- the buildings; u: how much it is pointed at, 0 to 1 ---- */
    const BUILD = [
      (u, t) => { const hue = WORKS[0].hue, fh = 20; g.translate(-24, 0); for (let f = 0; f < 5; f++) { const y = -f * fh, lit = clamp(u * 5.6 - f); face([[42, y], [56, y - 5], [56, y - fh - 1], [42, y - fh + 4]]); face([[0, y], [42, y], [42, y - fh + 4], [0, y - fh + 4]]); for (let i = 0; i < 4; i++) pane(4.5 + i * 9.4, y - 12.5, 5.6, 7.5, lit, hue); face([[-6, y - fh + 4], [48, y - fh + 4], [63, y - fh - 1.4], [9, y - fh - 1.4]]); face([[-6, y - fh + 4], [48, y - fh + 4], [48, y - fh + 1.6 + 4], [-6, y - fh + 5.6]], INK); } const y = -5 * fh - 1; face([[42, y + 3], [56, y - 2], [56, y - 8], [42, y - 3]]); roof([[-2, y + 3], [12, y - 24], [58, y - 24], [42, y + 3]], hue); person(20 + Math.sin(t * .0004) * 16, -2 * fh - .5, t, .7, 9); },
      (u, t) => { const hue = WORKS[1].hue; g.translate(-76, 0); house(0, 2, 34, 25, 15, 20, hue, u); house(52, 4, 38, 33, 17, 24, hue, clamp(u * 1.4 - .2), 4); house(112, 2, 44, 44, 20, 26, hue, clamp(u * 1.7 - .5), 4);
        g.save(); for (let i = 0; i < 3; i++) { const q = ((t * .00016 + i / 3) % 1), a = Math.min(1, q * 5, (1 - q) * 3), x = 150 + q * 26 + Math.sin(q * 5 + i) * 3, y = -76 - q * 46, r = 5 + q * 6; g.globalAlpha = a * (.5 + .5 * u); g.fillStyle = SKY; g.beginPath(); g.roundRect(x - r, y - r * .7, r * 2, r * 1.4, r * .6); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - r * .3, y + r * .7); g.lineTo(x - r * .7, y + r * 1.2); g.lineTo(x + r * .1, y + r * .7); g.stroke(); for (let m = 0; m < 3; m++) { g.beginPath(); g.arc(x + (m - 1) * r * .5, y, .9, 0, TAU); g.fillStyle = hue; g.fill(); } } g.restore(); line(146, -58, 146, -70); line(151, -60, 151, -70); line(146, -70, 151, -70); person(46, 6, t, 0); person(104, 8, t, 0, 10); },
      (u, t) => { const hue = WORKS[2].hue; g.save(); g.translate(-96, -42); for (let i = 0; i < 4; i++) line(16 + i * 12, 4, 16 + i * 12, 12); line(6, 3, 62, 5); line(6, 6, 62, 8); house(0, 2, 28, 22, 13, 18, hue, u); g.restore(); const b = Math.sin(t * .0011) * 1.6; g.save(); g.translate(26 + Math.sin(t * .0002) * 10, 18 + b); g.rotate(Math.sin(t * .0011 + 1) * .03); person(0, -2, 0, 0, 12); face([[-17, -4], [17, -4], [11, 3], [-12, 3]]); line(3, -8, 19, 5); g.restore(); },
      (u, t) => { const hue = WORKS[3].hue; g.save(); g.translate(58, 2); line(0, 0, 0, -104); line(5, 0, 5, -104); for (let i = 0; i < 10; i++) line(i % 2 ? 0 : 5, -i * 10, i % 2 ? 5 : 0, -i * 10 - 10); line(-52, -104, 26, -104); line(-52, -100, 26, -100); line(2, -116, -50, -104); line(2, -116, 24, -104); const a = -38 + Math.sin(t * .00035) * 10; line(a, -100, a, -80 + u * 4); g.strokeStyle = hue; face([[a - 6, -80 + u * 4], [a + 6, -80 + u * 4], [a + 4, -76 + u * 4], [a - 4, -76 + u * 4]]); g.restore();
        g.translate(-42, 2); face([[-6, 0], [70, 0], [84, -5], [84, -9], [8, -9], [-6, -4]]); const q = -4; face([[62, q], [76, q - 5], [76, q - 45], [62, q - 40]]); face([[0, q], [62, q], [62, q - 40], [0, q - 40]]); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) pane(5 + i * 14, q - 36 + r * 9, 9, 5.6, clamp(u * 17 - (r * 4 + i)), hue); for (let m = 0; m < 3; m++) face([[4 - m * 5, q - 40 - m * 4], [58 + m * 5, q - 40 - m * 4], [60 + m * 5, q - 44 - m * 4], [2 - m * 5, q - 44 - m * 4]]); roof([[-18, q - 52], [2, q - 72], [74, q - 72], [92, q - 54]], hue); },
      (u) => { const H4 = ['#0f7a7a', '#5b36f2', '#2b5f98', '#1672f0']; [[-92, -8], [-36, 10], [22, -8], [74, 10]].forEach(([x, y], i) => house(x, y - 4, 30, 27, 15, 20, H4[i], clamp(u * 2.4 - i * .4), 4)); person(-44, 18, 0, 0); person(66, 20, 0, 0); person(14, 4, 0, 0, 10); },
      (u, t) => { const hue = WORKS[5].hue, a = Math.sin(t * .0021) * (.3 + .35 * u), b = Math.sin(t * .0021 + 2.2) * (.24 + .3 * u); line(-58, 6, -50, -34); line(-42, 6, -50, -34); line(-8, 2, -2, -38); line(6, 2, -2, -38); line(-52, -34, 0, -38); [[-38, a], [-14, b]].forEach(([x, q]) => { const sx = x + Math.sin(q) * 28, sy = -36 + Math.cos(q) * 28; line(x - 3, -35.6, sx - 3, sy); line(x + 3, -35.8, sx + 3, sy); line(sx - 4, sy, sx + 4, sy); g.beginPath(); g.arc(sx + Math.sin(q) * 3, sy - 11, 1.7, 0, TAU); g.fillStyle = INK; g.fill(); line(sx + Math.sin(q) * 2, sy - 9, sx, sy - 1); line(sx, sy - 1, sx + 5 + q * 6, sy + 4); });
        g.save(); g.translate(22, 4); line(0, 0, 0, -34); line(7, -2, 7, -36); for (let i = 0; i < 6; i++) line(0, -5 - i * 5.4, 7, -7 - i * 5.4); roof([[0, -34], [7, -36], [46, 2], [38, 4]], hue, 1.8); const z = (t * .00022) % 1; if (z < .5) person(5 + z * 72, -34 + z * 72, 0, 0, 9); g.restore(); const p = Math.sin(t * .0016) * .2; g.save(); g.translate(0, 24); face([[-4, 4], [4, 4], [0, -3]]); g.rotate(p); line(-26, -3, 26, -3); person(-22, -4, 0, 0, 10); person(22, -4, 0, 0, 10); g.restore(); },
    ];
    const cat = (t) => { const b = Math.sin(t * .0016) * .5; g.fillStyle = SKY; g.beginPath(); g.moveTo(-13, 0); g.bezierCurveTo(-15, -11 - b, 8, -13 - b, 12, -4); g.bezierCurveTo(14, 0, 4, 1, -13, 0); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-14, -1); g.bezierCurveTo(-21, -4, -19, -11, -14, -10.5); g.lineTo(-13, -13.5); g.lineTo(-10.5, -10.6); g.bezierCurveTo(-6, -8, -7, -1, -13, 0); g.fill(); g.stroke(); line(-16.5, -5, -14, -5); g.beginPath(); g.moveTo(11, -3); g.bezierCurveTo(19, -3, 14, 4, 2, 2.4); g.stroke(); for (let i = 0; i < 4; i++) line(-3 + i * 3.4, -10 - b, -2 + i * 3.4, -6); };

    /* ---- the land ---- */
    const STEPS = 72, hills = LAND.map((l, i) => { const p2 = hash(l.s) * TAU, p3 = hash(l.s + 1) * TAU, a2 = .1 + .12 * hash(l.s + 2), a3 = .05 + .08 * hash(l.s + 3); const at = (q, th) => l.R * q * (1 + a2 * Math.cos(2 * th + p2) * q + a3 * Math.cos(3 * th + p3) * q);
      return { ...l, i, at, u: 0, v: 0, want: 0, born: settled ? 1 : 0, when: 160 + (l.x / DW) * 900 + (l.w === undefined ? 200 : 0) }; }).sort((a, b) => a.y - b.y);
    const ring = (h, q, sq, lift) => { g.beginPath(); for (let m = 0; m <= STEPS; m++) { const th = m / STEPS * TAU, r = h.at(q, th); g.lineTo(h.x + Math.cos(th) * r, h.y + Math.sin(th) * r * sq - lift); } g.closePath(); };
    const drawHill = (h, t) => {
      const b = ease.out(clamp(h.born)), u = h.u, up = clamp(h.born * 1.6 - .6);
      if (h.lake) { /* a hill turned over: the shore, then one ring for each breath */
        g.setLineDash([]); g.fillStyle = '#eef1f6'; ring(h, b, h.sq, 0); g.fill(); g.strokeStyle = INK; g.stroke(); g.setLineDash([7, 4]); g.strokeStyle = A;
        for (let m = 0; m < 3; m++) { const br = Math.sin(t * .00157 - m * .9) * (.012 + .05 * u); ring(h, b * (.82 - m * .2 + br), h.sq, -m * 3); g.stroke(); }
        g.strokeStyle = INK; g.setLineDash([]); if (up > 0) { g.save(); g.translate(h.x, h.y); g.globalAlpha = clamp(up * 2); BUILD[h.w](clamp(u), t); g.restore(); } return;
      }
      const flat = h.up < 4, rise = (h.up + (flat ? 7.6 : 3.6) * u) * b, sq = flat ? lerp(h.sq, .4, u) : h.sq; let top = 0;
      for (let m = 0; m < h.n; m++) { const z = m / h.n; if (z > h.born * 1.3) break; const q = flat ? 1 - z * .72 : Math.sqrt(1 - z * z * .84); top = m * rise; ring(h, q, sq, top); g.fillStyle = SKY; g.fill(); g.setLineDash(m ? [5.5, 3.4] : [8, 3]); g.strokeStyle = m % 3 === 1 ? A : B; g.stroke(); }
      g.setLineDash([]); g.strokeStyle = INK;
      if (up <= 0) return; g.save(); g.translate(h.x, h.y - top + (flat ? 4 : 5)); const e = ease.settle(up); g.scale(grow, grow * Math.max(.01, e)); g.globalAlpha = clamp(up * 3);
      if (h.w !== undefined) BUILD[h.w](clamp(u), t); else if (h.cat) cat(t); else for (let m = 0; m < (h.tree || 1); m++) tree((m - ((h.tree || 1) - 1) / 2) * 24, (m % 2) * 5, 24 + hash(h.s + m) * 12);
      g.restore();
    };
    const roads = ROADS.map(curve);
    let clock = 0, started = 0, roadT = settled ? 1 : 0;
    const draw = (t) => {
      seed = 1; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.translate(ox, oy); g.scale(k, k); g.lineWidth = 1.08; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK;
      roads.forEach((r) => { const n = Math.max(2, Math.floor(r.p.length * roadT)); g.beginPath(); for (let m = 0; m < n; m++) g.lineTo(r.p[m][0], r.p[m][1]); g.lineWidth = 15; g.strokeStyle = '#5a6796'; g.stroke(); }); roads.forEach((r) => { const n = Math.max(2, Math.floor(r.p.length * roadT)); g.beginPath(); for (let m = 0; m < n; m++) g.lineTo(r.p[m][0], r.p[m][1]); g.lineWidth = 12.8; g.strokeStyle = SKY; g.stroke(); }); g.lineWidth = 1.08; g.strokeStyle = INK;
      const move = roadT < 1 ? [] : [...cars.map((o) => ({ ...o, car: 1 })), ...walk].map((o) => { const r = roads[o.r], q = (((o.s + o.v * t * .001) % r.len) + r.len) % r.len, [x, y, a] = r.at(q); return { x, y: y + (o.car ? (o.v > 0 ? 3 : -1) : 9), dir: Math.cos(a) * o.v, o }; });
      const all = [...hills.map((h) => ({ y: h.y + (h.lake ? -200 : h.R * h.sq * .55), h })), ...move].sort((a, b) => a.y - b.y);
      all.forEach((o) => { if (o.h) { seed = o.h.s * 1000; drawHill(o.h, t); } else { seed = 77; o.o.car ? car(o.x, o.y, o.dir, o.o.hue) : person(o.x, o.y, t, 1, 11); } });
      g.globalAlpha = 1;
    };
    s.loop((now, dt) => {
      if (!started) started = now; const a = now - started; clock += still ? 0 : dt; let busy = false;
      if (!settled) { roadT = clamp(a / 1100); hills.forEach((h) => { if (h.born < 1) h.born = clamp((a - h.when) / 900); }); }
      hills.forEach((h) => { if (still) { h.u = h.want; return; } const f = (h.want - h.u) * 150 - h.v * 17; h.v += f * dt * .001; h.u += h.v * dt * .001; if (Math.abs(h.want - h.u) > .001) busy = true; });
      draw(clock + 4000); return true;
    });

    return { c, hills, set: (i, on) => { hills.find((q) => q.w === i).want = on ? 1 : 0; } };
  };

  SK.VARIANTS.push({ name: 'Small city', mount(stage, { settled }) {
    const s = scope(), W = innerWidth, H = Math.max(560, innerHeight), k = Math.min(W / DW, H / DH), ox = (W - DW * k) / 2, oy = (H - DH * k) / 2, X = (x) => ox + x * k, Y = (y) => oy + y * k;
    const spots = LAND.filter((l) => l.w !== undefined);
    stage.innerHTML = `<main class="sc"><div class="sc-fold" style="left:${X(DW / 2)}px"></div>${HOME}<h1 style="right:${Math.max(48, ox + 48)}px;top:${Y(848)}px">Works</h1>${WORKS.map((w, i) => `<a class="sc-hill" ${link(w)} aria-label="${w.title}. ${w.caption}"><span class="sc-tag"><b>${w.title}</b><span>${w.slug === 'playground' ? w.made : w.caption}</span></span></a>`).join('')}${WORKS.map((w) => `<div class="sc-card" aria-hidden="true"><img src="${w.img}" alt="">${notes(w)}</div>`).join('')}</main>`;
    const root = stage.firstElementChild, land = city(s, { W, H, k, ox, oy, land: LAND, roads: ROADS, cars: CARS, walk: WALK, across: DW, sky: SKY, settled }); root.prepend(land.c);

    const links = [...root.querySelectorAll('.sc-hill')], cards = [...root.querySelectorAll('.sc-card')];
    const place = spots.map((l) => { const i = l.w, flat = l.lake || l.up < 4, peak = l.lake ? l.R * l.sq : flat ? 120 : l.n * l.up + [130, 96][i], foot = l.R * l.sq, el = links[i], x0 = l.x - l.R, y0 = l.y - Math.max(peak, foot), h = l.y + foot - y0 + 52;
      Object.assign(el.style, { left: X(x0) + 'px', top: Y(y0) + 'px', width: l.R * 2 * k + 'px', height: h * k + 'px' }); const tag = el.firstElementChild; tag.style.top = (h - 50) * k + 'px'; tag.style.zoom = 1;
      const card = cards[i], cw = 432, cs = Math.min(1, (H - 110) / card.offsetHeight), ch = card.offsetHeight * cs, right = l.x < DW / 2 ? X(l.x + l.R + 18) : X(l.x - l.R - 18) - cw * cs, left = clamp(right, 16, W - cw * cs - 16), top = clamp(Y(l.y - 60) - ch / 2, 78, H - ch - 20);
      card.style.zoom = cs; card.style.left = left / cs + 'px'; card.style.top = top / cs + 'px'; card.style.transformOrigin = `${(X(l.x) - left) / cs}px ${(Y(l.y - (flat ? 20 : l.n * l.up + 20)) - top) / cs}px`; return l; });
    const set = (i, on) => { land.set(i, on); cards[i].toggleAttribute('data-on', on); };
    const point = intent(s, (i, was) => { if (was >= 0) set(was, false); if (i >= 0) set(i, true); }, { enter: 70, leave: 110 });
    links.forEach((el, i) => { s.on(el, 'pointerenter', () => point.point(i)); s.on(el, 'pointerleave', () => point.leave()); s.on(el, 'focus', () => el.matches(':focus-visible') && point.focus(i)); s.on(el, 'blur', () => point.leave()); });
    return () => s.off();
  } });
})();
