import { useEffect, type RefObject } from 'react';

/**
 * RoleGlitch: two titles take turns on one line, and the change is a tear.
 *
 * The rule: the line is a grid. Mono letters make the columns, a cell each, and
 * three bands make the rows: over the small letters, through them, and under. In
 * a tear a band shows one of the two titles, whole, slipped sideways by a cell
 * or half of one; a second, paler ink prints out of register by a quarter; a
 * solid bar fills cells of the middle band. Nothing on the line is a letter that
 * isn't in one of the titles. It moves in hard steps of three screen frames, as
 * a bad signal does, never eased: a slip and a catch, the tear, one last slip.
 * Going back, the same score is read mirrored.
 */
const LOOP = 5000;               // both titles, once each
const STEP = 50;                 // ms: three frames at 60Hz
const EDGES = [0, 11, 15, 24];   // px: where the bands are cut in the 24px line, clear of the letters' own horizontals

type Slip = [title: 0 | 1, cells: number];                       // 0 the title leaving, 1 the one coming
interface Beat { bands: [Slip, Slip, Slip]; ghost?: Slip; bar?: [cell: number, cells: number] }  // or nothing: the line as it is
const SCORE: (Beat | null)[] = [
  { bands: [[0, 0], [0, 0.5], [0, 0]] },
  null,
  { bands: [[0, 1], [0, 0], [0, 0]], ghost: [0, 0.25] },
  { bands: [[0, 0], [0, 1], [1, 0]], ghost: [0, 0.25], bar: [9, 5] },
  { bands: [[1, 0], [0, -1], [1, 0]], ghost: [1, -0.25], bar: [2, 3] },
  { bands: [[1, 0], [1, 0], [1, -1]], ghost: [1, -0.25] },
  null,
  { bands: [[1, 0], [1, -0.5], [1, 0]] },
];
const TURN = 4;                  // the beat on which the line takes the new title's length

export class RoleGlitch {
  private root: HTMLElement;
  private word: HTMLElement;
  private torn: HTMLElement;
  private bands: HTMLElement[];
  private ghost: HTMLElement;
  private bar: HTMLElement;
  private titles: string[];
  private calm: boolean;
  private i: number;
  private timer = 0;
  private raf = 0;
  private t0 = 0;
  private beat = -1;
  private held = false;
  private due = false;

  constructor(root: HTMLElement, titles: string[], calm: boolean) {
    const q = (s: string) => root.querySelector<HTMLElement>(s)!;
    this.root = root; this.titles = titles; this.calm = calm;
    this.word = q('[data-role-word]'); this.torn = q('[data-role-torn]'); this.ghost = q('[data-role-ghost]'); this.bar = q('[data-role-bar]');
    this.bands = [...root.querySelectorAll<HTMLElement>('[data-role-band]')];
    this.bands.forEach((el, n) => {
      el.style.clipPath = `inset(${EDGES[n]}px -2ch ${EDGES[3] - EDGES[n + 1]}px -2ch)`;
    });
    this.i = Math.max(0, titles.indexOf(this.word.textContent ?? ''));
    root.addEventListener('pointerenter', this.onEnter);
    root.addEventListener('pointerleave', this.onLeave);
    document.addEventListener('visibilitychange', this.onSight);
    this.wait(LOOP / titles.length);
  }

  destroy(): void {
    this.stop();
    this.root.removeEventListener('pointerenter', this.onEnter);
    this.root.removeEventListener('pointerleave', this.onLeave);
    document.removeEventListener('visibilitychange', this.onSight);
  }

  private wait(ms: number) { window.clearTimeout(this.timer); this.timer = window.setTimeout(this.turn, ms); }

  /** Mid-tear or not, the line is left whole. */
  private stop() {
    window.clearTimeout(this.timer);
    cancelAnimationFrame(this.raf);
    if (this.raf) this.settle();
    this.raf = 0;
  }

  // A mouse on the line is someone reading it: the title stays until it leaves.
  private onEnter = (e: PointerEvent): void => { if (e.pointerType === 'mouse') this.held = true; };
  private onLeave = (): void => { this.held = false; if (this.due) { this.due = false; this.wait(500); } };
  private onSight = (): void => { this.stop(); if (!document.hidden) this.wait(LOOP / this.titles.length); };

  private turn = (): void => {
    if (this.held) { this.due = true; return; }
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; this.settle(); } // the last one never got its frames: the window was covered
    this.wait(LOOP / this.titles.length);
    if (this.calm) { this.fade(); return; }
    this.t0 = performance.now(); this.beat = -1;
    this.raf = requestAnimationFrame(this.frame);
  };

  private get next() { return (this.i + 1) % this.titles.length; }
  private settle() { this.i = this.next; this.word.textContent = this.titles[this.i]; this.torn.hidden = true; this.word.style.visibility = ''; }

  private frame = (now: number): void => {
    const n = Math.max(0, Math.floor((now - this.t0) / STEP));
    if (n >= SCORE.length) { this.raf = 0; this.settle(); return; }
    if (n !== this.beat) { this.beat = n; this.draw(SCORE[n], n); }
    this.raf = requestAnimationFrame(this.frame);
  };

  private draw(beat: Beat | null, n: number) {
    const pair = [this.titles[this.i], this.titles[this.next]], way = this.i % 2 ? -1 : 1;
    this.word.textContent = pair[n < TURN ? 0 : 1];
    this.torn.hidden = !beat; this.word.style.visibility = beat ? 'hidden' : '';
    if (!beat) return;
    const { bands, ghost, bar } = beat;
    this.bands.forEach((el, b) => { const [t, x] = bands[b]; el.textContent = pair[t]; el.style.transform = `translateX(${x * way}ch)`; });
    this.ghost.hidden = !ghost;
    if (ghost) { this.ghost.textContent = pair[ghost[0]]; this.ghost.style.transform = `translateX(${ghost[1] * way}ch)`; }
    this.bar.hidden = !bar;
    if (bar) { const [c, w] = bar; Object.assign(this.bar.style, { top: `${EDGES[1]}px`, left: `${way > 0 ? c : pair[0].length - c - w}ch`, width: `${w}ch` }); }
  }

  /** Reduced motion: the line goes, and comes back with the other title. */
  private fade() {
    const line = this.word.parentElement!.parentElement!;
    line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease', fill: 'forwards' }).finished.then((out) => {
      this.settle();
      line.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease' });
      out.cancel();
    }).catch(() => undefined);
  }
}

export function useRoleGlitch(ref: RefObject<HTMLElement | null>, titles: string[], on: boolean, calm: boolean): void {
  useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    const g = new RoleGlitch(el, titles, calm);
    return () => g.destroy();
  }, [ref, titles, on, calm]);
}
