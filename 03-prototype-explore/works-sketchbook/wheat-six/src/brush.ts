/** Stands in for the site's `sketchHand` inside sketchSheet.ts only: the old brush for Now, the cover's hand for the rest. */
import { Brush } from '../../../../site/src/interactions/sketchBrush';
import type { Hand as Real, HandOptions } from '../../../../site/src/interactions/sketchHand';
import { Both } from './both';
import { drawings } from './drawings';
import { Hand as Cover } from './hand';
import { sketches as now, strength } from './now';
import { MODES, shown } from './store';
export const Hand = function (o: HandOptions) {
  const mode = MODES[shown.v], slug = Object.keys(drawings).find((q) => drawings[q].seed === o.seed)!, it = drawings[slug];
  if (mode === 'both') return new Both(o, it.hue, it.light);
  return mode ? new Cover(o.k, o.seed, mode, it.hue, it.light) : new Brush({ ...o, hueFull: now[slug].full, fillFull: strength(now[slug]) });
} as unknown as new (o: HandOptions) => Real;
