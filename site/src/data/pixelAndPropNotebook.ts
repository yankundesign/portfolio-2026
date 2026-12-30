import type { Board, CaseHeader, Chapter, Glance } from './notebookCase';

/**
 * Pixel & Prop's words and boards, for the notebook layout
 * (PixelAndPropNotebook.tsx). Shown more than told: a chapter is one claim, and
 * the product proving it.
 *
 * The lines are Yankun's own, from the glossary (its README, DESIGN.md and
 * changelog), or were written from the facts there and approved by Yankun on
 * December 30, 2026.
 */

const IMG = '/images/pixel-and-prop';

export const SITE = 'https://pixelandprop.dev';
export const REPO = 'https://github.com/yankundesign/design-eng-learning';

export const header: CaseHeader = {
  title: { roman: 'Pixel', italic: '& Prop' },
  subtitle: 'Make AI-built products feel genuinely well-designed.',
  facts: [
    { label: 'Role', value: 'Designed by me, built with Claude Code' },
    { label: 'Kind', value: 'A design engineering glossary' },
    { label: 'Year', value: 'December 2026' },
    { label: 'Status', value: 'Live at pixelandprop.dev', href: SITE },
  ],
  hero: {
    screens: [
      {
        kind: 'video',
        src: `${IMG}/home.mp4`,
        poster: `${IMG}/home-poster.png`,
        size: [2160, 1350],
        density: 1.5,
        alt: 'Silent recording of the Pixel & Prop home page. A blue ampersand in the logo moves; a term is picked from a menu and it moves another way. Below it, cards, each a running demonstration of one term.',
      },
    ],
    caption: 'The home page. Pick a term, and the logo acts it out',
  },
};

export const glance: readonly Glance[] = [
  { label: 'The gap', text: 'AI gets a product working quickly. The details are where it feels off.' },
  { label: 'The bet', text: 'Once you have the word, the fix is one line.' },
  { label: 'So far', text: 'Five terms, in English and Chinese.' },
];

export const chapters: readonly Chapter[] = [
 
  { id: 'word', n: '01', word: 'The word', claim: 'You can see what’s off without knowing any CSS. Saying it is harder.' },
  { id: 'glossary', n: '02', word: 'The glossary', claim: 'You see what’s off, learn what it’s called, and leave with words an agent can follow.' },
 
  { id: 'blue', n: '03', word: 'One blue', claim: 'Everything is black or grey except the subject of the term, so you always know where to look.' },
 
  { id: 'file', n: '04', word: 'One file', claim: 'Every term is one Markdown file. The page, the video and the posts all come from it.' },
];

/** One request, said three ways: what is said, and what an agent gets from it. */
export const word = {
  menus: 'The same menu, opened twice. Nothing in the left one is broken',
  ways: [
    { says: 'Make the menu feel nicer.', gets: 'Nothing to act on.' },
    { says: 'transform-origin', code: true, gets: 'A word to look up.' },
    { says: 'transform-origin: top left;', code: true, gets: 'One menu, fixed.' },
  ],
} as const;

/** What people say is wrong, and the word for it. `id` is the term's own, on the glossary. */
export const terms = [
  { id: 'cubic-bezier', said: 'It hesitates before it opens.', term: 'cubic-bezier()' },
  { id: 'transform', said: 'It stutters when the page is busy.', term: 'transform' },
  { id: 'transform-origin', said: 'The menu opens from the wrong place.', term: 'transform-origin' },
  { id: 'duration', said: 'It feels slow, make it shorter.', term: 'duration' },
  { id: 'border-radius', said: 'The card looks a bit cheap.', term: 'border-radius' },
] as const;

export const lesson: Board = {
  screens: [
    {
      kind: 'video',
      src: `${IMG}/lesson.mp4`,
      poster: `${IMG}/lesson-poster.png`,
      size: [2160, 1350],
      density: 1.5,
      alt: 'Silent recording of the transform-origin lesson. The pin is moved to another corner and the blue square turns around it; two menus open side by side, one from its middle and one from its button; the prompt at the end is copied.',
    },
  ],
  caption: 'A lesson. Play with it, compare the two, copy the prompt',
};

export const tiles = 'The cards on the home page, running. Click one for its lesson';

const SHEET = [1500, 2000] as const;

export const sheets: Board = {
  side: 4,
  pairs: true,
  screens: [
    { kind: 'image', src: `${IMG}/sheet-file.png`, size: SHEET, density: 2, label: 'The file', alt: 'The transform-origin term as a Markdown file: its name, its summary in two languages, how the logo moves, and the lesson.' },
    { kind: 'image', src: `${IMG}/sheet-page.png`, size: SHEET, density: 2, label: 'The page', alt: 'The same term as a page on the site.' },
    { kind: 'image', src: `${IMG}/sheet-zh.png`, size: SHEET, density: 2, label: '中文', alt: 'The same page in Chinese.' },
    { kind: 'video', src: `${IMG}/video.mp4`, poster: `${IMG}/video-poster.png`, size: [1080, 1440], label: 'The video', alt: 'Silent recording: the same term as a short video in Chinese. Two menus open from different points, then a square turns around a pin that moves.' },
  ],
  caption: 'One term, from its file to the video',
};

export const who = 'I decide and approve. Claude writes the lesson. Agents build it.';

export const close = {
  line: 'Next time, you can ask for it before the menu gets built.',
  sourcesLabel: 'Sources',
  sources: 'Emil Kowalski’s design engineering skills, checked against MDN.',
} as const;

export const credits = {
  design: 'Design, words and the last call on every term',
  partners: ['Claude', 'Claude Code'],
} as const;
