import type { Project } from '../../data/projects';
import WorksList from './WorksList';
import styles from './MobileContents.module.css';

export interface MobileContentsProps {
  /** Every project; the list shows the works page's six. */
  projects: Project[];
  onOpenProject: (project: Project, cover: HTMLElement | null) => void;
  onClose: () => void;
}

/**
 * MobileContents — the works page on narrow screens. A 3D spread at phone
 * width would shrink the covers past reading, so there is no book: the same
 * six, the same way, on plain paper. The two large ones take the width, the
 * four small ones stand two and two.
 * It arrives with a short paper cross-fade.
 */
export default function MobileContents({ projects, onOpenProject, onClose }: MobileContentsProps) {
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <button type="button" className={styles.close} onClick={onClose}><span aria-hidden="true">←</span> Home</button>
      </header>
      <h2 className={styles.title}>Works</h2>
      <WorksList projects={projects} phone onOpen={onOpenProject} />
    </div>
  );
}
