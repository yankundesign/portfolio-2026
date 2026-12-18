/* 1 · Crayon, after Tadao Ando's sheets.
 * Rule: every pen stroke lies on an edge of the real cover, and every crayon
 * sheet has one crayon, its colour picked from that cover. Point at a sheet and
 * the crayon goes over it, from where you came in, until the screen itself is there. */
(() => {
  const { WORKS, HOME, link, clamp, smooth, lerp, rng, hash, noise1, tooth, intent, scope, stroke, canvas, rub } = SK;
  const ANGLE = -.42, ROW = 4.4;            // the hand's slope, and the crayon's width, in cover units (192 × 120)

  /* The sketches, in cover units, measured on the covers. l line, c curve,
   * s a scribble where the cover has words, h hatching, o ring, d dot, g a construction line (a finer pen, held lightly, so it stays behind what is drawn). Second value: the pen's width. */
  const box = (w, x0, y0, x1, y1) => [['l', w, x0, y0, x1, y0], ['l', w, x1, y0, x1, y1], ['l', w, x0, y0, x0, y1], ['l', w, x0, y1, x1, y1]];
  const SKETCH = [
    { rest: { c: [96, 50], r: [78, 48], p: .5 }, lines: [
      ['l', 3.6, 45.5, 36, 117.5, 6.5], ['l', 3.6, 117.5, 6.5, 151.5, 29.8], ['l', 4.2, 45.5, 36, 82, 60], ['l', 4.6, 82, 60, 151.5, 30],
      ['l', 1.5, 55, 33, 91, 56], ['l', 1.4, 61.5, 34, 110, 14.5], ['l', 1.4, 110, 14.5, 136, 31], ['l', 1.4, 136, 31, 86, 51], ['l', 1.4, 61.5, 34, 86, 51],
      ...Array.from({ length: 12 }, (_, i) => ['l', 2.5, 92.8 + i * 2.65, 49.4 - i * 1.13, 95.6 + i * 2.65, 51.6 - i * 1.13]),
      ...[17, 34, 51.5].flatMap((d, i) => [['l', 3.4 - i * .3, 45.5, 36 + d, 82, 60 + d], ['l', 3.4 - i * .3, 82, 60 + d, 151.5, 30 + d], ['l', 1.8, 45.5, 36 + d, 61, 29.6 + d], ['l', 1.6, 139, 21.5 + d, 151.5, 30 + d]]),
      ['l', 2.6, 45.5, 105, 69, 120], ['l', 2.6, 114, 115, 151.5, 98], ['l', 1.6, 45.5, 105, 58, 100],
      /* what is on the sheets: the side list of the top two (its lines run with the back edge, all one length), the cards on the second, the prompt on the third, the button on the fourth */
      ...[0, 17].flatMap((d, j) => Array.from({ length: j ? 5 : 7 }, (_, i) => { const t = .16 + i * (j ? .15 : .11), x = 47.7 + 36.5 * t, y = 35.1 + d + 24 * t; return ['l', 1.1, x, y, x + 4.6, y - 1.9]; })),
      ['l', 1.2, 88, 66.4, 141, 43.5], ['l', 1.8, 90, 85.5, 145, 61.8], ['l', 3.2, 76, 103.7, 93, 96.6],
      /* construction lines, as on a drawing: the edges of the top and the bottom sheet run on past the stack's left and right corners,
       * along the drawing's own two directions, to the edge of the picture. Each starts a little off its corner. */
      ...[[45.5, 36], [45.5, 105]].flatMap(([x, y]) => [['g', .8, x - 3.2, y - 2.1, x - 39, y - 25.6], ['g', .8, x - 3.4, y + 1.4, Math.max(4, x - (119 - y) / .41), Math.min(119, y + (x - 4) * .41)]]),
      ...[[151.5, 30], [151.5, 98]].flatMap(([x, y]) => [['g', .8, x + 3.2, y - 1.4, 190, y - 16.6], ['g', .8, x + 2.8, y + 1.9, Math.min(190, x + (119 - y) / .685), Math.min(119, y + 38.5 * .685)]]),
      ['d', 1.4, 117.5, 4], ['d', 1.6, 43.6, 37.6], ['d', 1.3, 154, 31]] },
    { rest: { c: [150, 66], r: [44, 52], p: .62 }, lines: [
      ['l', 3.4, 11, 19, 107, 19], ['l', 3.4, 11, 19, 11, 119], ['l', 1.4, 14, 29.7, 107, 29.7], ['s', 2.2, 36, 106, 38, 1.5],
      ['l', 1.3, 36, 46, 107, 46], ['l', 1.3, 36, 46, 36, 87], ['l', 1.3, 36, 87, 107, 87], ['s', 1.3, 40, 106, 57, .8], ['s', 1.3, 40, 104, 61, .8], ['s', 1.3, 44, 104, 71.6, .8], ['s', 1.3, 44, 106, 75.3, .8], ['s', 1.3, 44, 100, 79, .8],
      ['l', 1.5, 46, 102, 46, 119], ['h', 2, 48, 113.5, 57, 120, 4], ['h', 2, 59, 108.4, 68, 120, 4], ['h', 2, 81, 113.5, 90, 120, 4],
      ['l', 5, 108.6, 8, 108.6, 119], ['l', 4.4, 110, 6.6, 190, 6.6], ['s', 2, 116, 143, 10.7, 1.2], ['l', 1.8, 186.5, 9.2, 189.5, 12.2], ['l', 1.8, 189.5, 9.2, 186.5, 12.2],
      ['l', 1.3, 111.5, 21.3, 141, 21.3], ['l', 1.3, 159, 21.3, 189, 21.3], ['o', 1.8, 117.5, 30.8, 2.1], ['l', 1.7, 115.2, 34.8, 185, 34.8], ['l', 1.7, 115.2, 38.4, 185, 38.4], ['s', 1.4, 115.4, 180, 42.4, .8], ['s', 1.4, 115.4, 134, 46.3, .8],
      ['l', 5.6, 111.8, 54, 111.8, 119], ['o', 2.2, 117.5, 58.7, 2], ['s', 1.4, 115.4, 183, 65, .8], ['s', 1.4, 115.4, 181, 69, .8], ['s', 1.4, 115.4, 177, 73, .8],
      ['l', 2, 132.7, 82, 132.7, 119], ['l', 1.1, 132.7, 82.6, 173, 82.6], ['l', 1.1, 132.7, 93.8, 173, 93.8], ['h', 2.9, 136.2, 94.7, 141.2, 120, 4], ['h', 2.9, 147.7, 101, 152.7, 120, 4], ['h', 2.9, 159.4, 99, 164.4, 120, 4], ['h', 2.9, 171, 100.3, 176, 120, 4], ['d', 1.5, 192, 6.8]] },
    { rest: { c: [96, 62], r: [94, 54], p: .5, skip: [[42, 9, 85.5, 103], [101.5, 18.5, 145.5, 112.5]] }, lines: [
      ...[[40.6, 7.6], [100.2, 17]].flatMap(([x, y]) => [['c', 4.4, x + 5, y + 1.2, x + 12, y, x + 35, y, x + 42, y + 1.3, x + 46, y + 6, x + 46.6, y + 14], ['l', 4.2, x + 46.6, y + 12, x + 46.6, y + 85], ['c', 4.4, x + 46.6, y + 83, x + 46, y + 91, x + 42, y + 95.6, x + 34, y + 97, x + 12, y + 97, x + 4.4, y + 95.4, x + .5, y + 90, x, y + 83], ['l', 4.6, x, y + 86, x, y + 12], ['c', 3.6, x, y + 13, x + .7, y + 6, x + 5, y + 1.2]]),
      ['l', 7, 59, 13, 69, 13], ['l', 7, 118.6, 22.5, 128.6, 22.5],
      ...[[45.7, 0], [49, 0], [52.3, 1], [55.7, 0], [59, 1], [62.3, 0], [65.6, 0], [69, 1], [72.3, 0], [75.6, 0]].map(([x, d]) => ['l', 1.9, x, 31.4 + d * 2.3, x, 34.6 + d * 2.3]), ['l', 2.8, 79, 30, 79, 35],
      ['s', 2.2, 45.5, 50, 45.2, 1.7], ['s', 1.8, 65.6, 68, 45.2, 1.7], ['s', 1.4, 45.5, 77, 56.9, .8], ['s', 1.4, 45.5, 63, 59.7, .8], ['s', 1.3, 45.5, 51, 73.7, .7], ['s', 1.2, 45.5, 54.5, 78.8, .7], ['s', 1.2, 45.5, 52.5, 84, .7],
      ['s', 2.5, 104.6, 130, 47.2, 1.5], ['s', 2.5, 104.6, 118, 53, 1.5], ['l', 1.1, 104.6, 75.4, 119, 75.4], ['c', 2.4, 119, 75.4, 120.6, 73.6, 122.5, 72, 124.4, 73.6, 126.1, 75.4, 127.8, 73.6, 129.7, 72, 131.5, 73.6, 133.2, 75.4, 134.8, 74, 136.3, 72.3], ['s', 1.3, 104.6, 112.6, 95.4, .7], ['l', 1.6, 104.6, 97, 111.3, 97], ['s', 1.1, 104.6, 111.6, 102.2, .6],
      ['c', 2.4, 149, 22, 157, 33, 170, 38, 191, 35], ['c', 1.7, 150, 16, 160, 25, 174, 28, 191, 24], ['c', 2.2, 150, 72, 162, 77, 178, 72, 191, 63], ['c', 1.6, 152, 95, 168, 97, 180, 88, 191, 86], ['c', 2.2, 1, 20, 12, 33, 22, 43, 38, 47], ['c', 1.7, 1, 60, 14, 64, 26, 74, 38, 78], ['c', 2.2, 1, 100, 16, 106, 28, 102, 38, 106], ['c', 1.6, 60, 1, 76, 4, 92, 12, 98, 22], ['d', 1.6, 136.9, 70]] },
    { rest: { c: [108, 88], r: [52, 34], p: .42 }, lines: [
      ['l', 3.6, 17.6, 7, 174, 7], ['l', 4, 17.6, 7, 17.6, 119], ['l', 4, 174.4, 7, 174.4, 119], ['l', 1.4, 17.6, 13, 174, 13],
      ['s', 2, 29, 34.5, 9.7, 1], ['s', 1.4, 29, 32, 17.9, .7], ['l', 2.4, 28, 21.3, 45, 21.3], ...Array.from({ length: 8 }, (_, i) => ['s', 1.2, 29, 33 + hash(i + 3) * 6, 31.7 + i * 3.57, .6]), ...Array.from({ length: 15 }, (_, i) => ['s', 1.2, 29, 32.5 + hash(i + 21) * 5.5, 67.1 + i * 3.57, .6]),
      ['s', 3, 49, 101, 20.4, 2], ['s', 3, 49, 89, 26.4, 2], ['s', 1.2, 49, 92, 33.1, .6], ['s', 1.2, 49, 72, 35.1, .6], ['l', 5.4, 50, 39.8, 64, 39.8], ...box(1.3, 66.5, 38.2, 79.5, 41.6),
      ['l', 2.8, 139.5, 18, 164, 18], ['l', 2, 139.5, 18, 139.5, 21], ['l', 2, 164, 18, 164, 21], ['l', 2.4, 140.6, 21.9, 163, 21.9], ['c', 2, 142, 23.8, 143.5, 26.4, 147, 26.8, 155, 26.8, 160, 26.4, 161.5, 23.8], ['c', 2, 145, 28, 147, 31, 150, 31.8, 154, 31.8, 157, 31, 158.5, 28], ['l', 2.4, 148, 32, 148.6, 35.9], ['l', 2.4, 155.5, 32, 155, 35.9], ['l', 1.9, 148.6, 35.9, 155, 35.9], ['l', 1.2, 139, 37, 164.5, 37],
      ['l', 1.6, 48.7, 53.5, 164.5, 53.5], ['l', 1.6, 48.7, 53.5, 48.7, 119], ['l', 1.6, 164.5, 53.5, 164.5, 119],
      ['l', 1.1, 64.6, 81, 122.5, 58.8], ['l', 1.1, 122.5, 58.8, 149, 76.5], ['l', 3, 65.5, 100.5, 124, 76.5], ['l', 3, 124, 76.5, 149, 98], ['l', 3.6, 65.5, 101, 91, 119.5], ['l', 3.4, 98, 119, 149, 98], ['l', 1.8, 88.5, 90.5, 104, 109], ['o', 2.8, 81.5, 99.8, 3.3], ['l', 3.4, 92.5, 87.4, 106.4, 82], ['l', 4.4, 123, 87, 130.6, 84.3], ...[0, 1, 2, 3].map((i) => ['l', 1.3, 88 + i * 2, 108 + i * 3, 131 + i * 3, 91 + i * 3.4]), ['d', 1.5, 151, 99]] },
    { rest: { c: [152, 70], r: [40, 36], p: .6 }, lines: [
      ...[0, 1, 2, 3].flatMap((i) => { const x = 5.7 + i * 39.1, y = 27.5 + i * 5.97, last = i === 3, b = last ? 3.8 : 3; return [
        ['l', b, x, y, x + 63.3, y], ['l', b, x, y, x, y + 55], ['l', b, x, y + 55, last ? x + 63.3 : x + 39, y + 55], ['l', b, x + 63.3, y, x + 63.3, last ? y + 55 : y + 5.6],
        ['h', last ? 3.2 : 2.4, x + 3.8, y + 3.4, last ? x + 62 : x + 38.6, y + 8.2, last ? 26 : 16, 1], ['s', 1.2, x + 4.6, x + 26, y + 12.6, .7], ['l', 1.2, x + 3.6, y + 16, last ? x + 62 : x + 38, y + 16], ['l', 1.2, x + 3.6, y + 33.8, last ? x + 62 : x + 38, y + 33.8], ['l', 1.3, x + 17.6, y + 16, x + 17.6, y + 33]]; }),
      ['s', 1.3, 12, 20, 53.7, .8], ['l', 3, 13, 56.5, 19.5, 56.5], ['o', 1.8, 70.2, 56, 2.9], ['c', 2, 98.4, 85, 101, 84, 104.2, 81.4, 106.8, 84.4], ['o', 4.2, 140.5, 88.1, 3.5], ['s', 1.2, 127, 138, 63.2, .6], ['s', 1.2, 127, 137, 66.2, .6], ['s', 1.2, 127, 138, 69.4, .6], ['s', 1.2, 160, 170, 64, .6], ['s', 1.2, 160, 172, 69.4, .6],
      ['c', 1.8, 0, 108, 14, 107, 34, 109, 58, 112, 92, 113.4, 126, 111, 156, 107.4, 174, 107.2, 192, 109], ['d', 1.5, 189, 46]] },
    { rest: { c: [150, 66], r: [46, 50], p: .56 }, lines: [
      ['l', 2.8, 0, 31, 26, 24], ['l', 2.8, 0, 33, 15.5, 108], ['l', 2.8, 16, 108.6, 40, 101.5], ['l', 3, 26.4, 23.4, 55, 18], ['l', 3, 26.4, 23.4, 36, 101.6], ['l', 3, 36.5, 102, 58, 98], ['l', 3.2, 56, 18.6, 85.6, 17], ['l', 3.4, 55.8, 18.6, 59.4, 97.6], ['l', 3, 59.4, 97.8, 81.6, 96.4], ['l', 3.2, 86.4, 16.2, 115, 17.6], ['l', 3.4, 86, 16.4, 82.6, 95.6], ['l', 3, 82.6, 95.8, 105, 96.4], ['l', 3.2, 116, 17, 145.4, 21.2], ['l', 3.4, 115.6, 17.2, 105.6, 95.4], ['l', 3, 105.6, 95.6, 128, 98.8], ['l', 4, 146.4, 20.6, 191, 31.4], ['l', 4.6, 146, 20.8, 128.6, 97.4], ['l', 4, 129, 98, 175.4, 108.6], ['l', 4, 175.8, 108, 191, 46],
      ...box(1.8, 8.4, 39, 18, 53.6), ['h', 2.4, 25, 56, 33, 67, 4], ['d', 2.4, 36.4, 49], ['d', 1.4, 43.5, 48], ['d', 2, 46, 55], ['d', 2.4, 45, 62], ['d', 1.6, 51.5, 61],
      ['c', 2.6, 85, 29, 70, 30, 65.6, 31, 65.4, 36, 66, 51, 68, 54, 72.4, 54.2, 72.8, 61, 78, 54, 85, 53.6], ['d', 2.4, 74.4, 41.6], ['d', 2.4, 82, 41.2],
      ['l', 2.2, 91, 59.6, 109, 60.2], ...box(2, 94, 42.8, 99.6, 59.6), ...box(2, 102.6, 37.4, 108.4, 59.6), ['l', 3.6, 111.6, 29, 110.4, 59.8], ['l', 3.6, 118, 54.4, 135, 37], ['l', 4.2, 135, 37, 133, 55.6], ['l', 2, 124, 48.6, 133, 49.6],
      ['c', 3.4, 152, 40.4, 148.4, 43, 146, 50, 147, 55, 151, 57, 180, 63, 184, 60, 186, 52, 184, 48, 180, 46.4, 152, 40.4], ['h', 3, 149, 43, 166, 58, 8], ...Array.from({ length: 9 }, (_, i) => ['l', 1.8, 147.4 + i * 3.9, 59.4 + i * .9, 146.4 + i * 3.9, 64 + i * .9]), ['l', 1.6, 138, 80.6, 160, 86], ['l', 1.6, 136, 88, 148, 91]] },
  ];

  const pen = (spec, k, seed) => {
    const [kind, w, ...v] = spec, W = Math.max(.9, w * (k / 1.94) * .92);
    const P = (a) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] * k, a[i + 1] * k]); return o; };
    if (kind === 'l') return stroke(P(v), { w: W, seed, over: w > 2.4 ? 6 : 2.5 });
    if (kind === 'g') return Object.assign(stroke(P(v), { w: Math.max(.7, w * (k / 1.94) * .92), seed, over: 1.5, wob: .35 }), { soft: .5 });
    if (kind === 'c') return stroke(P(v), { w: W, seed, curve: true });
    if (kind === 'd') return stroke([[v[0] * k, v[1] * k], [v[0] * k + .8, v[1] * k + .5]], { w: w * k * .9, seed, tail: 1 });
    if (kind === 'o') return stroke(Array.from({ length: 15 }, (_, i) => { const a = -1.9 + i / 13 * Math.PI * 2, q = v[2] * k * (1 + .07 * Math.sin(i * 1.3 + seed)); return [v[0] * k + Math.cos(a) * q, v[1] * k + Math.sin(a) * q]; }), { w: W, seed, curve: true });
    const r = rng(seed * 13 + 5), o = [];
    if (kind === 's') { const [x0, x1, y, a] = v; let x = x0, up = 1; while (x < x1) { o.push([x * k, (y - up * a * (.45 + r() * .75)) * k]); up = -up; x += a * (.55 + r() * .75) * (r() < .12 ? 3 : 1); } o.push([x1 * k, y * k]); return stroke(o, { w: W * .86, seed, curve: true, wob: .3 }); }
    const [x0, y0, x1, y1, n, lean = 0] = v; for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), gap = (x1 - x0) / n; o.push([(x - lean) * k, (y1 - r() * .5) * k]); if (i < n) o.push([(x + gap * .45 + lean) * k, (y0 + r() * .5) * k]); }
    return stroke(o, { w: W * .8, seed, wob: .4 });
  };

  /* One sheet's drawing, pw wide: the pen, the crayon at rest, and the rub that brings the screen.
   * Only the rub is worked out as it happens, and only where the crayon is: each of its rows keeps
   * a list of its own grains of paper, and a row is gone over again only while the crayon's front
   * is on it. Everything else (the crayon at rest, the pen, the screen at this size) is made once. */
  /* The pen's ink is one colour for every sheet, and it can be changed while the sheets are up: what is drawn keeps its shape and takes the new ink. */
  SK.ink = SK.ink || '#23326c'; SK.sheets = new Set(); SK.setInk = (c) => { SK.ink = c; SK.sheets.forEach((st) => st.tint()); };
  const RUB_IN = 340, RUB_OUT = 200, FRONT = 2.4, GRAINS = 3e5;             // ms; the front's width in rows; the most grains one sheet works with
  const sheet = SK.sheet = (s, i, pw, { settled = false, wait = i * 130 + 120, picture = null } = {}) => {
    const w = WORKS[i], image = picture || w.image, decoded = picture ? picture.decode().catch(() => {}) : w.ready, sk = SKETCH[i], ph = pw / 1.6, k = pw / 192, B = 16, w2 = pw + B * 2, h2 = ph + B * 2;             // B: room for the pen to run past the edge
    const view = canvas(w2, h2), drawn = canvas(w2, h2);
    const D = Math.min(1.5, devicePixelRatio || 1, Math.sqrt(GRAINS / (pw * ph))), W = Math.round(pw * D), H = Math.round(ph * D), n = W * H;
    const mk = (opt) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', opt)]; };
    const [maskC, mg] = mk({ willReadFrequently: true }), [shown, qg] = mk(), [cover, cg] = mk(), [restC, rg] = mk();
    const im = mg.createImageData(W, H), A = im.data, rm = rg.createImageData(W, H), R = rm.data, hue = [1, 3, 5].map((a) => parseInt(w.hue.slice(a, a + 2), 16));
    const G = new Float32Array(n), E = new Uint8ClampedArray(n), back = new Float32Array(n), rowOf = new Uint8Array(n), ca = Math.cos(ANGLE), sa = Math.sin(ANGLE), { c, r, p, skip = [] } = sk.rest;
    const NR = Math.floor((192 * -sa + 120 * ca) / ROW + i * .37) + 2, count = new Uint32Array(NR), cu = c[0] * ca + c[1] * sa, cv = -c[0] * sa + c[1] * ca;
    /* what is the same all along a row of crayon is worked out per row */
    const lean = new Float32Array(NR), reach = new Float32Array(NR), weight = new Float32Array(NR), gap = new Float32Array(NR), quick = new Float32Array(NR);
    for (let row = 0; row < NR; row++) { lean[row] = 18 * (hash(row * 3 + i) - .35); reach[row] = 18 * (hash(row * 5 + i) - .35); weight[row] = .86 + .28 * hash(row + i * 7); gap[row] = .62 * (.4 + hash(row * 11 + i)); quick[row] = (1.15 + .3 * noise1(row * 7.3)) / FRONT; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = y * W + x, X = x / D / k, Y = y / D / k, u = X * ca + Y * sa, v = -X * sa + Y * ca, at = v / ROW + i * .37, row = Math.floor(at), fr = at - row, gr = tooth(x / D * 1.7 + i * 37, y / D * 1.7 + i * 91);
      G[o] = gr; rowOf[o] = row; count[row]++; back[o] = clamp(row & 1 ? 1 - (u + 55) / 265 : (u + 55) / 265);
      const ex = Math.min(X, 192 - X, Y, 120 - Y) * k, e = smooth(-.5, 3, ex - 3.2 * noise1(v * .9 + i * 5) - 1.4 * gr); E[o] = e * 255;     // the rubbed cover keeps a crayon's edge
      const dv = (v - cv) / r[1]; if (dv <= -1 || dv >= 1) continue;                                                          // the patch at rest: an ellipse, rubbed row by row
      const half = r[0] * Math.sqrt(1 - dv * dv), a = cu - half - lean[row], b = cu + half + reach[row]; let m = smooth(a - 1, a + 2.5, u) * (1 - smooth(b - 5, b + 1, u)); if (!m) continue;
      let out = false; for (const [x0, y0, x1, y1] of skip) if (X > x0 && X < x1 && Y > y0 && Y < y1) out = true; if (out) continue;
      const streak = .5 + .62 * noise1(v * 2.1 + i * 50) + .2 * (noise1(v * 7 + i) - .5), pr = p * m * streak * weight[row] * (1 - gap[row] * smooth(.6, .95, fr));
      if (pr >= .02) { const j = o * 4; R[j] = hue[0]; R[j + 1] = hue[1]; R[j + 2] = hue[2]; R[j + 3] = smooth(gr - .24, gr + .24, pr) * smooth(0, .16, pr) * e * 235; }
    }
    rg.putImageData(rm, 0, 0);
    const lists = Array.from(count, (m) => new Uint32Array(m)), fill = new Uint32Array(NR), state = new Uint8Array(NR); for (let o = 0; o < n; o++) { const row = rowOf[o]; lists[row][fill[row]++] = o; }
    const strokes = sk.lines.map((l, j) => pen(l, k, i * 100 + j + 1)), total = strokes.reduce((a, b) => a + b.len + 26, 0);
    const st = { c: view.c, B, t: 0, want: 0, pen: 0, rest: 0, from: NR / 2, far: NR / 2 + 1, dirty: true };
    const ink = (t) => { const g = drawn.g; g.clearRect(0, 0, w2, h2); g.save(); g.translate(B, B); g.beginPath(); g.rect(-B, -B, w2, ph + B + 5); g.clip(); g.fillStyle = SK.ink; let d = t * total; for (const l of strokes) { if (d <= 0) break; g.globalAlpha = l.soft || 1; l.draw(g, clamp(d / l.len)); d -= l.len + 26; } g.restore(); };
    /* The rub, with the crayon `gone` rows out from where it came in. A row is 0 untouched, 1 under the front, 2 done. */
    const rub = (gone) => { let changed = false;
      for (let row = 0; row < NR; row++) {
        const base = gone - Math.abs(row + .5 - st.from), now = base <= 0 ? 0 : base - 1 >= FRONT ? 2 : 1; if (now !== 1 && now === state[row]) continue;
        state[row] = now; changed = true; const L = lists[row], m = L.length;
        if (now === 0) for (let j = 0; j < m; j++) A[L[j] * 4 + 3] = 0;
        else if (now === 2) for (let j = 0; j < m; j++) { const o = L[j]; A[o * 4 + 3] = E[o]; }
        else { const q = quick[row]; for (let j = 0; j < m; j++) { const o = L[j], f = base - back[o];
          if (f <= 0) A[o * 4 + 3] = 0; else if (f >= FRONT) A[o * 4 + 3] = E[o]; else { const h = f * q; let a = (h - G[o] + .15) / .3, b = h / .16; a = a < 0 ? 0 : a > 1 ? 1 : a; b = b > 1 ? 1 : b; A[o * 4 + 3] = a * a * (3 - 2 * a) * b * b * (3 - 2 * b) * E[o]; } } }
      }
      return changed; };
    let had = false, warm = false, stale = false;
    const compose = () => { mg.putImageData(im, 0, 0); qg.globalCompositeOperation = 'copy'; qg.drawImage(maskC, 0, 0); qg.globalCompositeOperation = 'source-in'; qg.drawImage(cover, 0, 0); };
    const paint = () => {
      const g = view.g, on = st.t > 0; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w2, h2);
      if (st.rest >= 1) g.drawImage(restC, B, B, pw, ph);
      else if (st.rest > 0) { g.save(); g.translate(B, B); g.rotate(ANGLE); g.beginPath(); g.rect(-w2, -w2, w2 * 3, w2 + (1 - (1 - st.rest) ** 2) * (NR + 1) * ROW * k); g.clip(); g.rotate(-ANGLE); g.drawImage(restC, 0, 0, pw, ph); g.restore(); }   // at first it is rubbed on, row by row
      const fade = on ? clamp((st.t - .7) / .3) : 0; if (fade < 1) { g.globalAlpha = 1 - fade; g.drawImage(drawn.c, 0, 0, w2, h2); g.globalAlpha = 1; }                // what the pen left outside the screen goes last
      if (!on) { if (had) { rub(0); had = false; } if (warm) { warm = false; g.drawImage(maskC, B, B, pw, ph); g.drawImage(shown, B, B, pw, ph); } return; }
      had = true; if (rub((1 - (1 - st.t) ** 1.5) * st.far) || stale) { compose(); stale = false; }
      g.globalCompositeOperation = 'destination-out'; g.drawImage(maskC, B, B, pw, ph); g.globalCompositeOperation = 'source-over'; g.drawImage(shown, B, B, pw, ph);
    };
    /* where the crayon comes in: the row of crayon under the pointer */
    st.enter = (ev) => { if (st.t > 0) return; const b = view.c.getBoundingClientRect(), z = w2 / (b.width || 1), X = ev ? ((ev.clientX - b.left) * z - B) / k : 0, Y = ev ? ((ev.clientY - b.top) * z - B) / k : 0;
      st.from = (-clamp(X, 0, 192) * sa + clamp(Y, 0, 120) * ca) / ROW + i * .37; st.far = Math.max(st.from, NR - st.from) + 1 + FRONT; };
    let t0 = 0, ready = false; const penMs = 1300, restMs = 620;
    /* The cover is copied to this size once. A picture has a width before it has all of itself, so it is
     * copied when it is whole, and again when the browser says it is decoded; a copy made early is never kept. */
    const got = (whole) => { if (!s.alive || !image.naturalWidth || (!whole && (ready || !image.complete))) return;
      const iw = image.naturalWidth, ih = image.naturalHeight, sw = Math.min(iw, ih * W / H), sh = Math.min(ih, iw * H / W);             // it fills the sheet, cut to its shape
      cg.clearRect(0, 0, W, H); cg.imageSmoothingQuality = 'high'; cg.drawImage(image, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, W, H); ready = true; st.dirty = true;
      /* go through the rub once now, unseen, so the first time it is pointed at costs what every other time does */
      if (st.t) stale = true; else { rub(st.far * .5); rub(0); compose(); warm = true; }
      st.run(); };
    const step = (t, dt) => {
      if (st.pen < 1 || st.rest < 1) { if (!t0) t0 = t; const a = t - t0 - wait; st.pen = clamp(a / penMs); st.rest = clamp((a - penMs * .7) / restMs); ink(1 - (1 - st.pen) ** 1.6); st.dirty = true; }
      const move = st.t !== st.want && (ready || !st.want); if (move) { st.t = SK.still() ? st.want : clamp(st.t + (st.want ? dt / RUB_IN : -dt / RUB_OUT)); st.dirty = true; }       // the rub waits for its picture, the pen does not
      if (st.dirty) { paint(); st.dirty = false; }
      return st.pen < 1 || st.rest < 1 || (st.t !== st.want && (ready || !st.want));
    };
    st.run = () => s.loop(step);
    st.tint = () => { const g = drawn.g; g.globalCompositeOperation = 'source-in'; g.fillStyle = SK.ink; g.fillRect(0, 0, w2, h2); g.globalCompositeOperation = 'source-over'; st.dirty = true; st.run(); };
    SK.sheets.add(st); s.add(() => SK.sheets.delete(st));
    if (settled) { st.pen = st.rest = 1; ink(1); } st.run(); decoded.then(() => got(true)); got();
    return st;
  };

  SK.VARIANTS.push({ name: 'Crayon', mount(stage, { settled }) {
    const s = scope();
    stage.innerHTML = `<main class="cr"><header>${HOME}<h1>Works</h1></header><div class="cr-wall">${WORKS.map((w) => `
      <a class="cr-sheet" ${link(w)} ${w.figures.length ? 'data-figs' : ''}><div class="cr-head"><h2><span>${w.title}</span></h2><span class="mono cr-turn"><span>${w.year}</span><span aria-hidden="true">${w.go}</span></span></div>
        <div class="cr-pic"></div><div class="cr-foot"><p>${w.caption}</p>${w.figures.length ? `<dl>${w.figures.map(([v, l]) => `<dt>${v}</dt><dd>${l}</dd>`).join('')}</dl>` : ''}</div></a>`).join('')}</div></main>`;
    const sheets = [...stage.querySelectorAll('.cr-sheet')].map((el, i) => {
      const w = WORKS[i], host = el.querySelector('.cr-pic'), room = host.getBoundingClientRect();
      const pw = Math.min(room.width - 6, (room.height - 22) * 1.6);
      const st = sheet(s, i, pw, { settled }); st.el = el;
      st.c.style.left = (room.width - pw) / 2 - st.B + 'px'; st.c.style.top = (room.height - pw / 1.6) / 2 - st.B + 2 + 'px'; host.append(st.c);
      const mark = rub({ w: el.querySelector('h2 span').offsetWidth + 18, h: 10, press: .7, color: w.hue, angle: -.02, seed: i + 40, streak: .6, edge: 0, soft: .3 }); el.querySelector('h2').prepend(mark);
      return st;
    });
    const point = intent(s, (i, was, ev) => { if (was >= 0) { const o = sheets[was]; o.el.removeAttribute('data-on'); o.want = 0; o.run(); } if (i >= 0) { const o = sheets[i]; o.el.setAttribute('data-on', ''); o.enter(ev); o.want = 1; o.run(); } }, { enter: 40, leave: 60 });
    sheets.forEach((o, i) => { s.on(o.el, 'pointerenter', (e) => point.point(i, e)); s.on(o.el, 'pointerleave', () => point.leave()); s.on(o.el, 'focus', () => o.el.matches(':focus-visible') && point.focus(i)); s.on(o.el, 'blur', () => point.leave()); });
    return () => s.off();
  } });
})();
