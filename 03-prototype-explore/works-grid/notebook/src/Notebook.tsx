import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { NOTEBOOK_ASSETS } from '../../../../site/src/data/notebook';
import { useFollowLabel } from '../../../../site/src/interactions/useFollowLabel';
import FieldCover from '../../../../site/src/components/notebook/FieldCover';
import type { NotebookEngine, NotebookState } from './engine';

interface NotebookProps { engine: NotebookEngine; state: NotebookState; onClose: () => void; keyboardOpen: boolean; children: ReactNode }

/**
 * The site's Notebook (site/src/components/notebook/Notebook.tsx), with one
 * thing more: the lining of the cover has the left page's pictures on it, so
 * they turn with it.
 */
export default function Notebook({ engine, state, onClose, keyboardOpen, children }: NotebookProps) {
  const insideRef = useRef<HTMLDivElement>(null);
  const { labelRef, onPointerMove, onPointerLeave, onPointerDown, hide } = useFollowLabel();
  const open = state === 'open';

  useEffect(() => { if (!open) hide(); }, [open, hide]);
  // How it was opened, not what was last pressed: a key pressed later must not move the focus.
  const byKey = useRef(keyboardOpen);
  useEffect(() => { if (!open) byKey.current = keyboardOpen; }, [open, keyboardOpen]);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => {
      const inside = insideRef.current, first = inside?.querySelector<HTMLElement>('a');
      if (byKey.current && first) first.focus({ preventScroll: true }); else inside?.focus({ preventScroll: true });
    }, 300);
    return () => window.clearTimeout(id);
  }, [open]);

  /** Around the book: the layer itself. */
  const around = (e: { target: EventTarget; currentTarget: EventTarget }) => open && e.target === e.currentTarget;
  const move = (e: PointerEvent) => { if (around(e)) onPointerMove(e); else hide(); };

  return (
    <>
      <div
        className="nb-layer" ref={engine.ref('layer')} data-state={state}
        onClick={(e) => { if (around(e)) onClose(); }}
        onPointerMove={move} onPointerLeave={onPointerLeave} onPointerDown={(e) => { if (around(e)) onPointerDown(); }}
      >
        <div className="nb-book" ref={engine.ref('book')}>
          <div className="nb-shadow nb-left" ref={engine.ref('shadowL')} />
          <div className="nb-shadow nb-right" ref={engine.ref('shadowR')} />
          <img className="nb-ribbon" ref={engine.ref('ribbon')} src={NOTEBOOK_ASSETS.ribbon} alt="" draggable={false} />
          <button type="button" className="nb-tab" onClick={onClose} tabIndex={open ? 0 : -1} aria-label="Close the notebook"><span>Close</span><i aria-hidden="true">×</i></button>
          <div className="nb-pages" ref={engine.ref('pages')}>
            <img className="nb-spread" src={NOTEBOOK_ASSETS.spread} alt="" draggable={false} />
            <div ref={insideRef} className="nb-inside" tabIndex={-1} inert={!open}>{children}</div>
          </div>
          <div className="nb-cast" ref={engine.ref('cast')} />
          <div className="nb-cover" ref={engine.ref('cover')} aria-hidden="true">
            <div className="nb-front" ref={engine.ref('front')}>
              <FieldCover active={state === 'closed'} />
              <div className="nb-front-shade" ref={engine.ref('frontShade')} />
            </div>
            <div className="nb-back" ref={engine.ref('back')}>
              {/* The lining is the left page: it has the same pictures on it. */}
              <div className="nb-inside nb-lining" inert>{children}</div>
              <div className="nb-back-shade" ref={engine.ref('backShade')} />
            </div>
            <div className="nb-edge" ref={engine.ref('edge')} />
          </div>
        </div>
      </div>
      {createPortal(<div className="nb-cursor" ref={labelRef} aria-hidden="true"><span>Close ×</span></div>, document.body)}
    </>
  );
}
