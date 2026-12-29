/**
 * LetterField — a title whose letters swell under the cursor, as the
 * homepage's name does (MonographPointer), for a title on a page that scrolls.
 *
 * The same rule, at poster size: each letter's weight and softness follow a
 * Gaussian field around the pointer, a fifth of the window wide, eased toward its value every
 * frame. Letter centres are measured from the title's own corner, with the page
 * (on arming, on resize), never in the write loop; the pointer is read in the
 * same frame, so the field holds however the page has scrolled. The loop runs only while a
 * letter is still moving.
 *
 * Touch and reduced motion: nothing runs.
 */

interface Letter { el: HTMLElement; cx: number; cy: number; w: number; soft: number; ww: number; ws: number }

const REST = 300;
const SWELL = 330;

export class LetterField {
  private root: HTMLElement;
  private letters: Letter[];
  private mx = -1e5;
  private my = -1e5;
  private raf = 0;
  private last = 0;
  private armed = false;
  private timer = 0;
  private live: boolean;

  /** `armAfter`: how long the title takes to arrive; its letters are measured once they have. */
  constructor(root: HTMLElement, armAfter: number) {
    this.root = root;
    this.letters = Array.from(root.querySelectorAll<HTMLElement>('[data-letter]')).map((el) => ({
      el, cx: 0, cy: 0, w: REST, soft: 0, ww: REST, ws: 0,
    }));
    this.live =
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!this.live) return;
    this.timer = window.setTimeout(() => { this.measure(); this.armed = true; }, armAfter);
    window.addEventListener('pointermove', this.onMove, { passive: true });
    window.addEventListener('resize', this.measure);
  }

  destroy(): void {
    window.clearTimeout(this.timer);
    cancelAnimationFrame(this.raf);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('resize', this.measure);
  }

  private measure = (): void => {
    const o = this.root.getBoundingClientRect();
    for (const L of this.letters) {
      const r = L.el.getBoundingClientRect();
      L.cx = r.left + r.width / 2 - o.left;
      L.cy = r.top + r.height / 2 - o.top;
    }
  };

  private onMove = (e: PointerEvent): void => {
    const o = this.root.getBoundingClientRect();
    this.mx = e.clientX - o.left;
    this.my = e.clientY - o.top;
    if (this.armed && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
  };

  private frame = (now: number): void => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const R = window.innerWidth * 0.2, k = 1 - Math.pow(1 - 0.14, dt * 60);
    let moving = false;
    for (const L of this.letters) {
      const f = Math.exp(-((Math.hypot(this.mx - L.cx, this.my - L.cy) / R) ** 2));
      const w = REST + SWELL * f, soft = 100 * f;
      L.w += (w - L.w) * k;
      L.soft += (soft - L.soft) * k;
      if (Math.abs(w - L.w) > 0.5 || Math.abs(soft - L.soft) > 0.5) moving = true;
      if (Math.abs(L.w - L.ww) > 0.5 || Math.abs(L.soft - L.ws) > 0.5) {
        L.ww = L.w; L.ws = L.soft;
        L.el.style.fontWeight = L.w.toFixed(0);
        L.el.style.fontVariationSettings = `'opsz' 144, 'SOFT' ${L.soft.toFixed(0)}, 'WONK' 1`;
      }
    }
    this.raf = moving ? requestAnimationFrame(this.frame) : 0;
  };
}
