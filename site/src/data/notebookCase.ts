/**
 * Types shared by the notebook case-study layout (NotebookCase.tsx,
 * ClothBoard.tsx): Control Hub Workflows, the Control Hub AI Assistant, Ebb,
 * Pixel & Prop and SAP Fieldglass.
 */

/** One screen tipped onto a board. Sizes are the capture's own pixels. */
export interface BoardScreen {
  kind: 'image' | 'video';
  /** Image file, or the video's mp4. */
  src: string;
  /** Video only: the still shown before it plays. */
  poster?: string;
  size: readonly [number, number];
  alt: string;
  /** Boards with two or more screens: a stamp above each, saying which is which. */
  label?: string;
  /** Boards with two or more screens: this screen's share of the row. */
  weight?: number;
  /** An option weighed and dropped: a dashed edge instead of a solid one. */
  dropped?: boolean;
  /** Transparent artwork (cards with no background): no backing, no lift. */
  cutout?: boolean;
  /**
   * A phone's own display, recorded with square corners (Ebb): it gets the
   * display's corner, and its row is held to the window's height at a phone's
   * width, not a desktop screen's.
   */
  phone?: boolean;
  /**
   * The capture's pixel density (2 for the Workflows spec exports): on the
   * page the screen stops at its own size, size ÷ density. Enlarged, it still
   * goes to its pixels.
   */
  density?: number;
  /**
   * A paper tag over the screen, for what the reader must not miss about the
   * picture ("Early concept · not the final design").
   */
  flag?: string;
  /**
   * Numbered marks in the board's margin, each level with what it names: `y`
   * is its height on the screen, in percent. A legend under the board says
   * what each one is (Legend).
   */
  pins?: readonly { y: number; side?: 'right' }[];
}

/**
 * The ground a case study's screens sit on. One per case study, set where the
 * page wraps itself in ScreenInspector.
 * 'haze': ink's own hue lifted toward the lamp, with rings and film grain
 * (Control Hub Workflows).
 * 'vellum': ink mixed into paper at 15%, for dark and light screens alike (CHAI).
 * 'wash': Ebb's own watercolour, the field its slides are composed on (Ebb's
 * recordings).
 * 'cloth': the cover's navy cloth, the first ground; no page uses it now.
 */
export type BoardGround = 'cloth' | 'haze' | 'vellum' | 'wash';

/** What a board is made of: the case study's ground, or one of the two exceptions. */
export type BoardTone = BoardGround | 'paper' | 'bare';

export interface Board {
  /**
   * The board's side margins, in percent of its width, where a narrow screen
   * wants more of the ground beside it than the ground's own margin (6).
   */
  side?: number;
  /**
   * The share of the board's height its screens take (0.6), where a tall
   * screen on a wide board wants more of the ground around it. The board
   * keeps the height it would have had.
   */
  fit?: number;
  /**
   * The artwork's own background colour, where it has one: the board takes
   * it, so the artwork and the board are one sheet and not a card on a card.
   */
  fill?: string;
  /** The gap between two screens, as a share of the row (0.045 unless given): wider where marks sit between them. */
  gap?: number;
  screens: readonly BoardScreen[];
  /** Under the board, on paper. Left out where the title over the board already says what it is. */
  caption?: string;
  /**
   * Unset (most boards): the case study's ground.
   * 'paper': the notebook's page, for light artwork with dark labels and no
   * background of its own (the widget sheet): on a dark ground those labels vanish.
   * 'bare': no board at all, for a composed slide that already has its own
   * mat (Smart Search, 1.0 → 2.0): a board around it is a second frame.
   */
  tone?: BoardTone;
  /** Four sheets of one shape (Pixel & Prop): two by two on a phone, not one under the other. */
  pairs?: boolean;
  /**
   * A whole page, read by scrolling (the Fieldglass homepages): the screen
   * takes the board's width, and the window's height no longer holds it back.
   */
  tall?: boolean;
}

export interface Chapter {
  id: string;
  n: string;
  word: string;
  claim?: string;
}

/** A fact in the opener's strip: a mono label over a value. */
export interface Fact {
  label: string;
  value: string;
  /** The fact is a way out of the page (Ebb, on the App Store): the value is a link. */
  href?: string;
}

/** One of the three short answers under the opening board. */
export interface Glance {
  label: string;
  text: string;
}

/**
 * The opener: the title set roman over italic, the facts, the board,
 * the glance. A one-word title (Ebb) is the italic line alone: `roman` is ''.
 */
export interface CaseHeader {
  title: { roman: string; italic: string };
  subtitle: string;
  facts: readonly Fact[];
  hero: Board;
}

/**
 * Where a case study sits in the notebook: its number of the total
 * ("02 / 06"), and the project after it. Derived from the works page's
 * contents, so reordering projects.ts renumbers every case study.
 */
export function casePosition(slug: string, contents: readonly { slug: string; title: string; caption: string }[]) {
  const here = contents.findIndex((p) => p.slug === slug);
  const pad = (n: number) => String(n).padStart(2, '0');
  const next = contents[here + 1];
  return {
    number: pad(here + 1),
    ofTotal: `${pad(here + 1)} / ${pad(contents.length)}`,
    next: next ? { slug: next.slug, title: next.title, caption: next.caption, number: pad(here + 2) } : null,
  };
}
