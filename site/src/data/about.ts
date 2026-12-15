import type { Board, Chapter, Fact, Glance } from './notebookCase';
import { contact, pdfHref } from './cv';

/**
 * The About page's words and pictures.
 *
 * Every fact here is in the résumé (data/cv.ts) or in a photograph. Lines
 * marked STAND-IN are placeholders for Yankun to rewrite: the site's prose is
 * Yankun's own. The two sentences on leaving architecture are from 01-content/about.md,
 * as they were on the page before.
 */

export const opener = {
  /** The title, set like the homepage's name: roman over italic. */
  title: { roman: 'Hi, I’m', italic: 'Yankun.' },
  /* STAND-IN */
  subtitle: 'A product designer, trained as an architect. I build what I design.',
  facts: [
    { label: 'Where', value: 'San Francisco' },
    { label: 'Now', value: 'Product designer, Cisco Webex' },
    { label: 'Email', value: contact.email, href: `mailto:${contact.email}` },
    { label: 'Résumé', value: 'Résumé, PDF', href: pdfHref },
  ] satisfies Fact[],
};

export const portrait: Board = {
  caption: 'Yankun, 2026.',
  screens: [
    {
      kind: 'image',
      src: '/images/about/me.webp',
      size: [1200, 1200],
      alt: 'Yankun, smiling, in a denim jacket, in front of a camellia tree and a yellow wall.',
    },
  ],
};

export const words = {
  /* STAND-IN */
  lead: 'I design AI products for people with real work to do. Since 2024 that has been the AI assistant inside Webex Control Hub.',
  /* From the page before: “CHAI is the work I’d point at first.” */
  point: { text: 'It is the work I’d point at first.', link: { label: 'Read the case study', to: '/works/chai' } },
};

/** Four short answers, as under a case study's opening board. */
export const glance: Glance[] = [
  { label: 'Trained as', text: 'An architect. B.S. in Architecture, University of Michigan, 2018.' },
  { label: 'Then', text: 'M.S. in Human–Computer Interaction, Michigan, 2020. Four years at SAP Fieldglass.' },
  { label: 'Now', text: 'Product designer at Cisco Webex, on the AI assistant inside Control Hub.' },
  { label: 'On my own', text: 'Ebb, an iOS app on the App Store, and ZAO, a design system for coding agents.' },
];

export const chapters: Chapter[] = [
  { id: 'plan', n: '01', word: 'Floor plans', claim: 'I came to product design from architecture.' },
  { id: 'off', n: '02', word: 'Off the clock' },
];

export const plan = {
  text: 'I kept the part about thinking in floor plans. I let go of the part where you wait eight years to see anything stand up.',
  /* STAND-IN */
  note: { label: 'The drawing', text: 'This site, as a plan. Every room is a page, and the doors open.' },
  /* STAND-IN */
  caption: 'Plan of this site, on the page’s twelve columns. Point at a room and its door opens.',
};

/**
 * Three photographs, each on a board. The captions keep the words that were
 * on the page before (“My cat, Yogurt”, “Outside, sometimes”, “Off-hours”).
 */
export const offClock: Board[] = [
  {
    caption: 'Yogurt, my cat.',
    screens: [
      {
        kind: 'image',
        src: '/images/about/yogurt.webp',
        size: [1200, 1200],
        alt: 'Yogurt, a grey and white cat, sitting on the carpet and looking up at the camera.',
      },
    ],
  },
  {
    caption: 'Outside, sometimes.',
    screens: [
      {
        kind: 'image',
        src: '/images/about/outdoor.webp',
        size: [1200, 1200],
        alt: 'Two people on a glacier in helmets and harnesses, under a clear blue sky.',
      },
    ],
  },
  {
    caption: 'Off-hours.',
    screens: [
      {
        kind: 'image',
        src: '/images/about/hobby.webp',
        size: [1200, 1200],
        alt: 'A finished plastic robot model kit, standing on a grey cutting mat.',
      },
    ],
  },
];

/**
 * The footer's kit: the letters of one line, racked on a runner the way a type
 * case racks them, in alphabetical order. Snipped off, each goes to its place
 * in the line; built, the line is the link to write to me.
 */
export const kit = {
  line: 'Say hello',
  email: contact.email,
  resume: pdfHref,
};
