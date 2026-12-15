/**
 * KitRunner — the About page's footer: a line of type as a kit of parts.
 *
 * One construction rule, a model kit's (and a type case's): every letter of the
 * line is a part, racked on a runner in alphabetical order and numbered in that
 * order. Each stands on the runner's rail by its baseline. Snipped off, a part
 * goes to its own place in the line; when the last one is seated, the line is
 * built.
 *
 * A part is one element, positioned in the stage by `transform`. It has two
 * homes, both measured from elements that share its type: its seat on the
 * runner and its slot in the line. So a part lands exactly on its ghost, at any
 * size, and a resize puts every part back on whichever home it is in.
 *
 * Reduced motion: a part changes home at once, with a short fade.
 */

export interface KitParts {
  stage: HTMLElement;
  rack: HTMLElement;
  /** In rack order: the part, the seat it leaves and the slot it goes to. */
  parts: HTMLElement[];
  seats: HTMLElement[];
  slots: HTMLElement[];
}

export interface KitOptions {
  reducedMotion: boolean;
  /** How many parts are seated in the line. */
  onCount: (built: number) => void;
}

interface Home { x: number; y: number }

const FLIGHT_MS = 820;
const SETTLE_FALLBACK = 'cubic-bezier(0.16, 1, 0.3, 1)';

export class KitRunner {
  private parts: KitParts;
  private opts: KitOptions;
  private built: boolean[];
  private seat: Home[] = [];
  private slot: Home[] = [];
  private ro: ResizeObserver | null = null;
  private dead = false;
  private settle: string;

  constructor(parts: KitParts, opts: KitOptions) {
    this.parts = parts;
    this.opts = opts;
    this.built = parts.parts.map(() => false);
    const token = getComputedStyle(document.documentElement).getPropertyValue('--ease-settle').trim();
    this.settle = token && CSS.supports('transition-timing-function', token) ? token : SETTLE_FALLBACK;

    this.place();
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.place());
      this.ro.observe(parts.stage);
    }
    // The faces arrive after the first measure: measure again with them.
    void document.fonts?.ready.then(() => { if (!this.dead) this.place(); });
  }

  get count(): number { return this.built.filter(Boolean).length; }

  /** Measure both homes of every part and put each part on the one it is in. */
  place(): void {
    const { stage, rack, parts, seats, slots } = this.parts;
    const s = stage.getBoundingClientRect();
    if (!s.width) return;
    const at = (el: HTMLElement): Home => {
      const r = el.getBoundingClientRect();
      return { x: r.left - s.left, y: r.top - s.top };
    };
    this.seat = seats.map(at);
    this.slot = slots.map(at);
    // The rail lies on the baseline the seats share.
    const base = rack.querySelector<HTMLElement>('[data-baseline]');
    if (base) rack.style.setProperty('--base', `${(base.getBoundingClientRect().top - rack.getBoundingClientRect().top).toFixed(2)}px`);
    parts.forEach((el, i) => {
      el.getAnimations().forEach((a) => a.cancel());
      el.style.transform = this.at(this.built[i] ? this.slot[i] : this.seat[i]);
    });
    stage.dataset.ready = '';
  }

  /** Snip part `i` off the runner: it goes to its slot in the line. */
  snip(i: number): void {
    if (this.dead || this.built[i]) return;
    this.built[i] = true;
    this.move(i, this.seat[i], this.slot[i], 0);
    this.report();
  }

  /** Every part back on the runner, last seated first. */
  reset(): void {
    if (this.dead) return;
    let k = 0;
    for (let i = this.built.length - 1; i >= 0; i--) {
      if (!this.built[i]) continue;
      this.built[i] = false;
      this.move(i, this.slot[i], this.seat[i], k++ * 55);
    }
    this.report();
  }

  destroy(): void {
    this.dead = true;
    this.ro?.disconnect();
    this.parts.parts.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
  }

  private at(h: Home, turn = 0): string {
    return `translate(${h.x.toFixed(2)}px, ${h.y.toFixed(2)}px) rotate(${turn}deg)`;
  }

  private report(): void {
    const n = this.count;
    this.parts.stage.toggleAttribute('data-built', n === this.built.length);
    this.opts.onCount(n);
  }

  private move(i: number, from: Home, to: Home, delay: number): void {
    const el = this.parts.parts[i];
    const toLine = to === this.slot[i];
    el.toggleAttribute('data-built', toLine);
    // its outline in the line gives way to it
    this.parts.slots[i].toggleAttribute('data-filled', toLine);
    // seated, a part is the line's: it leaves the tab order
    el.tabIndex = toLine ? -1 : 0;
    el.setAttribute('aria-hidden', String(toLine));
    el.style.transform = this.at(to);

    if (this.opts.reducedMotion) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
      return;
    }

    // Off the rail it comes up a little and turns, as a part does in the
    // nippers; then it travels and settles square. Odd parts turn one way,
    // even parts the other.
    const lift = el.offsetHeight * 0.16;
    const turn = (i % 2 ? 1 : -1) * 9;
    const up: Home = { x: from.x, y: from.y - lift };
    el.dataset.flying = '';
    const flight = el.animate(
      [
        { transform: this.at(from), easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
        { transform: this.at(up, turn), offset: 0.2, easing: this.settle },
        { transform: this.at(to) },
      ],
      { duration: FLIGHT_MS, delay, fill: 'backwards' },
    );
    const landed = () => { delete el.dataset.flying; };
    flight.addEventListener('finish', landed);
    flight.addEventListener('cancel', landed);
  }
}
