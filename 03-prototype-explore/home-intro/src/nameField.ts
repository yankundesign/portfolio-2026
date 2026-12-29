import { useEffect, type RefObject } from 'react';

/**
 * NameField — the homepage's name at reading size. The poster's rule
 * (MonographPointer): each letter gains weight and softness under the cursor,
 * in a Gaussian field, eased every frame. Here the field is sized to the type,
 * so at 32px it still picks out letters instead of the whole name. The optical
 * size is left to the browser: a cut made for 144px has hairlines too thin for
 * this one. The loop runs only while a letter is moving.
 */
const REST = 340, SWELL = 300;   // weight at rest, and what the cursor adds: up to 640
const REACH = 1.75;              // the field's radius, in em of the name
const EASE = 0.16;

interface Letter { el: HTMLElement; cx: number; cy: number; w: number; soft: number; ww: number; ws: number }

class NameField {
  private root: HTMLElement;
  private letters: Letter[];
  private em = 32;
  private mx = -1e5;
  private my = -1e5;
  private raf = 0;
  private last = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    this.letters = [...root.querySelectorAll<HTMLElement>('[data-swell]')].map((el) => ({ el, cx: 0, cy: 0, w: REST, soft: 0, ww: REST, ws: 0 }));
    this.measure();
    void document.fonts.ready.then(this.measure);
    window.addEventListener('pointermove', this.onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', this.onLeave);
    window.addEventListener('resize', this.measure);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('pointermove', this.onMove);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    window.removeEventListener('resize', this.measure);
    for (const L of this.letters) { L.el.style.fontWeight = ''; L.el.style.fontVariationSettings = ''; }
  }

  /** Centres at rest, in the page. Never while a letter is swollen: they would drift. */
  private measure = (): void => {
    if (this.raf) return;
    this.em = parseFloat(getComputedStyle(this.root).fontSize);
    for (const L of this.letters) { const r = L.el.getBoundingClientRect(); L.cx = r.left + r.width / 2; L.cy = r.top + r.height * 0.55; }
  };

  private onMove = (e: PointerEvent): void => { this.mx = e.clientX; this.my = e.clientY; this.run(); };
  private onLeave = (): void => { this.mx = this.my = -1e5; this.run(); };
  private run() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); } }

  private frame = (now: number): void => {
    const k = 1 - Math.pow(1 - EASE, Math.min(0.05, (now - this.last) / 1000) * 60), R = REACH * this.em;
    this.last = now;
    let moving = false;
    for (const L of this.letters) {
      const f = Math.exp(-((Math.hypot(this.mx - L.cx, this.my - L.cy) / R) ** 2)), w = REST + SWELL * f, soft = 100 * f;
      L.w += (w - L.w) * k; L.soft += (soft - L.soft) * k;
      if (Math.abs(w - L.w) > 0.5 || Math.abs(soft - L.soft) > 0.5) moving = true;
      if (Math.abs(L.w - L.ww) > 0.5 || Math.abs(L.soft - L.ws) > 0.5) {
        L.ww = L.w; L.ws = L.soft;
        L.el.style.fontWeight = L.w.toFixed(0);
        L.el.style.fontVariationSettings = `'SOFT' ${L.soft.toFixed(0)}, 'WONK' 1`;
      }
    }
    this.raf = moving ? requestAnimationFrame(this.frame) : 0;
  };
}

/** `on`: this name is on the page, the notebook is closed, and there is a cursor. */
export function useNameField(ref: RefObject<HTMLElement | null>, on: boolean): void {
  useEffect(() => {
    if (!on || !ref.current || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const field = new NameField(ref.current);
    return () => field.destroy();
  }, [ref, on]);
}
