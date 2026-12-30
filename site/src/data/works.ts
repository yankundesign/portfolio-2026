/**
 * The works page: six covers, printed on the two pages of the open notebook.
 *
 * Two are large, down the left page; four are small, on the right. Under each
 * are two lines: its name and where it was made, then what it is. The names and
 * the full lines are the projects' own (`title` and `caption` in projects.ts);
 * what is here is what the page adds.
 */
export interface Work {
  /** The project, in projects.ts. */
  slug: string;
  /** One of the two on the left page. */
  large?: boolean;
  /** Where it was made, or what it is: beside the name. */
  from: string;
  /** `from`, where the book is small. */
  brief?: string;
  /** What a click does. It takes the place of `from` while the cover is pointed at. */
  go: string;
  /** The second line, where the caption is too long for a small cover: one line, never cut. */
  say?: string;
  /** The same, where the book is small. */
  short?: string;
  /** The same, only where the book is smaller still: the line above fits until then. */
  tight?: string;
}

/** In reading order: down the left page, then the right page by rows. */
export const WORKS: readonly Work[] = [
  { slug: 'control-hub-agentic', large: true, from: 'Cisco Webex', go: 'Read' },
  { slug: 'chai', large: true, from: 'Cisco Webex', go: 'Read' },
  { slug: 'ebb', from: 'iOS app', go: 'Read', short: 'A pause between tap and feed' },
  { slug: 'zao', from: 'Design system', go: 'Visit ↗', say: 'Learning by building one with AI', tight: 'Learning by building one' },
  { slug: 'pixel-and-prop', from: 'Design glossary', brief: 'Glossary', go: 'Read', say: 'The words for what feels off' },
  { slug: 'sap-fieldglass', from: 'Enterprise SaaS', brief: 'Enterprise', go: 'Read', say: 'Vendor management workflows', tight: 'Vendor management' },
];

/** How many are on the left page. The cover's lining is that page, so it has them too. */
export const ON_THE_LEFT = WORKS.filter((w) => w.large).length;
