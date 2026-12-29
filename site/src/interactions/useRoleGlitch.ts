import { useEffect, type RefObject } from 'react';
import { RoleGlitch } from './roleGlitch';

/**
 * useRoleGlitch — two titles taking turns on one line (RoleGlitch) while `on`:
 * the homepage is the page. `calm`: reduced motion. `titles` is a constant.
 */
export function useRoleGlitch(ref: RefObject<HTMLElement | null>, titles: readonly string[], on: boolean, calm: boolean): void {
  useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    const glitch = new RoleGlitch(el, titles, calm);
    return () => glitch.destroy();
  }, [ref, titles, on, calm]);
}
