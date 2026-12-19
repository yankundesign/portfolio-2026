import { useMemo, useRef, type CSSProperties, type FocusEvent, type MouseEvent, type PointerEvent } from 'react';
import RevealOnScroll from './RevealOnScroll';
import { useBoardSequence } from '../../interactions/useBoardSequence';
import { useBoardGround, useInspect } from '../../interactions/useInspect';
import type { Sequence } from '../../data/controlHubAgenticNotebook';
import board from './ClothBoard.module.css';
import s from './NotebookCase.module.css';
import q from './SequenceBoard.module.css';

export interface SequenceBoardProps {
  sequence: Sequence;
  className?: string;
}

/**
 * SequenceBoard — a board whose picture changes, over a strip of its steps.
 *
 * One interaction shown as its states: the pictures share one frame on the
 * board (the case study's ground), and under it each step is a column on the
 * page's grid, four across or three. The current step's rule inks from the
 * left for as long as its pictures are up. Pointing at a step holds it;
 * leaving the strip lets the sequence go on (useBoardSequence).
 *
 * The stage is never taller than 68% of the window, so the picture and the
 * strip under it are read together. Inside a ScreenInspector the picture that
 * is up enlarges on click, like any still on a board, and stays up while it
 * is looked at.
 */
export default function SequenceBoard({ sequence, className }: SequenceBoardProps) {
  const { frames, steps, size, density = 1, dwell, numbered, label, caption } = sequence;
  const stageRef = useRef<HTMLDivElement>(null);
  const stepOf = useMemo(() => frames.map((f) => f.step), [frames]);
  const seq = useBoardSequence(stageRef, stepOf, dwell);
  const inspect = useInspect();
  const ground = useBoardGround();

  const enlarge = (e: MouseEvent<HTMLButtonElement>) => {
    const frame = frames[seq.at];
    const from = e.currentTarget.querySelector<HTMLElement>('img[data-on]');
    if (!inspect || !frame || !from) return;
    seq.hold(seq.step);
    const at = e.detail > 0 ? { x: e.clientX, y: e.clientY } : null;
    inspect({ src: frame.src, alt: frame.alt, size, tone: ground, cutout: false, from, at });
  };

  // The enlarged screen comes up over the pointer: that is not the reader leaving.
  const leave = (e: PointerEvent<HTMLElement>) => {
    const to = e.relatedTarget;
    if (to instanceof Element && to.closest('[aria-modal="true"]')) return;
    if (e.pointerType !== 'touch') seq.release();
  };
  const blur = (e: FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget)) seq.release();
  };

  const pictures = frames.map((f, i) => (
    <img
      key={f.src}
      className={`${board.screen} ${q.frame}`}
      src={f.src}
      alt={i === seq.at ? f.alt : ''}
      width={size[0]}
      height={size[1]}
      loading="lazy"
      decoding="async"
      data-on={i === seq.at || undefined}
    />
  ));

  return (
    <div className={`${q.seq} ${className ?? ''}`} data-held={seq.held || undefined}>
      <RevealOnScroll as="figure" variant="set" threshold={0.12} className={board.figure}>
        <div
          className={[board.board, ground !== 'cloth' ? board[ground] : ''].filter(Boolean).join(' ')}
          style={{ '--pad-top': '4.2cqw', '--pad-foot': '4.6cqw' } as CSSProperties}
        >
          <div className={board.inner}>
            <div
              ref={stageRef}
              className={q.stage}
              style={{ '--ar': `${size[0]} / ${size[1]}`, '--nat': `${Math.round(size[0] / density)}px` } as CSSProperties}
            >
              {inspect ? (
                <button type="button" className={`${board.inspect} ${q.enlarge}`} onClick={enlarge} onPointerLeave={leave} aria-haspopup="dialog">
                  {pictures}
                  <span className={board.vh}>Enlarge this screen</span>
                </button>
              ) : (
                pictures
              )}
            </div>
          </div>
        </div>
      </RevealOnScroll>
      <ol
        className={`${s.row} ${q.steps} ${steps.length === 3 ? q.thirds : ''}`}
        aria-label={label}
        onPointerLeave={leave}
        onBlur={blur}
      >
        {steps.map((word, n) => {
          const on = seq.lit && seq.step === n;
          const pictureCount = stepOf.filter((x) => x === n).length || 1;
          return (
            <li key={word}>
              <button
                type="button"
                className={q.step}
                style={{ '--dwell': `${dwell * pictureCount}ms` } as CSSProperties}
                data-on={on || undefined}
                data-full={(on && !seq.playing) || undefined}
                aria-pressed={seq.held && seq.step === n}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') seq.hold(n);
                }}
                onFocus={() => seq.hold(n)}
                onClick={() => seq.hold(n)}
              >
                {numbered && (
                  <span className={q.n} aria-hidden="true">
                    {String(n + 1).padStart(2, '0')}
                  </span>
                )}
                <span className={q.word}>{word}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {caption && <p className={board.caption}>{caption}</p>}
    </div>
  );
}
