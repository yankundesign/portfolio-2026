import { clamp, lerp } from './motion';
import type { Box } from './playgroundWindow';

/**
 * The playground's six cards, as a hand.
 *
 * One construction rule for both places they appear: card i is turned
 * (i − 2.5) · STEP degrees about one point below the hand, and the cursor's
 * own angle about that point picks a card. The card it picks rises along its
 * length by a Gaussian of how far its angle is from the cursor's, on a spring.
 */
const STEP = 5.4;          // degrees between cards
const AR = 95 / 60;        // a card's height over its width
const PICK = 4.2;          // the Gaussian's width, in degrees
const LIFT = 0.17;         // how far a card rises, of its height

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = () => matchMedia('(max-width: 900px)').matches;
/** A card shows its left part (the next one lies over its right), so the part under the cursor is about 2° left of its middle; the top card shows whole. */
const aim = (i: number, n: number) => (i - (n - 1) / 2) * STEP - (i < n - 1 ? 2 : 0);
const pick = (phi: number, i: number, n: number, ch: number) => ch * LIFT * Math.exp(-(((phi - aim(i, n)) / PICK) ** 2));

/**
 * PlateFan — the hand on the works page's sixth plate. The cards are placed by
 * CSS (PlaygroundCards.module.css, in the plate's own units); this writes only
 * how far each has risen, `--up`, in the plate's pixels.
 */
export class PlateFan {
  private els: HTMLElement[];
  private st: { up: number; vu: number }[];
  private raf = 0;
  private inside = false;
  private mx = 0;
  private my = 0;
  private off = new AbortController();
  private fan: HTMLElement;
  // The stylesheet's numbers: a card's width and the pivot's depth (of the plate's width), the cards' top (of its height).
  private CW = 0.262;
  private RHO = 1.26;
  private TOP = 0.14;

  /** `link` is what is pointed at; `fan` holds the cards. */
  constructor(link: HTMLElement, fan: HTMLElement) {
    this.fan = fan;
    this.els = [...fan.querySelectorAll<HTMLElement>('[data-card]')];
    this.st = this.els.map(() => ({ up: 0, vu: 0 }));
    const signal = this.off.signal;
    const at = (e: PointerEvent) => { this.mx = e.clientX; this.my = e.clientY; };
    link.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch' || still() || small()) return;
      at(e); this.inside = true; this.kick();
    }, { signal });
    link.addEventListener('pointermove', (e) => { at(e); if (this.inside) this.kick(); }, { signal });
    link.addEventListener('pointerleave', () => { this.inside = false; this.kick(); }, { signal });
  }

  destroy(): void {
    this.off.abort();
    cancelAnimationFrame(this.raf);
    this.els.forEach((el) => el.style.removeProperty('--up'));
  }

  private kick(): void { if (!this.raf) this.raf = requestAnimationFrame(this.step); }

  private step = (): void => {
    this.raf = 0;
    const { fan, st } = this, n = st.length;
    const W = fan.clientWidth, H = fan.clientHeight, r = fan.getBoundingClientRect();
    if (!W || !r.width) return;
    // The book may be drawn larger or smaller than it is laid out: measure the cursor in the plate's own pixels.
    const k = W / r.width, cx = (this.mx - r.left) * k, cy = (this.my - r.top) * k;
    const ch = W * this.CW * AR, py = H * this.TOP + ch + W * this.RHO;
    const phi = (Math.atan2(cx - W / 2, py - cy) * 180) / Math.PI;
    let busy = false;
    st.forEach((s, i) => {
      const target = this.inside ? pick(phi, i, n, ch) : 0;
      s.vu += (target - s.up) * 0.2; s.vu *= 0.7; s.up += s.vu;
      if (Math.abs(s.vu) > 0.01 || Math.abs(target - s.up) > 0.02) busy = true; else s.up = target;
      this.els[i].style.setProperty('--up', s.up.toFixed(2));
    });
    if (busy) this.kick();
  };
}

export interface HomeHandParts {
  /** The hand: it holds the six cards, under the index. */
  host: HTMLElement;
  /** The index's Playground row. */
  row: HTMLElement;
  /** The row's link. */
  link: HTMLElement;
  /** Where the notebook rests: the cards are dealt from under its lower left corner. */
  book: HTMLElement;
}

/**
 * HomeHand — the hand under the homepage's fourth line.
 *
 * One number per card, d: 0 is tucked under the notebook's lower left corner,
 * 1 is its place in the hand. Pointing at the Playground row (or at the hand)
 * deals them, first card first, each on a spring; leaving gathers them, last
 * card first. In the hand, the card under the cursor rises, as on the plate.
 * At rest there is nothing on the page.
 */
export class HomeHand {
  private els: HTMLElement[];
  private st: { d: number; vd: number; to: number; up: number; vu: number }[];
  private cw = 0;
  private ch = 0;
  private R = 0;
  private half = 0;
  private P = { x: 0, y: 0 };
  private T = { x: 0, y: 0 };
  private raf = 0;
  private want = false;
  private changed = 0;
  private inRow = false;
  private inHand = false;
  private focus = false;
  private held = false;
  private active = true;
  private grace = 0;
  private late = 0;
  private mx = 0;
  private my = 0;
  private off = new AbortController();
  private parts: HomeHandParts;

  constructor(parts: HomeHandParts) {
    this.parts = parts;
    const { host, row, link } = parts, signal = this.off.signal;
    this.els = [...host.querySelectorAll<HTMLElement>('[data-card]')];
    this.st = this.els.map(() => ({ d: 0, vd: 0, to: 0, up: 0, vu: 0 }));
    const mouse = (e: PointerEvent) => this.active && e.pointerType !== 'touch' && !small();
    row.addEventListener('pointerenter', (e) => { if (mouse(e)) { this.inRow = true; this.update(); } }, { signal });
    row.addEventListener('pointerleave', () => { this.inRow = false; this.update(); }, { signal });
    host.addEventListener('pointerenter', (e) => { if (mouse(e)) { this.mx = e.clientX; this.my = e.clientY; this.inHand = true; this.update(); this.kick(); } }, { signal });
    host.addEventListener('pointermove', (e) => { this.mx = e.clientX; this.my = e.clientY; if (this.inHand) this.kick(); }, { signal });
    host.addEventListener('pointerleave', () => { this.inHand = false; this.update(); this.kick(); }, { signal });
    link.addEventListener('focus', () => { this.focus = this.active && link.matches(':focus-visible') && !small(); this.update(); }, { signal });
    link.addEventListener('blur', () => { this.focus = false; this.update(); }, { signal });
    window.addEventListener('resize', () => this.size(), { signal });
    this.size();
  }

  destroy(): void {
    this.off.abort();
    cancelAnimationFrame(this.raf);
    clearTimeout(this.grace);
    clearTimeout(this.late);
  }

  /** The homepage is the page (the notebook closed, a pointer's screen): otherwise the hand is put away. */
  setActive(active: boolean): void {
    if (this.active === active) return;
    this.active = active;
    if (!active && !this.held) this.clear();
  }

  /** Where the playground's window opens from and closes to: the hand's own box. */
  box = (): Box | null => {
    this.size();
    if (!this.cw) return null;
    const h = this.parts.host.getBoundingClientRect();
    return { l: h.left, t: h.top, w: this.half * 2, h: h.height };
  };

  /** Dealt, and held there, whatever the cursor does. */
  show = (): void => { this.held = true; clearTimeout(this.grace); clearTimeout(this.late); this.jump(true); };

  /** Let go after a moment: the cursor decides again. */
  release = (ms: number): void => {
    clearTimeout(this.late);
    this.late = window.setTimeout(() => { this.held = false; this.update(); }, ms);
  };

  /** Put away at once. */
  clear = (): void => {
    this.inRow = this.inHand = this.focus = this.held = false;
    clearTimeout(this.grace); clearTimeout(this.late);
    this.jump(false);
  };

  // ─── internals ───

  private size(): void {
    const { host, book } = this.parts;
    this.cw = this.els[0]?.offsetWidth ?? 0; this.ch = this.els[0]?.offsetHeight ?? 0;
    if (!this.cw) return;
    const n = this.els.length, h = host.getBoundingClientRect(), b = book.getBoundingClientRect();
    this.R = this.ch * 3.4;                                                                  // from the pivot to a card's middle
    this.half = Math.sin((((n - 1) / 2) * STEP * Math.PI) / 180) * this.R + this.cw * 0.56;   // half the hand's width
    this.P = { x: this.half, y: this.ch / 2 + this.R };                                      // the pivot, below the hand
    this.T = { x: b.left - h.left + this.ch * 0.6, y: b.bottom - h.top - this.ch * 0.68 };   // tucked: under the book's lower left corner
    this.draw();
  }

  private draw(): void {
    const { cw, ch, R, P, T } = this, n = this.els.length;
    if (!cw) return;
    this.st.forEach((s, i) => {
      const a = (i - (n - 1) / 2) * STEP, rad = (a * Math.PI) / 180;
      const x = lerp(T.x, P.x + (R + s.up) * Math.sin(rad), s.d), y = lerp(T.y, P.y - (R + s.up) * Math.cos(rad), s.d);
      this.els[i].style.transform = `translate(${(x - cw / 2).toFixed(2)}px, ${(y - ch / 2).toFixed(2)}px) rotate(${lerp(-9, a, s.d).toFixed(2)}deg)`;
      this.els[i].style.opacity = clamp(s.d * 8, 0, 1).toFixed(3);
    });
  }

  private kick(): void { if (!this.raf) this.raf = requestAnimationFrame(this.step); }

  private step = (now: number): void => {
    this.raf = 0;
    const n = this.st.length, h = this.parts.host.getBoundingClientRect();
    const phi = (Math.atan2(this.mx - h.left - this.P.x, this.P.y - (this.my - h.top)) * 180) / Math.PI;
    let busy = this.inHand;
    this.st.forEach((s, i) => {
      if (now - this.changed >= (this.want ? i : n - 1 - i) * 42) s.to = this.want ? 1 : 0; else busy = true;
      s.vd += (s.to - s.d) * 0.08; s.vd *= 0.62; s.d += s.vd;
      const lift = this.inHand && s.to === 1 ? pick(phi, i, n, this.ch) : 0;
      s.vu += (lift - s.up) * 0.2; s.vu *= 0.7; s.up += s.vu;
      if (Math.abs(s.vd) > 0.0004 || Math.abs(s.to - s.d) > 0.0008 || Math.abs(s.vu) > 0.01 || Math.abs(lift - s.up) > 0.02) busy = true;
    });
    if (!busy) this.st.forEach((s) => { s.d = s.to; });   // at rest a card is exactly tucked, or exactly in its place
    this.draw();
    if (busy) this.kick();
  };

  private jump(on: boolean): void {
    this.want = on;
    cancelAnimationFrame(this.raf); this.raf = 0;
    if (on) this.size();
    this.st.forEach((s) => { s.to = s.d = on ? 1 : 0; s.vd = s.up = s.vu = 0; });
    this.parts.host.toggleAttribute('data-out', on);
    this.draw();
  }

  private set(on: boolean): void {
    if (this.want === on) return;
    if (still()) { this.jump(on); return; }
    if (on && this.st.every((s) => s.d < 0.001)) this.size();
    this.want = on; this.changed = performance.now();
    this.parts.host.toggleAttribute('data-out', on);
    this.kick();
  }

  private update(): void {
    clearTimeout(this.grace);
    if (this.inRow || this.inHand || this.focus || this.held) this.set(true);
    else this.grace = window.setTimeout(() => this.set(false), 160);   // time to cross from the row to the hand
  }
}
