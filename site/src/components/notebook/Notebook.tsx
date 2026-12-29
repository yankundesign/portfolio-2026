import { useEffect, useRef, type ReactNode } from 'react';
import { NOTEBOOK_ASSETS } from '../../data/notebook';
import type { NotebookEngine, NotebookState } from '../../interactions/notebookEngine';
import { useFollowLabel } from '../../interactions/useFollowLabel';
import FieldCover from './FieldCover';
import styles from './Notebook.module.css';

export interface NotebookProps {
  engine: NotebookEngine;
  state: NotebookState;
  onClose: () => void;
  /** True when the last interaction was the keyboard: focus the first entry on open. */
  keyboardOpen: boolean;
  /** What is on the two pages (sized in container units of the spread). */
  children: ReactNode;
  /**
   * What is on the left page, again: it is printed on the cover's lining, which
   * is the left page until the cover is down, and turns with it.
   */
  lining?: ReactNode;
}

/**
 * Notebook — the homepage's one object, drawn in 3D.
 *
 * The book box is the open spread; the cover is its right half, hinged at the
 * spine. Every moving part registers with the engine through `engine.ref()`;
 * React only renders structure and state, never per-frame motion.
 *
 * Closing lives on the book: a tab slides out from under the fore-edge, the
 * paper around the book closes it (there the cursor becomes “Close ×”), and Esc.
 */
export default function Notebook({ engine, state, onClose, keyboardOpen, children, lining }: NotebookProps) {
  const insideRef = useRef<HTMLDivElement>(null);
  const { labelRef, onPointerMove, onPointerLeave, onPointerDown, hide } = useFollowLabel();
  const open = state === 'open';

  // The label belongs to the open book only.
  useEffect(() => { if (!open) hide(); }, [open, hide]);

  // How it was opened, not what was pressed last: a key pressed later must not move the focus.
  const byKey = useRef(keyboardOpen);
  useEffect(() => { if (!open) byKey.current = keyboardOpen; }, [open, keyboardOpen]);

  // Land focus inside the book when it opens: on the first work for
  // keyboard readers, on the pages (nothing highlighted) for pointers.
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => {
      const inside = insideRef.current;
      if (!inside) return;
      const first = inside.querySelector<HTMLElement>('a');
      if (byKey.current && first) first.focus({ preventScroll: true });
      else inside.focus({ preventScroll: true });
    }, 300);
    return () => window.clearTimeout(id);
  }, [open]);

  return (
    <div className={styles.layer} ref={engine.ref('layer')} data-state={state}>
      <div
        className={styles.backdrop}
        onClick={onClose}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onPointerDown={onPointerDown}
        aria-hidden="true"
      />
      <div className={styles.book} ref={engine.ref('book')}>
        <div className={`${styles.shadow} ${styles.shadowLeft}`} ref={engine.ref('shadowL')} />
        <div className={`${styles.shadow} ${styles.shadowRight}`} ref={engine.ref('shadowR')} />
        <img className={styles.ribbon} ref={engine.ref('ribbon')} src={NOTEBOOK_ASSETS.ribbon} alt="" draggable={false} />
        <button
          type="button"
          className={styles.tab}
          onClick={onClose}
          tabIndex={open ? 0 : -1}
          aria-label="Close the notebook"
        >
          <span>Close</span>
          <i aria-hidden="true">×</i>
        </button>
        <div className={styles.pages} ref={engine.ref('pages')}>
          <img className={styles.spread} src={NOTEBOOK_ASSETS.spread} alt="" draggable={false} />
          <div
            ref={insideRef}
            className={styles.inside}
            tabIndex={-1}
            inert={!open}
          >
            {children}
          </div>
        </div>
        <div className={styles.cast} ref={engine.ref('cast')} />
        <div className={styles.cover} ref={engine.ref('cover')} aria-hidden="true">
          <div className={styles.front} ref={engine.ref('front')}>
            <FieldCover active={state === 'closed'} />
            <div className={styles.frontShade} ref={engine.ref('frontShade')} />
          </div>
          <div className={styles.back} ref={engine.ref('back')} style={{ backgroundImage: `url(${NOTEBOOK_ASSETS.spread})` }}>
            <div className={`${styles.inside} ${styles.lining}`} inert>{lining}</div>
            <div className={styles.backShade} ref={engine.ref('backShade')} />
          </div>
          <div className={styles.edge} ref={engine.ref('edge')} />
        </div>
      </div>
      <div className={styles.cursor} ref={labelRef} aria-hidden="true"><span>Close ×</span></div>
    </div>
  );
}
