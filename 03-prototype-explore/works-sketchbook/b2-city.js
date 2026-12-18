/* B · City. The small city, on the notebook's two pages.
 * Rule: every hill is a work. The first city had eight empty hills among the
 * six; here what is not a work is a tree, a car or a person, and the one road
 * passes all six. Point at a hill and its plate is laid over the other page. */
(() => {
  const { WORKS, link, intent, scope, city } = SK;
  const SIDE = [0, 0, 1, 1, 1, 1], SHEET = '#faf8f2';
  const LAND = [
    { w: 0, x: 262, y: 322, R: 158, sq: .34, n: 6, up: 8.4, s: 3 },
    { w: 1, x: 442, y: 676, R: 190, sq: .33, n: 5, up: 8, s: 8 },
    { w: 2, x: 918, y: 262, R: 134, sq: .6, lake: true, s: 5 },
    { w: 3, x: 1208, y: 312, R: 138, sq: .56, n: 6, up: 1.6, s: 21 },
    { w: 4, x: 918, y: 632, R: 146, sq: .56, n: 6, up: 1.6, s: 13 },
    { w: 5, x: 1238, y: 690, R: 116, sq: .6, n: 5, up: 1.6, s: 31 },
    ...[[96, 250, 2], [470, 196, 3], [560, 330, 1], [108, 640, 3], [626, 560, 1], [760, 132, 1], [1072, 128, 2], [1344, 520, 2], [786, 862, 3], [1030, 846, 1]].map(([x, y, tree], i) => ({ x, y, R: 1, sq: .3, n: 0, up: 0, tree, s: 41 + i * 3 })), { x: 590, y: 862, R: 1, sq: .3, n: 0, up: 0, cat: true, s: 99 },
  ];
  const ROADS = [
    [[20, 506], [120, 506], [300, 500], [460, 480], [600, 448], [718, 446], [850, 462], [980, 470], [1064, 520], [1094, 610], [1096, 720], [1120, 840], [1130, 980]],
    [[600, 448], [660, 360], [664, 240], [620, 140], [616, 20]],
    [[250, 502], [214, 580], [196, 690], [262, 790], [330, 860], [338, 980]],
  ];
  const CARS = [{ r: 0, s: 260, v: 17, hue: '#c0563f' }, { r: 0, s: 1060, v: -14, hue: WORKS[1].hue }, { r: 1, s: 150, v: 12, hue: '#5b36f2' }, { r: 2, s: 250, v: -11, hue: WORKS[0].hue }], WALK = [{ r: 0, s: 460, v: 5 }, { r: 0, s: 474, v: 5 }, { r: 0, s: 800, v: -4.4 }, { r: 2, s: 130, v: 4 }, { r: 0, s: 1240, v: -5 }];

  SK.VARIANTS.push({ name: 'City', mount(stage, { settled }) {
    const s = scope(), B = SK.book(stage, 'ct', `<div class="ct-land"></div>${WORKS.map((w) => `<a class="ct-hill" ${link(w)} aria-label="${w.title}. ${w.caption}"><span class="nb-name"><h2>${w.title} <i>→</i></h2><p>${w.slug === 'playground' ? 'AI tools, prompt systems, and team workflows' : w.caption}</p></span></a>`).join('')}`), { px, put, type, k } = B, go = SK.goLabel(s, B.root);
    const host = B.root.querySelector('.ct-land'); put(host, [54, 69, 1328, 860]);
    const land = city(s, { W: px(1328), H: px(860), k, ox: px(-54), oy: px(-69), land: LAND, roads: ROADS, cars: CARS, walk: WALK, across: 1435, sky: SHEET, grow: 1.26, settled }); host.append(land.c);
    const face = SK.facing(B, SIDE), hills = [...B.root.querySelectorAll('.ct-hill')];
    hills.forEach((el, i) => { const l = LAND[i], flat = l.lake || l.up < 4, foot = l.R * l.sq, peak = l.lake ? foot : flat ? 112 : l.n * l.up + [164, 92][i], y0 = l.y - Math.max(peak, foot), h = l.y + foot - y0 + 92; put(el, [l.x - l.R, y0, l.R * 2, h]);
      const n = el.firstElementChild, w = i < 2 ? 390 : 236; put(n, [l.R - w / 2, l.y + foot - y0 + 12, w], type); });
    const point = intent(s, (i, was, ev) => { if (was >= 0) { land.set(was, false); hills[was].removeAttribute('data-on'); } if (i >= 0) { land.set(i, true); hills[i].setAttribute('data-on', ''); } face.set(i); go(i, !!ev); }, { enter: 70, leave: 160 });
    hills.forEach((el, i) => { s.on(el, 'pointerenter', (e) => point.point(i, e)); s.on(el, 'pointerleave', () => point.leave()); s.on(el, 'focus', () => el.matches(':focus-visible') && point.focus(i)); s.on(el, 'blur', () => point.leave()); });
    return () => s.off();
  } });
})();
