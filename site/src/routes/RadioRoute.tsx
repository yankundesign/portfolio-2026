import { useEffect, useRef, type MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import type { RadioState } from '../components/playground/Radio';
import RadioReceiver from '../components/playground/RadioReceiver';
import Grain from '../components/shared/Grain';
import { Stage } from '../interactions/playground/kit';
import { ruleStrings } from '../interactions/ruleStrings';
import styles from '../components/playground/Playground.module.css';

/** This page is up as soon as it is there, and nothing opens over it. */
const PAGE = new Stage(true);

/**
 * RadioRoute — /radio: the playground's receiver with a page to itself. The
 * page is the Vellum it stands on, under the playground's running head.
 */
export default function RadioRoute() {
  const navigate = useNavigate();
  const fromPlayground = (useLocation().state as RadioState | null)?.fromPlayground;
  const stringRef = useRef<SVGSVGElement>(null);

  // On a phone the receiver is taller than the window; the site otherwise holds the document still (global.css).
  useEffect(() => {
    const html = document.documentElement.style, body = document.body.style;
    const prev = [html.overflow, body.overflow];
    html.overflow = 'auto'; body.overflow = 'auto';
    window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0;
    return () => { [html.overflow, body.overflow] = prev; };
  }, []);

  useEffect(() => (stringRef.current ? ruleStrings.add(stringRef.current) : undefined), []);

  // Opened from the wall, back is back: the playground is still over the page it was opened from.
  const back = (e: MouseEvent) => {
    if (!fromPlayground || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(-1);
  };

  return (
    <div className={styles.root} data-alone="">
      <main className="pg" data-in="">
        <div className="head">
          <div className="wrap">
            <div className="head-in mono">
              <Link className="back-link mono" to="/playground" aria-label="Back to the Playground" onClick={back}>
                <i aria-hidden="true">←</i> <span>Playground</span>
              </Link>
              <h1 className="mono">Radio</h1>
              <span>2026</span>
            </div>
            <svg ref={stringRef} className="string" aria-hidden="true"><path d="" /></svg>
          </div>
        </div>
        <RadioReceiver page={PAGE} />
      </main>
      <Grain />
    </div>
  );
}
