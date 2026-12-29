import { useEffect, type RefObject } from 'react';
import { MonographIndex } from './before/monographIndex';

/** The menu's strings and ink (MonographIndex) on a second list, with a loop of its own. */
export function useStrings(ref: RefObject<HTMLElement | null>, active: boolean, reducedMotion: boolean): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const index = new MonographIndex(el);
    index.configure({ reducedMotion });
    let raf = 0, last = performance.now(), x = -1, y = -1, t = last, seen = false;
    const measure = () => index.measure();
    const move = (e: PointerEvent) => {
      const now = performance.now();
      if (active && !reducedMotion && seen) index.cross(x, y, e.clientX, e.clientY, now - t, now);
      x = e.clientX; y = e.clientY; t = now; seen = true;
      index.locate(active ? x : -1, active ? y : -1);
    };
    const frame = (now: number) => {
      index.frame(now, Math.min(0.05, Math.max(0.001, (now - last) / 1000)), x, y, active && !reducedMotion && seen);
      last = now; raf = requestAnimationFrame(frame);
    };
    measure();
    void document.fonts.ready.then(measure);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('resize', measure);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', move); window.removeEventListener('resize', measure); index.destroy(); };
  }, [ref, active, reducedMotion]);
}
