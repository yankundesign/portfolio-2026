/**
 * The six covers, drawn with the notebook cover's pen and grain (hand.ts).
 * Everything is measured off the real cover (192 × 120 cover units, 1 unit = 10 px
 * of it), so the rub lands on it. Each has one thing in front (`front`), and one
 * colour, taken from the cover, on what the site's sketches already colour.
 */
import { lerp } from '../../../../site/src/interactions/motion';
import { rect, round } from '../../../../site/src/interactions/sketchShapes';
import { inside, LEAN, type Hand, type Look, type Point } from './hand';

/** A little past the cover's foot: where things that go on past it end. */
const FOOT = 121;
const mid = (a: Point, b: Point, t: number): Point => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
/** How near a place is, going down the page between two heights. */
const down = (y0: number, y1: number) => (_: number, y: number) => (y - y0) / (y1 - y0);
/** Room for a block of text: the paper round it is left alone. */
const block = (x0: number, y0: number, x1: number, y1: number): Point[] => rect(x0 - 0.6, y0 - 1, x1 + 0.6, y1 + 1);
/** Room for a line of text. */
const line = (a: Point, b: Point, h = 1): Point[] => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (-(b[1] - a[1]) / d) * h * 0.4, y = ((b[0] - a[0]) / d) * h * 0.4; return [[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]]; };

/** Control Hub Workflows: five screens in a stack. In front, the top one, with the assistant's plan and its chart. */
export function workflows(d: Hand): void {
  const L: Point = [45.5, 36], T: Point = [118, 6.4], R: Point = [151.6, 29.6], B: Point = [82, 60.4];
  /** Along the sheet's front edge (u), and back from it (v). */
  const go = ([x, y]: Point, u: number, v = 0): Point => [x + 0.916 * u - 0.836 * v, y - 0.4 * u - 0.549 * v];
  const drop = ([x, y]: Point, s: number): Point => [x, y + s];
  // the other four, back to front: each hides under the one above
  [69, 51.4, 34.2, 17.1].forEach((s, i) => {
    const above = [69, 51.4, 34.2, 17.1, 0][i + 1], cover = [L, T, R, B].map((p) => drop(p, above)), l = drop(L, s), b = drop(B, s), r = drop(R, s);
    d.off([cover, rect(-20, FOOT, 220, 160)], () => {
      if (i === 0) d.line([...l, ...mid(l, b, 0.42)], { w: 0.8 }).line([...r, ...mid(r, b, 0.62)], { w: 0.8 });
      else d.line([...l, ...b, ...r], { w: 0.85, end: 1 });
      d.line([...l, ...go(l, 12)], { w: 0.7, end: 0.3 }).line([...r, ...go(r, 0, 8)], { w: 0.7, end: 0.3 });
    });
  });
  // one thing from each: two skills, the prompt, the answer that waits for a yes
  const on = (s: number, u: number, v: number): Point => go(drop(B, s), u, v);
  const card = (s: number, u: number, v: number, w: number, h: number): Point[] => [on(s, u, v), on(s, u + w, v), on(s, u + w, v + h), on(s, u, v + h)];
  d.off([[L, T, R, B]], () => { for (const u of [6, 29, 52]) d.box(card(17.1, u, 1.8, 18, 11), { w: 0.55 }); });
  d.off([[L, T, R, B].map((p) => drop(p, 17.1))], () => { d.box(card(34.2, 8, 3, 48, 3.6), { w: 0.55 }); });
  d.off([[L, T, R, B].map((p) => drop(p, 34.2))], () => { for (const v of [3.4, 7.4]) d.words(on(51.4, 32, v), on(51.4, 56 - v, v), 1.25); });
  d.off([[L, T, R, B].map((p) => drop(p, 51.4))], () => { d.ear(on(69, 49, 4), on(69, 63, 4), 1.4); });

  const top = [L, T, R, B], a: Point = [72.6, 36.4], text: [Point, Point][] = [[go(a, 0, 1), go(a, 36, 1)], [go(a, 0, -4), go(a, 25, -4)]];
  const head: [Point, Point] = [go(a, 0, 8), go(a, 23, 8)], side: [Point, Point] = [go(L, 12), go(B, 12)];
  const bars = Array.from({ length: 6 }, (_, i): [Point, Point] => { const p = go([92, 54.4], i * 6.1), h = [8, 9.4, 8.6, 11, 10, 13.4][i]; return [p, go(p, 0, h)]; });
  const chart: Point[] = [go([89.6, 56], 0), go([89.6, 56], 38), go([89.6, 56], 38, 15), go([89.6, 56], 0, 10)];
  d.front(top, (x, y) => ((y - 6.4) / 54) * 1.1, [[go(a, -1.4, -5.6), go(a, 37, -5.6), go(a, 37, 10), go(a, -1.4, 10)], chart, line(side[0], side[1], 0.6)], () => {
    d.line([...side[0], ...side[1]], { w: 0.5 });
    if (d.mode !== 'grain') [0.2, 0.36, 0.52, 0.68].forEach((t) => { const p = go(mid(L, B, t), 3); d.words(p, go(p, 6.4), 1.05, { tone: 'thin' }); });
    d.title(head[0], head[1], 1.7);
    for (const [p, q] of text) d.words(p, q, 1.4);
    for (const [p, q] of bars) d.ear(p, q, 2, { tone: 'hue' });
  }, { gap: [2.4, 4.1], size: [3.1, 0.72], room: 0.9 });
}

/** Control Hub AI Assistant: a report, and in front of it the assistant, answering with a chart. */
export function chai(d: Hand): void {
  const panel: Point[] = [[107.8, FOOT], ...round(107.8, 6.4, 191.6, 160, 4.4).slice(27), [191.6, 6.4], [191.6, FOOT]];
  d.off([rect(107.8, 5, 200, 140)], () => {
    d.line([11.2, FOOT, 11, 22.4, 11.6, 19.9, 13.8, 19.1, 109, 18.8], { w: 0.9 }).line([13.6, 29.8, 109, 29.6], { w: 0.5 });
    d.title([35.8, 38.4], [112, 38.2], 2.4);
    for (const [y, x] of [[57.4, 111], [62.8, 111], [71.8, 88], [77.2, 111], [82.6, 100]]) d.words([39.8, y], [x, y - 0.2], 1.45, { tone: 'thin' });
  });
  // the report's chart, standing on the cover's foot
  for (const [x, y] of [[52.4, 111], [63.4, 104.6], [85.4, 111], [96.4, 114]]) d.ear([x, FOOT + 0.3], [x + (FOOT - y) * 0.1, y], 2.4);

  const T: [Point, Point, number][] = [[[115.4, 43.2], [181, 43], 1.5], [[115.4, 48.2], [138, 48.1], 1.5], [[115.4, 65.6], [184, 65.4], 1.5], [[115.4, 70.6], [170, 70.4], 1.5]];
  const head: [Point, Point] = [[112.8, 11.2], [144, 11.1]], you = (y: number) => round(115.4, y - 2.3, 120, y + 2.3, 2.3), bars: [number, number][] = [[138.4, 92.6], [150, 98.8], [161.6, 95.6], [173.2, 97.6]];
  const stand = bars.map(([x, y]) => line([x, FOOT], [x + (FOOT - y) * 0.1, y], 7.4));
  d.front(panel, down(4, 122), [block(114, 40.8, 183, 49.6), block(114, 63.2, 185, 72), line(...head, 5), block(183.6, 9, 188.4, 13), you(31.4), you(57.6), ...stand], () => {
    d.title(head[0], head[1], 1.9);
    d.line([184.4, 9.4, 187.8, 12.8], { w: 0.6, wob: 0.2 }).line([187.8, 9.4, 184.4, 12.8], { w: 0.6, wob: 0.2 });
    // who asked, and who answers
    d.solid(you(31.4)).box(round(115.8, 55.7, 119.6, 59.5, 1.9), { w: 0.85, tone: 'hue', wob: 0.2 });
    d.line([110.6, 53.4, 110.7, FOOT], { w: 0.9, tone: 'hue' });
    for (const [a, b, h] of T) d.words(a, b, h);
    if (d.mode !== 'grain') d.line([131, 84, 131.1, FOOT - 0.4, 181, FOOT - 0.6], { w: 0.55, tone: 'thin', end: 1 });
    for (const [x, y] of bars) d.ear([x, FOOT - 0.4], [x + (FOOT - y) * 0.1, y], 3.1, { tone: 'hue', stem: 0.2 });
  }, { runs: true, gap: [2.9, 5.6], size: [4.4, 0.9], room: 0.9 });
}

/** ZAO: the system's first page. In front, the drawing of its parts, standing on their sheet. */
export function zao(d: Hand): void {
  d.line([17.4, FOOT, 17.3, 9.4, 18, 7.2, 20.2, 6.5, 171.4, 6.4, 173.6, 7.1, 174.4, 9.4, 174.4, FOOT], { w: 0.9 }).line([17.6, 12.9, 174.2, 12.8], { w: 0.5 });
  d.title([49, 20.8], [101.4, 20.4], 2.4).title([49, 28.2], [89, 27.9], 2.4);
  d.box(round(48.4, 37, 65.6, 42, 0.8), { w: 0.6, wob: 0.4 }).words([51, 39.6], [63.6, 39.6], 1.3).box(round(67.8, 37, 81, 42, 0.8), { w: 0.6, wob: 0.4 });
  // the menu, and the page it is on
  d.words([27, 21], [41, 21], 1.7);
  for (const y of [31.7, 38.9, 46, 53.2, 67, 74.3, 81.4, 88.6, 95.7, 102.9, 110.1]) d.words([27, y], [33 + 6 * d.r(), y], 1.3, { tone: 'thin' });
  // the bracket set, as the page draws it: each part steps in under the one it carries
  d.line([139.4, 18.8, 140.6, 18, 163, 17.9, 164.2, 18.8, 164.1, 21.6, 139.5, 21.7, 139.4, 18.8], { w: 0.7, end: 1, wob: 0.4 });
  d.line([142, 22, 142.4, 23.6, 145.8, 26.5, 157.8, 26.5, 161.2, 23.6, 161.6, 22], { w: 0.65, end: 1, wob: 0.4 }).line([145, 27, 145.4, 28.8, 148.4, 31.7, 155.2, 31.7, 158.2, 28.8, 158.6, 27], { w: 0.65, end: 1, wob: 0.4 }).line([148, 32, 148.4, 34.2, 150.4, 35.9, 153.4, 35.9, 155.2, 34.2, 155.6, 32], { w: 0.65, end: 1, wob: 0.4 });
  for (const [x, y] of [[144, 23], [151.8, 23], [159.6, 23], [147, 28], [151.8, 28], [156.6, 28]]) d.grain(x, y, 2.6, 0.6, Math.PI / 2, { bow: 0.5 });
  d.line([139.2, 36.4, 164.4, 36.3], { w: 0.45 });

  const base: Point[] = [[65.4, 100.6], [123.6, 76.6], [149, 98], [90.5, 124]], one: Point[] = [[70.4, 97.4], [88, 90.6], [99, 99.8], [80.6, 107.6]], two: Point[] = [[89, 90.2], [108.4, 82.2], [119, 91], [100, 99.2]], small: Point[] = [[118, 67.4], [127.2, 63.8], [131, 67], [121.8, 70.9]];
  const panel: Point[] = rect(48.7, 53.5, 164.5, FOOT), back = (s: number): Point[] => [[64.8, 100.6 - s], [122.6, 76.6 - s], [149, 98 - s]];
  d.front([panel[3], panel[0], panel[1], panel[2]], down(52, 124), [base, small, line([64.8, 81.6], [122.6, 58.6], 0.8), line([122.6, 58.6], [149, 80], 0.8)], () => {
    // the planes the parts were lifted off, and the sheet they stand on
    d.off([one, two, small], () => d.line(back(18).flat(), { w: 0.5, tone: 'thin', end: 1 }));
    d.within(rect(48.7, 53.5, 164.5, FOOT), () => { d.off([one, two], () => d.line([[90.5, 124] as Point, base[0], base[1], base[2], [90.5, 124] as Point].flat(), { w: 0.75, end: 1 })); });
    d.box(small, { w: 0.55, wob: 0.4 });
    for (const P of [one, two]) {
      d.box(P, { w: 0.65, tone: 'hue', wob: 0.4 });
      d.field(P, { near: (_, y) => (y - 82) / 40 + 0.36, keep: P === one ? [round(76.4, 95, 87.2, 104.2, 4.6)] : [line([92, 90.4], [106, 84.6], 4)], room: 0.5, gap: [1.9, 2.4], size: [2.4, 0.62], edge: 0.3, tone: 'hue' });
    }
    d.ear([92, 90.4], [106, 84.6], 1.2);
    // the ring: seven parts in ten
    for (let i = 0; i < 17; i++) { const t = -1.2 + (i / 17) * Math.PI * 2; d.grain(81.7 + Math.cos(t) * 3.9, 99.6 + Math.sin(t) * 3.3, 1.7, 0.42, t + Math.PI / 2 + 0.25, { tone: i < 12 ? 'ink' : 'thin' }); }
    // what is written on the sheet, in front of them
    for (const [a, b] of [[[87, 110.6], [113, 99.8]], [[93.4, 115.6], [128, 101.4]]] as [Point, Point][]) d.words(a, b, 1.35);
    d.ear([122.4, 87.8], [132, 83.8], 1.3);
  }, { runs: true, gap: [3, 5.2], size: [3.7, 0.8] });
}

/** Ebb: two phones on a wash. In front, the pause: three breaths, then in. */
export function ebb(d: Hand): void {
  const phone = round(40.8, 7.6, 87, 104.6, 9.6), pause = round(99.8, 17, 146.9, 114, 9.6);
  // the wash, as wind over a field: two sweeps
  const sweep = (P: Point[], w: number) => {
    const S: [Point, number][] = [];
    for (let i = 0; i < P.length - 1; i++) for (let q = 0; q < 14; q++) {
      const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], t = q / 14, f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t);
      S.push([[f(0), f(1)], (i + t) / (P.length - 1)]);
    }
    const L: Point[] = [], R: Point[] = [], way = (i: number) => { const a = S[Math.max(0, i - 1)][0], b = S[Math.min(S.length - 1, i + 1)][0]; return Math.atan2(b[0] - a[0], a[1] - b[1]); };
    S.forEach(([p, t], i) => { const h = (w / 2) * Math.sin(Math.PI * lerp(0.1, 0.93, t)) ** 0.5, a = way(i); L.push([p[0] - Math.cos(a) * h, p[1] - Math.sin(a) * h]); R.unshift([p[0] + Math.cos(a) * h, p[1] + Math.sin(a) * h]); });
    const closest = (x: number, y: number) => { let k = 0, m = Infinity; S.forEach(([p], i) => { const q = Math.hypot(p[0] - x, p[1] - y); if (q < m) { m = q; k = i; } }); return [k, m]; };
    const grow = (P2: Point[], g: number) => { const xs = P2.map((p) => p[0]), ys = P2.map((p) => p[1]); return round(Math.min(...xs) - g, Math.min(...ys) - g, Math.max(...xs) + g, Math.max(...ys) + g, 9.6 + g); };
    d.field([...L, ...R], { near: (x, y) => { const [k, m] = closest(x, y); return 1.05 - (m / (w / 2)) * 0.62 - 0.3 * Math.abs(S[k][1] - 0.5); }, keep: [grow(phone, 0.6), grow(pause, 0.6)], room: 0.9, lie: (x, y) => way(closest(x, y)[0]) - 0.12, gap: [2.5, 4.1], size: [4.6, 0.74], rim: false, tone: 'hue' });
  };
  sweep([[78, 17], [104, 7.6], [132, 9], [160, 21], [192, 27]], 25); sweep([[1, 86], [16, 101], [42, 110], [74, 109], [108, 96]], 27);

  // the other phone: its case, its glass, what it says
  d.box(phone, { w: 0.95, wob: 0.5 }).box(round(42.6, 9.4, 85.2, 102.8, 8), { w: 0.5, wob: 0.4 });
  d.solid(round(57.6, 11.4, 70.4, 14.9, 1.75));
  [0, 0, 1, 0, 1, 0, 0, 1, 0, 0].forEach((low, i) => d.grain([45.8, 49.1, 52.4, 55.7, 59, 62.4, 65.7, 69, 72.3, 75.6][i], 32.9 + low * 2.5, 3.9, 0.55, 0.05));
  d.grain(78.9, 32.4, 5.4, 0.72, 0.05);
  const pen = { w: 0.7, wob: 0.2, end: 1 };
  d.line([45.8, 44, 47, 43.2, 47, 47.2], pen).line([51.4, 43.2, 49.2, 43.2, 49, 45, 50.6, 44.9, 51.5, 45.8, 50.9, 47, 48.9, 47.1], { ...pen, curve: false });
  d.box(round(65.6, 43.2, 68, 45.6, 1.2), pen).line([68, 44.4, 67.7, 46, 66.4, 47.2], pen);
  d.words([45.4, 56.8], [79, 56.7], 1.45).words([45.4, 61.8], [65, 61.7], 1.45);
  for (const [y, x] of [[75, 54], [81, 58], [87, 55]]) d.words([45.4, y], [x, y], 1.35, { tone: 'thin' });

  const wave = Array.from({ length: 21 }, (_, i): Point => { const x = 118.6 + i * 0.89; return [x, 73.75 + 1.85 * Math.cos((x - 118.6) * 0.875)]; });
  const head: [Point, Point][] = [[[104.6, 47], [132, 46.8]], [[104.6, 53.6], [119, 53.4]]], foot: [Point, Point][] = [[[104.6, 95.3], [116, 95.3]], [[104.6, 102.3], [114, 102.3]]];
  d.front(pause, down(12, 116), [block(104, 44.4, 133, 56), rect(103.6, 71, 139.4, 78.2), block(104, 94, 117, 103.4), round(116.6, 20.5, 130.2, 24.5, 2)], () => {
    if (d.mode === 'pen') d.box(round(101.6, 18.8, 145.1, 112.2, 8), { w: 0.5, wob: 0.4 });
    if (d.mode === 'grain') d.box(round(116.6, 20.8, 130.2, 24.3, 1.75), { w: 0.55, wob: 0.3 });
    else d.solid(round(116.6, 20.8, 130.2, 24.3, 1.75), { tone: d.mode === 'cloth' ? 'thin' : 'ink' });
    for (const [a, b] of head) d.title(a, b, 2.1);
    for (let i = 0; i < 7; i++) d.grain(105.2 + i * 1.95, i % 2 ? 76.4 : 74.8, 2.4, 0.4, 0.05, { tone: 'thin' });
    d.line(wave.flat(), { w: 0.95, wob: 0.1, end: 1 });
    d.words(foot[0][0], foot[0][1], 1.45).words(foot[1][0], foot[1][1], 1.45, { tone: 'thin' });
  }, { gap: [2.8, 4.9], size: [3.7, 0.8], room: 0.9 });
}

/** SAP Fieldglass: four homepages, one to a role, each with its banner. In front, the last. */
export function sap(d: Hand): void {
  const at = (i: number): Point => [5.7 + i * 39.1, 27.5 + i * 5.96], page = (i: number): Point[] => { const [x, y] = at(i); return round(x, y, x + 63.4, y + 55, 1.3); };
  /** The banner: a row of wheat, seen from the side. */
  const banner = (i: number) => { const [x, y] = at(i); for (let u = x + 4.4; u < x + 61.6; u += 1.62) d.grain(u, y + 5.8 + d.j(0.25), 4.7 + d.j(0.5), 0.6, LEAN + d.j(0.09), { tone: 'hue' }); };
  const rows = (x0: number, x1: number, ys: number[], look: Look = { tone: 'thin' }) => ys.forEach((y) => d.words([x0, y], [x1 - 2.6 * d.r(), y], 1.3, look));
  const face = (x: number, y: number) => d.box(round(x - 2.7, y - 2.7, x + 2.7, y + 2.7, 2.7), { w: 0.7, wob: 0.2 });
  // one thing from each: what is waiting, the workers, the spending
  const says = [
    () => { face(16.4, 50.2); rows(24, 40, [48, 52.4]); rows(12, 40, [64, 69, 74], {}); },
    () => { rows(50, 62, [54, 58.4]); face(70, 56.2); rows(50.4, 79, [70, 75, 80], {}); },
    () => { rows(89.4, 101, [60, 64.4]); rows(106, 119, [60, 64.4]); d.line([89, 87.6, 94, 87, 98.4, 86.4, 101.4, 84, 104.2, 79.6, 107.4, 85, 118, 85.6], { w: 0.75, wob: 0.2 }); },
  ];
  for (let i = 0; i < 3; i++) {
    const [x, y] = at(i), next = page(i + 1);
    d.off([next], () => { d.box(page(i), { w: 0.85, wob: 0.5 }); banner(i); says[i](); });
  }
  const [x, y] = at(3), text: [Point, Point][] = [];
  for (const v of [66, 71]) text.push([[128.4, v], [148, v]]);
  for (const v of [66, 71]) text.push([[158, v], [178, v]]);
  for (const v of [84.4, 89.4, 94.4]) text.push([[158, v], [180, v]]);
  const ring = round(132, 82.2, 144.4, 94.6, 6.2);
  d.front(page(3), down(y - 4, y + 57), [rect(x + 3.4, y + 3, x + 62.2, y + 8.8), ring, block(128, 65, 149, 72), block(157.6, 65, 179, 72), block(157.6, 83.4, 181, 95.4)], () => {
    banner(3);
    for (const [a, b] of text) d.words(a, b, 1.35);
    // the donut, as a wreath
    for (let i = 0; i < 18; i++) { const t = -1.4 + (i / 18) * Math.PI * 2; d.grain(138.2 + Math.cos(t) * 4.7, 88.4 + Math.sin(t) * 4.7, 2.6, 0.62, t + Math.PI / 2 + 0.3 + Math.PI / 2 - Math.PI / 2, { tone: i < 11 ? 'ink' : 'thin' }); }
  }, { gap: [2.5, 4], size: [3.1, 0.72], room: 0.9 });
}

/** The Playground: a hand of six cards, each with its mark. In front, the last: the button being held. */
export function playground(d: Hand): void {
  // a card's own places (60 × 95), on the hand: card i is turned (i − 2.5) · 5.4° about one point below the picture
  type Place = (u: number, v: number) => Point;
  const turnOf = (i: number) => ((i - 2.5) * 5.4 * Math.PI) / 180;
  const card = (i: number): Place => { const a = turnOf(i), c = Math.cos(a), s = Math.sin(a), k = 50.3 / 60; return (u, v) => { const x = -25.15 + u * k, y = 16.8 + v * k - 338.4; return [96 + x * c - y * s, 338.4 + x * s + y * c]; }; };
  const on = (q: Place, P: Point[]): Point[] => P.map(([u, v]) => q(u, v)), cards = [0, 1, 2, 3, 4, 5], face = (i: number) => on(card(i), round(0, 0, 60, 95, 4.4));
  const name = (q: Place) => { d.words(q(7, 74), q(38, 74), 1.5); d.words(q(7, 83), q(26, 83), 1.3, { tone: 'thin' }); };
  const marks: ((q: Place, i: number) => void)[] = [
    (q) => { // the canvas film: four windows, one playing
      for (const [u, v] of [[9.5, 13], [24, 13], [9.5, 35], [24, 35]]) d.box(on(q, rect(u + 0.5, v + 0.5, u + 11.5, v + 16.5)), { w: 0.65, wob: 0.4 });
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) d.grain(...q(26.6 + c * 3.4, 38 + r * 3.7), 2.6, 0.58, turnOf(0) + LEAN + d.j(0.1));
    },
    (q) => { // blueprint: the speaker's dots, as loud as they are
      for (let k = 0; k < 42; k++) { const c = Math.floor(k / 7), r = k % 7, loud = Math.exp(-(((r - (3 + 1.7 * Math.sin(c * 1.15))) / 1.15) ** 2)); d.dot(...q(9 + c * 8, 9 + r * 8), 0.5 + 1.15 * loud, { tone: 'hue' }); }
    },
    (q) => { // a message
      d.line(on(q, [...round(10, 15, 50, 44, 5.5).slice(9, 18), [27, 44], [18, 52], [18, 44], ...round(10, 15, 50, 44, 5.5).slice(18), ...round(10, 15, 50, 44, 5.5).slice(0, 10)]).flat(), { w: 0.75, wob: 0.4, end: 1 });
      d.words(q(16, 25), q(42, 25), 1.5).words(q(16, 34), q(36, 34), 1.5);
    },
    (q, i) => { // three bars
      for (const [u, h] of [[15.5, 20], [25.5, 27], [35.5, 38]]) d.ear(q(u, 52), q(u + h * 0.1, 52 - h), 2.2);
      d.line(on(q, [[8, 52.8], [48, 52.8]]).flat(), { w: 0.6, wob: 0.3 }); void i;
    },
    (q) => { // a letter
      d.line(on(q, [[8.6, 44], [28, 20.6]]).flat(), { w: 0.7, wob: 0.3 }).line(on(q, [[28.2, 20.6], [28.8, 44]]).flat(), { w: 2.1, wob: 0.2, end: 1 });
      for (const [a, b, v] of [[16, 28, 36.6], [5.6, 12.4, 44.2], [23.6, 33.4, 44.2]]) d.line(on(q, [[a, v], [b, v]]).flat(), { w: 0.55, wob: 0.2 });
    },
  ];
  marks.forEach((mark, i) => {
    const q = card(i);
    // what the next card lies over; a mark that would be cut by it is left out by where it stands
    d.off(cards.slice(i + 1).flatMap((n) => [face(n), on(card(n), rect(1, -9, 69, 104))]), () => { d.box(face(i), { w: 0.85, wob: 0.5, tone: i === 1 ? 'hue' : 'ink' }); mark(q, i); name(q); });
  });
  const q = card(5), a = turnOf(5), button = on(q, round(9, 23, 51, 40, 6)), held = on(q, round(11.4, 25.4, 36, 37.6, 4));
  d.front(face(5), (x, y) => (y - 14) / 88, [button, line(q(9, 48.2), q(34, 48.2), 10), on(q, rect(6, 72, 39, 85))], () => {
    d.box(button, { w: 0.7, wob: 0.3 });
    // how long it has been held
    for (let k = 0; k < 9; k++) for (let r = 0; r < 3; r++) { const p = q(14 + k * 2.7, 28 + r * 3.5); if (inside(held, p[0], p[1])) d.grain(p[0], p[1], 2.6, 0.62, a + LEAN + d.j(0.08)); }
    cards.forEach((k) => d.grain(...q(11 + k * 4.22, 48.2), 4.6, 0.55, a + 0.03, { tone: k < 4 ? 'ink' : 'thin' }));
    name(q);
  }, { gap: [2.6, 4.4], size: [3.4, 0.76], room: 0.9 });
}

export const drawings: Record<string, { draw: (d: Hand) => void; seed: number; hue: string; light: string }> = {
  'control-hub-agentic': { draw: workflows, seed: 3, hue: '#1f7cf0', light: '#6db4ff' },
  chai: { draw: chai, seed: 4, hue: '#0596aa', light: '#4cc3cf' },
  zao: { draw: zao, seed: 5, hue: '#9a8f73', light: '#cdc2a4' },
  ebb: { draw: ebb, seed: 6, hue: '#5b8a9d', light: '#a8cbd6' },
  'sap-fieldglass': { draw: sap, seed: 7, hue: '#5b3cf0', light: '#a393ff' },
  playground: { draw: playground, seed: 8, hue: '#3a58c4', light: '#8ea6ff' },
};
