/** Stands in for the site's `data/sketches` inside sketchSpread.ts only: each sketch draws itself in the hand it is given. */
import { sketches as real, type Sketch } from '../../../../site/src/data/sketches';
import { both, Both } from './both';
import { drawings } from './drawings';
import { Hand } from './hand';
import { sketches as now } from './now';
export const sketches: Record<string, Sketch> = Object.fromEntries(Object.entries(real).map(([slug, s]) => [slug, { ...s, draw: (d) => {
  const it = d as unknown;
  if (it instanceof Both) both[slug](it); else if (it instanceof Hand) drawings[slug].draw(it); else now[slug].draw(d as never);
} }]));
