import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import Notebook from '../components/notebook/Notebook';
import NotebookContents from '../components/notebook/NotebookContents';
import MobileContents from '../components/notebook/MobileContents';
import { Cards } from '../components/playground/PlaygroundCards';
import Grain from '../components/shared/Grain';
import { contents, projects, type Project } from '../data/projects';
import { useNotebook, type NotebookState } from '../interactions/useNotebook';
import { useMonographPointer } from '../interactions/useMonographPointer';
import { useTrailingPeek } from '../interactions/useTrailingPeek';
import { useInputModality } from '../interactions/useInputModality';
import { useMediaQuery } from '../interactions/useMediaQuery';
import { useReducedMotion } from '../interactions/useReducedMotion';
import { plateCarry, type PlateSource } from '../interactions/plateCarry';
import { playgroundWindow, type PlaygroundBase, type PlaygroundState } from '../interactions/playgroundWindow';
import { usePlaygroundHand } from '../interactions/usePlaygroundHand';
import styles from './HomeRoute.module.css';

const NARROW = '(max-width: 900px)';

/** The faces the intro waits for. `document.fonts.ready` can resolve before the
 * font stylesheet has even been read, so the intro asks for the faces. */
const FACES = ["300 100px Fraunces", "italic 300 100px Fraunces", "400 12px 'JetBrains Mono'"];

const SF_TIME = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/**
 * The one sentence the page says about the work: a conviction, not a bio
 * (chosen by Yankun, 2026-11-13). It speaks of the work, never of how hard a
 * product is. Two sentences, each on its own line.
 */
const POINT_OF_VIEW = ['A good tool goes quiet in the hand.', 'I work until the AI does too.'];

/** San Francisco time in the top bar, the colon breathing. */
function LocalTime() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);
  const parts = Object.fromEntries(SF_TIME.formatToParts(now).map((x) => [x.type, x.value]));
  return (
    <span className={styles.clock}>
      San Francisco · {parts.hour}<b>:</b>{parts.minute}
    </span>
  );
}

/** The name, one span per letter so each can carry its own weight. */
function Letters({ text, line }: { text: string; line: number }) {
  return (
    <>
      {[...text].map((c, i) => (
        <span key={i} className={styles.ch} data-letter style={{ ['--i' as string]: i, ['--line' as string]: line }}>
          {c}
        </span>
      ))}
    </>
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

/** The index's rules as strings: six lines, and the ink of the five under the rows. */
const ROWS = 5;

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
 * "/" shows the name at poster scale with the Field Notebook standing in front
 * of it. "/works" is the same notebook, open: the contents spread. The URL is
 * the source of truth; the notebook animates between the two, so links, the
 * back button and direct visits to /works all work. Returning from a case
 * study lands on the open spread without replaying the opening.
 *
 * Narrow screens keep the homepage composition (stacked) and show the works
 * page as a single column instead of a 3D spread.
 *
 * The playground opens from here twice: from the index's fifth line, whose
 * cards are dealt under it, and from the works page's sixth plate. On a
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
  const ruleRef = useRef<SVGSVGElement>(null);
  const openLabelRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef<HTMLDivElement>(null);
  const playRowRef = useRef<HTMLLIElement>(null);
  const playLinkRef = useRef<HTMLAnchorElement>(null);
  const handRef = useRef<HTMLAnchorElement>(null);
  const firstSync = useRef(true);

  // The intro: 'wait' (fonts loading, everything hidden) → 'run' (the rule draws,
  // the name rises, the notebook is set down) → 'done'. A visit that starts on
  // the open book, and reduced motion, skip it.
  const [intro, setIntro] = useState<'wait' | 'run' | 'done'>(() => (wantOpen || reducedMotion || covered ? 'done' : 'wait'));
  const playIntro = useRef(intro === 'wait');

  // A visit that starts on the open book (a direct link, or back from a case
  // study) starts with the page already stepped aside. Starting 'closed' showed
  // the name and the index for a moment and slid them away again.
  const [bookState, setBookState] = useState<NotebookState>(
    () => (wantOpen && !window.matchMedia(NARROW).matches ? 'open' : 'closed'),
  );
  // The raised plates' full-size PNGs load from the first time the book is
  // asked to open (they arrive while the cover swings), never on the homepage.
  const [platesWanted, setPlatesWanted] = useState(wantOpen);
  if (wantOpen && !platesWanted) setPlatesWanted(true);
  const engine = useNotebook({ slotRef, reducedMotion, onStateChange: setBookState });
  const { peekRef, show: showPeek, hide: hidePeek } = useTrailingPeek(reducedMotion);
  const pointer = useMonographPointer({
    engine, slotRef, nameRef, lampRef, ruleRef, openLabelRef, indexRef,
    active: bookState === 'closed' && !narrow && !covered,
    reducedMotion,
  });
  usePlaygroundHand({
    hostRef: handRef, rowRef: playRowRef, linkRef: playLinkRef, bookRef: slotRef,
    active: bookState === 'closed' && !narrow,
  });

  // The URL decides; the book follows. Re-runs when an animation settles, so
  // a back/forward press mid-animation is honoured once the book is still.
  useEffect(() => {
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
  //   0 ms    the rule under the top bar draws (700 ms)
  //   200 ms  the name rises, letter by letter
  //   520 ms  the notebook comes down, opaque within ~40 ms, and settles
  //   950 ms  the index and the aside
  //   1900 ms the name starts answering the cursor
  useEffect(() => {
    if (!playIntro.current) { pointer.land(); return; }
    let cancelled = false;
    const timers: number[] = [];
    const wait = (ms: number) => new Promise<void>((r) => { timers.push(window.setTimeout(r, ms)); });
    void (async () => {
      await Promise.race([Promise.all(FACES.map((f) => document.fonts.load(f))).catch(() => undefined), wait(2500)]);
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      if (cancelled) return;
      setIntro('run');
      pointer.drawRule(700);
      // the book is set down as it appears: a little lifted, no contact shadow yet
      timers.push(window.setTimeout(() => engine.settleFrom({ lift: 0.05, shadow: 0.12 }), 520));
      timers.push(window.setTimeout(() => { setIntro('done'); pointer.land(); }, 1900));
    })();
    return () => { cancelled = true; timers.forEach((t) => window.clearTimeout(t)); };
  }, [engine, pointer]);

  const openWorks = useCallback(() => {
    navigate('/works', { state: { fromHome: true } });
  }, [navigate]);

  const closeWorks = useCallback(() => {
    const fromHome = (location.state as { fromHome?: boolean } | null)?.fromHome;
    if (fromHome) navigate(-1);
    else navigate('/');
  }, [location.state, navigate]);

  // Opening a case study from the spread: where its opener has a board, the
  // plate is picked up and carried there (PlateCarry). The notebook lets go of
  // it and fades, then the page changes under the plate.
  const [leaving, setLeaving] = useState(false);
  // Coming back with a case study's opening board in the air: the notebook fades in under it.
  const [returning] = useState(() => plateCarry.returning !== null);
  // The playground, from the index's fifth line or the works page's sixth
  // plate. On a pointer's screen it opens over this page, out of what was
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

  const openProject = useCallback((project: Project, plate?: PlateSource) => {
    if (plateCarry.carrying) return;
    if (project.path === '/playground') { openPlayground('/works'); return; }
    const go = () => navigate(`/works/${project.slug}`, { state: { fromCanvas: '/works' } });
    if (!plate || narrow || reducedMotion || !plateCarry.lands(project.slug)) { go(); return; }
    void plateCarry.take(project.slug, plate, () => setLeaving(true)).then(go);
  }, [navigate, narrow, reducedMotion, openPlayground]);

  useEffect(() => {
    if (!wantOpen || covered) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !plateCarry.carrying) closeWorks(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wantOpen, covered, closeWorks]);

  const homeHidden = narrow ? wantOpen : bookState !== 'closed';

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
        <header className={styles.top}>
          <span className={styles.c1}>Yankun Wang</span>
          <span className={styles.c2}>Senior product designer</span>
          <span className={styles.c3}><LocalTime /></span>
        </header>
        {/* The top bar's hairline, drawn as a line that can ring (MonographPointer). */}
        <svg ref={ruleRef} className={styles.rule} aria-hidden="true"><path d="" /></svg>

        <h1 ref={nameRef} className={styles.name} aria-label="Yankun Wang">
          <span className={`${styles.line} ${styles.l1}`} aria-hidden="true"><Letters text="Yankun" line={0} /></span>
          <span className={`${styles.line} ${styles.l2}`} aria-hidden="true"><Letters text="Wang" line={1} /></span>
        </h1>

        {/* The cover already says what the object is, so this corner says what the work is. */}
        <p className={styles.aside}>
          {POINT_OF_VIEW.map((sentence) => <span key={sentence}>{sentence} </span>)}
        </p>

        <button
          ref={slotRef}
          type="button"
          className={styles.slot}
          onClick={openWorks}
          aria-label="Open the notebook: selected work"
          aria-expanded={wantOpen}
        />

        {/* The index: its rules are strings, its labels swell under the cursor (MonographIndex). */}
        <div ref={indexRef} className={styles.index}>
          <ul aria-label="Pages">
            <li data-index-row data-opens-book>
              <button type="button" onClick={openWorks}>
                <span className={styles.n}>01</span><Glyphs text="Works" />
                <span className={styles.arrow}><span className={styles.go}>→</span></span>
              </button>
            </li>
            <li data-index-row>
              <a href="/Yankun-Wang-CV-2026.pdf" target="_blank" rel="noopener">
                <span className={styles.n}>02</span><Glyphs text="Résumé" />
                <span className={styles.arrow}>PDF <span className={styles.go} data-dir="ne">↗</span></span>
              </a>
            </li>
            <li data-index-row>
              <Link to="/about" onPointerEnter={showPeek} onPointerLeave={hidePeek} onClick={hidePeek}>
                <span className={styles.n}>03</span><Glyphs text="About" />
                <span className={styles.arrow}><span className={styles.go}>→</span></span>
              </Link>
            </li>
            <li data-index-row>
              <a href="mailto:yankunux@gmail.com">
                <span className={styles.n}>04</span><Glyphs text="Email" />
                <span className={styles.arrow}><span className={styles.go} data-dir="ne">↗</span></span>
              </a>
            </li>
            {/* Playground's arrow points down, at where its cards land. */}
            <li ref={playRowRef} data-index-row>
              <a ref={playLinkRef} href="/playground" onClick={playFromHome}>
                <span className={styles.n}>05</span><Glyphs text="Playground" />
                <span className={styles.arrow}><span className={styles.go} data-dir="s">↓</span></span>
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
      </main>

      <div className={styles.bookFade}>
        <Notebook engine={engine} state={bookState} onClose={closeWorks} keyboardOpen={modality === 'keyboard'}>
          <NotebookContents projects={projects} contents={contents} onOpenProject={openProject} loadPlates={platesWanted} />
        </Notebook>
      </div>

      {narrow && wantOpen && (
        <MobileContents projects={projects} contents={contents} onOpenProject={openProject} onClose={closeWorks} />
      )}

      {/* Over the closed notebook, this label is the cursor. */}
      <div ref={openLabelRef} className={styles.openLabel} aria-hidden="true"><span>Open →</span></div>

      <div ref={peekRef} className={styles.peek} aria-hidden="true">
        <img src="/images/about/me.png" alt="" />
        <span>Yankun, 2026</span>
      </div>

      <Grain />
    </div>
  );
}
