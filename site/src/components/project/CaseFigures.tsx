import type { CSSProperties } from 'react';
import { useInView } from '../../interactions/useInView';
import s from './NotebookCase.module.css';
import f from './CaseFigures.module.css';

/**
 * CaseFigures — a list set as the drawing it describes (Control Hub
 * Workflows). Each follows one rule, said where it is styled
 * (CaseFigures.module.css):
 *
 *   Journey    every screen of a task on one line, the stops called out
 *   Rise       things earned in order: a stair, a tread each
 *   Stops      a sequence as stops on one line; each stop can be a link
 *   ModelRows  two models as rows of boxes: one dropped, one kept
 *   Legend     what a board's numbered marks are, under the board
 *   Ledger     the same, beside a tall board
 *   Results    what happened, three across
 *
 * They draw themselves in once, when they come on screen. Reduced motion
 * gets them drawn.
 */

const VIEW = { threshold: 0.25 } as const;
const at = (i: number) => ({ '--i': i }) as CSSProperties;

export interface JourneyProps {
  /** Says the drawing in words, for screen readers. */
  label: string;
  /** Where the line starts and ends. */
  from: string;
  to: string;
  /** The stops: which screen (from 0), and what is asked there. Four, the last on the last screen. */
  stops: readonly { at: number; word: string }[];
  /** How many screens the line holds. */
  screens?: number;
}

/**
 * A task done by hand, as a journey: every screen on one line from the first
 * device to the second. A stop is a screen in ink, with what the admin is
 * asking there over it on a short leader.
 */
export function Journey({ label, from, to, stops, screens = 12 }: JourneyProps) {
  const [ref, inView] = useInView<HTMLElement>(VIEW);
  const stopAt = new Set(stops.map((stop) => stop.at));
  return (
    <figure ref={ref} className={f.journey} aria-label={label} data-in={inView || undefined}>
      <ol className={f.journeyStops}>
        {stops.map((stop) => (
          <li key={stop.word} style={at(stop.at)}>
            <h3 className={f.word}>{stop.word}</h3>
          </li>
        ))}
      </ol>
      <div className={f.journeyPages} aria-hidden="true">
        {Array.from({ length: screens }, (_, i) => (
          <span key={i} className={`${f.pg} ${stopAt.has(i) ? f.pgStop : ''}`} style={at(i)} />
        ))}
      </div>
      <p className={f.journeyEnds} aria-hidden="true">
        <span>{from}</span>
        <span>{to}</span>
      </p>
    </figure>
  );
}

/** Things earned in order: three treads, each one rise above the last, the words standing on them. */
export function Rise({ steps, label }: { steps: readonly string[]; label: string }) {
  const [ref, inView] = useInView<HTMLOListElement>(VIEW);
  return (
    <ol ref={ref} className={f.rise} aria-label={label} data-in={inView || undefined}>
      {steps.map((word, i) => (
        <li key={word} style={at(i)}>
          <h3 className={f.word}>{word}</h3>
        </li>
      ))}
    </ol>
  );
}

/** A sequence as filled stops on one line. A stop with an id is a link to that part of the page. */
export function Stops({ stops, label }: { stops: readonly { word: string; id?: string }[]; label: string }) {
  const [ref, inView] = useInView<HTMLOListElement>(VIEW);
  return (
    <ol
      ref={ref}
      className={f.track}
      aria-label={label}
      data-in={inView || undefined}
      style={{ '--n': stops.length } as CSSProperties}
    >
      {stops.map((stop, i) => (
        <li key={stop.word} style={at(i)}>
          <h4 className={f.word}>{stop.id ? <a href={`#${stop.id}`}>{stop.word}</a> : stop.word}</h4>
        </li>
      ))}
    </ol>
  );
}

export interface ModelRowsProps {
  label: string;
  dropped: { name: string; flow: readonly string[] };
  kept: { name: string; flow: readonly string[] };
}

/** Two models, each a row of boxes joined by arrows: the dropped one dashed and struck, the kept one in ink. */
export function ModelRows({ label, dropped, kept }: ModelRowsProps) {
  return (
    <figure className={f.model} aria-label={label}>
      <div className={`${f.modelRow} ${f.modelDropped}`}>
        <p className={f.modelName}>{dropped.name}</p>
        <ol className={f.modelFlow}>
          {dropped.flow.map((word) => (
            <li key={word}>
              <s>{word}</s>
            </li>
          ))}
        </ol>
      </div>
      <div className={f.modelRow}>
        <p className={f.modelName}>{kept.name}</p>
        <ol className={f.modelFlow}>
          {kept.flow.map((word) => (
            <li key={word}>{word}</li>
          ))}
        </ol>
      </div>
    </figure>
  );
}

/** What a board's numbered marks are: a mono number and a few words each, in the marks' order, under the board. */
export function Legend({ notes }: { notes: readonly string[] }) {
  return (
    <ol className={`${s.row} ${f.legend} ${notes.length === 2 ? f.halves : ''}`}>
      {notes.map((note, i) => (
        <li key={note} className={f.legendItem}>
          <span className={f.n} aria-hidden="true">
            {i + 1}
          </span>
          <span className={f.word}>{note}</span>
        </li>
      ))}
    </ol>
  );
}

/** The same legend as a short list on the right page, beside a tall board. */
export function Ledger({ notes }: { notes: readonly string[] }) {
  return (
    <ol className={f.ledger}>
      {notes.map((note, i) => (
        <li key={note}>
          <span className={f.n} aria-hidden="true">
            {i + 1}
          </span>
          <span>{note}</span>
        </li>
      ))}
    </ol>
  );
}

/** What happened: a mono label, the word to keep, one line on it. Three across. */
export function Results({ results }: { results: readonly { label: string; word: string; text: string }[] }) {
  return (
    <dl className={`${s.row} ${f.results}`}>
      {results.map((r) => (
        <div key={r.word} className={f.result}>
          <dt>
            <small>{r.label}</small>
            {r.word}
          </dt>
          <dd>{r.text}</dd>
        </div>
      ))}
    </dl>
  );
}
