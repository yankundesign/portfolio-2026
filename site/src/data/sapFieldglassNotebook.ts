import type { Board, CaseHeader, Chapter, Glance } from './notebookCase';
import { credits as v3Credits, figures as v3Figures, header as v3Header, homepageBoards as v3Homepages } from './sapFieldglassContent';

/**
 * SAP Fieldglass — content for the notebook layout
 * (SapFieldglassNotebook.tsx), in the same system as Control Hub Workflows
 * and the Control Hub AI Assistant.
 *
 * The same story as the older page (sapFieldglassContent.ts, kept for that
 * page at ?v=3), set for the fold. Every line is that page's text, split or
 * moved; nothing new is claimed. Where words were cut, a comment says so.
 * Spaced hyphens are set as dashes.
 *
 * The page's one figure, “more than 1,000 enterprise customers”, is set at
 * poster scale as “1,000+”, as the works page's notes already set it.
 */

const IMG = '/images/sap-fieldglass';

export const header: CaseHeader = {
  title: { roman: 'SAP', italic: 'Fieldglass' },
  subtitle: v3Header.subtitle,
  facts: [
    { label: 'Role', value: 'UX designer' },
    /* The title names the product; this fact says what it is for. */
    { label: 'Field', value: 'External workforce management' },
    { label: 'Year', value: '2020–2024' },
    { label: 'Status', value: 'Shipped' },
  ],
  /* A composed slide with its own mat: shown as itself, with no board. */
  hero: {
    screens: [
      {
        kind: 'image',
        src: v3Header.heroImage.src,
        size: [2080, 1316],
        alt: v3Header.heroImage.alt,
      },
    ],
    caption: 'The homepage · four roles, each with its own template',
    tone: 'bare',
  },
};

/**
 * The older page's opening, one sentence to an answer, and the outcome's
 * first sentence. “My work focused on a simple tension:” was cut from the
 * front of the second.
 */
export const glance: readonly Glance[] = [
  { label: 'The product', text: 'SAP Fieldglass is an enterprise SaaS platform for managing external workers, vendors, and statements of work at scale.' },
  { label: 'The tension', text: 'Hiring managers were a major user group, but many of them did not live in the product every day.' },
  { label: 'The goal', text: 'Fieldglass had to make the next action obvious without asking them to become power users.' },
  { label: 'Outcome', text: 'The redesigned homepage launched as a modular framework and was adopted by more than 1,000 enterprise customers.' },
];

/* Each proof's word is its title on the older page; its claim is that page's
   summary line. */
export const chapters: readonly Chapter[] = [
  { id: 'homepage', n: '01', word: 'Role-based homepage', claim: 'Templates made the first view useful before customers configured anything.' },
  { id: 'worker', n: '02', word: 'Worker management', claim: 'Hiring managers needed worker context and next actions in the same place.' },
  { id: 'profile', n: '03', word: 'Worker profile', claim: 'Dense worker information became a scannable overview.' },
  { id: 'outcome', n: '04', word: 'Outcome' },
  { id: 'reflection', n: '05', word: 'Reflection' },
];

/** A role's whole homepage, with its role stamped over it. */
const role = (i: number, label: string) => ({ ...v3Homepages[i].screens[0], label });

export const homepage = {
  lede: 'I mapped four core personas — Hiring Manager, PMO, Financial Approver, and System Admin — to their top jobs, then translated those jobs into template layouts.',
  /* The four templates, two to a board: pages of one height share a row, so
     a role is read against its neighbour. Each is a whole page (`tall`). The
     role names are the personas' from the research boards. */
  boards: [
    {
      caption: 'Role-based homepage: PMO User, Contingent Hiring Manager',
      tall: true,
      screens: [role(0, 'PMO User'), role(1, 'Contingent Hiring Manager')],
    },
    {
      caption: 'Role-based homepage: Procurement Manager, Admin User',
      tall: true,
      screens: [role(2, 'Procurement Manager'), role(3, 'Admin User')],
    },
  ] satisfies readonly Board[],
  frameworkLabel: 'The framework',
  /* One paragraph, split: its first sentence is the title. */
  frameworkTitle: 'The homepage became a modular SAP UI5 card framework.',
  framework: 'Customers could start with a best-practice layout and then use a layout manager to tailor the experience by role.',
  widgets: {
    screens: [
      {
        kind: 'image',
        src: v3Figures.widgetSystem.src,
        size: [2880, 1536],
        alt: v3Figures.widgetSystem.alt,
      },
    ],
    caption: v3Figures.widgetSystem.caption,
    tone: 'bare',
  } satisfies Board,
} as const;

export const worker = {
  lede: 'For hiring managers, I designed a worker dashboard that gathered the information they usually had to hunt for: worker status, pending tasks, key dates, spend signals, and team-level alerts.',
  shiftLabel: 'The shift',
  /* One paragraph, split: its first sentence is the title. */
  shiftTitle: 'The important shift was in-place action.',
  shift: 'The To-dos area showed what needed attention and kept the work on the dashboard instead of sending users through search or reports.',
  /* Two composed slides in one row. Each one's weight is its width over its
     height, so they come out the same height. */
  board: {
    screens: [
      {
        kind: 'image',
        src: `${IMG}/worker-insights.png`,
        size: [5360, 4000],
        weight: 5360 / 4000,
        alt: v3Figures.insights.alt,
      },
      {
        kind: 'image',
        src: `${IMG}/worker-todos.png`,
        size: [2000, 2136],
        weight: 2000 / 2136,
        alt: v3Figures.todos.alt,
      },
    ],
    caption: `${v3Figures.insights.caption} · ${v3Figures.todos.caption}`,
    tone: 'bare',
  } satisfies Board,
} as const;

export const profile = {
  lede: 'I also redesigned the worker profile overview into scannable cards. Status, spend, work order duration, timesheets, documents, and alerts all became visible in one pass.',
  text: 'The profile page was not trying to be lighter. It was trying to make a dense object legible faster.',
  board: {
    screens: [
      {
        kind: 'image',
        src: v3Figures.profile.src,
        size: [2000, 1400],
        alt: v3Figures.profile.alt,
      },
    ],
    caption: v3Figures.profile.caption,
    tone: 'bare',
  } satisfies Board,
} as const;

/* The outcome's first sentence is the opener's fourth answer; here its
   figure is the line, with the works page's label under it. */
export const outcome = {
  figure: '1,000+',
  from: 'Enterprise customers adopted the homepage',
  text: 'The durable result was a stronger default path: the right work, worker context, and role-specific shortcuts were available before users had to configure anything.',
} as const;

/* Each paragraph split: its first sentence is the line. “This project
   taught me to” was cut from the front of the first. */
export const lessons = [
  {
    line: 'Treat technical migrations as leverage.',
    text: 'A UI framework update can stay cosmetic, or it can become a chance to change what the product asks of users.',
  },
  {
    line: 'For enterprise software, configuration is not the answer until the default is good.',
    text: 'The best defaults carry expertise quietly: the right actions, data, and escape hatches already in the first view.',
  },
] as const;

export const credits = v3Credits;
