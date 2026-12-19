import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import ClothBoard from './ClothBoard';
import Credits from './Credits';
import RevealOnScroll from './RevealOnScroll';
import StringRule from '../shared/StringRule';
import SpringRule from '../shared/SpringRule';
import { useRunningHead } from '../../interactions/useRunningHead';
import { useInView } from '../../interactions/useInView';
import { usePlateLanding } from '../../interactions/usePlateLanding';
import { plateCarry } from '../../interactions/plateCarry';
import type { CaseHeader, Chapter, Glance } from '../../data/notebookCase';
import s from './NotebookCase.module.css';

/**
 * The notebook case-study layout's shared pieces (Control Hub Workflows,
 * Control Hub AI Assistant, Ebb, SAP Fieldglass). Styles: NotebookCase.module.css, which also
 * holds the grid (.row, with .a and .b, the left and right pages, and .f, the
 * whole spread) and the type scale the pages compose with. References and
 * moves:
 * 00-brief/references/agentic-case-study-v4/README.md.
 */

export interface RunningHeadProps {
  /** The project's slug: from the top of the page, “← Works” carries its opening board home. */
  slug: string;
  backTo: string;
  /** Module-level constant: the observer restarts if this changes identity. */
  chapterIds: readonly string[];
  chapters: readonly Chapter[];
  /** What the head says above the first chapter. */
  title: string;
  ofTotal: string;
}

/** The homepage's top bar, kept as the reader scrolls; its centre names the chapter. */
export function RunningHead({ slug, backTo, chapterIds, chapters, title, ofTotal }: RunningHeadProps) {
  const active = useRunningHead(chapterIds);
  const current = chapters.find((c) => c.id === active) ?? null;
  const navigate = useNavigate();
  // While the opening board is still on screen, it is carried back to its
  // thumbnail on the works page (PlateCarry). Further down, the link is a link.
  const back = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const page = e.currentTarget.closest('article');
    if (plateCarry.carrying) { e.preventDefault(); return; }
    const under = e.currentTarget.closest('[data-running-head]')?.getBoundingClientRect().bottom ?? 0;
    if (!page || !plateCarry.canBring(slug, page, under)) return;
    e.preventDefault();
    void plateCarry.bring(slug, page).then(() => navigate(backTo));
  };
  return (
    <div className={s.head} data-running-head>
      <div className={s.headRow}>
        <Link to={backTo} className={s.back} onClick={back}>
          <span aria-hidden="true">←</span> Works
        </Link>
        <p className={s.headChapter} aria-hidden="true">
          <span key={current?.id ?? 'opener'} className={s.headSwap}>
            {current ? `${current.n} · ${current.word}` : title}
          </span>
        </p>
        <p className={s.headRight}>Field notebook · {ofTotal}</p>
      </div>
    </div>
  );
}

export interface CaseOpenerProps {
  /** The project's slug: a plate carried from the works page lands on this opener's board. */
  slug: string;
  header: CaseHeader;
  glance: readonly Glance[];
}

/**
 * The title set like the homepage's name, the facts as one mono line, the
 * opening board, three short answers. Reached from the works page, the board
 * is that page's plate, carried here (usePlateLanding), and the type inks in
 * around it.
 */
export function CaseOpener({ slug, header, glance }: CaseOpenerProps) {
  const landing = usePlateLanding(slug);
  return (
    <header className={s.opener} data-arriving={landing.arriving || undefined}>
      <div className={s.titleBlock}>
        <h1 className={s.title}>
          {header.title.roman && (
            <>
              <span className={s.titleRoman}>{header.title.roman}</span>{' '}
            </>
          )}
          <span className={s.titleItalic}>{header.title.italic}</span>
        </h1>
        <p className={s.subtitle}>{header.subtitle}</p>
      </div>

      <dl className={s.facts}>
        {header.facts.map((f) => (
          <div key={f.label} className={s.fact}>
            <dt>{f.label}</dt>
            <dd>
              {f.href ? (
                <a href={f.href} className={s.factLink} target="_blank" rel="noreferrer">
                  {f.value} <span aria-hidden="true">↗</span>
                </a>
              ) : (
                f.value
              )}
            </dd>
          </div>
        ))}
      </dl>

      <ClothBoard board={header.hero} eager className={s.hero} landing={landing} />

      <dl className={`${s.row} ${s.glance}`}>
        {glance.map((g) => (
          <div key={g.label} className={s.glanceItem}>
            <dt>{g.label}</dt>
            <dd>{g.text}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

/**
 * A chapter opens like the works page's Contents: numeral, one italic word, a
 * full ink rule (a string: it draws in and rings), one claim. The claim takes
 * the left page and `children` the right (the chapter's opening text, or its
 * contents).
 */
export function ChapterMark({ chapter, total, children }: { chapter: Chapter; total: number; children?: ReactNode }) {
  return (
    <>
      <div className={`${s.row} ${s.mark}`}>
        <p className={s.markN} aria-hidden="true">
          {chapter.n}
          <span className={s.markOf}> / {String(total).padStart(2, '0')}</span>
        </p>
        <h2 id={`${chapter.id}-word`} className={s.markWord}>
          {chapter.word}
        </h2>
        {/* the chapter's rule is a string, as the homepage's rules are */}
        <StringRule />
      </div>
      {chapter.claim && (
        <div className={`${s.row} ${s.opening}`}>
          <p className={s.claim}>{chapter.claim}</p>
          {children && <div className={s.b}>{children}</div>}
        </div>
      )}
    </>
  );
}

/* ---- The pieces a chapter is set with -------------------------------- */

export interface PairProps {
  /** A mono label over the title: which prototype, which decision. */
  kicker?: string;
  title: string;
  /** Gives the title an id, for the section's aria-labelledby. */
  titleId?: string;
  /** The right page: the reading text, and any note under it. Left out, the title stands alone. */
  children?: ReactNode;
  /** Makes the pair a place a link can go to. */
  id?: string;
  className?: string;
}

/** A title on the left page, its text on the right, first lines on one baseline. */
export function Pair({ kicker, title, titleId, children, id, className }: PairProps) {
  return (
    <div id={id} className={`${s.row} ${s.pair} ${className ?? ''}`}>
      {kicker && <p className={s.kicker}>{kicker}</p>}
      <h3 id={titleId} className={s.pairTitle}>
        {title}
      </h3>
      {children && <div className={s.b}>{children}</div>}
    </div>
  );
}

export interface StepStripProps {
  steps: readonly { word: string; text: string }[];
  /** Names the list for screen readers. */
  label: string;
  /** A mono numeral over each word. Off where the words are numbers themselves (1.0, 2.0, 3.0). */
  numbered?: boolean;
}

/**
 * A sequence set as a sequence: one ruled column per step (four across, or
 * three), a numeral, one word, one sentence. The steps arrive in their
 * order, once, when the strip comes on screen: each rule draws from the
 * left, then its step inks in.
 */
export function StepStrip({ steps, label, numbered = true }: StepStripProps) {
  const [ref, inView] = useInView<HTMLOListElement>({ threshold: 0.35 });
  return (
    <ol
      ref={ref}
      className={`${s.row} ${s.strip} ${steps.length === 3 ? s.stripThirds : ''}`}
      aria-label={label}
      data-in={inView || undefined}
    >
      {steps.map((step, i) => (
        <li key={step.word} className={s.stripItem} style={{ '--i': i } as CSSProperties}>
          {numbered && (
            <span className={s.stripN} aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
          )}
          <h3 className={s.stripWord}>{step.word}</h3>
          <p className={s.stripText}>{step.text}</p>
        </li>
      ))}
    </ol>
  );
}

/** A finding: what was said on the left page under a full rule, what it changed on the right. */
export function Finding({ label, phrase, children }: { label: string; phrase: string; children: ReactNode }) {
  return (
    <RevealOnScroll as="figure" variant="ink" className={`${s.row} ${s.finding}`}>
      <figcaption className={s.kicker}>{label}</figcaption>
      <blockquote className={s.findingPhrase}>
        <p>&ldquo;{phrase}&rdquo;</p>
      </blockquote>
      <div className={s.b}>{children}</div>
    </RevealOnScroll>
  );
}

/** A ledger entry under a paragraph: its label, then one or two lines (a trade-off, a scope). */
export function Entry({ label, text }: { label: string; text: string }) {
  return (
    <aside className={s.entry} aria-label={label}>
      <p className={s.label}>{label}</p>
      <p className={s.entryText}>{text}</p>
    </aside>
  );
}

/** The page's one line at poster scale, with its source (left out where the text under it names it). Children are the line itself. */
export function PosterLine({ children, from }: { children: ReactNode; from?: string }) {
  return (
    <RevealOnScroll as="figure" variant="ink" className={s.poster}>
      <blockquote className={s.posterPhrase}>
        <p>{children}</p>
      </blockquote>
      {from && <figcaption className={s.posterFrom}>{from}</figcaption>}
    </RevealOnScroll>
  );
}

export interface CaseEndProps {
  credits: { design: string; partners: readonly string[] };
  next: { slug: string; title: string; caption: string; number: string } | null;
  ofTotal: string;
}

/** The cover's line as the closing rule, credits, the next project as a works-page row, and the colophon. */
export function CaseEnd({ credits, next, ofTotal }: CaseEndProps) {
  return (
    <footer className={s.end}>
      {/* the cover's line closes the case study: a spring, then the rule */}
      <SpringRule />
      <div className={`${s.row} ${s.credits}`}>
        <p className={`${s.a} ${s.label}`}>Credits</p>
        <div className={s.b}>
          <Credits design={credits.design} partners={credits.partners} />
        </div>
      </div>

      {next && (
        <Link to={`/works/${next.slug}`} className={`${s.row} ${s.next}`}>
          <span className={`${s.f} ${s.label}`}>Next</span>
          <span className={`${s.f} ${s.nextRow}`}>
            <span className={s.tocN}>{next.number}</span>
            <span className={s.nextTitle}>{next.title}</span>
            <span className={s.nextArrow} aria-hidden="true">→</span>
            <span className={s.tocLine}>{next.caption}</span>
          </span>
        </Link>
      )}

      <p className={s.colophon}>
        Field notebook · {ofTotal} <span aria-hidden="true">·</span> Typeset in Fraunces, Geist &amp; JetBrains Mono
      </p>
    </footer>
  );
}
