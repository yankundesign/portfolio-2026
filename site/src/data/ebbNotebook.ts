import type { Board, CaseHeader, Chapter, Glance } from './notebookCase';
import {
  breathPatterns as v3Patterns,
  figures as v3Figures,
  header as v3Header,
  interceptLoop as v3Loop,
  prose as v3Prose,
  setupFlow as v3Setup,
} from './ebbContent';

/**
 * Ebb — content for the notebook layout (EbbNotebook.tsx), in the same system
 * as Control Hub Workflows, the Control Hub AI Assistant and SAP Fieldglass.
 *
 * The same story as the older page (ebbContent.ts, kept for that page at
 * ?v=3), set for the fold. Every line is that page's text, split or moved;
 * nothing new is claimed. Where words were cut or a sentence was promoted to
 * a title, a comment says so. The mono labels (the glance's, the ledger's) are
 * the only new words.
 *
 * Pictures: Ebb's composed slides have mats of their own and are shown as
 * themselves (`tone: 'bare'`). Its two phone recordings sit on the page's
 * ground, wash: the watercolour those slides are composed on.
 */

const IMG = '/images/ebb';

/** A paragraph of the older page, by its section and place. */
const para = (key: keyof typeof v3Prose, i: number): string => v3Prose[key]?.[i] ?? '';

/** A composed slide, shown as itself. */
const slide = (
  figure: { src: string; alt: string; caption: string },
  size: readonly [number, number],
): Board => ({
  screens: [{ kind: 'image', src: figure.src, size, alt: figure.alt }],
  caption: figure.caption,
  tone: 'bare',
});

export const header: CaseHeader = {
  /* One word: the italic line alone, with the subtitle on its baseline. */
  title: { roman: '', italic: 'Ebb' },
  subtitle: v3Header.subtitle,
  facts: [
    { label: 'Role', value: v3Header.role },
    { label: 'Kind', value: v3Header.context },
    { label: 'Year', value: v3Header.yearRange },
    /* The older page's button, “Download on the App Store”, as a fact; the
       words are the works page's. */
    { label: 'Status', value: 'On the App Store', href: v3Header.primaryAction.href },
  ],
  hero: slide({ ...v3Header.heroImage, caption: 'Home, and the pause' }, [1920, 1080]),
};

/**
 * The older page's first two sections, one thought to an answer: Why's first
 * paragraph, What's two sentences, and What's summary line.
 */
export const glance: readonly Glance[] = [
  { label: 'The habit', text: para('why', 0) },
  { label: 'The pause', text: para('what', 0) },
  { label: 'The limit', text: 'The response remains calm and optional: Ebb never hard-blocks an app.' },
  { label: 'The record', text: para('what', 1) },
];

/* Each chapter's word is its section's label on the older page; its claim is
   that section's title, with a full stop. */
export const chapters: readonly Chapter[] = [
  { id: 'why', n: '01', word: 'Why Ebb exists', claim: 'How do you build friction that survives week three?' },
  { id: 'works', n: '02', word: 'How it works', claim: 'Three breaths, every single time.' },
  { id: 'visual-system', n: '03', word: 'Visual system', claim: 'A record, not a reward.' },
  { id: 'patterns', n: '04', word: 'Breath patterns', claim: 'The form changes. The breath doesn’t.' },
  { id: 'setup', n: '05', word: 'Setup guide', claim: 'Three lines hid ten taps.' },
  { id: 'build', n: '06', word: 'How I built it', claim: 'Two weeks from constraint to working iPhone app.' },
];

/* One paragraph, split at its two studies. */
export const why = {
  lede: 'The strongest evidence in this space (Grüning et al., PNAS 2023) shows a few seconds of friction at the moment of the tap causes people to abandon roughly one in three app openings.',
  text: 'A larger follow-up (CHI 2024, N=1,039) saw the same shape: most of the change comes in the first three weeks, then it levels off, and users rebound after breaks.',
} as const;

export const works = {
  /* The section's summary line. */
  lede: 'The count never changes. Only the pace does.',
  /* “Three breaths every time: 12 seconds normally and 18 seconds when a
     cross-app loop is detected.” The claim says its first half; its two
     figures are set as figures, each with the sentence's own words. */
  paces: [
    { figure: '12 s', label: 'Normally' },
    { figure: '18 s', label: 'When a cross-app loop is detected' },
  ],
  frames: slide(v3Figures.productFrames, [1672, 1080]),
  /* The recording, a phone's display on Ebb's watercolour. Its poster is the
     recording's own frame at 10 s. */
  loop: {
    fit: 0.6,
    screens: [
      {
        kind: 'video',
        src: v3Loop.sources[0].src,
        poster: `${IMG}/video-poster.png`,
        size: [1206, 2622],
        alt: v3Loop.alt,
        phone: true,
      },
    ],
    caption: v3Loop.caption,
  } satisfies Board,
  /* One paragraph, split: its second sentence is the title. */
  gateTitle: 'The gate runs before Ebb foregrounds.',
  gate: [
    'A Shortcuts automation calls an on-device gate, the gate decides whether to intervene, and Ebb offers two choices after the pause: turn back or continue.',
    'Suppressed opens end silently, preventing the re-trigger loop that can happen when an automation opens another app.',
  ],
} as const;

export const visualSystem = {
  /* The section's summary line, then its first paragraph whole. */
  lede: 'The meter and the mark are the same object.',
  toll: para('visualSystem', 0),
  record: slide(v3Figures.record, [1920, 1080]),
  /* Each paragraph split: one of its sentences is the title (the first of
     one, the last of the other). */
  pairs: [
    {
      title: 'Ebb is not a wellness app.',
      text: 'It does not praise, shame, moralize, or promise outcomes. It invites a specific, bounded action — three breaths — and then gets out of the way.',
    },
    {
      title: 'Turning back must always be the cheapest action on screen.',
      text: 'Turn back is live from millisecond zero, one tap. Continue is visible from the first frame in muted, in its final position, but is not tappable until the three breaths complete.',
    },
  ],
  intercept: slide(v3Figures.interceptScreen, [1920, 1200]),
} as const;

export const patterns = {
  /* One paragraph, split: its first sentence is the opening line. */
  lede: 'After a few weeks, I’d stopped seeing the breath.',
  text: 'So I set rules first: same three breaths, same haptics, and it has to look drawn on paper. My reference was a radio drawn in typed characters. I wanted its idea, tone made from many marks, not its look.',
  /* The section's summary line, as a ledger entry under the rules. */
  rule: { label: 'The test', text: 'Each pattern must be quieter than the copy above it.' },
  /* A drawing sheet on paper of its own: shown as itself. */
  board: {
    screens: [
      {
        kind: 'video',
        src: `${IMG}/breath-patterns-six.mp4`,
        poster: v3Patterns.poster,
        size: [2318, 766],
        alt: v3Patterns.alt,
      },
    ],
    caption: v3Patterns.caption,
    tone: 'bare',
  } satisfies Board,
  /* One paragraph, split: its last sentence is the title. */
  cutTitle: 'Six held up.',
  cut: 'An agent drafted options. I set aside typed characters, ribbons and moiré, and cut two more after prototyping. I’d ruled out breathing circles; the agent brought three back, and I kept them because they’re made only of strokes.',
} as const;

export const setup = {
  /* The section's summary line, then its first paragraph whole. */
  lede: 'Setup is the most likely place Ebb fails, and it happens in another app.',
  problem: para('setupProblem', 0),
  flow: {
    screens: [
      {
        kind: 'video',
        src: `${IMG}/setup-taps-loop.mp4`,
        poster: v3Setup.poster,
        size: [1206, 2622],
        alt: v3Setup.alt,
        phone: true,
      },
    ],
    caption: v3Setup.caption,
  } satisfies Board,
  /* One paragraph, split: its first sentence is the title. */
  drawnTitle: 'So I drew each tap.',
  drawn: 'A ring finds the button, a finger presses it, and you see what changes.',
  /* The three paragraphs that followed, as a ledger: the first split at
     “Apple updates hit both”. Their labels are new. */
  ledger: [
    {
      label: 'Why drawn',
      text: 'Drawings, not screenshots. They fit the app’s look, ink on paper, and screenshots need reshooting for every language.',
    },
    {
      label: 'iOS 27',
      text: 'Apple updates hit both: when iOS 27 moved automations inside shortcuts, I redrew the guide as two steps and six pictures, and Ebb picks the path by the running iOS version.',
    },
    { label: 'Cut', text: para('setupDrawn', 1) },
    { label: 'If it fails', text: para('setupRecovery', 0) },
  ],
  pictures: slide(v3Figures.setupPictures, [2088, 1002]),
} as const;

export const build = {
  /* The section's summary line. */
  lede: 'I designed the product and built it with Claude and Codex — carrying one interaction thesis from research through SwiftUI and QA.',
  /* Each paragraph split. “I designed and built Ebb in two weeks.” was cut
     from the front of the first (the claim says it), and its next sentence
     was split at the colon: the half before it is the title. */
  pairs: [
    {
      title: 'I started by testing the hardest constraint first.',
      text: 'Could an iPhone intercept a feed opening early enough to create a designed pause, without a server or Screen Time entitlement? The answer was a Shortcuts automation, an on-device App Intent, and a deliberately narrow product boundary. That technical constraint became the shape of the experience.',
    },
    {
      title: 'Claude and Codex compressed the path from product brief to working software.',
      text: 'I used them to pressure-test the concept, turn the architecture into small verifiable steps, build the SwiftUI app, and run parallel reviews across logic, accessibility, copy, and visual QA. I owned the thesis, the interaction rules, the visual direction, and every decision about what the app should refuse to become.',
    },
  ],
  /* The last paragraph, split: its last sentence closes the page as the line
     to keep; the two before it are the text beside it. */
  line: 'That is how I design with AI — not by handing over the problem, but by making decisions precise enough that people and agents can carry them all the way into code.',
  after: 'Fourteen days later, Ebb had a real gate, loop detection, three-breath timing, an honest event record, haptics, onboarding, and a debug QA harness. Over the next three months I added the breath patterns and the setup guide, and on November 9 I submitted it to App Review.',
  store: { label: 'Download on the App Store', href: v3Header.primaryAction.href },
} as const;

/* The older page's footer: “First build in two weeks, with Claude & Codex”. */
export const credits = {
  design: v3Header.role,
  partners: ['Claude', 'Codex'],
} as const;
