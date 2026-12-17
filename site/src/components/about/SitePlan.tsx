import { useEffect, useRef, useState, type CSSProperties, type FocusEvent } from 'react';
import { Link } from 'react-router';
import RevealOnScroll from '../project/RevealOnScroll';
import { pdfHref } from '../../data/cv';
import { planNotes } from '../../data/about';
import { NOTES, ROOM_BOX, type RoomId } from '../../interactions/planHouse';
import { SitePlanModel } from '../../interactions/sitePlan';
import { useMediaQuery } from '../../interactions/useMediaQuery';
import { useReducedMotion } from '../../interactions/useReducedMotion';
import board from '../project/ClothBoard.module.css';
import styles from './SitePlan.module.css';

/**
 * SitePlan — this site, drawn as a small house in plan perspective, after
 * Atelier Bow-Wow's Graphic Anatomy: the walls are cut at one height, and you
 * look straight down into rooms that are in use.
 *
 * The construction is the page's own grid: twelve metres by five, a metre to a
 * column. What is on the cut is at true scale; what is under it is drawn
 * toward the eye, and the eye is the cursor (interactions/planPen.ts,
 * planHouse.ts and sitePlan.ts, on a canvas).
 *
 * Each room is a page. Pointing at a room (or focusing it) turns its light on
 * and opens its door; a click goes there. The room the reader is in, About, is
 * lit, with its door open, and so is the front door they came in by.
 *
 * The rooms' names are HTML over the drawing, on the cut, so they never move;
 * the small notes ride with the floor, beside what they name. On a phone the
 * plan is turned a quarter, to run down the page.
 */

interface Room {
  id: RoomId;
  name: string;
  /** The name's place on the cut, in metres; and on the turned sheet. */
  tag: readonly [number, number];
  turnedTag: readonly [number, number];
  to?: string;
  href?: string;
}

const ROOMS: Room[] = [
  { id: 'works', name: 'Works', tag: [1.36, 2.52], turnedTag: [2.2, 4.3], to: '/works' },
  { id: 'home', name: 'Home', tag: [5.28, 0.62], turnedTag: [3.62, 5.62], to: '/' },
  { id: 'playground', name: 'Playground', tag: [7.2, 2.52], turnedTag: [2.2, 7.2], to: '/playground' },
  { id: 'resume', name: 'Résumé', tag: [2.2, 3.2], turnedTag: [0.2, 4.28], href: pdfHref },
  { id: 'about', name: 'About', tag: [7.2, 3.2], turnedTag: [0.86, 7.6] },
];

/** The drawing's window, in metres: the house and its dimension lines. */
const WIDE = { x: -0.35, y: -0.78, w: 12.7, h: 6.55 };
const TALL = { x: -0.12, y: -0.55, w: 5.24, h: 13.1 };

export default function SitePlan({ caption }: { caption: string }) {
  const [lit, setLit] = useState<RoomId | null>(null);
  const turned = useMediaQuery('(max-width: 719px)');
  const notes = useMediaQuery('(min-width: 1080px)');
  const reducedMotion = useReducedMotion();
  const boardRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const notesRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<SitePlanModel | null>(null);
  const view = turned ? TALL : WIDE;

  useEffect(() => {
    const el = boardRef.current, sheet = sheetRef.current, canvas = canvasRef.current;
    if (!el || !sheet || !canvas) return;
    const model = new SitePlanModel({ canvas, sheet, board: el, view: turned ? TALL : WIDE, turned, notes: notesRef.current, reducedMotion });
    modelRef.current = model;
    return () => { model.destroy(); modelRef.current = null; };
  }, [turned, notes, reducedMotion]);

  useEffect(() => { modelRef.current?.setLit(lit); }, [lit, turned, notes, reducedMotion]);

  const on = (id: RoomId) => ({
    onPointerEnter: () => setLit(id),
    onPointerLeave: () => setLit((v) => (v === id ? null : v)),
    onFocus: (e: FocusEvent) => { setLit(id); if (e.target.matches(':focus-visible')) modelRef.current?.lean(id); },
    onBlur: () => { setLit((v) => (v === id ? null : v)); modelRef.current?.lean(null); },
  });

  const spot = (x: number, y: number): CSSProperties => ({
    left: `${(((x - view.x) / view.w) * 100).toFixed(3)}%`,
    top: `${(((y - view.y) / view.h) * 100).toFixed(3)}%`,
  });
  /** A room's box on the sheet, which is turned on a phone. */
  const boxOf = (id: RoomId) => {
    const [x, y, w, h] = ROOM_BOX[id];
    return turned ? [5 - y - h, x, h, w] : [x, y, w, h];
  };

  return (
    <RevealOnScroll as="figure" variant="set" threshold={0.12} className={styles.figure}>
      <div ref={boardRef} className={`${board.board} ${board.vellum} ${styles.board}`}>
        <canvas
          ref={canvasRef}
          className={styles.drawing}
          role="img"
          aria-label="This site as a small house, seen from above with its roof off: five rooms off one hall, each a page. Plates on the works wall, a navy notebook on a table in the hall, people at work in the playground, one sheet of paper on the résumé’s desk, and a cat asleep in the room you are in."
        />
        <div className={styles.pad}>
          <div ref={sheetRef} className={styles.sheet} style={{ aspectRatio: `${view.w} / ${view.h}` }}>
            {!turned && <p className={`${styles.dim} ${styles.mark}`} style={spot(6, -0.42)}>12 columns</p>}
            {ROOMS.map((r) => {
              const [x, y, w, h] = boxOf(r.id), [tx, ty] = turned ? r.turnedTag : r.tag;
              const label = (
                <span className={styles.tag} style={{ left: `${((tx - x) / w) * 100}%`, top: `${((ty - y) / h) * 100}%` }}>
                  <span className={styles.name}>{r.name}</span>
                  {r.id === 'about' && <i className={styles.here} aria-hidden="true" />}
                  {r.href && <span className={styles.heard}> (PDF)</span>}
                </span>
              );
              const common = {
                className: styles.room,
                style: { ...spot(x, y), width: `${(w / view.w) * 100}%`, height: `${(h / view.h) * 100}%` },
                'data-lit': r.id === lit || undefined,
              };
              if (r.to) return <Link key={r.id} to={r.to} {...common} {...on(r.id)}>{label}</Link>;
              if (r.href) return <a key={r.id} href={r.href} {...common} {...on(r.id)}>{label}</a>;
              return <p key={r.id} {...common} aria-current="page">{label}</p>;
            })}
            {notes && (
              <div ref={notesRef} className={styles.notes}>
                {NOTES.map((n) => <p key={n.id} style={spot(...n.at)}>{planNotes[n.id]}</p>)}
                <p className={styles.mark} style={spot(6.46, 5.3)}>Front door</p>
              </div>
            )}
          </div>
        </div>
      </div>
      <figcaption className={board.caption}>
        <span className={board.captionText}>{caption}</span>
      </figcaption>
    </RevealOnScroll>
  );
}
