import type { CSSProperties, ReactNode } from 'react';
import styles from './PlaygroundCards.module.css';

/*
 * Six cards, each with the Shopping Canvas card's anatomy (a picture, then two
 * lines), and each picture one mark for one thing in the playground: cards on
 * a canvas, a speaker, a message, bars against their average, type, a button
 * held over its ruler. Each is one mark in one material (paper, blueprint,
 * steel), drawn here, not a picture of a product.
 */

const grid = [0, 1, 2, 3, 4, 5].map((i) => (
  <rect key={i} className={i === 4 ? styles.f : styles.s} x={9.5 + (i % 3) * 14.5} y={i < 3 ? 13 : 35} width="12" height="17" rx="2" />
));

/** The radio's speaker: dots whose size is a wave across the grille. */
const dots = Array.from({ length: 42 }, (_, k) => {
  const c = Math.floor(k / 7), r = k % 7;
  const g = Math.exp(-(((r - (3 + 1.7 * Math.sin(c * 1.15))) / 1.15) ** 2));
  return <circle key={k} className={styles.f} cx={10 + c * 8} cy={9 + r * 8} r={(0.8 + 2.5 * g).toFixed(2)} />;
});

const bubble = (
  <>
    <path className={styles.s} d="M14 15h32a4 4 0 0 1 4 4v21a4 4 0 0 1-4 4H27l-9 8v-8h-4a4 4 0 0 1-4-4V19a4 4 0 0 1 4-4z" />
    <circle className={styles.f} cx="21" cy="29.5" r="2.7" />
    <circle className={styles.f} cx="30" cy="29.5" r="2.7" />
    <circle className={styles.f} cx="39" cy="29.5" r="2.7" />
  </>
);

const BARS: [x: number, h: number][] = [[12, 20], [22, 27], [32, 38], [42, 13]];
const bars = (
  <>
    <path className={styles.s} d="M9 52h42" />
    <path className={styles.s} d="M9 31h42" strokeDasharray="1.5 3" opacity="0.7" />
    {BARS.map(([x, h], i) => <rect key={x} className={i === 2 ? styles.f : styles.s} x={x} y={52 - h} width="7" height={h} rx="1" />)}
  </>
);

const type = (
  <>
    <text className={styles.f} x="27" y="44" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontStyle="italic" fontWeight="400" fontSize="32">Aa</text>
    <path className={styles.s} d="M50 17v32" />
  </>
);

/** Hold to approve: the button part filled, over the ruler of its hold. */
const press = (
  <>
    <rect className={styles.s} x="9" y="23" width="42" height="17" rx="4.5" />
    <path className={styles.f} d="M13.5 23H34v17H13.5a4.5 4.5 0 0 1-4.5-4.5v-8a4.5 4.5 0 0 1 4.5-4.5z" />
    {Array.from({ length: 10 }, (_, k) => (
      <path key={k} className={styles.s} d={`M${(11 + k * 4.22).toFixed(2)} 45.5v5`} opacity={k > 5 ? 0.3 : undefined} />
    ))}
  </>
);

const CARDS: [material: string, mark: ReactNode][] = [
  ['', grid], [styles.blue, dots], [styles.soft, bubble], [styles.steel, bars], ['', type], [styles.blue, press],
];

/** The six cards, for whatever holds them: the plate's fan, or the homepage's hand. */
export function Cards() {
  return (
    <>
      {CARDS.map(([material, mark], i) => (
        <span key={i} className={`${styles.pc} ${material}`} data-card style={{ '--i': i } as CSSProperties}>
          <svg viewBox="0 0 60 95" aria-hidden="true">
            <rect x="5" y="5" width="50" height="56" rx="3" fill="currentColor" opacity="0.08" />
            {mark}
            <path className={styles.s} d="M6 72h28M6 81h15" opacity="0.6" />
          </svg>
        </span>
      ))}
    </>
  );
}

/**
 * PlaygroundPlate — the Playground's plate on the works page: a cover like its
 * neighbours, and the one that plays. Its ground is the notebook's own navy
 * cloth. On it, a hand of the six cards: one arc, 5.4° apart, about a point
 * below the plate. Pointed at, the card under the cursor comes up out of the
 * hand (PlateFan writes `--up`). It fills the frame it is put in.
 */
export default function PlaygroundPlate() {
  return (
    <span className={styles.plate} aria-hidden="true">
      <span className={styles.ground} />
      <span className={styles.fan} data-fan><Cards /></span>
    </span>
  );
}
