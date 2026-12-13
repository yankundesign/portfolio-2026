import type { MouseEvent } from 'react';
import type { Project } from '../../data/projects';
import PlaygroundPlate from '../playground/PlaygroundCards';
import styles from './MobileContents.module.css';

export interface MobileContentsProps {
  /** Every plate, in order. */
  projects: Project[];
  /** The numbered contents; a plate outside it is listed without a number. */
  contents: Project[];
  onOpenProject: (project: Project) => void;
  onClose: () => void;
}

const nn = (i: number) => String(i + 1).padStart(2, '0');

/**
 * MobileContents — the works page on narrow screens. A 3D spread at phone
 * width would shrink the contents past reading, so the notebook's page is set
 * as a single column: the same contents, each entry with its plate and line.
 * A plate that is on the sheet but not in the contents comes last, unnumbered:
 * the Playground, whose plate is its six cards.
 * It arrives with a short paper cross-fade.
 */
export default function MobileContents({ projects, contents, onOpenProject, onClose }: MobileContentsProps) {
  const rowOf = (project: Project) => contents.findIndex((p) => p.slug === project.slug);
  const open = (project: Project) => (e: MouseEvent) => {
    if (project.externalUrl || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onOpenProject(project);
  };

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <p className={styles.kicker}>Field Notebook</p>
        <button type="button" className={styles.close} onClick={onClose}>Close ×</button>
      </header>
      <h2 className={styles.title}>Contents</h2>
      <ol className={styles.list}>
        {projects.map((project) => (
          <li key={project.slug}>
            <a
              className={styles.entry}
              href={project.externalUrl ?? project.path ?? `/works/${project.slug}`}
              onClick={open(project)}
            >
              <span className={styles.frame}>
                {project.plate === 'cards' ? <PlaygroundPlate /> : project.mockup && <img src={project.mockup} alt="" loading="lazy" draggable={false} />}
              </span>
              <span className={styles.meta}>{rowOf(project) >= 0 ? `${nn(rowOf(project))} · ` : ''}{project.year}</span>
              <span className={styles.name}>{project.title}</span>
              <span className={styles.sub}>{project.caption}</span>
            </a>
          </li>
        ))}
      </ol>
      <footer className={styles.foot}>
        <span>Yankun Wang</span>
        <span>2024–2026</span>
      </footer>
    </div>
  );
}
