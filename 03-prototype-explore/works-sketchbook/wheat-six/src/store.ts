import type { Mode } from './hand';
/** Which drawings are up: 0 is what is on the site now. */
export const MODES: (Mode | 'both' | null)[] = [null, 'pen', 'both', 'grain', 'cloth'];
export const shown = { v: 2 };
