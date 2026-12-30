import nb from './NotebookCase.module.css'
import fig from './CaseFigures.module.css'
import seq from './SequenceBoard.module.css'
import board from './ClothBoard.module.css'
import credits from './Credits.module.css'
import road from './RoadmapDrawing.module.css'
import px from './PixelAndPropFigures.module.css'

/**
 * Every kind of text in the notebook case studies, for the type panel
 * (?tune=type). A role is one voice on the page: everything it names is set
 * the same way today, so one set of controls moves all of it.
 *
 * Selectors are built from the CSS Modules' own class maps. A class that is
 * renamed or removed drops out of `sel` here; it never matches something else.
 */

export type RoleGroup = 'Large' | 'Lines' | 'Small words' | 'Reading' | 'Labels'

export interface TypeRole {
  id: string
  name: string
  group: RoleGroup
  /** Everything set in this voice. The first match on a page is measured. */
  sel: string
  /** Set in this voice too, but with a leading of its own. */
  selOwnLeading?: string
  /** The far end of the size slider, px. */
  maxSize: number
  /** Sized by the window (vw), so an edit keeps scaling with it. */
  fluid?: boolean
  /** Roman and italic both, on purpose (the page title). No style control. */
  twoVoices?: boolean
  /** Its line length is --measure-reading, and can be set. */
  measured?: boolean
}

/** `.a, .b dt`: class names (or a class and what is inside it) as one selector. */
const list = (...parts: Array<string | [string, string]>): string =>
  parts
    .filter((p) => (Array.isArray(p) ? p[0] : p))
    .map((p) => (Array.isArray(p) ? `.${p[0]} ${p[1]}` : `.${p}`))
    .join(', ')

export const TYPE_ROLES: TypeRole[] = [
  { id: 'title', name: 'Page title', group: 'Large', sel: list(nb.title), maxSize: 240, fluid: true, twoVoices: true },
  { id: 'subtitle', name: 'Subtitle', group: 'Large', sel: list(nb.subtitle), maxSize: 64 },
  { id: 'chapter', name: 'Chapter word', group: 'Large', sel: list(nb.markWord), maxSize: 120, fluid: true },
  { id: 'poster', name: 'Poster line', group: 'Large', sel: list([nb.posterPhrase, 'p']), maxSize: 240, fluid: true },
  { id: 'figure', name: 'Big number', group: 'Large', sel: list([nb.figure, 'dt']), maxSize: 160, fluid: true },
  { id: 'next', name: 'Next project', group: 'Large', sel: list(nb.nextTitle), maxSize: 120, fluid: true },

  { id: 'claim', name: 'Claim', group: 'Lines', sel: list(nb.claim), maxSize: 64 },
  { id: 'section', name: 'Section title', group: 'Lines', sel: list(nb.pairTitle), maxSize: 64 },
  { id: 'quote', name: 'Quote', group: 'Lines', sel: list([nb.findingPhrase, 'p'], [nb.quote, 'p'], px.saidWords, px.says), maxSize: 64 },
  { id: 'result', name: 'Result', group: 'Lines', sel: list([fig.result, 'dt'], [nb.results, 'dd']), maxSize: 64 },
  { id: 'lesson', name: 'Lesson', group: 'Lines', sel: list(nb.lessonLine), maxSize: 64 },
  { id: 'stage', name: 'Stage title', group: 'Lines', sel: list(road.word, nb.stripWord), maxSize: 64 },

  { id: 'drawing', name: 'Drawing words', group: 'Small words', sel: list(fig.word, [fig.modelFlow, 'li']), maxSize: 40 },
  { id: 'step', name: 'Step names', group: 'Small words', sel: list(seq.word), maxSize: 40 },
  { id: 'code', name: 'Terms in code', group: 'Small words', sel: list(px.saidTerm), maxSize: 40 },
  { id: 'items', name: 'Stage items', group: 'Small words', sel: list(road.items), maxSize: 40 },

  {
    id: 'reading',
    name: 'Reading text',
    group: 'Reading',
    sel: list(nb.body, nb.lead, nb.entryText, nb.stripText, [nb.glanceItem, 'dd'], [fig.result, 'dd'], px.gets),
    selOwnLeading: list([fig.ledger, 'li']),
    maxSize: 32,
    measured: true,
  },
  { id: 'aside', name: 'Credits', group: 'Reading', sel: list(credits.dd, nb.tocLine), maxSize: 32 },

  {
    id: 'label',
    name: 'Labels',
    group: 'Labels',
    sel: list(
      nb.label, nb.kicker, nb.blockLabel, nb.markN, nb.posterFrom, nb.stripN, nb.inlineLink, nb.tocN, nb.colophon,
      [nb.glanceItem, 'dt'], fig.n, fig.modelName, fig.journeyEnds, [fig.result, 'dt small'], seq.n, credits.dt,
      road.nextNumber, board.toggle,
    ),
    maxSize: 24,
  },
  { id: 'caption', name: 'Captions', group: 'Labels', sel: list(board.caption, road.caption), maxSize: 24 },
  { id: 'facts', name: 'Facts line', group: 'Labels', sel: list(nb.facts), maxSize: 24 },
  { id: 'head', name: 'Running head', group: 'Labels', sel: list(nb.headRow), maxSize: 24 },
  { id: 'stamp', name: 'Board stamps', group: 'Labels', sel: list(board.stamp), maxSize: 24 },
]

export const CASE_STUDIES = [
  { slug: 'control-hub-agentic', name: 'Control Hub Workflows', short: 'Workflows' },
  { slug: 'chai', name: 'Control Hub AI Assistant', short: 'Assistant' },
  { slug: 'ebb', name: 'Ebb', short: 'Ebb' },
  { slug: 'pixel-and-prop', name: 'Pixel & Prop', short: 'Pixel & Prop' },
  { slug: 'sap-fieldglass', name: 'SAP Fieldglass', short: 'Fieldglass' },
] as const

export type CaseSlug = (typeof CASE_STUDIES)[number]['slug']
