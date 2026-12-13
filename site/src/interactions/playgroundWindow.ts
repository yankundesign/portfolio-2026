/**
 * PlaygroundWindow — what the playground opens from.
 *
 * The playground has two ways in: the sixth plate on the works page's contact
 * sheet, and the hand of cards under the homepage's fourth line. Opened from
 * either, the page lies over the page it came from, and its frame grows from
 * the plate (or the hand) to the window; closing sends it back. Each of the
 * two registers here while it is on the page, so the playground can ask where
 * it is now.
 *
 * One for the app, like plateCarry.
 */

export interface Box { l: number; t: number; w: number; h: number }

/** The page the playground lies over. */
export type PlaygroundBase = '/' | '/works';

export interface PlaygroundOpener {
  /** Where the window opens from and closes to, as it is now. */
  box(): Box | null;
  /** The window is about to move: hold still (the homepage's hand stays dealt). */
  hold?(): void;
  /** The window is fully open, or the page has gone some other way: what it opened from can rest. */
  rest?(): void;
  /** The window has closed back to it, and the page under is the page again: take the focus. */
  closed?(): void;
}

/** History state on /playground: where it was opened from, and by which load of the app. */
export interface PlaygroundState { from?: PlaygroundBase; over?: string }

class PlaygroundWindow {
  /** Opened by keyboard: focus goes to the page's back link once the window is open. */
  byKey = false;
  /** This load of the app. History state from an earlier load is not ours to lie over. */
  readonly session = Math.random().toString(36).slice(2);
  private openers: Partial<Record<PlaygroundBase, PlaygroundOpener>> = {};
  private armed = -Infinity;
  private pending: (() => void) | null = null;

  /** The plate, or the hand, while it is on the page. Returns the way to take it away. */
  register(base: PlaygroundBase, opener: PlaygroundOpener): () => void {
    this.openers[base] = opener;
    return () => { if (this.openers[base] === opener) delete this.openers[base]; };
  }

  opener(base: PlaygroundBase | undefined): PlaygroundOpener | null {
    return (base && this.openers[base]) ?? null;
  }

  /** The click that opens the page: the window flies open only just after it. */
  open(byKey: boolean): void {
    this.byKey = byKey;
    this.armed = performance.now();
  }

  get fresh(): boolean { return performance.now() - this.armed < 600; }

  /** The page this history state lies over, if it was opened over one in this load of the app. */
  under(state: unknown): PlaygroundBase | null {
    const s = state as PlaygroundState | null;
    return s?.over === this.session && (s.from === '/' || s.from === '/works') ? s.from : null;
  }

  /** Something to do once the page under the playground is the page again. */
  whenUncovered(fn: () => void): void { this.pending = fn; }

  uncovered(): void {
    const fn = this.pending;
    this.pending = null;
    fn?.();
  }
}

export const playgroundWindow = new PlaygroundWindow();
