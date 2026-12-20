import { clamp, lerp } from '../motion';

/**
 * The playground's kit: what its pieces share.
 *
 * Each piece on the wall (the radio, the approval queue, the run that rewinds,
 * the character) is a plain function that takes the piece's markup and drives
 * it. They address their parts by name, so the page's stylesheet keeps those
 * names (Playground.module.css, under one scoped root).
 */

export { clamp, lerp };
export const smooth = (t: number): number => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
export const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const narrow = (): boolean => matchMedia('(max-width: 900px)').matches;
/** An arrow key as a step: −1 back or down, 1 forward or up, 0 for any other key. */
export const arrow = (key: string): number =>
  (key === 'ArrowLeft' || key === 'ArrowDown' ? -1 : key === 'ArrowRight' || key === 'ArrowUp' ? 1 : 0);

/** The one element a selector names. A piece's markup always has it. */
export function $<T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T {
  const el = root.querySelector<T>(sel);
  if (!el) throw new Error(`Playground: nothing matches ${sel}`);
  return el;
}
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T[] =>
  Array.from(root.querySelectorAll<T>(sel));

/**
 * The page's state, as far as its pieces need it. Nothing plays until the page
 * is up (the window has finished opening); the radio goes quiet while one thing
 * is opened over the wall.
 */
export class Stage {
  live: boolean;
  opened = false;
  private fns = new Set<() => void>();

  constructor(live = false) { this.live = live; }

  /** Hear of every change: the page up or gone, a thing opened or closed. */
  watch(fn: () => void): () => void {
    this.fns.add(fn);
    return () => { this.fns.delete(fn); };
  }

  set(next: { live?: boolean; opened?: boolean }): void {
    if (next.live !== undefined) this.live = next.live;
    if (next.opened !== undefined) this.opened = next.opened;
    for (const fn of [...this.fns]) fn();
  }
}
export const stage = new Stage();

/**
 * Everything a piece starts, so that leaving the page stops it: listeners,
 * frames, timers, observers. After `end()` no frame or timer it asked for runs.
 */
export class Scope {
  private ac = new AbortController();
  private dead = false;
  private undo: (() => void)[] = [];

  on<K extends keyof HTMLElementEventMap>(
    target: EventTarget, type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions,
  ): void {
    target.addEventListener(type, fn as EventListener, { ...opts, signal: this.ac.signal });
  }

  frame(fn: FrameRequestCallback): number {
    return this.dead ? 0 : requestAnimationFrame((t) => { if (!this.dead) fn(t); });
  }

  later(fn: () => void, ms: number): number {
    return this.dead ? 0 : window.setTimeout(() => { if (!this.dead) fn(); }, ms);
  }

  /** Whether `el` is on screen, by at least `threshold` of itself. */
  seen(el: Element, threshold: number, fn: (seen: boolean) => void): void {
    const io = new IntersectionObserver(([e]) => fn(e.isIntersecting), { threshold });
    io.observe(el);
    this.undo.push(() => io.disconnect());
  }

  /** Something to take back when the piece goes. */
  add(fn: () => void): void { this.undo.push(fn); }

  end = (): void => {
    this.dead = true;
    this.ac.abort();
    this.undo.splice(0).reverse().forEach((fn) => fn());
  };
}
