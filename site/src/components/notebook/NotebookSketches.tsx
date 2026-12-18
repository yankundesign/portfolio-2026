import { Fragment, useEffect, useMemo, useRef, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import type { Project } from '../../data/projects';
import { SKETCH_ORDER } from '../../data/sketches';
import type { NotebookState } from '../../interactions/notebookEngine';
import { plateCarry, type PlateSource } from '../../interactions/plateCarry';
import { playgroundWindow } from '../../interactions/playgroundWindow';
import { useReducedMotion } from '../../interactions/useReducedMotion';
import { useSketchSpread } from '../../interactions/useSketchSpread';
import { Cards } from '../playground/PlaygroundCards';
import styles from './NotebookSketches.module.css';

export interface NotebookSketchesProps {
  /** Every project; the spread shows the six in SKETCH_ORDER. */
  projects: Project[];
  /**
   * Open a case study (internal projects); external ones are plain links.
   * `plate` is the row's picture as it is on screen, so it can be carried into
   * the case study (PlateCarry).
   */
  onOpenProject: (project: Project, plate?: PlateSource) => void;
  /** Load the covers and the notes' reading face. False until the book is first asked to open. */
  loadPlates: boolean;
  /** The book: the drawings are made as the cover comes down, and the rows answer only while it is open. */
  state: NotebookState;
  /** False on phones, where the works page is a list and nothing here is drawn. */
  active: boolean;
}

/** What a click on a row does, as the cursor says it. */
const go = (p: Project) => (p.externalUrl ? 'Visit ↗' : p.path ? 'Open →' : 'Read →');

/** A work's name and its one-line caption. */
function Name({ project }: { project: Project }) {
  return (
    <span className={styles.words}>
      <span className={styles.t}>{project.title}</span>
      <span className={styles.c}>{project.caption}</span>
    </span>
  );
}

/**
 * NotebookSketches — what the open notebook shows: the works page.
 *
 * Six sketches, three to a page, each drawn from its project's real cover
 * (data/sketches.ts). Pointing at one opens its row: the row takes height
 * from the other two, a sheet of paper comes under it, the sketch is rubbed
 * over with crayon until the cover itself is there, and the notes come in
 * under the picture (a title, a summary, a line of facts). The cursor is the
 * label that says what a click does. Nothing is selected at rest.
 *
 * This component is the markup; SketchSpread places and moves every part.
 * The Playground's row holds the six cards, which are dealt when it opens.
 *
 * A click carries the row's picture into its case study (PlateCarry), and
 * “← Works” carries the case study's opening board home to it, where the
 * cover is rubbed back to the drawing.
 */
export default function NotebookSketches({ projects, onOpenProject, loadPlates, state, active }: NotebookSketchesProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const order = useMemo(
    () => SKETCH_ORDER.map((slug) => projects.find((p) => p.slug === slug)).filter((p): p is Project => !!p),
    [projects],
  );
  const { landing } = useSketchSpread({ rootRef, labelRef, projects: order, state, active, pictures: loadPlates, reducedMotion });

  const picOf = (i: number) => rootRef.current?.querySelectorAll<HTMLElement>('[data-pic]')[i] ?? null;

  // Back from the top of a case study: its opening board is carried home to
  // its row's picture. Nothing is selected; the drawing takes over.
  useEffect(() => {
    const slug = plateCarry.returning;
    const i = slug ? order.findIndex((p) => p.slug === slug) : -1;
    const frame = i >= 0 ? rootRef.current?.querySelectorAll<HTMLElement>('[data-pic]')[i] : null;
    if (!frame) return;
    plateCarry.home(frame);
    landing(i);
    return () => plateCarry.leave(frame);
  }, [order, landing]);

  // The Playground's picture is what its page opens out of and closes back to (PlaygroundWindow).
  useEffect(() => {
    const i = order.findIndex((p) => p.plate === 'cards');
    const root = rootRef.current;
    if (!active || i < 0 || !root) return;
    return playgroundWindow.register('/works', {
      box() {
        const r = root.querySelectorAll<HTMLElement>('[data-pic]')[i]?.getBoundingClientRect();
        return r?.width ? { l: r.left, t: r.top, w: r.width, h: r.height } : null;
      },
      closed: () => root.querySelectorAll<HTMLElement>('[data-row]')[i]?.focus({ preventScroll: true }),
    });
  }, [order, active]);

  // A row pointed at may be opened next: have its case study's opening still ready.
  const expect = (project: Project) => { if (!project.externalUrl && !project.path) plateCarry.expect(project.slug); };

  const linkProps = (project: Project, i: number) => {
    if (project.externalUrl) return { href: project.externalUrl };
    return {
      href: project.path ?? `/works/${project.slug}`,
      onClick: (e: MouseEvent) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        const r = project.mockup ? picOf(i)?.getBoundingClientRect() : null;
        onOpenProject(project, r?.width ? { from: { left: r.left, top: r.top, width: r.width, height: r.height }, loop: null } : undefined);
      },
    };
  };

  return (
    <div ref={rootRef} className={styles.sk}>
      <h2 className={styles.unseen}>Works</h2>
      <ul className={styles.list}>
        {order.map((project, i) => (
          <li key={project.slug}>
            <a
              {...linkProps(project, i)}
              className={styles.row}
              data-row
              data-toc-link
              data-page={i < 3 ? 0 : 1}
              aria-label={`${project.title}. ${project.caption}`}
              onPointerEnter={() => expect(project)}
              onFocus={() => expect(project)}
            >
              <span className={styles.hit} data-hit />
              {/* The sheet of paper under the open row: the picture and its notes are one thing on it. */}
              <span className={styles.leaf} data-leaf><i /></span>
              <span className={styles.pic} data-pic>
                {project.plate === 'cards' && <span className={styles.fan} data-fan aria-hidden="true"><Cards /></span>}
              </span>
              <span className={styles.name} data-name><Name project={project} /></span>
              {/* The name again, small: what a row keeps while its neighbour is open. */}
              <span className={styles.small} data-small aria-hidden="true"><Name project={project} /></span>
              <span className={styles.notes} data-notes>
                <span className={styles.notesIn}>
                  <span className={styles.top}>
                    <span className={styles.h}>{project.title}</span>
                    {/* Said only to a keyboard, which has no cursor to say it. */}
                    <span className={styles.go} aria-hidden="true">{go(project)}</span>
                  </span>
                  <span className={styles.sum}>{project.notes?.summary ?? project.canvasContext ?? project.caption}</span>
                  <span className={styles.facts}>
                    {[project.year, ...(project.notes?.facts ?? [])].map((fact, j) => (
                      <Fragment key={fact}>{j > 0 && ' · '}<span>{fact}</span></Fragment>
                    ))}
                  </span>
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      {/* Over a row this label is the cursor. It lives outside the book, whose transform would hold a fixed element. */}
      {createPortal(
        <div ref={labelRef} className={styles.cursor} aria-hidden="true"><span>Read →</span></div>,
        document.body,
      )}
    </div>
  );
}
