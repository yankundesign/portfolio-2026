import { useEffect, useRef, useState } from 'react';
import { NOTEBOOK_ASSETS } from '../../data/notebook';
import { useReducedMotion } from '../../interactions/useReducedMotion';
import { WheatField } from '../../interactions/wheatField';
import styles from './FieldCover.module.css';

export interface FieldCoverProps {
  /** The book is shut: the hand can reach the cover. */
  active: boolean;
}

const TITLE = 'Fieldwork', YEARS = '2024–2026';

/**
 * FieldCover — the Field Notebook's front board: a field of wheat on navy
 * cloth, under two lines of type (WheatField, in interactions/wheatField.ts).
 * The object is the Field Notebook; its title is “Fieldwork”.
 * The photograph and the words are here in HTML until the field is drawn over them.
 */
export default function FieldCover({ active }: FieldCoverProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const clothRef = useRef<HTMLImageElement>(null);
  const fieldRef = useRef<WheatField | null>(null);
  const reducedMotion = useReducedMotion();
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const host = hostRef.current, cloth = clothRef.current;
    if (!host || !cloth) return;
    const field = new WheatField({ host, cloth, title: TITLE, years: YEARS, reducedMotion, onReady: () => setDrawn(true) });
    fieldRef.current = field;
    return () => { field.destroy(); fieldRef.current = null; setDrawn(false); };
  }, [reducedMotion]);

  useEffect(() => { fieldRef.current?.setActive(active); }, [active, reducedMotion]);

  return (
    <div ref={hostRef} className={styles.board} data-drawn={drawn || undefined}>
      <img ref={clothRef} className={styles.photo} src={NOTEBOOK_ASSETS.cover} alt="" draggable={false} />
      <span className={styles.title}>{TITLE}</span>
      <span className={styles.years}>{YEARS}</span>
    </div>
  );
}
