import { Fragment, useEffect, useRef, type CSSProperties, type MouseEvent } from 'react';
import { mockupThumb, type Project } from '../../data/projects';
import { useContentsSelection } from '../../interactions/useContentsSelection';
import { useContentsStamp } from '../../interactions/useContentsStamp';
import { usePlateFlight } from '../../interactions/usePlateFlight';
import { usePlateLoop } from '../../interactions/usePlateLoop';
import { plateCarry, type PlateSource } from '../../interactions/plateCarry';
import { usePlaygroundPlate } from '../../interactions/usePlaygroundPlate';
import PlaygroundPlate from '../playground/PlaygroundCards';
import styles from './NotebookContents.module.css';

export interface NotebookContentsProps {
  /** Every plate on the contact sheet, in order. */
  projects: Project[];
  /** The contents rows: the projects that are in the contents, in order. */
  contents: Project[];
  /**
   * Open a case study (internal projects); external ones are plain links.
   * `plate` is the project's plate as it is on screen, raised or on the sheet,
   * so it can be carried into the case study (PlateCarry).
   */
  onOpenProject: (project: Project, plate?: PlateSource) => void;
  /**
   * Load the raised plate's full-size PNGs, and the notes' reading face.
   * False until the book is first opened, so the homepage doesn't fetch them;
   * until a PNG arrives, the raised plate shows the contact sheet's light copy.
   */
  loadPlates: boolean;
}

const nn = (i: number) => String(i + 1).padStart(2, '0');
/** The stagger step for the raised plate's notes. */
const k = (n: number) => ({ '--k': n }) as CSSProperties;

/**
 * One contents entry: number, title, year, and its caption. Pointed at, the
 * year turns to “Read →”, or “Visit ↗” where the row leaves the site (the
 * homepage index marks its outside links the same way).
 */
function RowBody({ project, i }: { project: Project; i: number }) {
  return (
    <>
      <span className={styles.n}>{nn(i)}</span>
      <span className={styles.t}>{project.title}</span>
      <span className={styles.y}>{project.year}</span>
      <span className={styles.go} aria-hidden="true">{project.externalUrl ? 'Visit ↗' : 'Read →'}</span>
      <span className={styles.c}>{project.caption}</span>
    </>
  );
}

/**
 * NotebookContents — what the open notebook shows: the works page.
 *
 * Left page: the contents, one ruled row per project, each with its caption.
 * Right page: the plates as a contact sheet. Pointing at a title raises that
 * project's plate out of its own thumbnail (usePlateFlight); leaving flies it
 * home. The row pointed at becomes a solid object (useContentsStamp): a navy
 * band with the row stamped on it in paper, which slides from row to row; the
 * title grows a little from its left edge and the year turns to "Read →".
 * Left edges never move. Pointing at a plate on the sheet marks its row and
 * leaves the sheet in place. A project with a preview loop plays it in the
 * raised plate.
 *
 * The raised plate carries its notes in four levels, read in this order: the
 * title (Fraunces, the page's heading, with the year on its baseline), a
 * summary (Geist, the case studies' reading face), at most two figures as a
 * short ledger (a figure and what it measures on one line), and a line of
 * facts on the page's foot, level with the contents' foot. They follow the plate in, one after
 * another, and play again when the reader points at another title.
 *
 * A plate can be on the sheet without a contents row (inContents: false); it
 * is unnumbered and raises nothing. The Playground is one: its plate is six
 * cards on the cover's cloth, the card under the cursor rises, and the page
 * opens out of the plate's frame (usePlaygroundPlate).
 *
 * The contents title and the plates start on one line: the title is trimmed to
 * its caps, so the top of the C sits on the plates' top edge.
 */
export default function NotebookContents({ projects, contents, onOpenProject, loadPlates }: NotebookContentsProps) {
  const { active, source, last, point, release } = useContentsSelection();
  // Only a title raises a plate; a plate on the sheet just marks its row.
  const current = active >= 0 && source === 'contents' ? active : -1;
  const shown = last >= 0 ? contents[last] : null;
  const playing = current >= 0 ? contents[current] : null;
  const rowOf = (project: Project) => contents.findIndex((p) => p.slug === project.slug);
  const plateOf = (row: number) => (row >= 0 ? projects.findIndex((p) => p.slug === contents[row].slug) : -1);
  const { playLoop, videoRef } = usePlateLoop();
  const pageRef = useRef<HTMLElement>(null);
  const tocRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLAnchorElement>(null);
  usePlateFlight(pageRef, plateOf(current));
  useContentsStamp(tocRef, active);
  usePlaygroundPlate(cardsRef);

  // A title pointed at may be opened next: have its case study's opening still ready.
  const pointed = playing?.slug;
  useEffect(() => { if (pointed) plateCarry.expect(pointed); }, [pointed]);

  // The notes' summary and labels are set in Geist, which the homepage never
  // asks for: fetch it with the plates, so it is there before one is raised.
  useEffect(() => { if (loadPlates) void document.fonts.load('330 1em Geist'); }, [loadPlates]);

  // Back from the top of a case study: its opening board is carried home to
  // its thumbnail on the sheet. Nothing is selected; the thumbnail takes over.
  useEffect(() => {
    const slug = plateCarry.returning;
    const frame = slug
      ? pageRef.current?.querySelectorAll<HTMLElement>('[data-thumb-frame]')[projects.findIndex((p) => p.slug === slug)]
      : null;
    if (!frame) return;
    plateCarry.home(frame);
    return () => plateCarry.leave(frame);
  }, [projects]);

  /** The project's plate where it is right now: the raised frame, or its thumbnail on the sheet. */
  const plateOn = (project: Project): PlateSource | undefined => {
    const page = pageRef.current;
    if (!page || !project.mockup) return undefined;
    const raised = page.dataset.fly && shown?.slug === project.slug
      ? page.querySelector<HTMLElement>('[data-plate-frame]')
      : null;
    const onSheet = page.querySelectorAll<HTMLElement>('[data-thumb-frame]')[projects.findIndex((p) => p.slug === project.slug)];
    const frame = raised ?? onSheet;
    if (!frame) return undefined;
    const r = frame.getBoundingClientRect();
    return {
      from: { left: r.left, top: r.top, width: r.width, height: r.height },
      loop: raised?.querySelector<HTMLVideoElement>('video[data-playing]') ?? null,
    };
  };

  const linkProps = (project: Project) => {
    if (project.externalUrl) return { href: project.externalUrl };
    return {
      href: project.path ?? `/works/${project.slug}`,
      onClick: (e: MouseEvent) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        onOpenProject(project, plateOn(project));
      },
    };
  };

  return (
    <>
      <section className={styles.pageLeft} aria-labelledby="contents-title">
        <p className={`${styles.kicker} ${styles.reveal}`}>Field Notebook</p>
        <h2 id="contents-title" className={`${styles.title} ${styles.reveal}`}>Contents</h2>
        <div ref={tocRef} className={styles.tocWrap}>
          <ol className={`${styles.toc} ${styles.list}`} onPointerLeave={release}>
            {contents.map((project, i) => (
              <li key={project.slug} data-toc-row className={styles.reveal} style={{ transitionDelay: `${120 + i * 45}ms` }}>
                <a
                  {...linkProps(project)}
                  data-toc-link
                  className={`${styles.row} ${active === i ? styles.on : ''}`}
                  onPointerEnter={() => point(i)}
                  onFocus={() => point(i)}
                  onBlur={release}
                >
                  <RowBody project={project} i={i} />
                </a>
              </li>
            ))}
          </ol>
          {/* The band: the same rows, paper on ink, clipped to the row pointed at (useContentsStamp). */}
          <div className={styles.shade} aria-hidden="true">
            <ol className={`${styles.toc} ${styles.stamp}`} data-stamp-copy>
              {contents.map((project, i) => (
                <li key={project.slug} className={styles.reveal} style={{ transitionDelay: `${120 + i * 45}ms` }}>
                  <span className={`${styles.row} ${active === i ? styles.on : ''}`}>
                    <RowBody project={project} i={i} />
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div className={`${styles.foot} ${styles.reveal}`} style={{ transitionDelay: '420ms' }}>
          <span>Yankun Wang</span>
          <span>2024–2026</span>
        </div>
      </section>

      <section ref={pageRef} className={styles.pageRight} aria-label="Plates">
        <p className={`${styles.kicker} ${styles.reveal}`}>{current >= 0 ? 'Selected work' : 'Plates'}</p>

        <div className={`${styles.sheetWrap} ${styles.reveal}`} style={{ transitionDelay: '160ms' }}>
          <div className={styles.sheet} data-sheet>
            {projects.map((project) => {
              const row = rowOf(project);
              return (
                <a
                  key={project.slug}
                  {...linkProps(project)}
                  ref={project.plate === 'cards' ? cardsRef : undefined}
                  className={styles.thumb}
                  tabIndex={row >= 0 ? -1 : undefined}
                  aria-hidden={row >= 0 ? true : undefined}
                  data-thumb
                  onPointerEnter={row >= 0 ? () => point(row, 'sheet') : undefined}
                  onPointerLeave={row >= 0 ? release : undefined}
                >
                  <span className={styles.thumbFrame} data-thumb-frame>
                    {project.plate === 'cards' ? <PlaygroundPlate /> : project.mockup && <img src={mockupThumb(project.mockup)} alt="" draggable={false} />}
                  </span>
                  <span className={styles.thumbCaption}>
                    {row >= 0 && <span className={styles.capN}>{nn(row)}</span>}
                    <span className={styles.capT}>{project.title}</span>
                  </span>
                </a>
              );
            })}
          </div>
        </div>

        <figure className={styles.plate} aria-live="polite">
          <span className={styles.plateSlot} data-plate-slot>
            <span className={styles.plateFrame} data-plate-frame>
              {/* Each plate is its light copy with the full PNG over it: the PNG
                  paints nothing until it has loaded, so the copy shows through. */}
              {contents.map((project, i) =>
                project.mockup ? (
                  <Fragment key={project.slug}>
                    <img src={mockupThumb(project.mockup)} alt="" draggable={false} data-on={i === last} />
                    {loadPlates && <img src={project.mockup} alt="" decoding="async" draggable={false} data-on={i === last} />}
                  </Fragment>
                ) : null,
              )}
              {playLoop && playing?.preview && (
                <video
                  key={`loop-${playing.slug}`}
                  ref={videoRef}
                  className={styles.loop}
                  muted
                  loop
                  playsInline
                  disablePictureInPicture
                  preload="auto"
                  aria-hidden="true"
                  tabIndex={-1}
                >
                  <source src={playing.preview.webm} type="video/webm" />
                  <source src={playing.preview.mp4} type="video/mp4" />
                </video>
              )}
            </span>
          </span>
          <figcaption className={styles.plateCaption}>
            {shown && (
              <div key={shown.slug} className={styles.notes}>
                <span className={styles.head} style={k(0)}>
                  <span className={styles.headT}>{shown.title}</span>
                  <span className={styles.headY}>{shown.year}</span>
                </span>
                {shown.notes && (
                  <>
                    <p className={styles.summary} style={k(1)}>{shown.notes.summary}</p>
                    <div className={styles.figures} style={k(2)}>
                      <p className={styles.figKicker}>{shown.notes.figuresLabel}</p>
                      <dl>
                        {shown.notes.figures.map((f) => (
                          <div key={f.label} className={styles.figure}>
                            <dt>{f.label}</dt>
                            <dd>{f.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                    <p className={styles.facts} style={k(3)}>{shown.notes.facts.join(' · ')}</p>
                  </>
                )}
              </div>
            )}
          </figcaption>
        </figure>
      </section>
    </>
  );
}
