import { useEffect, useRef } from 'react';
import type { Project } from '../../data/projects';
import { plateCarry } from '../../interactions/plateCarry';
import { playgroundWindow } from '../../interactions/playgroundWindow';
import WorksList, { type WorksListProps } from './WorksList';
import styles from './NotebookWorks.module.css';

export type NotebookWorksProps = Required<Pick<WorksListProps, 'projects' | 'at' | 'onPoint' | 'onOpen'>>;

/** A work pointed at may be opened next: have its case study's opening still ready. */
const expect = (project: Project) => { if (!project.externalUrl && !project.path) plateCarry.expect(project.slug); };

/**
 * NotebookWorks — what the open notebook shows: the works page.
 *
 * The six covers are printed on its two pages (WorksList): nothing is drawn or
 * faded in when the book opens, and nothing has to go before it closes. The
 * left page is under the cover's lining until the cover is down, so the lining
 * has the same print on it (Notebook's `lining`).
 *
 * Two things fly from here. A cover is carried into its case study, and the
 * case study's opening board is carried home to it (PlateCarry). The
 * Playground's cover is what its page opens out of and closes back to
 * (PlaygroundWindow).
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

  useEffect(() => {
    const link = rootRef.current?.querySelector<HTMLElement>('[data-work="playground"]');
    const cover = link?.querySelector<HTMLElement>('[data-cover]');
    if (!link || !cover) return;
    return playgroundWindow.register('/works', {
      box() {
        const r = cover.getBoundingClientRect();
        return r.width ? { l: r.left, t: r.top, w: r.width, h: r.height } : null;
      },
      closed: () => link.focus({ preventScroll: true }),
    });
  }, []);

  return (
    <div ref={rootRef} className={styles.page}>
      <h2 className={styles.unseen}>Works</h2>
      <WorksList {...props} onExpect={expect} />
    </div>
  );
}
