import { useEffect, useRef, useState, type CSSProperties } from 'react';
import RevealOnScroll from './RevealOnScroll';
import board from './ClothBoard.module.css';
import s from './LiveBoard.module.css';

/**
 * The product's page, in public/ (scripts/pixel-and-prop-live.ts makes it). The
 * live server sends /live/index.html on to /live/; the dev server has only the file.
 */
const PAGE = `/pixel-and-prop/live/${import.meta.env.DEV ? 'index.html' : ''}`;

export type Solo = 'menus' | 'tiles' | 'logo';

/** Each demo: where it is on the page, its still, and how wide the page is laid out for a board of a given width. */
const DEMOS: Record<Solo, { hash: string; still: [number, number]; width: (w: number) => number; ratio: (w: number) => number }> = {
  menus: { hash: '#transform-origin', still: [1000, 357], width: (w) => Math.max(w, 360), ratio: (w) => (w < 700 ? 745 / 390 : 357 / 1000) },
  tiles: { hash: '', still: [1680, 520], width: (w) => (w < 700 ? 640 : 1680), ratio: (w) => (w < 700 ? 1348 / 640 : 520 / 1680) },
  logo: { hash: '', still: [900, 600], width: (w) => w, ratio: () => 2 / 3 },
};

export interface LiveBoardProps {
  solo: Solo;
  /** What is running, for a screen reader. */
  label: string;
  caption?: string;
  /** The board's side margins, in percent of its width. */
  side?: number;
  /** The logo's: the term it acts out. */
  term?: string;
  /** Offers the product's own Slow motion switch under the board. */
  slow?: boolean;
  className?: string;
}

/**
 * LiveBoard — a board with the product itself on it (Pixel & Prop): its real
 * page in a frame, showing one of its demos alone.
 *
 * The page says how tall the demo is, and the board scales it to fit. Until it
 * has loaded the board shows a still. The two talk by postMessage: `ready` and
 * `height` come up, the term to act out and slow motion go down.
 */
export default function LiveBoard({ solo, label, caption, side, term, slow, className }: LiveBoardProps) {
  const demo = DEMOS[solo];
  const stage = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [slowed, setSlowed] = useState(false);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    measure.observe(el);
    return () => measure.disconnect();
  }, []);

  // The page is loaded once its board is within a window's height of the reader,
  // so the case study opens light. (The body is what scrolls here.)
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const root = getComputedStyle(document.body).overflowY === 'auto' ? document.body : null;
    const look = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); look.disconnect(); } }, { root, rootMargin: '100% 0px' });
    look.observe(el);
    return () => look.disconnect();
  }, []);

  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || e.data?.pp !== solo) return;
      if (typeof e.data.height === 'number') setHeight(e.data.height);
      if (e.data.ready) setReady(true);
    };
    window.addEventListener('message', hear);
    return () => window.removeEventListener('message', hear);
  }, [solo]);

  useEffect(() => { if (ready) frame.current?.contentWindow?.postMessage({ term }, '*'); }, [ready, term]);
  useEffect(() => { if (ready) frame.current?.contentWindow?.postMessage({ slow: slowed }, '*'); }, [ready, slowed]);

  const inner = width ? demo.width(width) : 0, scale = inner ? width / inner : 1;
  const tall = !width ? 0 : !ready ? width * (demo.still[1] / demo.still[0]) : solo === 'logo' || !height ? width * demo.ratio(width) : height * scale;

  return (
    <RevealOnScroll as="figure" variant="set" threshold={0.12} className={`${board.figure} ${className ?? ''}`.trim()}>
      <div className={`${board.board} ${board.vellum}`} style={(side ? { '--pad-side': `${side}cqw`, '--pad-top': `${side}cqw`, '--pad-foot': `${side}cqw` } : undefined) as CSSProperties | undefined}>
        <div className={board.inner}>
          <div ref={stage} className={`${s.stage} ${solo === 'logo' ? s.sheet : ''}`} style={{ height: tall || undefined, aspectRatio: tall ? undefined : `${demo.still[0]} / ${demo.still[1]}` }}>
            <img className={s.still} src={`/images/pixel-and-prop/live-${solo}.png`} alt={label} data-gone={ready || undefined} />
            {near && width > 0 && (
              <iframe
                ref={frame}
                className={s.frame}
                title={label}
                src={`${PAGE}?solo=${solo}${demo.hash}`}
                data-ready={ready || undefined}
                style={{ width: inner, height: tall / scale, transform: scale === 1 ? undefined : `scale(${scale})` }}
              />
            )}
          </div>
        </div>
      </div>
      {(caption || slow) && (
        <figcaption className={board.caption}>
          <span className={board.captionText}>{caption}</span>
          {slow && (
            <button type="button" className={`${board.toggle} ${s.slow}`} aria-pressed={slowed} disabled={!ready} onClick={() => setSlowed((v) => !v)}>
              Slow motion
            </button>
          )}
        </figcaption>
      )}
    </RevealOnScroll>
  );
}
