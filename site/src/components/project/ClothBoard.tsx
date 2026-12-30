import { useRef, type CSSProperties, type MouseEvent } from 'react';
import RevealOnScroll from './RevealOnScroll';
import { useBoardVideo } from '../../interactions/useBoardVideo';
import { useBoardGround, useInspect } from '../../interactions/useInspect';
import type { PlateLanding } from '../../interactions/usePlateLanding';
import type { Board, BoardScreen, BoardTone } from '../../data/notebookCase';
import styles from './ClothBoard.module.css';

export interface ClothBoardProps {
  board: Board;
  /** Above the fold: load the screen straight away. */
  eager?: boolean;
  className?: string;
  /** The case study's opening board: the works page's cover lands on it (usePlateLanding). */
  landing?: PlateLanding;
}

/* The gap between two screens, as a share of the row. The board's margins
   (6% at the sides and top, 6.5% below: a tipped-in plate) live in CSS. */
const GAP = 0.045;

/**
 * One still on a board (a recording's poster too, when the recording can't
 * play). Inside a ScreenInspector it is a button that enlarges the screen.
 */
function Still({ screen, tone, eager }: { screen: BoardScreen; tone: BoardTone; eager: boolean }) {
  const inspect = useInspect();
  const src = screen.kind === 'video' ? screen.poster : screen.src;
  const still = (
    <img
      className={styles.screen}
      src={src}
      alt={screen.alt}
      width={screen.size[0]}
      height={screen.size[1]}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
  if (!inspect || !src || screen.kind === 'video') return still;

  const enlarge = (e: MouseEvent<HTMLButtonElement>) => {
    const from = e.currentTarget.querySelector('img');
    if (!from) return;
    // detail 0 is the keyboard (Enter or Space): there is no pointer to grow from
    const at = e.detail > 0 ? { x: e.clientX, y: e.clientY } : null;
    inspect({ src, alt: screen.alt, size: screen.size, tone, cutout: Boolean(screen.cutout), from, at });
  };
  return (
    <button type="button" className={styles.inspect} onClick={enlarge} aria-haspopup="dialog">
      {still}
      <span className={styles.vh}>Enlarge this screen</span>
    </button>
  );
}

/**
 * A product screen tipped onto a board. The board is made of the case study's
 * ground (useBoardGround): haze for Control Hub Workflows, vellum for CHAI,
 * wash (its own watercolour) for Ebb.
 * The first ground was the cover's navy cloth, which gave the component its
 * name (references: Actual Source's bounded evidence, Hofmann's dark field,
 * Upstream's whole interface; see
 * 00-brief/references/agentic-case-study-v4/README.md). The grounds were
 * chosen from 03-prototype-explore/case-study-backdrops/.
 *
 * Every board takes the full measure; the screens sit centred on it. Screens
 * are never cropped and never shown wider than their capture: the row stops
 * growing when a screen reaches its native width, or when the board would be
 * taller than the window (a `tall` board, a whole page read by scrolling,
 * drops that second limit). Two screens share one row, each at its weight,
 * bottoms on one line, each with a stamp above it. A phone's display (`phone`)
 * is held to the window's height down to a phone's width, so its board fits
 * the window even where the board takes one page of the spread.
 *
 * The caption sits under the board on paper, with the one Play / Pause
 * control a recording carries. A board holds at most one recording. A screen
 * can carry a paper tag over it (`flag`) and numbered marks in the board's
 * margin, level with what they name (`pins`).
 *
 * Inside a ScreenInspector, every still is a button: a click (or Enter) brings
 * the screen up to the glass at twice its size (ScreenView). Recordings keep
 * their Play / Pause and don't enlarge.
 */
export default function ClothBoard({ board, eager = false, className, landing }: ClothBoardProps) {
  const ownRef = useRef<HTMLDivElement>(null);
  const frameRef = landing?.boardRef ?? ownRef;
  const videoRef = useRef<HTMLVideoElement>(null);
  const video = useBoardVideo(frameRef, videoRef);

  const { screens, caption } = board;
  const n = screens.length;
  const total = screens.reduce((sum, s) => sum + (s.weight ?? 1), 0);
  const gap = board.gap ?? GAP;
  const shares = screens.map((s) => ((s.weight ?? 1) / total) * (1 - gap * (n - 1)));
  // The row's height over its width (set by its tallest screen), and the
  // widest the row may be before a screen would pass its capture's pixels.
  const k = Math.max(...screens.map((s, i) => (shares[i] * s.size[1]) / s.size[0]));
  const rowMax = Math.min(...screens.map((s, i) => s.size[0] / (s.density ?? 1) / shares[i]));
  const labelled = screens.some((s) => s.label || s.flag);
  const hasVideo = screens.some((s) => s.kind === 'video');
  const phone = screens.every((s) => s.phone);
  const ground = useBoardGround();
  const tone = board.tone ?? ground;

  const vars = {
    '--k': k.toFixed(4),
    '--row-max': `${Math.floor(rowMax)}px`,
    '--gap': `${gap * 100}%`,
    '--label-h': labelled ? '2.25rem' : '0rem',
    // the narrowest the window's height may make the row
    ...(phone ? { '--row-min': '15rem' } : null),
    ...(board.side ? { '--pad-side': `${board.side}cqw` } : null),
    ...(board.fill ? { '--fill': board.fill } : null),
    ...(board.fit ? { '--fit': String(board.fit) } : null),
  } as CSSProperties;

  return (
    <RevealOnScroll as="figure" variant="set" threshold={0.12} shown={landing?.arriving} className={[styles.figure, className ?? ''].join(' ').trim()}>
      <div
        ref={frameRef}
        className={[styles.board, tone !== 'cloth' ? styles[tone] : '', board.tall ? styles.tall : '', board.pairs ? styles.pairs : '', board.fill ? styles.filled : '', board.fit ? styles.fitted : '']
          .filter(Boolean)
          .join(' ')}
        style={vars}
        data-opening-board={landing ? '' : undefined}
      >
        <div className={styles.inner}>
          <div className={styles.row} data-face={landing && tone === 'bare' ? '' : undefined}>
            {screens.map((s, i) => (
              <div
                key={s.src}
                className={[
                  styles.slot,
                  s.dropped ? styles.dropped : '',
                  s.cutout ? styles.cutout : '',
                  s.phone ? styles.phone : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ '--share': `${(shares[i] * 100).toFixed(3)}%` } as CSSProperties}
              >
                {s.label && <p className={styles.stamp}>{s.label}</p>}
                {s.flag && <p className={`${styles.stamp} ${styles.flag}`}>{s.flag}</p>}
                <div className={styles.pinned}>
                {s.pins?.map((pin, n) => (
                  <span
                    key={pin.y}
                    className={`${styles.pin} ${pin.side === 'right' ? styles.pinRight : ''}`}
                    style={{ '--y': `${pin.y}%` } as CSSProperties}
                    aria-hidden="true"
                  >
                    {n + 1}
                  </span>
                ))}
                {s.kind === 'video' && !video.failed ? (
                  <video
                    ref={videoRef}
                    className={styles.screen}
                    src={s.src}
                    poster={s.poster}
                    width={s.size[0]}
                    height={s.size[1]}
                    aria-label={s.alt}
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    onPlay={video.onPlay}
                    onPause={video.onPause}
                    onError={video.onError}
                  />
                ) : (
                  <Still screen={s} tone={tone} eager={eager} />
                )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {(caption || hasVideo) && (
      <figcaption className={styles.caption}>
        <span className={styles.captionText}>{caption}</span>
        {hasVideo && !video.failed && (
          <button
            type="button"
            className={styles.toggle}
            aria-label={video.playing ? 'Pause the recording' : 'Play the recording'}
            onClick={video.toggle}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {video.playing ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M7 4.5 20 12 7 19.5z" />}
            </svg>
            {video.playing ? 'Pause' : 'Play'}
          </button>
        )}
      </figcaption>
      )}
    </RevealOnScroll>
  );
}
