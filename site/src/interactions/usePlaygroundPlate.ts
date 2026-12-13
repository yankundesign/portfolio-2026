import { useEffect, type RefObject } from 'react';
import { PlateFan } from './playgroundHand';
import { playgroundWindow } from './playgroundWindow';

/**
 * usePlaygroundPlate — the Playground's plate on the works page's contact
 * sheet. `linkRef` is the plate's link. The card under the cursor rises
 * (PlateFan), and the plate's frame is what the playground opens out of and
 * closes back to (PlaygroundWindow).
 */
export function usePlaygroundPlate(linkRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const link = linkRef.current;
    const frame = link?.querySelector<HTMLElement>('[data-thumb-frame]');
    const cards = link?.querySelector<HTMLElement>('[data-fan]');
    if (!link || !frame || !cards) return;
    const fan = new PlateFan(link, cards);
    const leave = playgroundWindow.register('/works', {
      box() {
        const r = frame.getBoundingClientRect();
        return r.width ? { l: r.left, t: r.top, w: r.width, h: r.height } : null;
      },
      closed: () => link.focus({ preventScroll: true }),
    });
    return () => { leave(); fan.destroy(); };
  }, [linkRef]);
}
