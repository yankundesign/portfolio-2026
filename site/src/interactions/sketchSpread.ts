/**
 * SketchSpread — the works page: six sketches on the open notebook, three to
 * a page.
 *
 * Rule: a page is three rows and always full. Point at a row and it takes
 * height from the other two; they shrink and keep their names, so every work
 * is always in sight. The row pointed at gets a sheet of paper under it, its
 * sketch is rubbed over with crayon until the real cover is there
 * (sketchSheet), and its notes come in under the picture. Over a row the
 * cursor is the label that says what a click does.
 *
 * Nothing is laid out again as it moves: every part is placed once, for the
 * book's size, and then only moved, scaled and faded. The measures are the
 * book's own units, 1435 × 1000 for the whole spread.
 *
 * A pointer that is only passing opens nothing: a row opens when the pointer
 * will still be on it in AHEAD ms at the speed it has now, when it stops, or
 * when it has been on the row a moment. Which row a point is on is worked out
 * in the page as it is going to be, and what can be clicked is put there at
 * once, so a row never moves out from under a click.
 *
 * The Playground's row plays: its picture is the cover's cloth with the six
 * cards on it, dealt when the row opens, and the card under the cursor rises
 * (the rule is PlateFan's, in playgroundHand.ts).
 *
 * Reduced motion: rows, covers and cards change places at once; the drawings
 * are there from the start.
 */
import { mockupThumb, type Project } from '../data/projects';
import { sketches } from '../data/sketches';
import { CursorLabel } from './cursorLabel';
import { clamp, lerp } from './motion';
import type { NotebookState } from './notebookEngine';
import { hash } from './sketchBrush';
import { makeSheet, type FrameLoop, type Sheet } from './sketchSheet';
import { eraseSpread } from './sketchEraser';

/** The spread, in its own units. */
const BW = 1435;
const BH = 1000;
/** The two pages' left edges, a page's width, the rows' top and the height they share. */
const X = [92, 776];
const COL = 566;
const TOP = 95;
const FULL = 810;
const REST = FULL / 3;
/** A picture's width at rest and open; an open row's padding, the gap under its picture, and its foot. */
const W0 = 344;
const W1 = 540;
const PH = W1 / 1.6;
const PAD = 26;
const GAP = 22;
const FOOT = 34;
/** The sheet of paper under an open row: how far it runs past the picture's sides, and inside the row's ends. */
const SIDE = 24;
const EDGE = 4;
/** The rows' spring: there in about 160 ms, no bounce to speak of. */
const STIFF = 700;
const DAMP = 48;
/** The pointer's gate, in ms. */
const AHEAD = 90;
const SETTLE = 40;
const HELD = 180;
const LEAVE = 110;
/** The order a shut book's drawings are got ready in, the right page's first. */
const IDLE = [3, 4, 5, 0, 1, 2];
/** The hand of cards: PlateFan's numbers. */
const STEP = 5.4;
const PICK = 4.2;
const LIFT = 0.17;
const CW = 0.262;
const RHO = 1.26;
const UP = 0.14;
const AR = 95 / 60;
/** The cover's cloth, the ground the Playground's cards lie on. */
const CLOTH = '/notebook/cloth-navy.webp';

/** A sheet of paper's edge: cut by hand, so not quite straight. One outline, in percentages, for every sheet. */
const TORN = (() => {
  const n = 60, m = 30, p: number[][] = [];
  for (let i = 0; i <= n; i++) p.push([(i / n) * 100, hash(i) * 0.22]);
  for (let i = 1; i <= m; i++) p.push([100 - hash(i + 70) * 0.16, (i / m) * 100]);
  for (let i = n - 1; i >= 0; i--) p.push([(i / n) * 100, 100 - hash(i + 120) * 0.25]);
  for (let i = m - 1; i > 0; i--) p.push([hash(i + 200) * 0.16, (i / m) * 100]);
  return `polygon(${p.map((q) => `${q[0].toFixed(2)}% ${q[1].toFixed(2)}%`).join(',')})`;
})();

/** Everything one build starts, it stops: listeners, timers and the frame loop. */
class Frames implements FrameLoop {
  private offs: (() => void)[] = [];
  private timers = new Set<number>();
  private loops: ((t: number, dt: number) => boolean)[] = [];
  private frame = 0;
  private last = 0;
  alive = true;

  on<K extends keyof HTMLElementEventMap>(el: HTMLElement, ev: K, fn: (e: HTMLElementEventMap[K]) => void): void {
    el.addEventListener(ev, fn);
    this.offs.push(() => el.removeEventListener(ev, fn));
  }

  later(fn: () => void, ms: number): number {
    const id = window.setTimeout(() => { this.timers.delete(id); fn(); }, ms);
    this.timers.add(id);
    return id;
  }

  cancel(id: number): void { window.clearTimeout(id); this.timers.delete(id); }

  add(fn: () => void): void { this.offs.push(fn); }

  loop(fn: (t: number, dt: number) => boolean): void {
    if (!this.loops.includes(fn)) this.loops.push(fn);
    if (!this.frame && this.alive) this.frame = requestAnimationFrame(this.run);
  }

  off(): void {
    this.alive = false;
    cancelAnimationFrame(this.frame);
    this.timers.forEach((id) => window.clearTimeout(id));
    this.offs.forEach((f) => f());
  }

  private run = (t: number) => {
    const dt = this.last ? Math.min(48, t - this.last) : 16;
    this.last = t;
    this.loops = this.loops.filter((f) => f(t, dt));
    this.frame = this.alive && this.loops.length ? requestAnimationFrame(this.run) : 0;
    if (!this.frame) this.last = 0;
  };
}

interface Row {
  el: HTMLElement;
  page: number;
  hit: HTMLElement;
  leaf: HTMLElement;
  pic: HTMLElement;
  name: HTMLElement;
  small: HTMLElement;
  notes: HTMLElement;
  sheet: Sheet | null;
  /** Its notes' height, in units, and the room they get in an open row. */
  tall: number;
  room: number;
  /** How open it is, 0 to 1, and how fast that is changing. */
  u: number;
  v: number;
}

interface Hand {
  set(on: boolean): void;
  at(x: number, y: number, inside: boolean): void;
}

export interface SketchSpreadOptions {
  /** The spread: it fills the open notebook, and holds one `[data-row]` per project. */
  root: HTMLElement;
  /** The label that is the cursor over a row. */
  label: HTMLElement;
  /** The projects, in the rows' order. */
  projects: Project[];
  /** Reduced motion. */
  still: boolean;
  /** The book as the page starts. */
  state: NotebookState;
}

export class SketchSpread {
  private root: HTMLElement;
  private labelText: HTMLElement | null;
  private label: CursorLabel;
  private projects: Project[];
  private still: boolean;
  private state: NotebookState;
  private stopErase: (() => void) | null = null;
  private s = new Frames();
  private rows: Row[] = [];
  private hand: Hand | null = null;
  private play = -1;
  /** px to a unit, and the open picture's width in px. */
  private k = 1;
  private pw = 0;
  private open = FULL - 176;
  private shut = 88;
  private thumb = 90;
  private now = -1;
  private intent = 0;
  private said = -1;
  private box: DOMRect | null = null;
  private size = '';
  private again = 0;
  private wanted = false;
  /** The drawings are waiting for the cover to come down: both pages are made at that moment, together. */
  private waiting = false;
  /** The row a board is flying home to, until its row is there to receive it. */
  private coming = -1;
  private covers = new Map<number, [HTMLImageElement, number][]>();
  private watch: ResizeObserver;
  private flat: MutationObserver;

  constructor({ root, label, projects, still, state }: SketchSpreadOptions) {
    this.root = root;
    this.label = new CursorLabel(label);
    this.labelText = label.firstElementChild as HTMLElement | null;
    this.projects = projects;
    this.still = still;
    this.state = state;
    this.build();
    // The drawings are made to measure, so a new book size means drawing again, without the entrance.
    this.watch = new ResizeObserver(() => {
      if (this.measured() === this.size) return;
      window.clearTimeout(this.again);
      // the first size the book has: a board may be waiting to land here, so this one doesn't wait
      if (!this.rows.length) { this.build(); return; }
      this.again = window.setTimeout(() => this.build(), 160);
    });
    this.watch.observe(root);
    // The cover is down (the engine marks the pages `data-flat`): the six drawings are made.
    const pages = root.closest('[data-shown]')?.parentElement;
    this.flat = new MutationObserver(() => {
      if (pages?.hasAttribute('data-flat')) { if (this.state === 'opening') this.drawAll(); return; }
      // The book is closing (the engine takes `data-flat` away): the drawings are rubbed out.
      const paper = pages?.querySelector('img');
      if (paper && !this.still && (this.state === 'open' || this.state === 'closing')) this.erase(paper);
    });
    if (pages) this.flat.observe(pages, { attributes: true, attributeFilter: ['data-flat'] });
  }

  destroy(): void {
    window.clearTimeout(this.again);
    this.watch.disconnect();
    this.flat.disconnect();
    this.unerase();
    this.s.off();
    this.label.destroy();
    this.rows.forEach((r) => r.sheet?.el.remove());
  }

  /** The book's state, as React has it. */
  setState(state: NotebookState): void {
    if (state === this.state) return;
    const was = this.state;
    this.state = state;
    if (state !== 'closing') this.unerase();
    if (state === 'opening') this.makeAll();
    if (state === 'open') { this.box = null; if (this.waiting) this.drawAll(); }
    if (state !== 'open') { this.say(-1); this.s.cancel(this.intent); this.set(-1); }
    // Shut again: the drawings wait to be made the next time the cover comes down.
    if (state === 'closed' && was !== 'closed' && !this.still) {
      this.hold(true);
      this.rows.forEach((r) => r.sheet?.hold());
      this.s.later(() => this.makeIdle(IDLE), 900);
    }
  }

  /** The covers may load now (the book has been asked for): the rub needs them, the drawings do not. */
  pictures(): void {
    if (this.wanted) return;
    this.wanted = true;
    this.projects.forEach((p, i) => {
      const of = (src: string) => { const img = new Image(); img.decoding = 'async'; img.src = src; return img; };
      const list: [HTMLImageElement, number][] = p.plate === 'cards'
        ? [[of(CLOTH), 0]]
        : p.mockup ? [[of(mockupThumb(p.mockup)), 0], [of(p.mockup), 1]] : [];
      this.covers.set(i, list);
      const sheet = this.rows[i]?.sheet;
      if (sheet) list.forEach(([img, rank]) => sheet.picture(img, rank));
    });
  }

  /** The notes' type has arrived: their heights, and so the rows', are measured again. */
  typeset(): void {
    if (!this.rows.length) return;
    this.measure();
    this.lay(0); this.lay(1); this.aim();
  }

  /**
   * A case study's opening board is flying home to row `i`'s picture, which is
   * hidden meanwhile (`data-carried`). When it lands, the cover it carried is
   * rubbed back to the drawing.
   */
  landing(i: number): void {
    this.coming = i;
    this.expect();
  }

  private expect() {
    const row = this.rows[this.coming], i = this.coming;
    if (!row) return; // the rows aren't laid out yet: the build comes back here
    this.coming = -1;
    if (!row.pic.hasAttribute('data-carried')) return;
    const seen = new MutationObserver(() => {
      if (row.pic.hasAttribute('data-carried')) return;
      seen.disconnect();
      // the carry lets go of its target by clearing its transform, which here is the picture's place: put it back
      this.lay(row.page);
      this.make(i);
      row.sheet?.landed();
    });
    seen.observe(row.pic, { attributes: true, attributeFilter: ['data-carried'] });
    this.s.add(() => seen.disconnect());
  }

  // ─── the build: everything placed once, for this size ───

  private measured(): string { return `${this.root.offsetWidth}×${this.root.offsetHeight}`; }

  private px = (v: number) => v * this.k;

  private build() {
    const { root } = this;
    this.rows.forEach((r) => r.sheet?.el.remove());
    this.s.off();
    this.s = new Frames();
    const s = this.s;
    this.rows = [];
    this.hand = null;
    this.now = -1;
    this.said = -1;
    this.box = null;
    this.size = this.measured();
    this.hold(this.state === 'closed' && !this.still);
    const h = root.offsetHeight;
    if (!h) return;
    const k = h / BH, px = this.px;
    this.k = k;
    this.pw = W1 * k;
    const pw = this.pw;
    // Type scales with the book, within limits: a small window gets smaller type, not more lines.
    const type = clamp(k * 1.2, 0.84, 1.16), nz = Math.min(1.05, pw / 440);
    root.style.setProperty('--sk-type', type.toFixed(4));
    root.style.setProperty('--sk-nz', nz.toFixed(4));

    const part = (el: HTMLElement, name: string) => el.querySelector<HTMLElement>(`[data-${name}]`)!;
    this.rows = Array.from(root.querySelectorAll<HTMLElement>('[data-row]')).map((el, i) => {
      const page = i < 3 ? 0 : 1;
      const row: Row = {
        el, page, hit: part(el, 'hit'), leaf: part(el, 'leaf'), pic: part(el, 'pic'), name: part(el, 'name'),
        small: part(el, 'small'), notes: part(el, 'notes'), sheet: null, tall: 0, room: 0, u: 0, v: 0,
      };
      el.style.left = `${px(X[page])}px`;
      el.style.top = `${px(TOP)}px`;
      el.style.width = `${px(COL)}px`;
      row.hit.style.left = `${px(-20)}px`;
      row.hit.style.width = `${px(COL + 40)}px`;
      row.pic.style.width = `${pw}px`;
      row.pic.style.height = `${pw / 1.6}px`;
      (row.name.firstElementChild as HTMLElement).style.width = `${px(COL - W0 - 26)}px`;
      (row.small.firstElementChild as HTMLElement).style.width = `${px(COL - 172 - 22)}px`;
      (row.notes.firstElementChild as HTMLElement).style.width = `${pw}px`;
      (row.leaf.firstElementChild as HTMLElement).style.clipPath = TORN;
      el.removeAttribute('data-on');
      return row;
    });
    this.measure();

    // The playground's picture is the cover's cloth, and on it the cards themselves.
    this.play = this.projects.findIndex((p) => p.plate === 'cards');
    const fan = this.play >= 0 ? this.rows[this.play]?.pic.querySelector<HTMLElement>('[data-fan]') : null;
    if (fan) {
      const row = this.rows[this.play];
      this.hand = this.makeHand(fan, pw, pw / 1.6, () => row.u !== 1 || row.v !== 0);
    }

    s.on(root, 'pointerenter', () => { this.box = null; });
    s.on(root, 'pointermove', this.onMove);
    s.on(root, 'pointerleave', () => {
      s.cancel(this.wait);
      this.cand = -1;
      this.say(-1);
      this.hand?.at(0, 0, false);
      this.leave();
    });
    s.on(root, 'pointerdown', (e) => { if (e.pointerType === 'touch') this.say(-1); else this.label.press(true); });
    this.rows.forEach((r, i) => {
      s.on(r.el, 'focus', () => { if (r.el.matches(':focus-visible')) { s.cancel(this.intent); this.set(i); } });
      s.on(r.el, 'blur', () => this.leave());
    });
    this.lay(0); this.lay(1); this.aim();
    this.expect();

    // The drawings. An open or opening book needs them now; a shut one makes them one at a time while the
    // page is idle, the right page's first, and never during the intro.
    if (this.state !== 'closed') this.makeAll();
    else s.later(() => this.makeIdle(IDLE), 2600);
  }

  /** The notes' heights, and from them the one size an open row has wherever it is. */
  private measure() {
    const { rows, k } = this;
    rows.forEach((r) => { r.tall = (r.notes.firstElementChild as HTMLElement).offsetHeight / k; });
    // An open row is the size the longest notes need; the other two share what is left.
    this.open = Math.min(FULL - 176, PAD + PH + GAP + Math.max(0, ...rows.map((r) => r.tall)) + FOOT);
    this.shut = (FULL - this.open) / 2;
    this.thumb = clamp((this.shut - 18) * 1.6, 90, 172);
    rows.forEach((r) => {
      r.room = Math.min(r.tall, this.open - PAD - PH - GAP);
      // the sheet of paper is cut once, at the open row's size
      r.leaf.style.width = `${this.px(W1 + SIDE * 2)}px`;
      r.leaf.style.height = `${this.px(this.open - EDGE * 2)}px`;
    });
  }

  private make(i: number) {
    const row = this.rows[i], sketch = sketches[this.projects[i]?.slug];
    if (row?.sheet) { if (this.waiting) row.sheet.ready(); return; }
    if (!row || !sketch || !this.pw) return;
    // A shut book's drawings are made when the cover comes down, the left page's and the right page's at once.
    const waits = this.waiting;
    const sheet = makeSheet(this.s, sketch, this.pw, W0 / W1, { settled: !waits, still: this.still });
    row.pic.prepend(sheet.el);
    row.sheet = sheet;
    this.covers.get(i)?.forEach(([img, rank]) => sheet.picture(img, rank));
  }

  private makeAll() { this.rows.forEach((_, i) => this.make(i)); }

  private makeIdle(order: number[]) {
    const [i, ...rest] = order;
    if (i === undefined || !this.s.alive) return;
    this.make(i);
    if (!rest.length) return;
    const next = () => this.makeIdle(rest);
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => { if (this.s.alive) next(); }, { timeout: 600 });
    else this.s.later(next, 80);
  }

  /**
   * Closing: the eraser goes over all six (sketchEraser). The rows stay as they
   * are under it (`data-erasing`) and are hidden on its last frame (`data-erased`).
   */
  private erase(paper: HTMLImageElement) {
    this.unerase();
    this.root.setAttribute('data-erasing', '');
    this.stopErase = eraseSpread(this.root, paper, () => {
      this.root.setAttribute('data-erased', '');
      this.root.removeAttribute('data-erasing');
    });
  }

  private unerase() {
    this.stopErase?.();
    this.stopErase = null;
    this.root.removeAttribute('data-erasing');
    this.root.removeAttribute('data-erased');
  }

  /** The right page's names wait with its drawings (`data-waiting`); the left page's are under the cover anyway. */
  private hold(on: boolean) {
    this.waiting = on;
    this.root.toggleAttribute('data-waiting', on);
  }

  /** The brush makes all six, a row of the spread at a time: each page's first, then its second, then its third. */
  private drawAll() {
    if (!this.waiting) return;
    this.hold(false);
    this.makeAll();
    this.rows.forEach((r, i) => r.sheet?.draw(60 + (i % 3) * 150));
  }

  // ─── the rows ───

  private pageRows(p: number): Row[] { return this.rows.slice(p * 3, p * 3 + 3); }

  private T(x: number, y: number): string { return `translate3d(${(x * this.k).toFixed(2)}px,${(y * this.k).toFixed(2)}px,0)`; }

  private lay(p: number) {
    const R = this.pageRows(p), { open, shut, thumb } = this;
    let y = 0;
    R.forEach((r) => {
      let h = REST, w = W0, o = 0;
      R.forEach((q) => {
        if (!q.u) return;
        if (q === r) { h += q.u * (open - REST); w += q.u * (W1 - W0); }
        else { h += q.u * (shut - REST); w += q.u * (thumb - W0); o += q.u; }
      });
      const u = clamp(r.u), ph = w / 1.6, py = lerp((h - ph) / 2, PAD, u);
      r.leaf.style.transform = `${this.T(-SIDE, y + EDGE)} scale(1,${(Math.max(h - EDGE * 2, 1) / (open - EDGE * 2)).toFixed(4)})`;
      r.leaf.style.opacity = String(clamp(u * 2.5));
      r.pic.style.transform = `${this.T(0, y + py)} scale(${(w / W1).toFixed(4)})`;
      r.name.style.transform = this.T(w + 26, y + h / 2);
      r.name.style.opacity = String(clamp(1 - u * 4) * clamp(1 - o * 3.4));
      r.small.style.transform = this.T(w + 22, y + h / 2);
      r.small.style.opacity = String(clamp((o - 0.62) / 0.3));
      // the notes come in as their room does, and never over the row below
      const top = py + ph + GAP;
      r.notes.style.transform = this.T(0, y + top);
      r.notes.style.opacity = String(clamp(1 + (h - top - r.room) / 16));
      y += h;
    });
  }

  /** Where a page's rows are going, with row `open` of it open (−1: none). */
  private going(p: number, open: number): number[] {
    return this.pageRows(p).map((_, j) => (open < 0 ? REST : j === open ? this.open : this.shut));
  }

  private openOn(p: number): number { return this.now >= 0 && Math.floor(this.now / 3) === p ? this.now % 3 : -1; }

  /** What can be clicked is put where the rows are going, at once. */
  private aim() {
    [0, 1].forEach((p) => {
      let y = 0;
      this.going(p, this.openOn(p)).forEach((h, j) => {
        const { hit } = this.rows[p * 3 + j];
        hit.style.top = `${this.px(y)}px`;
        hit.style.height = `${this.px(h)}px`;
        y += h;
      });
    });
  }

  private step = (_t: number, dt: number) => {
    const busy = [false, false], { still } = this;
    this.rows.forEach((r, i) => {
      const want = i === this.now ? 1 : 0;
      if (r.u === want && !r.v) return;
      busy[r.page] = true;
      if (still) { r.u = want; return; }
      r.v += ((want - r.u) * STIFF - r.v * DAMP) * dt * 0.001;
      r.u += r.v * dt * 0.001;
      if (Math.abs(want - r.u) < 0.0006 && Math.abs(r.v) < 0.004) { r.u = want; r.v = 0; }
    });
    if (busy[0]) this.lay(0);
    if (busy[1]) this.lay(1);
    return !still && (busy[0] || busy[1]);
  };

  /** Row `i` is the one pointed at (−1: none). */
  private set(i: number, at?: PointerEvent) {
    if (i === this.now) return;
    const was = this.rows[this.now];
    if (was) { was.el.removeAttribute('data-on'); was.sheet?.point(false); }
    this.now = i;
    const row = this.rows[i];
    if (row) {
      this.make(i);
      row.el.setAttribute('data-on', '');
      row.sheet?.point(true, at);
    }
    this.aim();
    this.hand?.set(i >= 0 && i === this.play);
    this.s.loop(this.step);
  }

  private point(i: number, at: PointerEvent) {
    this.s.cancel(this.intent);
    if (i !== this.now) this.intent = this.s.later(() => this.set(i, at), 0);
  }

  private leave() {
    this.s.cancel(this.intent);
    this.intent = this.s.later(() => this.set(-1), LEAVE);
  }

  // ─── the pointer ───

  /** Which row a point is on, in the page as it is going to be. */
  private rowAt(cx: number, cy: number): number {
    const box = this.box ?? (this.box = this.root.getBoundingClientRect());
    if (!box.width) return -1;
    const x = ((cx - box.left) / box.width) * BW, y = ((cy - box.top) / box.height) * BH - TOP, p = x < BW / 2 ? 0 : 1;
    if (x < X[p] - 20 || x > X[p] + COL + 20 || y < 0 || y > FULL) return -1;
    const H = this.going(p, this.openOn(p));
    let a = 0;
    for (let j = 0; j < 3; j++) { a += H[j]; if (y < a) return p * 3 + j; }
    return p * 3 + 2;
  }

  /** Over a work the cursor is the label: it says what a click does. It goes by the row a click would take, open yet or not. */
  private say(i: number, e?: PointerEvent) {
    if (i >= 0 && e) this.label.show(e.clientX, e.clientY);
    if (i === this.said) return;
    this.said = i;
    const project = this.projects[i];
    if (project && this.labelText) this.labelText.textContent = project.externalUrl ? 'Visit ↗' : project.path ? 'Open →' : 'Read →';
    if (i < 0) this.label.hide();
    this.root.toggleAttribute('data-cursor', i >= 0);
  }

  private lx = 0;
  private ly = 0;
  private lt = 0;
  private vx = 0;
  private vy = 0;
  private cand = -1;
  private since = 0;
  private wait = 0;

  private onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || this.state !== 'open') return;
    const s = this.s, x = e.clientX, y = e.clientY, i = this.rowAt(x, y), t = e.timeStamp, dt = t - this.lt;
    // its speed, in px a ms, over the last few events: two events can carry the same time, and one alone is noise
    if (dt >= 60) this.vx = this.vy = 0;
    else if (dt >= 1) { this.vx += ((x - this.lx) / dt - this.vx) * 0.6; this.vy += ((y - this.ly) / dt - this.vy) * 0.6; }
    if (dt >= 1) { this.lx = x; this.ly = y; this.lt = t; }
    const passing = this.rowAt(x + this.vx * AHEAD, y + this.vy * AHEAD) !== i;
    s.cancel(this.wait);
    this.say(i, e);
    this.hand?.at(x, y, i >= 0 && i === this.play);
    if (i !== this.cand) { this.cand = i; this.since = t; }
    if (i < 0) { this.leave(); return; }
    if (i === this.now || !passing || t - this.since > HELD) this.point(i, e);
    else { s.cancel(this.intent); this.wait = s.later(() => this.point(i, e), SETTLE); }
  };

  // ─── the playground's hand ───

  /**
   * Card i is turned (i − 2.5) · 5.4° about one point below the picture; the
   * cursor's angle about that point picks a card, and the card it picks rises
   * by a Gaussian of how far its angle is from the cursor's. The cards are
   * dealt: when the row opens each comes up into its place, first card first.
   */
  private makeHand(host: HTMLElement, W: number, H: number, moving: () => boolean): Hand {
    const s = this.s, still = this.still;
    const els = Array.from(host.children) as HTMLElement[], n = els.length;
    const st = els.map(() => ({ up: 0, vu: 0, d: 0, vd: 0 }));
    const ch = W * CW * AR, py = H * UP + ch + W * RHO;
    let on = false, inside = false, mx = 0, my = 0, since = 0;
    // where the picture is on screen, measured only while its row is moving
    let r: DOMRect | null = null;
    // a 1px line in the card's own units: asking the browser to keep it 1px lays the marks out again on every frame the row moves
    host.style.setProperty('--sw', (60 / (W * CW)).toFixed(3));
    els.forEach((el) => {
      el.style.width = `${W * CW}px`;
      el.style.left = `${(W * (1 - CW)) / 2}px`;
      el.style.top = `${H * UP}px`;
      el.style.transformOrigin = `50% ${ch + W * RHO}px`;
    });
    const draw = () => st.forEach((c, i) => {
      els[i].style.transform = `rotate(${((i - (n - 1) / 2) * STEP).toFixed(2)}deg) translateY(${((1 - c.d) * ch * 0.2 - c.up).toFixed(2)}px)`;
      els[i].style.opacity = clamp(c.d * 1.6).toFixed(3);
    });
    const step = (t: number, dt: number) => {
      if (!r || moving()) r = host.getBoundingClientRect();
      if (!r.width) return false;
      const k = W / r.width, phi = (Math.atan2((mx - r.left) * k - W / 2, py - (my - r.top) * k) * 180) / Math.PI, h = Math.min(dt, 34) * 0.001;
      let busy = false;
      st.forEach((c, i) => {
        const to = on && t - since >= 130 + i * 34 ? 1 : 0, aim = (i - (n - 1) / 2) * STEP - (i < n - 1 ? 2 : 0);
        const lift = inside && to && !still ? ch * LIFT * Math.exp(-(((phi - aim) / PICK) ** 2)) : 0;
        if (on && !to) busy = true;
        if (still) { c.d = to; c.up = 0; return; }
        c.vd += ((to - c.d) * (to ? 178 : 420) - c.vd * (to ? 28.7 : 44)) * h;
        c.d += c.vd * h;
        c.vu += ((lift - c.up) * 500 - c.vu * 21.4) * h;
        c.up += c.vu * h;
        if (Math.abs(c.vd) > 0.002 || Math.abs(to - c.d) > 0.001 || Math.abs(c.vu) > 0.05 || Math.abs(lift - c.up) > 0.03) busy = true;
        else { c.d = to; c.up = lift; }
      });
      draw();
      return busy;
    };
    draw();
    return {
      set(v) {
        if (v === on) return;
        on = v; r = null; since = performance.now();
        if (!v) inside = false;
        s.loop(step);
      },
      at(x, y, v) {
        mx = x; my = y; inside = v && on;
        if (on) s.loop(step);
      },
    };
  }
}
