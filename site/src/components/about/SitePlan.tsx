import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import RevealOnScroll from '../project/RevealOnScroll';
import { pdfHref } from '../../data/cv';
import board from '../project/ClothBoard.module.css';
import styles from './SitePlan.module.css';

/**
 * SitePlan — this site, drawn as a floor plan.
 *
 * One construction rule, the page's own grid: the building is twelve modules
 * wide and five deep, one module to a column, and every wall lies on a module
 * line. A door is one module less a fifth; it hinges on a jamb and swings a
 * quarter turn into the room it opens, and its arc is that quarter circle.
 *
 * Each room is a page. Pointing at a room (or focusing it) turns its light on
 * and opens its door; a click goes there. The room the reader is in, About, is
 * lit, with its door open, and so is the front door they came in by.
 *
 * The drawing is an SVG in module units (100 to a module); the words are HTML
 * laid over it by percentage, so they keep their size as the drawing scales.
 */

const M = 100;
/** The drawing's window: the building, the dimension line over it, the way in under it. */
const VIEW = { x: -20, y: -64, w: 1240, h: 628 };
const DOOR = 80;

type RoomId = 'works' | 'home' | 'playground' | 'resume' | 'about';

interface Room {
  id: RoomId;
  name: string;
  note: string;
  /** In modules: x, y, width, depth. */
  box: readonly [number, number, number, number];
  to?: string;
  href?: string;
}

const ROOMS: Room[] = [
  { id: 'works', name: 'Works', note: 'Selected work', box: [0, 0, 5, 3], to: '/works' },
  { id: 'home', name: 'Home', note: 'Notebook', box: [5, 0, 2, 5], to: '/' },
  { id: 'playground', name: 'Playground', note: 'Side projects, running', box: [7, 0, 5, 3], to: '/playground' },
  { id: 'resume', name: 'Résumé', note: 'PDF', box: [2, 3, 3, 2], href: pdfHref },
  { id: 'about', name: 'About', note: 'You are here', box: [7, 3, 5, 2] },
];

interface Door {
  room: RoomId | 'front';
  /** The hinge, and the closed leaf's direction from it. */
  hinge: readonly [number, number];
  closed: readonly [number, number];
  /** The quarter turn that opens it, in degrees (clockwise is positive). */
  turn: 90 | -90;
}

const DOORS: Door[] = [
  { room: 'works', hinge: [500, 190], closed: [0, -DOOR], turn: -90 },
  { room: 'playground', hinge: [700, 190], closed: [0, -DOOR], turn: 90 },
  { room: 'resume', hinge: [500, 360], closed: [0, DOOR], turn: 90 },
  { room: 'about', hinge: [700, 470], closed: [0, -DOOR], turn: 90 },
  { room: 'front', hinge: [560, 500], closed: [DOOR, 0], turn: -90 },
];

/** Walls, as centre lines with the doorways left out. */
const WALLS = [
  // the outside, from one side of the front door round to the other
  'M640 500 H1200 V0 H0 V300 H200 V500 H560',
  // Works and Résumé | Home
  'M500 0 V110 M500 190 V360 M500 440 V500',
  // Home | Playground and About
  'M700 0 V110 M700 190 V390 M700 470 V500',
  // Works | Résumé, Playground | About
  'M200 300 H500 M700 300 H1200',
];

const pct = (v: number, from: number, span: number) => `${(((v - from) / span) * 100).toFixed(3)}%`;

function place([x, y, w, h]: Room['box']): CSSProperties {
  return {
    left: pct(x * M, VIEW.x, VIEW.w),
    top: pct(y * M, VIEW.y, VIEW.h),
    width: `${((w * M) / VIEW.w) * 100}%`,
    height: `${((h * M) / VIEW.h) * 100}%`,
  };
}

function leafEnd(d: Door): readonly [number, number] {
  // the closed leaf's end, turned a quarter about the hinge
  const [dx, dy] = d.closed;
  return d.turn === 90 ? [d.hinge[0] - dy, d.hinge[1] + dx] : [d.hinge[0] + dy, d.hinge[1] - dx];
}

export default function SitePlan({ caption }: { caption: string }) {
  const [lit, setLit] = useState<RoomId | null>(null);
  const on = (id: RoomId) => ({
    onPointerEnter: () => setLit(id),
    onPointerLeave: () => setLit((v) => (v === id ? null : v)),
    onFocus: () => setLit(id),
    onBlur: () => setLit((v) => (v === id ? null : v)),
  });
  const open = (room: Door['room']) => room === 'front' || room === 'about' || room === lit;

  return (
    <RevealOnScroll as="figure" variant="set" threshold={0.12} className={styles.figure}>
      <div className={`${board.board} ${board.vellum} ${styles.board}`}>
        <div className={styles.pad}>
        <div className={styles.sheet}>
          <svg
            className={styles.drawing}
            viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
            role="img"
            aria-label="A floor plan of this site: five rooms off one hall, each a page."
          >
            {/* the dimension line: twelve modules, one to a column */}
            <g className={styles.dim}>
              <path d={`M0 -34 H1200 ${Array.from({ length: 13 }, (_, i) => `M${i * M} -40 V-28`).join(' ')}`} />
            </g>

            {/* floors: a room's light is its floor */}
            {ROOMS.map((r) => (
              <rect
                key={r.id}
                className={styles.floor}
                data-lit={r.id === 'about' || r.id === lit || undefined}
                x={r.box[0] * M}
                y={r.box[1] * M}
                width={r.box[2] * M}
                height={r.box[3] * M}
              />
            ))}

            {/* what is in the rooms, in a plan's thin line */}
            <g className={styles.thin}>
              {/* Works: five plates on the south wall */}
              {Array.from({ length: 5 }, (_, i) => (
                <rect key={i} className={styles.solid} x={46 + i * 82} y={276} width={58} height={7} />
              ))}
              {/* Home: a table, and the notebook on it */}
              <rect x={556} y={206} width={88} height={112} rx={3} />
              <rect className={styles.solid} x={582} y={236} width={36} height={50} rx={1.5} />
              {/* Playground: the wall, eight tiles */}
              {Array.from({ length: 8 }, (_, i) => (
                <rect key={i} x={908 + (i % 4) * 66} y={148 + Math.floor(i / 4) * 60} width={52} height={46} rx={3} />
              ))}
              {/* Résumé: a desk and one sheet */}
              <rect x={232} y={420} width={150} height={52} rx={3} />
              <rect x={256} y={430} width={24} height={32} />
              {/* the way in */}
              <path d="M600 548 V522 M592 531 L600 521 L608 531" />
              {/* the scale: one module, on the ground outside the notch */}
              <path d="M40 470 H140 M40 463 V477 M140 463 V477" />
            </g>

            {/* door swings: the quarter circle each leaf travels */}
            <g className={styles.swing}>
              {DOORS.map((d) => {
                const [ex, ey] = leafEnd(d);
                return (
                  <path
                    key={d.room}
                    d={`M${d.hinge[0] + d.closed[0]} ${d.hinge[1] + d.closed[1]} A${DOOR} ${DOOR} 0 0 ${d.turn === 90 ? 1 : 0} ${ex} ${ey}`}
                  />
                );
              })}
            </g>

            <g className={styles.walls}>
              {WALLS.map((d) => <path key={d} d={d} />)}
            </g>

            {/* the leaves: shut in their doorways until their room is pointed at */}
            {DOORS.map((d) => (
              <line
                key={d.room}
                className={styles.leaf}
                x1={d.hinge[0]}
                y1={d.hinge[1]}
                x2={d.hinge[0] + d.closed[0]}
                y2={d.hinge[1] + d.closed[1]}
                style={{
                  transformOrigin: `${d.hinge[0]}px ${d.hinge[1]}px`,
                  transform: `rotate(${open(d.room) ? d.turn : 0}deg)`,
                }}
              />
            ))}
          </svg>

          {/* Yogurt, asleep in the room the reader is in */}
          <img
            className={styles.cat}
            src="/cats/sleep.webp"
            alt=""
            loading="lazy"
            decoding="async"
            style={{ left: pct(1010, VIEW.x, VIEW.w), top: pct(352, VIEW.y, VIEW.h), width: `${(150 / VIEW.w) * 100}%` }}
          />

          <p className={`${styles.mark} ${styles.dimLabel}`} style={{ left: pct(600, VIEW.x, VIEW.w), top: pct(-34, VIEW.y, VIEW.h) }}>
            12 columns
          </p>
          <p className={`${styles.mark} ${styles.enter}`} style={{ left: pct(600, VIEW.x, VIEW.w), top: pct(548, VIEW.y, VIEW.h) }}>
            Front door
          </p>
          <p className={`${styles.mark} ${styles.legend}`} style={{ left: pct(90, VIEW.x, VIEW.w), top: pct(458, VIEW.y, VIEW.h) }}>
            1 column
          </p>

          {ROOMS.map((r) => {
            const label = (
              <>
                <span className={styles.name}>{r.name}</span>
                <span className={styles.note}>
                  {r.id === 'about' && <i className={styles.here} aria-hidden="true" />}
                  {r.note}
                  {r.id !== 'about' && <b aria-hidden="true">{r.href ? '↗' : '→'}</b>}
                </span>
              </>
            );
            const common = { className: styles.room, style: place(r.box), 'data-lit': r.id === lit || undefined };
            if (r.to) return <Link key={r.id} to={r.to} {...common} {...on(r.id)}>{label}</Link>;
            if (r.href) return <a key={r.id} href={r.href} {...common} {...on(r.id)}>{label}</a>;
            return <p key={r.id} {...common} aria-current="page">{label}</p>;
          })}
        </div>
        </div>
      </div>
      <figcaption className={board.caption}>
        <span className={board.captionText}>{caption}</span>
      </figcaption>
    </RevealOnScroll>
  );
}
