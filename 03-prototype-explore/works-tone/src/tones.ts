import { ceiling, read, type Lch } from './oklch';

/**
 * Three quieter tones for the grounds behind the works page's covers.
 *
 * A ground is four colours, lit from the top left: the lamp, the light round it,
 * the ground itself and its far corner. Each set says what a ground's lightness
 * and hue are; how much colour they carry is one number for the whole set,
 * counted against what the live page has. Only the grounds change: the screens
 * on them are the products' own.
 */
export interface Setting { /** % of the colour the live grounds have. */ colour: number; /** Points of lightness added. */ light: number }

type Ground = 'workflows' | 'assistant' | 'fieldglass' | 'zao';
const SLUG: Record<Ground, string> = { workflows: 'control-hub-agentic', assistant: 'chai', fieldglass: 'sap-fieldglass', zao: 'zao' };
const GROUNDS = Object.keys(SLUG) as Ground[];

/** The live page's (WorkCovers.module.css): lamp, light, ground, far corner. */
const LIVE: Record<Ground, Lch[]> = {
  workflows: ['#c6d0ef', '#8299da', '#4a5fae', '#1a2968'].map(read),
  assistant: ['#cfeae4', '#69bcbd', '#17808f', '#0a3558'].map(read),
  fieldglass: ['#f8ebcf', '#ecc988', '#d39a4e', '#a35f33'].map(read),
  zao: ['#d9d3c2', '#a49c86', '#6d6552', '#29261e'].map(read),
};
const WINE = read('#a63e62'), VIOLET = read('#783a82'), DEEP_BLUE = read('#1068be');
/** The ink's hue, and the three others' as each ground has it in the middle. */
const INK = 268;
const HUE: Record<Ground, number> = { workflows: 270, assistant: 205, fieldglass: 78, zao: 90 };

const mean = (all: Lch[][]) => all.flat().reduce((n, [, c]) => n + c, 0) / all.flat().length;
const LIVE_COLOUR = mean([LIVE.workflows, LIVE.assistant, LIVE.fieldglass]);

export interface ToneSet {
  name: string;
  /** Where the sliders start. */
  rest: Setting;
  css: (s: Setting) => string;
}

const colour = ([l, c, h]: Lch, light: number, alpha = 1) => {
  const L = Math.min(0.985, Math.max(0.12, l + light / 100));
  return `oklch(${L.toFixed(3)} ${Math.min(c, ceiling(L, h)).toFixed(4)} ${h.toFixed(1)}${alpha < 1 ? ` / ${alpha}` : ''})`;
};
const at = (slug: string, part = '') => `[data-tone] [data-work="${slug}"] [data-cover]${part}`;

/** One ground, its light laid as the live page lays it. `glow` is a second colour, in a corner. */
function ground(slug: string, stops: Lch[], light: number, shade: { near: number; far: number; rim?: string }, glow = ''): string {
  const [lamp, lit, base, deep] = stops, h = base[2];
  return `${at(slug)} {
  --ground: linear-gradient(155deg, ${colour(base, light)} 28%, ${colour(deep, light)} 100%);
  --light: ${glow}radial-gradient(112% 120% at 24% 0%, ${colour(lamp, light)} 0%, ${colour(lit, light)} 34%, ${colour(base, light, 0.001)} 76%);
  --near: oklch(0.2 0.03 ${h.toFixed(0)} / ${shade.near});
  --far: oklch(0.2 0.03 ${h.toFixed(0)} / ${shade.far});${shade.rim ? `\n  --rim: ${shade.rim};` : ''}
}`;
}

const WASH = 'url(/images/ebb/wash.webp) 12% 30% / 230% auto';
const CLOTH = 'url(/notebook/cloth-navy.webp) 0 0 / 300px';
const LAMP_ON_CLOTH = 'radial-gradient(110% 110% at 24% 0%, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0) 60%)';

/** Same hue, same light and dark; less colour. ZAO's is already as quiet as this, so it only follows further down. */
const hushed: ToneSet = {
  name: 'Hushed',
  rest: { colour: 38, light: 0 },
  css({ colour: k, light }) {
    const f = k / 100, less = ([l, c, h]: Lch): Lch => [l, c * f, h];
    const shade = { near: 0.42, far: 0.62 };
    return [
      ground(SLUG.workflows, LIVE.workflows.map(less), light, shade,
        `radial-gradient(75% 85% at 0% 104%, ${colour(less(WINE), light, 0.82)}, ${colour(less(VIOLET), light, 0.35)} 48%, ${colour(less(LIVE.workflows[2]), light, 0.001)} 78%), `),
      ground(SLUG.assistant, LIVE.assistant.map(less), light, shade,
        `radial-gradient(80% 80% at 104% 100%, ${colour(less(DEEP_BLUE), light, 0.8)}, ${colour(less(DEEP_BLUE), light, 0.001)} 72%), `),
      ground(SLUG.fieldglass, LIVE.fieldglass.map(less), light, { near: 0.3, far: 0.42 }),
      ground(SLUG.zao, LIVE.zao.map(([l, c, h]) => [l, c * Math.min(1, f / 0.38), h]), light, { near: 0.5, far: 0.8 }),
      wash(`saturate(${Math.min(1, f * 1.3).toFixed(3)}) brightness(${1 + light / 100})`),
      cloth(`saturate(${f.toFixed(3)}) brightness(${1 + light / 40})`),
    ].join('\n');
  },
};

/** Each hue as a tint a step under the page's paper. The screens do the talking. */
const pale: ToneSet = {
  name: 'Pale',
  rest: { colour: 26, light: 0 },
  css({ colour: k, light }) {
    const c = LIVE_COLOUR * k / 100;
    const tint = (h: number, extra = 0): Lch[] => [[0.905, c * 0.55, h], [0.875, c * 0.8, h], [0.835, c, h], [0.735 + extra, c * 1.25, h]];
    const shade = { near: 0.2, far: 0.34, rim: 'rgba(22, 38, 94, 0.1)' };
    return [
      ground(SLUG.workflows, tint(HUE.workflows), light, { ...shade, far: 0.5 }),
      ground(SLUG.assistant, tint(HUE.assistant), light, shade),
      ground(SLUG.fieldglass, tint(HUE.fieldglass), light, shade),
      ground(SLUG.zao, tint(HUE.zao).map(([l, x, h]) => [l, x * 0.6, h]), light, { ...shade, far: 0.5 }),
      wash(`saturate(${Math.min(1, k / 40).toFixed(3)}) contrast(0.5) brightness(${(1.32 + light / 100).toFixed(3)})`),
      `${ground('playground', tint(INK), light, shade)}
${at('playground', '::after')} { background: ${CLOTH}; filter: grayscale(1) brightness(3.6) contrast(1.5); mix-blend-mode: soft-light; opacity: 0.5; }
${at('playground')} > div { box-shadow: 1cqw 3cqw 7cqw rgba(22, 38, 94, 0.14), 3cqw 9cqw 16cqw rgba(22, 38, 94, 0.2); }`,
    ].join('\n');
  },
};

/** One hue, the site's ink, at six weights: a dark screen stands on a light one, a light screen on a deep one. */
const WEIGHT: Record<Ground, number[]> = {
  workflows: [0.885, 0.835, 0.765, 0.62],
  assistant: [0.72, 0.6, 0.49, 0.34],
  fieldglass: [0.62, 0.5, 0.405, 0.28],
  zao: [0.9, 0.86, 0.8, 0.68],
};
const ink: ToneSet = {
  name: 'One ink',
  rest: { colour: 42, light: 0 },
  css({ colour: k, light }) {
    const c = LIVE_COLOUR * k / 100;
    // Ink thinned with paper loses colour as it gets lighter.
    const thin = (l: number): Lch => [l, c * Math.min(1.15, (0.98 - l) / 0.42), INK];
    return [
      ...GROUNDS.map((g) => ground(SLUG[g], WEIGHT[g].map(thin), light, WEIGHT[g][2] > 0.6 ? { near: 0.3, far: 0.55 } : { near: 0.35, far: 0.6 })),
      wash(`grayscale(1) contrast(0.9) brightness(${(0.94 + light / 100).toFixed(3)})`, colour([0.6, c, INK], 0)),
      cloth(`saturate(${(k / 100).toFixed(3)}) brightness(${1 + light / 40})`),
    ].join('\n');
  },
};

/** Ebb's watercolour, filtered; `dye` puts one hue over it and keeps its lights and darks. */
function wash(filter: string, dye?: string): string {
  return `${at('ebb')} { --ground: #dcdad3; }
${at('ebb', '::before')} { background: ${WASH}; filter: ${filter}; }${dye ? `
${at('ebb', '::after')} { background: ${dye}; mix-blend-mode: color; opacity: 1; }` : ''}`;
}

/** The notebook's cloth, filtered with the lamp that is on it. */
function cloth(filter: string): string {
  return `${at('playground')} { --ground: #14182a; }
${at('playground', '::before')} { background: ${LAMP_ON_CLOTH}, linear-gradient(rgba(13, 21, 50, 0.5), rgba(13, 21, 50, 0.5)), ${CLOTH}; filter: ${filter}; }`;
}

export const SETS: ToneSet[] = [hushed, pale, ink];
