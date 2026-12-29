import { playgroundWindow, type Box, type PlaygroundBase } from '../playgroundWindow';
import { clamp, lerp, narrow, reduced, Scope, smooth, stage } from './kit';

const OPEN_MS = 680;
const CLOSE_MS = 540;
const inOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

export interface PlaygroundPageOptions {
  /** The page's root: it is told when the page is up (`data-up`). */
  root: HTMLElement;
  /** The page: a scroller of its own when it lies over another page. */
  pg: HTMLElement;
  /** The window's edge while it is neither what it opened from nor the page. */
  edge: HTMLElement;
  /** The link that goes back; it takes the focus when the page was opened by keyboard. */
  back: HTMLElement;
  /** The page lies over the homepage or the works page, and opened from something there. */
  over: boolean;
  /** The page it was opened from. */
  from?: PlaygroundBase;
  /** Esc closes what is nearest: this closes the one thing opened over the wall. */
  closeOpened: () => void;
  /** The page has gone; the URL should follow. */
  onLeft: () => void;
}

/**
 * PlaygroundPage — the page as a window.
 *
 * One number, u: 0 is the cover on the works page (or the hand on the homepage), 1
 * is the window. The page lies over the page it came from, clipped to the
 * frame. As on the works page, the frame moves and the picture changes inside
 * it: the cover gives way to the page's paper before the frame has grown, then
 * the frame's four edges move out to the window's. The page's ink comes in
 * once the frame is two thirds of the way; on the way back it goes first.
 *
 * A direct visit, a phone and reduced motion have no window: the page is
 * simply there, after a short cross-fade.
 */
export class PlaygroundPage {
  private o: PlaygroundPageOptions;
  private life = new Scope();
  private u = 0;
  private raf = 0;
  private from: Box | null = null;
  private moving = false;
  private left = false;

  constructor(options: PlaygroundPageOptions) {
    this.o = options;
    this.life.on(window, 'keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (stage.opened) this.o.closeOpened(); else this.leave();
    });
    this.life.on(window, 'resize', () => {
      if (!this.moving) return;
      this.from = this.opener?.box() ?? this.from;
      this.paint();
    });
  }

  private get opener() { return this.o.over ? playgroundWindow.opener(this.o.from) : null; }

  /** The page arrives: through its window if it was just opened from a plate, plainly otherwise. */
  enter(): void {
    const { pg, back } = this.o, opener = this.opener;
    const from = opener && playgroundWindow.fresh && !reduced() && !narrow() ? opener.box() : null;
    if (opener && from) {
      const byKey = playgroundWindow.byKey;
      this.from = from;
      this.moving = true;
      pg.inert = true;
      opener.hold?.();
      this.paint();
      this.travel(1, OPEN_MS, () => {
        this.up();
        if (byKey) back.focus({ preventScroll: true });
      });
      return;
    }
    this.u = 1;
    this.paint();
    if (!reduced()) pg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
    // The heading waits one frame below its line, so that it rises.
    this.life.frame(() => this.life.frame(() => this.arrive()));
    this.up();
  }

  /**
   * “← Works”, or Esc. From the top of the page the window closes back to where
   * it opened from; further down, and wherever there is no window, the page
   * goes with a short cross-fade.
   */
  leave(): void {
    if (this.left || this.moving || !stage.live || stage.opened) return;
    const { pg } = this.o, opener = this.opener;
    this.left = true;
    stage.set({ live: false });
    delete this.o.root.dataset.up;
    pg.inert = true;
    const to = opener && !reduced() && !narrow() && pg.scrollTop <= 8 ? opener.box() : null;
    if (!opener || !to) {
      pg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).onfinish = () => {
        opener?.rest?.();
        if (opener) playgroundWindow.whenUncovered(() => opener.closed?.());
        this.o.onLeft();
      };
      return;
    }
    this.from = to;
    this.moving = true;
    delete pg.dataset.in;
    opener.hold?.();
    this.life.later(() => this.travel(0, CLOSE_MS, () => {
      playgroundWindow.whenUncovered(() => opener.closed?.());
      this.o.onLeft();
    }), 120);
  }

  /** The route has gone (the back button, perhaps): stop, and let the opener rest. */
  end(): void {
    cancelAnimationFrame(this.raf);
    this.life.end();
    if (!this.left) this.opener?.rest?.();
    if (stage.live) stage.set({ live: false });
  }

  // ─── internals ───

  private up(): void {
    this.moving = false;
    this.o.pg.inert = false;
    this.opener?.rest?.();
    this.o.root.dataset.up = '';
    stage.set({ live: true });
  }

  private arrive(): void {
    const { pg } = this.o;
    pg.removeAttribute('data-wait');
    pg.dataset.in = '';
  }

  private paint(): void {
    const { pg, edge } = this.o, u = this.u, f = this.from;
    if (u <= 0 || u >= 1 || !f) {
      pg.style.clipPath = '';
      pg.style.opacity = u >= 1 ? '' : '0';
      edge.style.visibility = 'hidden';
      return;
    }
    const e = inOut(u), W = innerWidth, H = innerHeight;
    const l = f.l * (1 - e), t = f.t * (1 - e), w = lerp(f.w, W, e), h = lerp(f.h, H, e);
    pg.style.clipPath = `inset(${t.toFixed(2)}px ${(W - l - w).toFixed(2)}px ${(H - t - h).toFixed(2)}px ${l.toFixed(2)}px)`;
    pg.style.opacity = smooth(clamp(u / 0.2, 0, 1)).toFixed(3);   // the cards give way to the page's paper
    Object.assign(edge.style, {
      visibility: 'visible', width: `${w.toFixed(2)}px`, height: `${h.toFixed(2)}px`,
      transform: `translate(${l.toFixed(2)}px, ${t.toFixed(2)}px)`,
      boxShadow: `0 14px 44px rgba(22, 38, 94, ${(0.22 * Math.sin(Math.PI * u)).toFixed(3)})`,
    });
  }

  private travel(to: number, ms: number, done: () => void): void {
    cancelAnimationFrame(this.raf);
    const u0 = this.u, t0 = performance.now();
    const tick = (now: number) => {
      const p = clamp((now - t0) / ms, 0, 1);
      this.u = lerp(u0, to, p);
      if (to === 1 && this.u >= 0.66) this.arrive();
      this.paint();
      if (p < 1) this.raf = this.life.frame(tick); else { this.moving = false; done(); }
    };
    this.raf = this.life.frame(tick);
  }
}
