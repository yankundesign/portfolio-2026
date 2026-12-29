/** The spread in the book. 'two' was chosen (2026-12-28): the two Control Hub projects large on the left page, the other four small on the right. 'one' (?spread=one) is the one before it, one large picture to a page. */
export type Spread = 'one' | 'two';
export const spread: Spread = new URLSearchParams(location.search).get('spread') === 'one' ? 'one' : 'two';
