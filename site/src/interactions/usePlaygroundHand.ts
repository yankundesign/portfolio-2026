import { useEffect, useRef, type RefObject } from 'react';
import { HomeHand } from './playgroundHand';
import { playgroundWindow } from './playgroundWindow';

/**
 * usePlaygroundHand — the hand of cards under the homepage's fourth line.
 * Pointing at the row deals it (HomeHand); it is also what the playground
 * opens out of and closes back to (PlaygroundWindow). `active`: the homepage
 * is the page (the notebook closed, not a phone).
 */
export function usePlaygroundHand({ hostRef, rowRef, linkRef, bookRef, active }: {
  hostRef: RefObject<HTMLElement | null>;
  rowRef: RefObject<HTMLElement | null>;
  linkRef: RefObject<HTMLElement | null>;
  bookRef: RefObject<HTMLElement | null>;
  active: boolean;
}): void {
  const handRef = useRef<HomeHand | null>(null);

  useEffect(() => {
    const host = hostRef.current, row = rowRef.current, link = linkRef.current, book = bookRef.current;
    if (!host || !row || !link || !book) return;
    const hand = new HomeHand({ host, row, link, book });
    handRef.current = hand;
    const leave = playgroundWindow.register('/', {
      box: hand.box,
      hold: hand.show,
      rest: hand.clear,
      // Back on the homepage: the hand is still out, and gathers once the cursor has had a moment to say otherwise.
      closed: () => { link.focus({ preventScroll: true }); hand.release(700); },
    });
    return () => { leave(); hand.destroy(); handRef.current = null; };
  }, [hostRef, rowRef, linkRef, bookRef]);

  useEffect(() => { handRef.current?.setActive(active); }, [active]);
}
