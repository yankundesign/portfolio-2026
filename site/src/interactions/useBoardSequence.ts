import { useEffect, useState, type RefObject } from 'react';
import { useReducedMotion } from './useReducedMotion';

/**
 * A board whose picture changes over a strip of its steps (SequenceBoard).
 *
 * Each picture belongs to a step, and a step may hold more than one. While
 * 40% of the stage is on screen the pictures follow one another, each up for
 * `dwell` ms, and the current step's rule inks for as long as its pictures
 * are up. Pointing at a step, focusing it or clicking it holds that step on
 * its last picture; leaving the strip lets the sequence go on, from that
 * step's first picture. Reduced motion never starts it: the reader steps
 * through by pointing.
 *
 * `stepOf` is the step of each picture, in order. Pass one array for the
 * component's life (useMemo).
 */
export function useBoardSequence(stageRef: RefObject<HTMLElement | null>, stepOf: readonly number[], dwell: number) {
  const reducedMotion = useReducedMotion();
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.4 });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [stageRef]);

  const playing = visible && !held && !reducedMotion;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setAt((i) => (i + 1) % stepOf.length), dwell);
    return () => window.clearTimeout(timer);
  }, [playing, at, dwell, stepOf]);

  return {
    /** The picture that is up. */
    at,
    /** The step it belongs to. */
    step: stepOf[at] ?? 0,
    held,
    playing,
    /** Whether the current step's rule is inked at all: it is not while the board is off screen. */
    lit: playing || held || reducedMotion,
    hold: (step: number) => {
      const last = stepOf.lastIndexOf(step);
      if (last < 0) return;
      setHeld(true);
      setAt(last);
    },
    release: () => {
      setHeld(false);
      setAt((i) => Math.max(0, stepOf.indexOf(stepOf[i] ?? 0)));
    },
  };
}
