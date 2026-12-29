import { useCallback, useEffect, useLayoutEffect, useRef, type CSSProperties, type MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import CanvasFilm from '../components/playground/CanvasFilm';
import HoldToApprove from '../components/playground/HoldToApprove';
import Opened from '../components/playground/Opened';
import Radio from '../components/playground/Radio';
import Rewind from '../components/playground/Rewind';
import TeamMessages from '../components/playground/TeamMessages';
import ThinkingStates from '../components/playground/ThinkingStates';
import WriteLikeWebex from '../components/playground/WriteLikeWebex';
import ZaoCharts from '../components/playground/ZaoCharts';
import Grain from '../components/shared/Grain';
import SpringRule from '../components/shared/SpringRule';
import { mountOpened } from '../interactions/playground/opened';
import { PlaygroundPage } from '../interactions/playground/page';
import { mountRecordings } from '../interactions/playground/recordings';
import type { PlaygroundState } from '../interactions/playgroundWindow';
import { ruleStrings } from '../interactions/ruleStrings';
import styles from '../components/playground/Playground.module.css';

export interface PlaygroundRouteProps {
  /**
   * The page lies over the homepage or the works page, which stays mounted
   * under it (see App): it opened from its cover, or the hand, as a window.
   */
  over?: boolean;
}

/**
 * PlaygroundRoute — /playground: side projects and small interaction pieces,
 * running. A wall, pictures first: a tile's caption is its name and one fact,
 * and everything else is one click in.
 *
 * It has two ways in, the works page's sixth cover and the homepage's fourth
 * line, and from either it opens as a window: the frame grows from the cover
 * to the page (PlaygroundPage). “← Works” and Esc close it back from the top
 * of the page. A direct visit, a phone and reduced motion get the page plainly.
 *
 * The pieces are driven by plain functions (interactions/playground/); each
 * tile's component is its markup and one effect.
 */
export default function PlaygroundRoute({ over = false }: PlaygroundRouteProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as PlaygroundState | null)?.from;

  const pgRef = useRef<HTMLElement>(null);
  const edgeRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLAnchorElement>(null);
  const stringRef = useRef<SVGSVGElement>(null);
  const pageRef = useRef<PlaygroundPage | null>(null);
  const openedRef = useRef<{ close: () => void } | null>(null);

  // Arrived from the homepage or the works page: back is back. A direct visit goes to the works page.
  const left = useCallback(() => {
    if (from) navigate(-1);
    else navigate('/works');
  }, [from, navigate]);
  const leftRef = useRef(left);
  useEffect(() => { leftRef.current = left; }, [left]);

  // Before the first paint: over another page, the window starts as what it opened from.
  useLayoutEffect(() => {
    const pg = pgRef.current, edge = edgeRef.current, back = backRef.current;
    if (!pg || !edge || !back) return;
    const root = pg.parentElement;
    if (!root) return;
    const page = new PlaygroundPage({
      root, pg, edge, back, over, from,
      closeOpened: () => openedRef.current?.close(),
      onLeft: () => leftRef.current(),
    });
    pageRef.current = page;
    page.enter();
    return () => { page.end(); pageRef.current = null; };
  }, [over, from]);

  // On its own the page scrolls with the document, which the site otherwise holds still (global.css).
  useEffect(() => {
    if (over) return;
    const html = document.documentElement.style, body = document.body.style;
    const prev = [html.overflow, body.overflow];
    html.overflow = 'auto'; body.overflow = 'auto';
    // The page starts at its top, whichever of the two the browser scrolls.
    window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0;
    return () => { [html.overflow, body.overflow] = prev; };
  }, [over]);

  useEffect(() => {
    const pg = pgRef.current, string = stringRef.current;
    if (!pg || !string) return;
    const endRecordings = mountRecordings();
    const opened = mountOpened(pg);
    openedRef.current = opened;
    const endString = ruleStrings.add(string);
    return () => { endString(); opened.end(); endRecordings(); openedRef.current = null; };
  }, []);

  const leave = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    pageRef.current?.leave();
  };

  return (
    <div className={styles.root} data-over={over || undefined}>
      <main ref={pgRef} className="pg" aria-label="Playground" data-wait="">
        <div className="head">
          <div className="wrap">
            <div className="head-in mono">
              <a
                ref={backRef}
                className="back-link mono"
                href={from ?? '/works'}
                aria-label={from === '/' ? 'Back to the homepage' : 'Back to Works'}
                onClick={leave}
              >
                <i aria-hidden="true">←</i> <span>{from === '/' ? 'Home' : 'Works'}</span>
              </a>
              <span>Playground</span>
              <span>2025–2026</span>
            </div>
            <svg ref={stringRef} className="string" aria-hidden="true"><path d="" /></svg>
          </div>
        </div>

        <div className="wrap">
          <section className="opener">
            <h1 aria-label="Playground">
              {[...'Playground'].map((c, i) => (
                <span key={i} className="ch" aria-hidden="true" style={{ '--i': i } as CSSProperties}>{c}</span>
              ))}
            </h1>
            <div className="say arrives">
              {/* STAND-IN COPY: Yankun to write. */}
              <p>Side projects, tools and experiments, running.</p>
            </div>
          </section>

          <div className="wall arrives">
            <ThinkingStates />
            <CanvasFilm />
            <HoldToApprove />
            <TeamMessages />
            <Rewind />
            <Radio />
            <ZaoCharts />
            <WriteLikeWebex />
          </div>

          <SpringRule />
          <p className="foot mono"><span>Fieldwork · Playground</span><span>Typeset in Fraunces, Geist &amp; JetBrains Mono</span></p>
        </div>
      </main>

      <Opened />
      <div ref={edgeRef} className="edge" aria-hidden="true" />
      <div className="grain-hold"><Grain /></div>
    </div>
  );
}
