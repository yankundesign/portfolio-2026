import { useEffect, useRef } from 'react';
import type { Project } from '../../data/projects';
import { plateCarry } from '../../interactions/plateCarry';
import WorksList, { type WorksListProps } from './WorksList';
import styles from './NotebookWorks.module.css';

export type NotebookWorksProps = Required<Pick<WorksListProps, 'projects' | 'at' | 'onPoint' | 'onOpen'>>;

/** A work pointed at may be opened next: have its case study's opening still ready. */
const expect = (project: Project) => { if (!project.externalUrl) plateCarry.expect(project.slug); };

/**
 * NotebookWorks — what the open notebook shows: the works page.
 *
 * The six covers are printed on its two pages (WorksList): nothing is drawn or
 * faded in when the book opens, and nothing has to go before it closes. The
 * left page is under the cover's lining until the cover is down, so the lining
 * has the same print on it (Notebook's `lining`).
 *
 * A cover is carried into its case study, and the case study's opening board
 * is carried home to it (PlateCarry).
 */
export default function NotebookWorks(props: NotebookWorksProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  // Back from the top of a case study: its opening board is carried home to its cover.
  useEffect(() => {
    const slug = plateCarry.returning;
    const cover = slug ? rootRef.current?.querySelector<HTMLElement>(`[data-work="${slug}"] [data-cover]`) : null;
    if (!cover) return;
    plateCarry.home(cover);
    return () => plateCarry.leave(cover);
  }, []);

  return (
    <div ref={rootRef} className={styles.page}>
      <h2 className={styles.unseen}>Works</h2>
      <WorksList {...props} onExpect={expect} />
    </div>
  );
}
