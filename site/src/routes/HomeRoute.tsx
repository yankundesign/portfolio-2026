import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import Notebook from '../components/notebook/Notebook';
import NotebookWorks from '../components/notebook/NotebookWorks';
import WorksList from '../components/notebook/WorksList';
import MobileContents from '../components/notebook/MobileContents';
import { Cards } from '../components/playground/PlaygroundCards';
import CompanyMark, { type CompanyMarkProps } from '../components/shared/CompanyMark';
import Grain from '../components/shared/Grain';
import { contact } from '../data/cv';
import { projects, type Project } from '../data/projects';
import { useNotebook, type NotebookState } from '../interactions/useNotebook';
import { useMonographPointer } from '../interactions/useMonographPointer';
import { useRoleGlitch } from '../interactions/useRoleGlitch';
import { useTrailingPeek } from '../interactions/useTrailingPeek';
import { useInputModality } from '../interactions/useInputModality';
import { useMediaQuery } from '../interactions/useMediaQuery';
import { useReducedMotion } from '../interactions/useReducedMotion';
import { plateCarry } from '../interactions/plateCarry';
import { playgroundWindow, type PlaygroundBase, type PlaygroundState } from '../interactions/playgroundWindow';
import { usePlaygroundHand } from '../interactions/usePlaygroundHand';
import styles from './HomeRoute.module.css';

const NARROW = '(max-width: 900px)';

/** The faces the intro waits for. `document.fonts.ready` can resolve before the
 * font stylesheet has even been read, so the intro asks for the faces. */
const FACES = ['340 32px Fraunces', 'italic 340 32px Fraunces', '350 15px Geist', "400 14px 'Geist Mono'"];
const loadFaces = () => Promise.all(FACES.map((f) => document.fonts.load(f)));

/** The line under the name: two titles that take turns, and where. */
const TITLES = ['Product designer', 'Design engineer'];
const WHERE = 'in the Bay Area';

/** Where else to find Yankun, in the order they are said. */
const ELSEWHERE = [
  { name: 'X', href: contact.x },
  { name: 'GitHub', href: contact.github },
  { name: 'LinkedIn', href: contact.linkedin },
  { name: 'Rednote', href: contact.rednote },
];

/** A company in running text: the space before it, then its mark and its name as one thing. */
function Company({ mark, children }: { mark: CompanyMarkProps['company']; children: string }) {
  return (
    <>
      <span className={styles.apart}> </span>
      <span className={styles.company}><CompanyMark company={mark} />{children}</span>
    </>
  );
}

/**
 * Who this is, in three short paragraphs: now, before, and where else (asked
 * for by Yankun, 2026-12-28, after raphaelsalaja.com). The facts are the CV's
 * (data/cv.ts). The two companies carry their marks. Only the last paragraph has
 * links: the work is in the notebook.
 */
function Bio() {
  return (
    <div className={styles.bio}>
      <p>
        I currently work at<Company mark="webex">Cisco Webex</Company>, designing the AI assistant in Control Hub and
        the workflows it runs.
      </p>
      <p>Before Webex, I spent four years at<Company mark="sap">SAP</Company>.</p>
      <p>
        You can find me on{' '}
        {ELSEWHERE.map(({ name, href }, i) => (
          <Fragment key={name}>
            {i > 0 && (i === ELSEWHERE.length - 1 ? ' and ' : ', ')}
            <a href={href} target="_blank" rel="me noopener">{name}</a>
          </Fragment>
        ))}
        .
      </p>
    </div>
  );
}

/** The name, one span per letter so each can carry its own weight (MonographPointer). */
function Letters({ text }: { text: string }) {
  return <>{[...text].map((c, i) => <span key={i} data-letter>{c}</span>)}</>;
}

/**
 * What Yankun does, and where. The title changes in a tear (RoleGlitch), whose
 * parts lie over it. A screen reader gets both titles in one sentence. `on`:
 * the homepage is the page.
 */
function Role({ on, calm }: { on: boolean; calm: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useRoleGlitch(ref, TITLES, on, calm);
  return (
    <p ref={ref} className={styles.role}>
      <span className={styles.said}>{TITLES.join(' and ')} {WHERE}</span>
      <span className={styles.seen} data-role-line aria-hidden="true">
        <span className={styles.title}>
          <span data-role-word>{TITLES[0]}</span>
          <span className={styles.torn} data-role-torn hidden>
            <span className={styles.ghost} data-role-ghost />
            {[0, 1, 2].map((i) => <span key={i} data-role-band />)}
            <span className={styles.bar} data-role-bar />
          </span>
        </span>{' '}{WHERE}
      </span>
    </p>
  );
}

/** An index label, one span per letter so each can carry its own weight (MonographIndex). */
function Glyphs({ text }: { text: string }) {
  return (
    <span className={styles.lblCell}>
      <span className={styles.lbl}>
        {[...text].map((c, i) => <span key={i} data-glyph>{c}</span>)}
      </span>
    </span>
  );
}

/** The index's rules as strings: five lines, and the ink of the four under the rows. */
const ROWS = 4;

export interface HomeRouteProps {
  /**
   * The playground lies over this page, opened from it (see App): the URL is
   * /playground, and this is the page underneath, as it was. It is inert until
   * the playground has gone.
   */
  covered?: PlaygroundBase;
}

/**
 * HomeRoute — the homepage (01 · Monograph) and the works page, as one place.
 *
 * "/" is a column of words and the Field Notebook, a pair in the middle of the
 * page: the name, what Yankun does, a short introduction and the index, from the
 * notebook's top edge to its bottom edge. "/works" is the same notebook, open:
 * six covers, printed on its two pages. The URL is the source of truth; the notebook animates between
 * the two, so links, the back button and direct visits to /works all work. Returning from a case
 * study lands on the open spread without replaying the opening.
 *
 * Narrow screens keep the homepage composition (stacked) and show the works
 * page as a single column instead of a 3D spread.
 *
 * The playground opens from here twice: from the index's fourth line, whose
 * cards are dealt under it, and from the works page's sixth cover. On a
 * pointer's screen it opens over this page, which stays as it was underneath.
 */
export default function HomeRoute({ covered }: HomeRouteProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const narrow = useMediaQuery(NARROW);
  const modality = useInputModality();
  const wantOpen = (covered ?? location.pathname) === '/works';

  const rootRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLButtonElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const lampRef = useRef<HTMLDivElement>(null);
  const openLabelRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef<HTMLDivElement>(null);
  const playRowRef = useRef<HTMLLIElement>(null);
  const playLinkRef = useRef<HTMLAnchorElement>(null);
  const handRef = useRef<HTMLAnchorElement>(null);
  const firstSync = useRef(true);

  // The intro: 'wait' (fonts loading, everything hidden) → 'run' (the notebook is
  // set down, then the words come in) → 'done'. A visit that starts on
  // the open book, and reduced motion, skip it.
  const [intro, setIntro] = useState<'wait' | 'run' | 'done'>(() => (wantOpen || reducedMotion || covered ? 'done' : 'wait'));
  const playIntro = useRef(intro === 'wait');

  // A visit that starts on the open book (a direct link, or back from a case
  // study) starts with the page already stepped aside. Starting 'closed' showed
  // the name and the index for a moment and slid them away again.
  const [bookState, setBookState] = useState<NotebookState>(
    () => (wantOpen && !window.matchMedia(NARROW).matches ? 'open' : 'closed'),
  );
  // The works page's covers are printed on the pages, so they have to be there
  // when the book opens: they load once the homepage has come in and is idle,
  // or as soon as the notebook is pointed at. Never before, and not on a phone,
  // which has no spread.
  const [printed, setPrinted] = useState(wantOpen);
  if (wantOpen && !printed) setPrinted(true);
  const print = useCallback(() => setPrinted(true), []);
  useEffect(() => {
    if (printed || narrow || intro !== 'done') return;
    let idle = 0;
    const id = window.setTimeout(() => {
      if ('requestIdleCallback' in window) idle = window.requestIdleCallback(print, { timeout: 2000 });
      else print();
    }, 1000);
    return () => { window.clearTimeout(id); if (idle) window.cancelIdleCallback(idle); };
  }, [printed, narrow, intro, print]);
  // The work pointed at. One value for the page and for the lining's print of
  // it, so a cover that has moved is still where it was when the book closes.
  const [at, setAt] = useState<string | null>(null);
  if (at && (bookState !== 'open' || covered)) setAt(null);
  const engine = useNotebook({ slotRef, reducedMotion, onStateChange: setBookState });
  const { peekRef, show: showPeek, hide: hidePeek } = useTrailingPeek(reducedMotion);
  const pointer = useMonographPointer({
    engine, slotRef, nameRef, lampRef, openLabelRef, indexRef,
    active: bookState === 'closed' && !narrow && !covered,
    reducedMotion,
  });
  usePlaygroundHand({
    hostRef: handRef, rowRef: playRowRef, linkRef: playLinkRef, bookRef: slotRef,
    active: bookState === 'closed' && !narrow,
  });

  // The URL decides; the book follows. Re-runs when an animation settles, so
  // a back/forward press mid-animation is honoured once the book is still.
  // Before the paint, so a visit to /works never shows a book with no size.
  useLayoutEffect(() => {
    if (narrow) return;
    const state = engine.getState();
    if (wantOpen && state === 'closed') {
      if (firstSync.current) engine.showOpen();
      else void engine.open();
    } else if (!wantOpen && state === 'open') {
      void engine.close();
    }
    firstSync.current = false;
  }, [engine, wantOpen, bookState, narrow]);

  // On narrow screens the homepage scrolls; the book layer is fixed, so it
  // re-measures its slot as the page moves.
  useEffect(() => {
    const root = rootRef.current;
    if (!narrow || !root) return;
    const onScroll = () => engine.remeasure();
    root.addEventListener('scroll', onScroll, { passive: true });
    return () => root.removeEventListener('scroll', onScroll);
  }, [engine, narrow]);

  // The intro, timed from when the faces are in:
  //   120 ms  the notebook comes down, opaque within ~40 ms, and settles
  //   550 ms  the words
  //   1500 ms the name starts answering the cursor, and the titles take turns
  useEffect(() => {
    let cancelled = false;
    if (!playIntro.current) {
      pointer.land();
      void loadFaces().then(() => { if (!cancelled) pointer.ready(); }, () => undefined);
      return () => { cancelled = true; };
    }
    const timers: number[] = [];
    const wait = (ms: number) => new Promise<void>((r) => { timers.push(window.setTimeout(r, ms)); });
    void (async () => {
      await Promise.race([loadFaces().catch(() => undefined), wait(2500)]);
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      if (cancelled) return;
      setIntro('run');
      pointer.ready();
      // the book is set down as it appears: a little lifted, no contact shadow yet
      timers.push(window.setTimeout(() => engine.settleFrom({ lift: 0.05, shadow: 0.12 }), 120));
      timers.push(window.setTimeout(() => { setIntro('done'); pointer.land(); }, 1500));
    })();
    return () => { cancelled = true; timers.forEach((t) => window.clearTimeout(t)); };
  }, [engine, pointer]);

  // Opened from the keyboard, the book gives the focus back when it closes. A
  // pointer's reader gets nothing highlighted.
  const openedFrom = useRef<HTMLElement | null>(null);
  const openWorks = useCallback((e: MouseEvent<HTMLElement>) => {
    openedFrom.current = modality === 'keyboard' ? e.currentTarget : null;
    navigate('/works', { state: { fromHome: true } });
  }, [navigate, modality]);

  const closeWorks = useCallback(() => {
    const fromHome = (location.state as { fromHome?: boolean } | null)?.fromHome;
    if (fromHome) navigate(-1);
    else navigate('/');
  }, [location.state, navigate]);

  // Opening a case study from the spread: where its opener has a board, the
  // cover is picked up and carried there (PlateCarry). The notebook lets go of
  // it and fades, then the page changes under it.
  const [leaving, setLeaving] = useState(false);
  // Coming back with a case study's opening board in the air: the notebook fades in under it.
  const [returning] = useState(() => plateCarry.returning !== null);
  // The playground, from the index's fourth line or the works page's sixth
  // cover. On a pointer's screen it opens over this page, out of what was
  // clicked (PlaygroundWindow); on a phone, and with motion reduced, the page
  // simply changes.
  const openPlayground = useCallback((from: PlaygroundBase) => {
    const state: PlaygroundState = { from };
    if (!narrow && !reducedMotion) {
      playgroundWindow.open(modality === 'keyboard');
      state.over = playgroundWindow.session;
    }
    navigate('/playground', { state });
  }, [navigate, narrow, reducedMotion, modality]);
  const playFromHome = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    openPlayground('/');
  };
  // The playground has gone: whatever it closed back to takes the focus.
  useEffect(() => { if (!covered) playgroundWindow.uncovered(); }, [covered]);

  const openProject = useCallback((project: Project, cover: HTMLElement | null) => {
    if (plateCarry.carrying) return;
    if (project.path === '/playground') { openPlayground('/works'); return; }
    const go = () => navigate(`/works/${project.slug}`, { state: { fromCanvas: '/works' } });
    if (!cover || narrow || reducedMotion || !plateCarry.lands(project.slug)) { go(); return; }
    void plateCarry.take(project.slug, cover, () => setLeaving(true)).then(go);
  }, [navigate, narrow, reducedMotion, openPlayground]);

  useEffect(() => {
    if (!wantOpen || covered) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !plateCarry.carrying) closeWorks(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wantOpen, covered, closeWorks]);

  const homeHidden = narrow ? wantOpen : bookState !== 'closed';
  useEffect(() => {
    if (homeHidden) return;
    openedFrom.current?.focus({ preventScroll: true });
    openedFrom.current = null;
  }, [homeHidden]);

  return (
    <div
      ref={rootRef}
      className={styles.home}
      data-book={narrow ? (wantOpen ? 'open' : 'closed') : bookState}
      data-start={wantOpen ? 'open' : 'closed'}
      data-intro={intro}
      data-leaving={leaving || undefined}
      data-returning={returning || undefined}
      inert={covered !== undefined}
    >
      <div ref={lampRef} className={styles.lamp} aria-hidden="true" />

      <main className={styles.frame} inert={homeHidden}>
        <div className={styles.column}>
          <div className={styles.who}>
            <h1 ref={nameRef} className={styles.name} aria-label="Yankun Wang">
              <span aria-hidden="true"><Letters text="Yankun" /> <em><Letters text="Wang" /></em></span>
            </h1>
            <Role on={intro === 'done' && !homeHidden && !covered} calm={reducedMotion} />
          </div>

          <Bio />

          <button
            ref={slotRef}
            type="button"
            className={styles.slot}
            onClick={openWorks}
            onPointerEnter={print}
            aria-label="Open the notebook: selected work"
            aria-expanded={wantOpen}
          />

          {/* The index: its rules are strings, its labels swell under the cursor (MonographIndex). */}
          <div ref={indexRef} className={styles.index}>
            <ul aria-label="Pages">
              <li data-index-row data-opens-book>
                <button type="button" onClick={openWorks} onPointerEnter={print} onFocus={print}>
                  <Glyphs text="Works" />
                  <span className={styles.arrow}><span className={styles.go}>→</span></span>
                </button>
              </li>
              <li data-index-row>
                <a href="/Yankun-Wang-CV-2026.pdf" target="_blank" rel="noopener">
                  <Glyphs text="Résumé" />
                  <span className={styles.arrow}>PDF <span className={styles.go} data-dir="ne">↗</span></span>
                </a>
              </li>
              <li data-index-row>
                <Link to="/about" onPointerEnter={showPeek} onPointerLeave={hidePeek} onClick={hidePeek}>
                  <Glyphs text="About" />
                  <span className={styles.arrow}><span className={styles.go}>→</span></span>
                </Link>
              </li>
              {/* Playground's arrow points down, at where its cards land. A phone deals no cards. */}
              <li ref={playRowRef} data-index-row>
                <a ref={playLinkRef} href="/playground" onClick={playFromHome}>
                  <Glyphs text="Playground" />
                  <span className={styles.arrow}><span className={styles.go} data-dir={narrow ? undefined : 's'}>{narrow ? '→' : '↓'}</span></span>
                </a>
              </li>
            </ul>
            {/* The hand: the playground's six cards, dealt from under the notebook when the row is pointed at (HomeHand). */}
            <a ref={handRef} className={styles.hand} href="/playground" tabIndex={-1} aria-hidden="true" onClick={playFromHome}>
              <Cards />
            </a>
            <svg className={styles.strings} aria-hidden="true" data-strings>
              {Array.from({ length: ROWS + 1 }, (_, j) => <path key={`line-${j}`} data-line={j} />)}
              {Array.from({ length: ROWS }, (_, i) => <path key={`ink-${i}`} className={styles.ink} data-ink={i} pathLength={1} />)}
            </svg>
          </div>
        </div>
      </main>

      <div className={styles.bookFade}>
        <Notebook
          engine={engine}
          state={bookState}
          onClose={closeWorks}
          keyboardOpen={modality === 'keyboard'}
          lining={printed && !narrow && <WorksList projects={projects} at={at} left />}
        >
          {printed && !narrow && <NotebookWorks projects={projects} at={at} onPoint={setAt} onOpen={openProject} />}
        </Notebook>
      </div>

      {narrow && wantOpen && (
        <MobileContents projects={projects} onOpenProject={openProject} onClose={closeWorks} />
      )}

      {/* Over the closed notebook, this label is the cursor. */}
      <div ref={openLabelRef} className={styles.openLabel} aria-hidden="true"><span>Open →</span></div>

      <div ref={peekRef} className={styles.peek} aria-hidden="true">
        <img src="/images/about/me.webp" alt="" />
        <span>Yankun, 2026</span>
      </div>

      <Grain />
    </div>
  );
}
