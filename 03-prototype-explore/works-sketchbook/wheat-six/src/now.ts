/**
 * Now: the drawings that were on the site before Line and wash (commit 8597cc2), kept so they can be built.
 *
 * The works page's sketches: one drawing per project, made with one thick
 * brush, after John Hejduk's sketchbooks.
 *
 * Rule: one thing on each cover is one filled shape, and what it says is left
 * open in it. The rest is a few strokes of the same brush, and one colour,
 * taken from the cover, only where the cover has it. Everything is measured
 * off the real cover (192 × 120 cover units, 1 unit = 10 px of it), so when
 * the cover is rubbed in it lands on the drawing.
 *
 * The bigger the filled shape, the thinner its ink (`strength`), so no drawing
 * outweighs the others.
 *
 * Drawn in 03-prototype-explore/works-sketchbook/brush-six/ (Lighter, December
 * 2026), where the decisions and the rejected options are written down.
 */
import { lerp } from '../../../../site/src/interactions/motion';
import { hash, type Brush, type Point } from '../../../../site/src/interactions/sketchBrush';
import { band, cut, EVEN, fill, FLAT, LINE, rect, round, write } from './shapes';

export interface Sketch {
  /** Keeps the drawing the same drawing every time it is made. */
  seed: number;
  /** The one colour, from the cover, and how strong it is laid. */
  hue: string;
  full: number;
  /** The filled shape's area, less what is left open in it, in square units (measured). */
  area: number;
  draw: (d: Brush) => void;
}

/** The brush's ink, one colour for every sketch (chosen by Yankun, 2026-12-17). Between --ink and --ink-soft. */
export const SKETCH_INK = '#23326c';
/** The same ink thinned, for the filled shape: a little bluer, so it stays blue when the paper comes through. */
export const SKETCH_THIN = '#273a86';

/** How strong a filled shape's ink is: 0.98 for the smallest, then down with the shape's side. */
export const strength = ({ area }: Sketch): number => (0.98 * Math.sqrt(2315 / area)) / 0.82;

/** Which project is in which place: three to a page, left page first. ZAO closes the left page, Ebb opens the right. */
export const SKETCH_ORDER = ['control-hub-agentic', 'chai', 'zao', 'ebb', 'sap-fieldglass', 'playground'];

/** A little past the cover's foot: where things that go on past it are cut off. */
const FOOT = 121.5;

/** Control Hub Workflows. The top sheet, where the assistant sets out its plan, is filled in. Under it, the edges of the other four. */
function workflows(d: Brush) {
  const L: Point = [45.5, 36], T: Point = [118, 6.4], R: Point = [151.6, 29.6], B: Point = [82, 60.4];
  // along the sheet's front edge (u), and back from it (v)
  const go = ([x, y]: Point, u: number, v = 0): Point => [x + 0.916 * u - 0.836 * v, y - 0.4 * u - 0.549 * v];
  // the other four, back to front: from the left corner to the front one and up to the right
  [69, 51.4, 34.2, 17.1].forEach((s, i) => {
    const w = 3 + i * 0.15;
    d.off([[L, T, R, B]]);
    if (i === 0) d.line([45.5, 36 + s, 70, 121.6], { ...LINE, w }).line([112, 116.4, 151.6, 29.4 + s], { ...LINE, w });
    else d.line([L[0], L[1] + s, B[0], B[1] + s, R[0], R[1] + s], { ...LINE, w, wob: 0.6 });
    d.line([L[0], L[1] + s, L[0] + 11, L[1] + s - 4.6], { ...LINE, w: w - 0.8, tail: 0.6 });
    d.line([R[0], R[1] + s, R[0] - 9, R[1] + s - 6.2], { ...LINE, w: w - 0.8, tail: 0.6 });
    d.anywhere();
  });
  // the button that waits for a yes
  d.line([76.4, 103.4, 92.6, 97.2], { ...FLAT, w: 2.8 });
  const front: Point = [88, 53];
  const bars = [3.6, 5, 4.4, 5.4, 4.8, 6.2].map((h, i) => {
    const a = go([93.8, 53], i * 5.6), b = go(a, 3.7);
    return cut([a, b, go(b, 0, h), go(a, 0, h)], 0.15);
  });
  const words = [band(71.6, 37.4, 104, 23.3, 1.9, 0.85), band(76.2, 41, 108.4, 27, 1.9, 0.85), band(81, 44.6, 100, 36.3, 1.9, 0.85)];
  d.within(bars).line([...front, ...go(front, 44)], { l: 'hue', w: 15, p: 1, dry: 0.1, head: 0, tail: 1 });
  fill(d, [L, T, R, B], [...bars, ...words, band(87.2, 49.4, 130.8, 31.3, 2.4), band(57.4, 31.2, 91.6, 54.2, 1), band(87, 18.6, 99, 13.7, 1.8)], { dir: Math.atan2(-0.4, 0.916), w: 12.5 });
}

/** Control Hub AI Assistant. The assistant is filled in, its chart open on a card of its own. The report beside it is a few strokes. */
function chai(d: Brush) {
  const card = cut(rect(117.6, 80, 183.6, FOOT + 9), 0.4);
  const bars = [[135.3, 142.1, 94.7], [146.9, 153.6, 101], [158.5, 165.2, 98.9], [170.1, 176.8, 100.2]].map(([x0, x1, y]) => cut(rect(x0, y, x1, FOOT + 9), 0.35));
  d.within(bars).line([132, 108, 181, 106.4], { l: 'hue', w: 36, p: 1, dry: 0.12, head: 0, tail: 1 }).anywhere();
  d.line([128.6, 86, 128.4, FOOT], { ...LINE, w: 1.9 });
  // the report: its corner, its title, three lines, and the tops of its bars
  d.line([10, 19.8, 104, 18.4], { ...LINE, w: 3.6 }).line([11.8, 18, 11.4, 122], { ...LINE, w: 3.4 });
  d.line([36, 38.2, 98, 37.6], { ...LINE, w: 5.6, flat: true, tail: 1, scrape: 1 });
  for (const [y, x1] of [[55, 98], [65.4, 84], [75.8, 98]]) write(d, 39, x1, y, { w: 2.5, scrape: 0.7 });
  for (const [x0, x1, y] of [[47.6, 57.3, 113.4], [58.6, 68.3, 108.3], [80.6, 90.3, 113.4], [91.5, 101.2, 118.6]]) {
    d.line([(x0 + x1) / 2, y, (x0 + x1) / 2 + 0.3, FOOT + 1.5], { ...FLAT, w: x1 - x0 + 0.2, wob: 0.3 });
  }
  fill(d, rect(108.3, 6.5, 191.4, FOOT + 0.6), [
    card, cut(rect(115.6, 34, 184.6, 38.8), 0.4), band(116, 45, 172, 45, 1.7, 0.95), cut(rect(116, 9.6, 143, 12.4), 0.3),
    [187.2, 11.2, 2.3, 2.3], [119.6, 59.6, 4.2, 4.2],
    band(128, 57.6, 176, 57.6, 1.8, 0.95), band(128, 63.4, 166, 63.4, 1.8, 0.95), band(116, 72, 180, 72, 1.8, 0.95),
  ], { w: 16.4, runs: true });
  d.line([119.4, 59.4, 120, 59.8], { ...EVEN, w: 2.8 });
}

/** ZAO. The drawing of the system's parts is filled in, and the sheet the parts stand on is left open. Above it, the title and the bracket set. */
function zao(d: Brush) {
  d.line([16.6, 7.8, 175.6, 7], { ...LINE, w: 3.4 }).line([17.8, 6.4, 17.4, 122], { ...LINE, w: 3.4 }).line([174.2, 6.4, 174.5, 122], { ...LINE, w: 3.4 });
  const title = { ...LINE, w: 4.4, flat: true, tail: 1, scrape: 0.9 };
  d.line([49, 20.6, 101, 20.2], title).line([49, 27.2, 89, 26.8], title);
  d.line([48.8, 39.8, 65, 39.8], { ...FLAT, w: 3.8 }).line([28.2, 21.3, 44.8, 21.3], { ...FLAT, w: 3 });
  [31.7, 38.8, 46, 53.2, 63.7, 70.7, 77.9, 85, 92.2, 99.3, 106.5, 113.7].forEach((y, i) => d.line([29, y, 34.5 + 4.6 * hash(i + 3), y], { ...LINE, w: i === 4 ? 2.2 : 1.7, tail: 0.8 }));
  // the bracket set, each part a stroke as wide as it is
  for (const [x0, x1, y, w] of [[139.4, 164.2, 19.9, 3.7], [142, 161.6, 24.7, 3.9], [145, 158.6, 29.5, 3.7], [148.2, 155.4, 34, 3.8]]) d.line([x0, y, x1, y], { ...FLAT, w, wob: 0.4 });
  const base: Point[] = [[65.4, 100.6], [123.6, 76.6], [149, 98], [90.5, 124]];
  const parts = [cut([[70.4, 97.4], [88, 90.6], [99, 99.8], [80.6, 107.6]], 0.2), cut([[89, 90.2], [108.4, 82.2], [119, 91], [100, 99.2]], 0.2)];
  d.within(parts).line([66, 103, 122, 80], { l: 'hue', w: 30, p: 1, dry: 0.1, head: 0, tail: 1 });
  // what is written on the sheet, in front of the parts
  d.off([...parts, rect(40, FOOT, 170, 140)]);
  for (const [a, b, c, e] of [[86, 111, 112, 100.2], [91, 114.6, 124, 101]]) {
    const Q: number[] = [];
    for (let i = 0; i <= 8; i++) Q.push(lerp(a, c, i / 8), lerp(b, e, i / 8) + Math.sin(i * 1.7) * 0.9);
    d.line(Q, { ...LINE, w: 1.8, curve: true, wob: 0.3 });
  }
  d.line([122.8, 87.2, 131, 84], { ...FLAT, w: 2.6 }).anywhere();
  fill(d, rect(48.7, 53.5, 164.5, FOOT + 0.6), [
    cut(base, 0.3), band(64.8, 81.6, 122.6, 58.6, 1.5), band(122.6, 58.6, 149, 80, 1.5), cut([[118, 67.4], [127.2, 63.8], [131, 67], [121.8, 70.9]], 0.2),
  ], { w: 16.6, runs: true });
  d.ring(81.7, 99.6, 4, 3.4, { ...EVEN, w: 1.8, n: 1.05, j: 0.1 });
}

/** Ebb. The pause is filled in: three breaths, then in. The other phone, and two strokes of the wash they lie on. */
function ebb(d: Brush) {
  const phone = round(40.8, 7.6, 87, 104.6, 9.6), pause = round(99.8, 17, 146.9, 114, 9.6), wash = { l: 'hue' as const, p: 1, head: 0, tail: 1, dry: 0.7, curve: true };
  d.off([phone, pause]);
  d.line([80, 15, 104, 7, 132, 9, 160, 21, 193, 26], { ...wash, w: 25 }).line([0, 88, 16, 101, 42, 109, 74, 108, 106, 97], { ...wash, w: 27 });
  d.anywhere();
  d.line([...phone, phone[0]].flat(), { ...EVEN, w: 3.5, wob: 0.6 }).line([59.4, 13.1, 68.4, 13.1], { ...EVEN, w: 4 });
  [0, 0, 1, 0, 1, 0, 0, 1, 0, 0].forEach((low, i) => {
    const x = [45.7, 49, 52.3, 55.7, 59, 62.3, 65.6, 69, 72.3, 75.6][i];
    d.line([x, 31 + low * 2.5, x, 34.6 + low * 2.5], { ...FLAT, w: 1.7, wob: 0.2 });
  });
  d.line([79, 29.6, 79, 35.6], { ...FLAT, w: 2.2, wob: 0.2 });
  // 15 and 9, as the phone has them
  const digit = { ...EVEN, w: 1.5, wob: 0.2 };
  d.line([45.8, 43.6, 46.8, 42.9, 46.8, 47], digit).line([51, 43, 49.1, 43, 48.9, 44.8, 50.4, 44.7, 51.3, 45.6, 50.7, 46.7, 48.8, 46.9], digit);
  d.ring(66.9, 44.2, 1.2, 1.3, { ...digit, n: 1.05, j: 0 }).line([68.2, 44.2, 67.9, 45.8, 66.6, 47.1], digit);
  write(d, 46, 78, 57.4);
  write(d, 46, 63, 63.2);
  for (const [x, y] of [[52, 74], [55, 79.6], [53, 85.2]]) d.line([45.6, y, x, y], { ...LINE, w: 2 });
  fill(d, pause, [
    round(116.6, 20.5, 130.2, 24.5, 2), band(104.6, 47.2, 130.6, 47.2, 3.2), band(104.6, 53.4, 118, 53.4, 3.2),
    ...[105.2, 108.6, 112, 115.4].map((x, i) => band(x, i % 2 ? 74.6 : 72.8, x, i % 2 ? 78 : 76.2, 1.5)),
    band(118.4, 73.9, 138.6, 73.9, 1.9, 2.1, 0.86), band(104.6, 95.6, 112.8, 95.6, 2), band(104.6, 102.6, 111.8, 102.6, 2),
  ], { w: 15.7 });
}

/** SAP Fieldglass. Four homepages, one to a role. The one in front is filled in; what tells them apart, the banner, is the colour. */
function sap(d: Brush) {
  const at = (i: number): Point => [5.7 + i * 39.1, 27.5 + i * 5.96];
  const page = (i: number): Point[] => { const [x, y] = at(i); return rect(x, y, x + 63.4, y + 55); };
  const banner = (i: number) => { const [x, y] = at(i); return cut(rect(x + 3.6, y + 3.2, x + 62, y + 8.6), 0.3); };
  for (let i = 0; i < 4; i++) {
    const [x, y] = at(i), front = page(i + 1).map(([a, b]): Point => [a - 1, b - 1]), edge = { ...LINE, w: 3 };
    d.within([banner(i)], i < 3 ? [front] : []).line([x + 2, y + 6, x + 64, y + 5.8], { l: 'hue', w: 9, p: 1, dry: 0.1, head: 0, tail: 1 });
    d.anywhere();
    if (i === 3) break;
    d.off([front]);
    d.line([x - 0.6, y + 0.4, x + 63.8, y], edge).line([x + 0.4, y - 0.8, x, y + 55.4], edge).line([x - 0.6, y + 55, x + 44, y + 55.4], edge).line([x + 63.2, y, x + 63.4, y + 12], edge);
    d.anywhere();
  }
  // one thing from each: what is waiting, the workers, the spending
  const dot = (x: number, y: number, w: number) => d.line([x - 0.2, y, x + 0.2, y], { ...EVEN, w });
  const rows = (x0: number, x1: number, ys: number[], w = 1.8) => ys.forEach((y, i) => d.line([x0, y, x1 - 2.4 * hash(y + i), y], { ...LINE, w }));
  const dots = (x: number, ys: number[]) => ys.forEach((y) => dot(x, y, 2.6));
  dot(16.3, 50, 5.4);
  d.line([13, 56.6, 19.6, 56.6], { ...FLAT, w: 2.4 });
  dots(25.9, [46.8, 50.8, 54.6]); rows(29, 35, [46.8, 50.8, 54.6]); rows(10, 37, [69.2, 73.2, 77], 2);
  rows(50, 61, [51.4, 54.6, 57.8]);
  dot(70.2, 55.8, 5.4);
  d.line([67.6, 63.2, 73, 63.2], { ...FLAT, w: 2.4 });
  dots(49.9, [75, 79, 82.8]); rows(54, 75, [75, 79, 82.8], 2);
  rows(90, 99.6, [58, 61.4, 64.8]);
  dots(104.1, [58.8, 62.6, 66.4]); rows(107.4, 114, [58.8, 62.6, 66.4]);
  d.line([98.4, 85, 101.4, 83.6, 104.2, 80.6, 107.4, 84.2], { ...LINE, w: 2.4, wob: 0.3 });
  fill(d, page(3), [
    banner(3), [140.6, 88.2, 4.9, 4.9],
    ...[63.2, 67.2, 71.2].flatMap((y) => [band(128, y, 139.4, y, 1.5), band(142.4, y, 147.4, y, 1.5)]),
    ...[64, 70.4, 76.6].map((y) => band(159.6, y, 171, y, 1.6, 0.5)),
    ...[84, 88, 92].map((y) => band(156.8, y, 164, y, 1.5)), ...[86, 89.6, 93].map((y) => band(171.6, y, 179.4, y, 1.4)),
  ], { w: 15.8 });
  dot(140.6, 88.2, 4.4);
}

/** The Playground. A hand of six cards, each with its mark. The last one is filled in: the button being held. */
function playground(d: Brush) {
  // a card's own places (60 × 95), on the hand: card i is turned (i − 2.5) · 5.4° about one point below the picture
  type Place = (u: number, v: number) => Point;
  const card = (i: number): Place => {
    const a = ((i - 2.5) * 5.4 * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), k = 50.3 / 60;
    return (u, v) => { const x = -25.15 + u * k, y = 16.8 + v * k - 338.4; return [96 + x * c - y * s, 338.4 + x * s + y * c]; };
  };
  const on = (q: Place, P: Point[]): Point[] => P.map(([u, v]) => q(u, v));
  const line = (q: Place, P: Point[], o: Parameters<Brush['line']>[1]) => d.line(on(q, P).flat(), o);
  const cards = [0, 1, 2, 3, 4, 5], face = (i: number) => on(card(i), round(0, 0, 60, 95, 4.4));
  // what lies over card i: the cards after it, and a little room round them
  const over = (i: number) => {
    const after = cards.slice(i + 1).map(card);
    return [...after.map((q) => on(q, round(-1.4, -1.4, 61.4, 96.4, 5))), ...after.map((q) => on(q, rect(5, -9, 69, 104)))];
  };
  const marks: ((q: Place) => void)[] = [
    (q) => { // the canvas film: four windows, one playing
      for (const [u, v] of [[9.5, 13], [24, 13], [9.5, 35]]) { const b = rect(u + 0.8, v + 0.8, u + 11.2, v + 16.2); line(q, [...b, b[0]], { ...EVEN, w: 2, wob: 0.3 }); }
      line(q, [[30, 35], [30, 52]], { ...FLAT, w: 10 });
    },
    () => undefined,
    (q) => { // a message
      line(q, [[46, 15], ...round(10, 15, 50, 44, 5.5).slice(27).reverse(), [10, 38.5], [10.6, 41.4], [12.4, 43.2], [15.5, 44], [18, 44], [18, 52], [27, 44], [46, 44]], { ...LINE, w: 2.4, wob: 0.3 });
      for (const u of [21, 30]) line(q, [[u - 0.2, 29.5], [u + 0.2, 29.5]], { ...EVEN, w: 4.8 });
    },
    (q) => { // three bars
      for (const [u, h] of [[15.5, 20], [25.5, 27], [35.5, 38]]) line(q, [[u, 52 - h], [u, 52]], { ...FLAT, w: 6 });
      line(q, [[8, 52.6], [51, 52.6]], { ...LINE, w: 1.9 });
    },
    (q) => { // a letter
      line(q, [[8.6, 44], [28, 21.6]], { ...LINE, w: 2.2, wob: 0.4 });
      line(q, [[28.4, 21], [28.6, 44]], { ...EVEN, w: 3.8, wob: 0.3 });
      for (const [a, b, v] of [[16, 28, 36.6], [5.6, 12.4, 44.2], [23.6, 33.4, 44.2]]) line(q, [[a, v], [b, v]], { ...LINE, w: 1.9 });
    },
  ];
  marks.forEach((mark, i) => {
    const q = card(i), F = face(i);
    if (i === 1) { // blueprint: the colour, with the loud dots of its speaker left open
      const dots: [number, number, number, number][] = [];
      for (let k = 0; k < 42; k++) {
        const c = Math.floor(k / 7), r = k % 7, loud = Math.exp(-(((r - (3 + 1.7 * Math.sin(c * 1.15))) / 1.15) ** 2));
        if (loud > 0.18) dots.push([...q(10 + c * 8, 9 + r * 8), 0.9 + 2.1 * loud, 0.9 + 2.1 * loud]);
      }
      d.within([cut(F, 0.25)], [...dots, ...over(1), band(...q(6, 72), ...q(34, 72), 1.7), band(...q(6, 81), ...q(21, 81), 1.7)]);
      for (const u of [6, 21, 36]) line(q, [[u, -2], [u, 108]], { l: 'hue', w: 15, p: 1, dry: 0.06, head: 0, tail: 1 });
      d.anywhere();
      return;
    }
    d.off(over(i));
    d.line([...F, F[0]].flat(), { ...EVEN, w: 2.9, wob: 0.5 });
    for (const [b, v] of [[34, 72], [21, 81]]) line(q, [[6, v], [b, v]], { ...LINE, w: 1.8 });
    mark(q);
    d.anywhere();
  });
  const q = card(5), turn = (13.5 * Math.PI) / 180;
  const ticks = cards.map((k) => band(...q(11 + k * 4.22, 45), ...q(11 + k * 4.22, 51.4), 1.5));
  fill(d, face(5), [on(q, round(9, 23, 51, 40, 4.5)), ...ticks, band(...q(6, 72), ...q(34, 72), 2), band(...q(6, 81), ...q(21, 81), 2)], { dir: Math.PI / 2 + turn, w: 14.6, a: 0.3 });
  // what is left of the hold
  fill(d, on(q, round(35, 25.2, 48.8, 37.8, 2.8)), [], { dir: turn, w: 6, a: 0.1, solid: true });
}

export const sketches: Record<string, Sketch> = {
  'control-hub-agentic': { seed: 3, hue: '#2b8bff', full: 1.3, area: 2315, draw: workflows },
  chai: { seed: 4, hue: '#06a0b4', full: 0.95, area: 5953, draw: chai },
  zao: { seed: 5, hue: '#a79d83', full: 0.95, area: 5823, draw: zao },
  ebb: { seed: 6, hue: '#5b8a9d', full: 0.95, area: 4195, draw: ebb },
  'sap-fieldglass': { seed: 7, hue: '#5b3cf0', full: 1.05, area: 2905, draw: sap },
  playground: { seed: 8, hue: '#3a58c4', full: 0.95, area: 3392, draw: playground },
};
