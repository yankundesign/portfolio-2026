import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import styles from './WorkCovers.module.css';

export interface WorkCoverProps {
  slug: string;
  /** Pointed at: it shows more of itself. */
  on: boolean;
  /** Nothing will point at it (a phone): only what is seen at rest is loaded, and only when it is near. */
  still?: boolean;
}

interface CoverProps { on: boolean; still?: boolean }

const at = (name: string) => `/covers/${name}.webp`;
const lazy = (still?: boolean) => (still ? 'lazy' as const : undefined);

function Cover({ name, on, children }: { name: string; on: boolean; children: ReactNode }) {
  return <div className={`${styles.cover} ${styles[name]}`} data-cover data-on={on || undefined}>{children}</div>;
}

function Workflows({ on }: CoverProps) {
  return (
    <Cover name="workflows" on={on}>
      <img className={styles.win} src={at('builder')} alt="The workflow builder, editing Clone user settings: its list of activities, and a compatibility check that splits into two paths, copy the settings, or explain what blocks the copy." />
    </Cover>
  );
}

/** Two panels: before the question, and after it. */
function Assistant({ on }: CoverProps) {
  return (
    <Cover name="assistant" on={on}>
      <img className={styles.win} src={at('assistant-home')} alt="Cisco AI Assistant, docked, before a question: How can I help today?" />
      <img className={styles.win} src={at('assistant-list')} alt="The same panel, asked which devices need to be refreshed: a table of them, and the full list to download." />
    </Cover>
  );
}

/** Pointed at, the phone plays the recording: TikTok tapped, Ebb in front of it, three breaths, turned back. */
function Ebb({ on, still }: CoverProps) {
  const film = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const video = film.current;
    if (!video || !on) return;
    video.currentTime = 0;
    void video.play().catch(() => undefined);
    return () => { video.pause(); setPlaying(false); };
  }, [on]);
  return (
    <Cover name="ebb" on={on}>
      <div className={styles.phone}>
        <img src={at('ebb-pause')} loading={lazy(still)} alt="Ebb on an iPhone: “Three breaths, then in.” over a line that rises and falls with each breath." />
        {!still && (
          <video
            ref={film}
            className={styles.film}
            src="/covers/ebb-run.mp4"
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            data-playing={playing || undefined}
            onPlaying={() => setPlaying(true)}
          />
        )}
      </div>
    </Cover>
  );
}

/** Back to front: the four roles, each a page with its own colour at the top. */
const ROLES = ['admin', 'procurement', 'hiring', 'pmo'];

function Fieldglass({ on, still }: CoverProps) {
  return (
    <Cover name="fieldglass" on={on}>
      {ROLES.map((role, n) => (
        <img
          key={role}
          className={styles.win}
          style={{ '--n': n } as CSSProperties}
          src={at(`sap-${role}`)}
          loading={lazy(still)}
          alt={n === ROLES.length - 1 ? 'Four SAP Fieldglass homepages, one in front of the other, one for each role, each with its own colour.' : ''}
        />
      ))}
    </Cover>
  );
}

function Zao({ on, still }: CoverProps) {
  return (
    <Cover name="zao" on={on}>
      <img className={styles.win} src={at('zao')} loading={lazy(still)} alt="A workspace built from ZAO’s components, close up: a storage card with a ring at 68%." />
    </Cover>
  );
}

/** Its home page's cards, as they lie on a phone: a column, and the one the frame cuts. */
const CARDS = [3, 4, 5, 6];

function PixelAndProp({ on, still }: CoverProps) {
  return (
    <Cover name="pixel" on={on}>
      {CARDS.map((card, n) => (
        <img
          key={card}
          className={styles.win}
          style={{ '--col': n % 2, '--row': Math.floor(n / 2) } as CSSProperties}
          src={at(`pixel-${card}`)}
          loading={lazy(still)}
          alt={n === 0 ? 'Cards from Pixel & Prop, one for each term. In front, 003, transform-origin: a blue square turns around a pin at its corner.' : ''}
        />
      ))}
    </Cover>
  );
}

const COVERS: Record<string, (props: CoverProps) => ReactNode> = {
  'control-hub-agentic': Workflows,
  chai: Assistant,
  ebb: Ebb,
  zao: Zao,
  'pixel-and-prop': PixelAndProp,
  'sap-fieldglass': Fieldglass,
};

/**
 * WorkCover — a work's cover on the works page.
 *
 * One thing to a cover, taken from the real product and large enough to read at
 * the size it is shown; nothing in it is redrawn. The ground is a colour the
 * product already has, lit from the top left. The frame cuts the thing off, and
 * pointing at the cover shows more of it.
 *
 * A cover measures itself (1cqw is a hundredth of its own width), so the same
 * markup serves the book, a phone, and the carrier that flies it into its case
 * study (PlateCarry).
 */
export default function WorkCover({ slug, on, still }: WorkCoverProps) {
  const Picture = COVERS[slug];
  return Picture ? <Picture on={on} still={still} /> : null;
}
