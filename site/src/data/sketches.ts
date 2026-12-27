/**
 * The works page's sketches: one drawing per project, in line and wash, by the
 * hand that drew the notebook's cover.
 *
 * Rule: a loose brush first, then an exact pen (`sketchHand.ts` has the rules
 * for the two). One thing on each cover is in front, and it has the shade. The
 * one colour is the cover's own, only where the cover has it. Everything is
 * measured off the real cover (192 × 120 cover units, 1 unit = 10 px of it), so
 * when the cover is rubbed in it lands on the drawing.
 *
 * Drawn in 03-prototype-explore/works-sketchbook/wheat-six/ (Line and wash,
 * December 2026), where the decisions and the other versions are written down.
 */
import { lerp } from '../interactions/motion';
import type { Point } from '../interactions/sketchBrush';
import type { Hand } from '../interactions/sketchHand';
import type { PenLine } from '../interactions/sketchPen';
import { cut, EVEN, FLAT, rect, round } from '../interactions/sketchShapes';

export interface Sketch {
  /** Keeps the drawing the same drawing every time it is made. */
  seed: number;
  /** The one colour, from the cover, and how strong it is laid. */
  hue: string;
  full: number;
  draw: (d: Hand) => void;
}

/** The ink, one colour for every sketch (chosen by Yankun, 2026-12-17). Between --ink and --ink-soft. */
export const SKETCH_INK = '#23326c';
/** The same ink thinned, for the shade: a little bluer, so it stays blue when the paper comes through. */
export const SKETCH_THIN = '#273a86';
/** How strong the shade is laid, the same on all six: the pen has to read on it. */
export const SKETCH_SHADE = 0.5;
/** The pen's ink for the smallest print. */
export const SKETCH_SMALL = '#7680a8';

/** Which project is in which place: three to a page, left page first. ZAO closes the left page, Ebb opens the right. */
export const SKETCH_ORDER = ['control-hub-agentic', 'chai', 'zao', 'ebb', 'sap-fieldglass', 'playground'];

/** A little past the cover's foot: where things that go on past it are cut off. */
const FOOT = 121;

/** Control Hub Workflows. In front, the top sheet, with the assistant's plan and its chart; under it, the other four. */
function workflows(d: Hand) {
  const { brush, pen } = d, L: Point = [45.5, 36], T: Point = [118, 6.4], R: Point = [151.6, 29.6], B: Point = [82, 60.4], top = [L, T, R, B];
  // along a sheet's front edge (u), and back from it (v)
  const go = ([x, y]: Point, u: number, v = 0): Point => [x + 0.916 * u - 0.836 * v, y - 0.4 * u - 0.549 * v];
  const drop = ([x, y]: Point, s: number): Point => [x, y + s], mid = (a: Point, b: Point, t: number): Point => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  // how far down the other four are, back to front, and the sheet over each
  const S = [69, 51.4, 34.2, 17.1], over = [51.4, 34.2, 17.1, 0], sheet = (s: number) => top.map((p) => drop(p, s)), below = rect(-20, FOOT, 220, 160);
  // the shade each sheet throws on the one under it: one stroke along its front
  S.forEach((s, i) => {
    const b = drop(B, over[i] + 4.2), l = drop(L, over[i] + 4.2);
    brush.within([sheet(s).map(([x, y]): Point => [x + 0.6, y + 0.2])], [sheet(over[i]), below]);
    brush.line([...go(l, -4, 2.4), ...mid(l, b, 0.5), ...go(b, 2, -2)], { ...FLAT, l: 'fill', w: 7, p: 0.95, dry: 0.95, wob: 0.6 }).anywhere();
  });
  S.forEach((s, i) => {
    const l = drop(L, s), b = drop(B, s), r = drop(R, s);
    pen.off([sheet(over[i]), below], () => {
      if (i === 0) pen.line([...l, ...mid(l, b, 0.42)], { w: 0.85 }).line([...r, ...mid(r, b, 0.62)], { w: 0.85 });
      else pen.line([...l, ...b, ...r], { w: 0.9, end: 1 });
      pen.line([...l, ...go(l, 12)], { w: 0.7, end: 0.3 }).line([...r, ...go(r, 0, 8)], { w: 0.7, end: 0.3 });
    });
  });
  // what the four say: three cards, a field, a line
  const on = (s: number, u: number, v: number): Point => go(drop(B, s), u, v);
  const card = (s: number, u: number, v: number, w: number, h: number): Point[] => [on(s, u, v), on(s, u + w, v), on(s, u + w, v + h), on(s, u, v + h)];
  pen.off([top], () => { for (const u of [6, 29, 52]) pen.box(card(17.1, u, 1.8, 18, 11), { w: 0.55 }); });
  pen.off([sheet(17.1)], () => { pen.box(card(34.2, 8, 3, 48, 3.6), { w: 0.55 }); });
  pen.off([sheet(34.2)], () => { d.writing(on(51.4, 30, 5), on(51.4, 56, 5), { w: 0.7 }); });
  // the button that waits for a yes
  d.heading(on(69, 48, 4), on(69, 63, 4), 2.8, { scrape: 0.5 });
  // the top sheet: its shade, its chart, its list and its plan
  const a: Point = [72.6, 36.4], near: Point = [0.5, 0.4], foot: Point = [78, 57];
  const bars = [5, 6.6, 5.8, 7.8, 7, 9.6].map((h, i) => { const p = go([92.6, 54.6], i * 6.1), q = go(p, 3.9); return [p, q, go(q, 0, h), go(p, 0, h)]; });
  d.shade(top, bars.map((P) => cut(P.map(([x, y]): Point => [x + near[0], y + near[1]]), 0.25)), { dir: Math.atan2(-0.4, 0.916), w: 12 });
  d.sweep(bars, [...foot, ...go(foot, 66)], 26, { l: 'hue', step: near });
  for (const P of bars) pen.box(P, { w: 0.5, wob: 0.3 });
  pen.box(top, { w: 0.9 }).line([...go(L, 12), ...go(B, 12)], { w: 0.55 });
  for (const t of [0.2, 0.36, 0.52, 0.68]) { const p = go(mid(L, B, t), 3); pen.words(p, go(p, 6.4), 1.05); }
  d.heading(go(a, 0, 7.4), go(a, 24, 7.4), 2.6);
  d.writing(go(a, 0, 1), go(a, 37, 1), { w: 0.75, amp: 0.8 }).writing(go(a, 0, -4), go(a, 26, -4), { w: 0.75, amp: 0.8 });
}

/** Control Hub AI Assistant. A report, and in front of it the assistant, answering with a chart. */
function chai(d: Hand) {
  const { brush, pen } = d, panel: Point[] = [[107.8, FOOT], ...round(107.8, 6.4, 191.6, 160, 4.4).slice(27), [191.6, 6.4], [191.6, FOOT]];
  const card = rect(117.6, 80, 183.6, FOOT + 9);
  // a bar goes on past the foot, so it has no lower edge
  type Bar = [x0: number, x1: number, y: number];
  const edge = ([x0, x1, y]: Bar) => pen.line([x0, FOOT, x0, y, x1, y, x1, FOOT], { w: 0.65, end: 1, wob: 0.5 });
  // the report: its edge, its title, four lines, and the tops of its bars
  pen.off([rect(107.8, 5, 200, 140)], () => {
    pen.line([11.2, FOOT, 11, 22.4, 11.6, 19.9, 13.8, 19.1, 109, 18.8], { w: 0.9 }).line([13.6, 29.8, 109, 29.6], { w: 0.5 });
    for (const [y, x] of [[56, 104], [64, 86], [75.6, 104], [83.6, 96]]) d.writing([39.8, y], [x, y - 0.2], { w: 0.8 });
  });
  d.heading([36, 38.4], [100, 38], 4.6);
  const small: Bar[] = [[47.6, 57.3, 111.4], [58.6, 68.3, 105], [80.6, 90.3, 111.4], [91.5, 101.2, 115.4]];
  small.forEach(edge);
  d.sweep(small.map(([a, b, y]) => rect(a, y, b, FOOT - 0.6)), [38, 113, 112, 112], 24);
  // the assistant: its shade, and its chart on a card of its own
  const bars: Bar[] = [[135.3, 142.1, 94.7], [146.9, 153.6, 101], [158.5, 165.2, 98.9], [170.1, 176.8, 100.2]];
  d.shade(panel, [cut(card, 0.3)], { w: 14, runs: true });
  d.sweep(bars.map(([a, b, y]) => rect(a, y, b, FOOT - 1.6)), [122, 109, 192, 107], 34, { l: 'hue' });
  bars.forEach(edge);
  pen.line(panel.flat(), { w: 0.9, end: 1 }).line([117.6, FOOT, 117.6, 80, 183.6, 80, 183.6, FOOT], { w: 0.6, end: 1 });
  pen.line([128.4, 86, 128.4, FOOT - 0.4, 180, FOOT - 0.6], { w: 0.55, end: 1 });
  d.heading([113, 11.3], [142, 11.2], 2.8);
  pen.line([184.4, 9.4, 187.8, 12.8], { w: 0.6, wob: 0.2 }).line([187.8, 9.4, 184.4, 12.8], { w: 0.6, wob: 0.2 });
  // who asked, and who answers
  brush.line([117.5, 31.4, 117.9, 31.4], { ...EVEN, w: 4.4 });
  pen.box(round(115.6, 53.5, 120, 57.9, 2.2), { w: 0.85, wob: 0.2 });
  d.writing([124, 31.4], [142, 31.4]).writing([115.4, 40], [180, 39.8]).writing([115.4, 46.4], [146, 46.3]);
  d.writing([124, 55.8], [150, 55.7]).writing([115.4, 64.4], [184, 64.2]).writing([115.4, 71.4], [168, 71.2]);
}

/** ZAO. The system's first page. In front, the drawing of its parts, standing on their sheet. */
function zao(d: Hand) {
  const { brush, pen } = d, along = Math.atan2(-0.4, 0.916);
  pen.line([17.4, FOOT, 17.3, 9.4, 18, 7.2, 20.2, 6.5, 171.4, 6.4, 173.6, 7.1, 174.4, 9.4, 174.4, FOOT], { w: 0.95 }).line([17.6, 12.9, 174.2, 12.8], { w: 0.5 });
  d.heading([49, 20.8], [103, 20.4], 4.2).heading([49, 28.2], [90, 27.9], 4.2);
  d.shade(round(48.4, 36.6, 65.6, 42.2, 0.8), [], { w: 7, dir: 0 });
  pen.box(round(48.4, 36.6, 65.6, 42.2, 0.8), { w: 0.65, wob: 0.4 }).box(round(67.8, 36.6, 81, 42.2, 0.8), { w: 0.6, wob: 0.4 });
  pen.words([27, 21], [41, 21], 1.7);
  for (const y of [31.7, 38.9, 46, 53.2, 67, 74.3, 81.4, 88.6, 95.7, 102.9, 110.1]) pen.words([27, y], [33 + 6 * pen.r(), y], 1.3, { tone: 'thin' });
  // the bracket set: one stroke through its four parts, then their edges
  d.sweep([
    [[139.4, 18], [164.2, 18], [164.1, 21.6], [139.5, 21.7]], [[142, 22.6], [161.6, 22.6], [157.8, 26.5], [145.8, 26.5]],
    [[145, 27.6], [158.6, 27.6], [155.2, 31.7], [148.4, 31.7]], [[148, 32.8], [155.6, 32.8], [153.4, 35.9], [150.4, 35.9]],
  ], [152.6, 10, 152.8, 50], 32, { step: [1, 0.9] });
  const part = { w: 0.65, end: 1, wob: 0.4 };
  pen.line([139.4, 18.8, 140.6, 18, 163, 17.9, 164.2, 18.8, 164.1, 21.6, 139.5, 21.7, 139.4, 18.8], { ...part, w: 0.7 });
  pen.line([142, 22, 142.4, 23.6, 145.8, 26.5, 157.8, 26.5, 161.2, 23.6, 161.6, 22], part);
  pen.line([145, 27, 145.4, 28.8, 148.4, 31.7, 155.2, 31.7, 158.2, 28.8, 158.6, 27], part);
  pen.line([148, 32, 148.4, 34.2, 150.4, 35.9, 153.4, 35.9, 155.2, 34.2, 155.6, 32], part);
  // the drawing: the sheet the parts stand on, two parts in the colour, and one lifted off
  const base: Point[] = [[65.4, 100.6], [123.6, 76.6], [149, 98], [90.5, 124]], small: Point[] = [[118, 67.4], [127.2, 63.8], [131, 67], [121.8, 70.9]];
  const one: Point[] = [[70.4, 97.4], [88, 90.6], [99, 99.8], [80.6, 107.6]], two: Point[] = [[89, 90.2], [108.4, 82.2], [119, 91], [100, 99.2]];
  d.shade(rect(48.7, 53.5, 164.5, FOOT + 1), [cut(base, 0.3), cut(small, 0.2)], { w: 14.5, runs: true });
  for (const P of [one, two]) d.shade(P, [], { l: 'hue', w: 9, dir: along, dry: 0.2 });
  pen.line([48.7, FOOT, 48.7, 53.5, 164.5, 53.5, 164.5, FOOT], { w: 0.85, end: 1 });
  pen.off([one, two, small], () => { pen.line([64.8, 82.6, 122.6, 58.6, 149, 80], { w: 0.6, end: 1 }); });
  pen.within(rect(48.7, 53.5, 164.5, FOOT), () => { pen.off([one, two], () => { pen.line([base[3], base[0], base[1], base[2], base[3]].flat(), { w: 0.8, end: 1 }); }); });
  pen.box(small, { w: 0.6, wob: 0.4 }).box(one, { w: 0.65, wob: 0.4 }).box(two, { w: 0.65, wob: 0.4 });
  brush.ring(82, 99.6, 3.9, 3.3, { ...EVEN, w: 1.6, n: 0.76, j: 0.1 });
  d.heading([92.6, 90.8], [107, 84.8], 2, { scrape: 0.6 }).heading([122.4, 87.8], [132, 83.8], 2.2, { scrape: 0.6 });
  d.writing([87, 110.8], [113, 100]).writing([92.6, 115.8], [128, 101.6]);
}

/** Ebb. Two phones on a wash. In front, the pause: three breaths, then in. */
function ebb(d: Hand) {
  const { brush, pen } = d, phone = round(40.8, 7.6, 87, 104.6, 9.6), pause = round(99.8, 17, 146.9, 114, 9.6), island = round(116.6, 20.8, 130.2, 24.3, 1.75);
  const wash = { l: 'hue' as const, p: 1, head: 0, tail: 1, dry: 0.7, curve: true };
  brush.off([phone, pause]);
  brush.line([80, 15, 104, 7, 132, 9, 160, 21, 193, 26], { ...wash, w: 25 }).line([0, 88, 16, 101, 42, 109, 74, 108, 106, 97], { ...wash, w: 27 });
  brush.anywhere();
  d.shade(pause, [island], { w: 12 });
  pen.box(phone, { w: 0.95, wob: 0.5 }).box(round(42.6, 9.4, 85.2, 102.8, 8), { w: 0.5, wob: 0.4 });
  pen.box(pause, { w: 0.95, wob: 0.5 }).box(round(101.6, 18.8, 145.1, 112.2, 8), { w: 0.5, wob: 0.4 });
  pen.solid(round(57.6, 11.4, 70.4, 14.9, 1.75)).box(island, { w: 0.55, wob: 0.3 });
  // a day of opens
  [0, 0, 1, 0, 1, 0, 0, 1, 0, 0].forEach((low, i) => pen.grain([45.8, 49.1, 52.4, 55.7, 59, 62.4, 65.7, 69, 72.3, 75.6][i], 32.9 + low * 2.5, 3.9, 0.55, 0.05));
  pen.grain(78.9, 32.4, 5.4, 0.72, 0.05);
  // 15 and 9, as the phone has them
  const digit = { w: 0.7, wob: 0.2, end: 1 };
  pen.line([45.8, 44, 47, 43.2, 47, 47.2], digit).line([51.4, 43.2, 49.2, 43.2, 49, 45, 50.6, 44.9, 51.5, 45.8, 50.9, 47, 48.9, 47.1], digit);
  pen.box(round(65.6, 43.2, 68, 45.6, 1.2), digit).line([68, 44.4, 67.7, 46, 66.4, 47.2], digit);
  d.writing([45.6, 57], [79, 56.8]).writing([45.6, 63.4], [64, 63.3]);
  for (const [y, x] of [[75, 54], [81, 58], [87, 55]]) pen.words([45.4, y], [x, y], 1.35, { tone: 'thin' });
  // the pause: its two lines, the breaths, and the way back
  d.heading([104.8, 47], [133, 46.8], 3.2).heading([104.8, 53.6], [120, 53.4], 3.2);
  for (let i = 0; i < 7; i++) pen.grain(105.2 + i * 1.95, i % 2 ? 76.4 : 74.8, 2.4, 0.42, 0.05);
  pen.line(Array.from({ length: 21 }, (_, i) => { const x = 118.6 + i * 0.89; return [x, 73.75 + 1.85 * Math.cos((x - 118.6) * 0.875)]; }).flat(), { w: 1, wob: 0.1, end: 1 });
  pen.words([104.6, 95.3], [116, 95.3], 1.45).words([104.6, 102.3], [114, 102.3], 1.45);
}

/** SAP Fieldglass. Four homepages, one to a role, each with its banner in the colour. In front, the last. */
function sap(d: Hand) {
  const { brush, pen } = d, at = (i: number): Point => [5.7 + i * 39.1, 27.5 + i * 5.96];
  const page = (i: number): Point[] => { const [x, y] = at(i); return round(x, y, x + 63.4, y + 55, 1.3); };
  const banner = (i: number) => { const [x, y] = at(i); return rect(x + 3.4, y + 3, x + 60.6, y + 8.4); };
  const rows = (x0: number, x1: number, ys: number[]) => ys.forEach((y) => pen.words([x0, y], [x1 - 2.6 * pen.r(), y], 1.3, { tone: 'thin' }));
  const face = (x: number, y: number) => {
    brush.line([x + 0.6, y + 0.8, x + 1, y + 0.8], { ...EVEN, l: 'fill', w: 5 });
    pen.box(round(x - 2.7, y - 2.7, x + 2.7, y + 2.7, 2.7), { w: 0.7, wob: 0.2 });
  };
  // one thing from each: what is waiting, the workers, the spending
  const says = [
    () => { face(16.4, 50.2); rows(24, 40, [48, 52.4]); d.writing([12, 66], [40, 66]).writing([12, 73.6], [34, 73.6]); },
    () => { rows(50, 62, [54, 58.4]); face(70, 56.2); d.writing([50.4, 72], [79, 72]).writing([50.4, 79.6], [72, 79.6]); },
    () => {
      rows(89.4, 101, [60, 64.4]); rows(106, 119, [60, 64.4]);
      pen.line([89, 87.6, 94, 87, 98.4, 86.4, 101.4, 84, 104.2, 79.6, 107.4, 85, 118, 85.6], { w: 0.85, wob: 0.2 });
    },
  ];
  for (let i = 0; i < 4; i++) {
    const next = i < 3 ? [page(i + 1)] : [];
    d.shade(banner(i), next, { l: 'hue', w: 6, dir: 0, dry: 0.45, on: true });
    if (i < 3) pen.off(next, () => { pen.box(page(i), { w: 0.9, wob: 0.5 }); says[i](); });
  }
  d.shade(page(3), [cut(banner(3), 0.2)], { w: 12.6 });
  pen.box(page(3), { w: 0.9, wob: 0.5 });
  d.writing([128.4, 66], [148, 66]).writing([128.4, 72.6], [142, 72.6]).writing([158, 66], [178, 66]).writing([158, 72.6], [172, 72.6]);
  for (const y of [84.4, 89.4, 94.4]) pen.words([158, y], [180 - 3 * pen.r(), y], 1.35);
  brush.ring(138.2, 88.4, 4.7, 4.7, { ...EVEN, w: 2.2, n: 0.72, j: 0.1 });
  pen.box(round(131.9, 82.1, 144.5, 94.7, 6.3), { w: 0.6, wob: 0.2 });
}

/** The Playground. A hand of six cards, each with its mark. In front, the last: the button being held. */
function playground(d: Hand) {
  const { brush, pen } = d;
  // a card's own places (60 × 95), on the hand: card i is turned (i − 2.5) · 5.4° about one point below the picture
  type Place = (u: number, v: number) => Point;
  const turn = (i: number) => ((i - 2.5) * 5.4 * Math.PI) / 180, down = (i: number) => Math.PI / 2 + turn(i);
  const card = (i: number): Place => {
    const a = turn(i), c = Math.cos(a), s = Math.sin(a), k = 50.3 / 60;
    return (u, v) => { const x = -25.15 + u * k, y = 16.8 + v * k - 338.4; return [96 + x * c - y * s, 338.4 + x * s + y * c]; };
  };
  const on = (q: Place, P: Point[]): Point[] => P.map(([u, v]) => q(u, v)), line = (q: Place, P: Point[], o: PenLine) => pen.line(on(q, P).flat(), o);
  const cards = [0, 1, 2, 3, 4, 5], face = (i: number) => on(card(i), round(0, 0, 60, 95, 4.4));
  // what lies over card i: the cards after it
  const over = (i: number) => cards.slice(i + 1).flatMap((n) => [face(n), on(card(n), rect(1, -9, 69, 104))]);
  const name = (q: Place) => { d.writing(q(7, 73), q(38, 73), { w: 0.75, amp: 0.8 }); pen.words(q(7, 82.4), q(25, 82.4), 1.3); };
  const marks: ((q: Place) => void)[] = [
    (q) => { // the canvas film: four windows, one playing
      const W = [[9.5, 13], [24, 13], [9.5, 35], [24, 35]].map(([u, v]) => on(q, rect(u + 0.5, v + 0.5, u + 11.5, v + 16.5)));
      d.shade(W[3], over(0), { w: 12, dir: down(0) });
      for (const P of W) pen.box(P, { w: 0.65, wob: 0.4 });
    },
    (q) => { // blueprint: the colour, with the loud dots of its speaker left open
      const dots: [number, number, number, number][] = [];
      for (let k = 0; k < 42; k++) {
        const c = Math.floor(k / 7), r = k % 7, loud = Math.exp(-(((r - (3 + 1.7 * Math.sin(c * 1.15))) / 1.15) ** 2)), size = 0.8 + 1.7 * loud;
        if (loud > 0.12) dots.push([...q(9 + c * 8, 9 + r * 8), size, size]);
      }
      d.shade(face(1), [...dots, ...over(1)], { l: 'hue', w: 11, dir: down(1), dry: 0.3 });
    },
    (q) => { // a message
      const r = round(10, 15, 50, 44, 5.5);
      line(q, [...r.slice(9, 18), [27, 44], [18, 52], [18, 44], ...r.slice(18), ...r.slice(0, 10)], { w: 0.8, wob: 0.4, end: 1 });
      d.writing(q(16, 25.6), q(42, 25.6), { w: 0.8 }).writing(q(16, 34.6), q(36, 34.6), { w: 0.8 });
    },
    (q) => { // three bars
      const bars = [[15.5, 20], [25.5, 27], [35.5, 38]];
      for (const [u, h] of bars) pen.box(on(q, rect(u - 3, 52 - h, u + 3, 52)), { w: 0.65, wob: 0.4 });
      d.sweep(bars.map(([u, h]) => on(q, rect(u - 3, 52 - h, u + 3, 51))), on(q, [[2, 32], [56, 32]]).flat(), 44, { open: over(3) });
      line(q, [[8, 52.8], [48, 52.8]], { w: 0.6, wob: 0.3 });
    },
    (q) => { // a letter: its thin strokes are the pen's, its thick one the brush's
      brush.off(over(4)).line(on(q, [[28.4, 21], [28.8, 44]]).flat(), { ...EVEN, w: 3.4, wob: 0.3 }).anywhere();
      line(q, [[8.6, 44], [28, 20.6]], { w: 0.75, wob: 0.3 });
      for (const [a, b, v] of [[16, 28, 36.6], [5.6, 12.4, 44.2], [23.6, 33.4, 44.2]]) line(q, [[a, v], [b, v]], { w: 0.6, wob: 0.2 });
    },
  ];
  marks.forEach((mark, i) => {
    const q = card(i);
    pen.off(over(i), () => { pen.box(face(i), { w: 0.9, wob: 0.5, tone: i === 1 ? 'hue' : 'ink' }); mark(q); name(q); });
  });
  const q = card(5), button = on(q, round(9, 23, 51, 40, 6));
  d.shade(face(5), [cut(button, 0.2)], { w: 12, dir: down(5) });
  pen.box(face(5), { w: 0.9, wob: 0.5 }).box(button, { w: 0.75, wob: 0.3 });
  // how long it has been held
  brush.within([on(q, round(11.4, 25.4, 48.6, 37.6, 4))]).line(on(q, [[10, 31.5], [38, 31.5]]).flat(), { ...FLAT, w: 13, p: 1.2, scrape: 0.9 }).anywhere();
  for (const k of cards) pen.grain(...q(11 + k * 4.22, 48.2), 4.6, 0.55, turn(5) + 0.03);
  name(q);
}

export const sketches: Record<string, Sketch> = {
  'control-hub-agentic': { seed: 3, hue: '#2b8bff', full: 1.3, draw: workflows },
  chai: { seed: 4, hue: '#06a0b4', full: 0.95, draw: chai },
  zao: { seed: 5, hue: '#a79d83', full: 0.95, draw: zao },
  ebb: { seed: 6, hue: '#5b8a9d', full: 0.95, draw: ebb },
  'sap-fieldglass': { seed: 7, hue: '#5b3cf0', full: 1.05, draw: sap },
  // lighter than the card itself, whose name has to read on it
  playground: { seed: 8, hue: '#3a58c4', full: 0.66, draw: playground },
};
