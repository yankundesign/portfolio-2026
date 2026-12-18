import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { Project } from '../data/projects';
import type { NotebookState } from './notebookEngine';
import { SketchSpread } from './sketchSpread';

export interface SketchSpreadHandle {
  /** A case study's opening board is flying home to this row's picture (see SketchSpread.landing). */
  landing: (row: number) => void;
}

/**
 * useSketchSpread — the works page's six sketches (SketchSpread). `rootRef` is
 * the spread, `labelRef` the label that is the cursor over a row. `active` is
 * false on phones, where the works page is a list and nothing is drawn.
 * `pictures`: the covers may load (the book has been asked for).
 */
export function useSketchSpread({
  rootRef, labelRef, projects, state, active, pictures, reducedMotion,
}: {
  rootRef: RefObject<HTMLElement | null>;
  labelRef: RefObject<HTMLElement | null>;
  projects: Project[];
  state: NotebookState;
  active: boolean;
  pictures: boolean;
  reducedMotion: boolean;
}): SketchSpreadHandle {
  const spread = useRef<SketchSpread | null>(null);
  // The book's state as the spread is made; later changes go through setState.
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; spread.current?.setState(state); }, [state]);

  useEffect(() => {
    const root = rootRef.current, label = labelRef.current;
    if (!active || !root || !label) return;
    const made = new SketchSpread({ root, label, projects, still: reducedMotion, state: stateRef.current });
    spread.current = made;
    return () => { made.destroy(); spread.current = null; };
  }, [rootRef, labelRef, projects, active, reducedMotion]);

  // The covers, and the notes' reading face, which the homepage never asks for:
  // the notes are measured again once it is in.
  useEffect(() => {
    if (!pictures || !active) return;
    spread.current?.pictures();
    let live = true;
    void Promise.all([document.fonts.load('350 1em Geist'), document.fonts.load('350 1em Fraunces')])
      .then(() => { if (live) spread.current?.typeset(); }, () => undefined);
    return () => { live = false; };
  }, [pictures, active, reducedMotion, projects]);

  const landing = useCallback((row: number) => { spread.current?.landing(row); }, []);
  return { landing };
}
