import type { MouseEvent } from 'react';
import type { Project } from '../../data/projects';
import { ON_THE_LEFT, WORKS } from '../../data/works';
import { useReducedMotion } from '../../interactions/useReducedMotion';
import WorkCover from './WorkCovers';
import styles from './WorksList.module.css';

export interface WorksListProps {
  /** Every project; the list shows the six in WORKS. */
  projects: Project[];
  /** On a phone the six stand on plain paper, and the words may wrap. */
  phone?: boolean;
  /** Only the left page's: the print on the cover's lining. */
  left?: boolean;
  /** The work pointed at, if one is. */
  at?: string | null;
  onPoint?: (slug: string | null) => void;
  /** Open an internal project; `cover` is its cover as it is on screen. External ones are plain links. */
  onOpen?: (project: Project, cover: HTMLElement | null) => void;
  /** A work may be opened next. */
  onExpect?: (project: Project) => void;
}

/**
 * WorksList — the six works, pictures first: a cover, and two lines under it
 * (its name and where it was made, then what it is). Pointed at, the cover
 * shows more of itself and the label beside the name says what a click does.
 * Nothing is selected at rest.
 *
 * It is laid out by whatever holds it: the notebook's two pages (in units of
 * the spread, so the type grows with the book) or a phone's one.
 */
export default function WorksList({ projects, phone, left, at, onPoint, onOpen, onExpect }: WorksListProps) {
  const reducedMotion = useReducedMotion();
  const works = left ? WORKS.slice(0, ON_THE_LEFT) : WORKS;

  const open = (project: Project) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (project.externalUrl || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onOpen?.(project, e.currentTarget.querySelector<HTMLElement>('[data-cover]'));
  };

  return (
    <ul className={`${styles.works} ${phone ? styles.phone : ''}`}>
      {works.map((work) => {
        const project = projects.find((p) => p.slug === work.slug);
        if (!project) return null;
        return (
          <li key={work.slug} data-large={work.large || undefined}>
            <a
              className={styles.work}
              href={project.externalUrl ?? project.path ?? `/works/${project.slug}`}
              data-work={work.slug}
              aria-label={`${project.title}, ${work.from}. ${project.caption}`}
              onClick={open(project)}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') { onPoint?.(work.slug); onExpect?.(project); } }}
              onPointerLeave={() => onPoint?.(null)}
              onFocus={() => onExpect?.(project)}
            >
              <WorkCover slug={work.slug} on={at === work.slug && !reducedMotion} still={phone} />
              <span className={styles.words}>
                <span className={styles.name}>{project.title}</span>
                <span className={styles.slot}>
                  <span className={styles.from} data-brief={work.brief}><span>{work.from}</span></span>
                  <span className={styles.go}>{work.go}</span>
                </span>
                <span className={styles.say} data-short={phone ? undefined : work.short} data-tight={phone ? undefined : work.tight}>
                  <span>{(!phone && work.say) || project.caption}</span>
                </span>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
