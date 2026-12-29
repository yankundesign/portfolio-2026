import { createRef, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Notebook from '../../../site/src/components/notebook/Notebook';
import NotebookSketches from '../../../site/src/components/notebook/NotebookSketches';
import MobileContents from '../../../site/src/components/notebook/MobileContents';
import { Cards } from '../../../site/src/components/playground/PlaygroundCards';
import Grain from '../../../site/src/components/shared/Grain';
import { contact } from '../../../site/src/data/cv';
import { contents, projects, type Project } from '../../../site/src/data/projects';
import { useNotebook, type NotebookState } from '../../../site/src/interactions/useNotebook';
import { useMonographPointer } from './before/useMonographPointer';
import { useTrailingPeek } from '../../../site/src/interactions/useTrailingPeek';
import { useInputModality } from '../../../site/src/interactions/useInputModality';
import { useMediaQuery } from '../../../site/src/interactions/useMediaQuery';
import { useReducedMotion } from '../../../site/src/interactions/useReducedMotion';
import { usePlaygroundHand } from '../../../site/src/interactions/usePlaygroundHand';
import base from './before/HomeRoute.module.css';
import { Mark, type MarkName } from './icons';
import { useNameField } from './nameField';
import { useRoleGlitch } from './roleGlitch';
import { useStrings } from './useStrings';
import my from './Home.module.css';
import nu from './New.module.css';
import { BarMenu, Prints, ProjectRows, QuietRows } from './New';

/** The site's HomeRoute, with where things stand left open. The first three keep the poster name; the others don't. */
export type Layout = 'right' | 'left' | 'centre' | 'quiet' | 'spine' | 'contents' | 'serif';

const LIVE = 'https://yankun.design';
/** Quiet serif's second line: two titles that take turns, and where. */
const TITLES = ['Product designer', 'Design engineer'], WHERE = 'in Bay area';
const FACES = ['300 100px Fraunces', 'italic 300 100px Fraunces', "400 12px 'JetBrains Mono'", '350 15px Geist', "400 14px 'Geist Mono'"];
const SF_TIME = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const ELSEWHERE: { name: string; href: string; mark: MarkName }[] = [
  { name: 'X', href: contact.x, mark: 'x' },
  { name: 'GitHub', href: contact.github, mark: 'github' },
  { name: 'LinkedIn', href: contact.linkedin, mark: 'linkedin' },
  { name: 'Rednote', href: contact.rednote, mark: 'rednote' },
];

function LocalTime() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = window.setInterval(() => setNow(new Date()), 15000); return () => window.clearInterval(id); }, []);
  const parts = Object.fromEntries(SF_TIME.formatToParts(now).map((x) => [x.type, x.value]));
  return <span className={base.clock}>San Francisco · {parts.hour}<b>:</b>{parts.minute}</span>;
}
const Letters = ({ text, line }: { text: string; line: number }) => <>{[...text].map((c, i) => <span key={i} className={base.ch} data-letter style={{ ['--i' as string]: i, ['--line' as string]: line }}>{c}</span>)}</>;
const Glyphs = ({ text }: { text: string }) => <span className={base.lblCell}><span className={base.lbl}>{[...text].map((c, i) => <span key={i} data-glyph>{c}</span>)}</span></span>;
const Strings = ({ rows }: { rows: number }) => (
  <svg className={base.strings} aria-hidden="true" data-strings>
    {Array.from({ length: rows + 1 }, (_, j) => <path key={`l${j}`} data-line={j} />)}
    {Array.from({ length: rows }, (_, i) => <path key={`i${i}`} className={base.ink} data-ink={i} pathLength={1} />)}
  </svg>
);

/** A name with its mark: they never part at a line's end. */
const Named = ({ mark, children }: { mark: MarkName; children: ReactNode }) => <span className={my.named}><Mark name={mark} />{children}</span>;

/** `marks`: the four places carry their marks too, not only the two companies. */
function Bio({ links, marks }: { links: boolean; marks: boolean }) {
  return (
    <div className={`${base.aside} ${my.bio}`}>
      <p>I currently work at <Named mark="webex">Cisco Webex</Named>, designing the AI assistant in Control Hub and the workflows it runs.</p>
      <p>Before Webex, I spent four years at <Named mark="sap">SAP</Named>.</p>
      {links && (
        <p>
          You can find me on{' '}
          {ELSEWHERE.map(({ name, href, mark }, i) => (
            <span key={name}>
              {i > 0 && (i === ELSEWHERE.length - 1 ? ' and ' : ', ')}
              <a className={my.named} href={href} target="_blank" rel="me noopener">{marks && <Mark name={mark} />}<span>{name}</span></a>
            </span>
          ))}.
        </p>
      )}
    </div>
  );
}

/** Centre only: the four places as a list that faces the menu, on strings of its own. */
function Elsewhere({ active, reducedMotion }: { active: boolean; reducedMotion: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useStrings(ref, active, reducedMotion);
  return (
    <div ref={ref} className={`${base.index} ${my.elsewhere}`}>
      <ul aria-label="Elsewhere">
        {ELSEWHERE.map(({ name, href, mark }) => (
          <li key={name} data-index-row>
            <a href={href} target="_blank" rel="me noopener">
              <span className={my.cell}><Mark name={mark} /></span><span className={my.place}>{name}</span>
              <span className={base.arrow}><span className={base.go} data-dir="ne">↗</span></span>
            </a>
          </li>
        ))}
      </ul>
      <Strings rows={ELSEWHERE.length} />
    </div>
  );
}

/** What comes after what, in the page and in the phone's one column. */
const ORDER: Record<Layout, string[]> = {
  right: ['name', 'bio', 'slot', 'index'],
  left: ['name', 'slot', 'bio', 'index'],
  centre: ['name', 'slot', 'bio', 'index', 'elsewhere'],
  quiet: ['column', 'slot'],
  spine: ['name', 'slot', 'column'],
  contents: ['column', 'slot'],
  serif: ['column', 'slot'],
};

export default function Home({ layout, entrance }: { layout: Layout; entrance: boolean }) {
  const reducedMotion = useReducedMotion();
  const narrow = useMediaQuery('(max-width: 900px)');
  const tight = useMediaQuery('(max-width: 1179px)');
  const modality = useInputModality();
  const [wantOpen, setWantOpen] = useState(false);
  const [platesWanted, setPlatesWanted] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null), slotRef = useRef<HTMLButtonElement>(null);
  const lampRef = useRef<HTMLDivElement>(null), ruleRef = useRef<SVGSVGElement>(null), openLabelRef = useRef<HTMLDivElement>(null);
  // The notebook stays on the page across all six. What stands around it is new for each of the others, so it gets new refs, and what listens to it attaches again.
  const page = layout === 'quiet' || layout === 'spine' || layout === 'contents' || layout === 'serif' ? layout : 'poster';
  const { nameRef, roleRef, indexRef, playRowRef, playLinkRef, handRef } = useMemo(() => ({
    page, nameRef: createRef<HTMLHeadingElement>(), roleRef: createRef<HTMLParagraphElement>(), indexRef: createRef<HTMLDivElement>(), playRowRef: createRef<HTMLLIElement>(), playLinkRef: createRef<HTMLAnchorElement>(), handRef: createRef<HTMLAnchorElement>(),
  }), [page]);

  const [intro, setIntro] = useState<'wait' | 'run' | 'done'>(() => (reducedMotion || !entrance ? 'done' : 'wait'));
  const playIntro = useRef(intro === 'wait');
  const [bookState, setBookState] = useState<NotebookState>('closed');
  const engine = useNotebook({ slotRef, reducedMotion, onStateChange: setBookState });
  const { peekRef, show: showPeek, hide: hidePeek } = useTrailingPeek(reducedMotion);
  const atRest = bookState === 'closed' && !narrow;
  const pointer = useMonographPointer({ engine, slotRef, nameRef, lampRef, ruleRef, openLabelRef, indexRef, active: atRest, reducedMotion });
  useNameField(nameRef, layout === 'serif' && atRest && !reducedMotion && intro === 'done');
  useRoleGlitch(roleRef, TITLES, layout === 'serif' && intro === 'done' && (narrow ? !wantOpen : bookState === 'closed'), reducedMotion);
  usePlaygroundHand({ hostRef: handRef, rowRef: playRowRef, linkRef: playLinkRef, bookRef: slotRef, active: atRest });

  // Another layout: the same notebook, set down in its new place at once. Everything that measures the page measures again.
  useLayoutEffect(() => { engine.remeasure(); window.dispatchEvent(new Event('resize')); }, [engine, layout, narrow]);

  useEffect(() => {
    if (narrow) return;
    const state = engine.getState();
    if (wantOpen && state === 'closed') void engine.open();
    else if (!wantOpen && state === 'open') void engine.close();
  }, [engine, wantOpen, bookState, narrow]);

  useEffect(() => {
    const root = rootRef.current;
    if (!narrow || !root) return;
    const onScroll = () => engine.remeasure();
    root.addEventListener('scroll', onScroll, { passive: true });
    return () => root.removeEventListener('scroll', onScroll);
  }, [engine, narrow]);

  useEffect(() => {
    if (!playIntro.current) { void document.fonts.ready.then(() => pointer.land()); return; }
    let cancelled = false;
    const timers: number[] = [];
    const wait = (ms: number) => new Promise<void>((r) => { timers.push(window.setTimeout(r, ms)); });
    void (async () => {
      await Promise.race([Promise.all(FACES.map((f) => document.fonts.load(f))).catch(() => undefined), wait(2500)]);
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      if (cancelled) return;
      setIntro('run');
      pointer.drawRule(700);
      timers.push(window.setTimeout(() => engine.settleFrom({ lift: 0.05, shadow: 0.12 }), 520));
      timers.push(window.setTimeout(() => { setIntro('done'); pointer.land(); }, 1900));
    })();
    return () => { cancelled = true; timers.forEach((t) => window.clearTimeout(t)); };
  }, [engine, pointer]);

  const openWorks = useCallback(() => { setPlatesWanted(true); setWantOpen(true); }, []);
  const closeWorks = useCallback(() => setWantOpen(false), []);
  useEffect(() => {
    if (!wantOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeWorks(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wantOpen, closeWorks]);
  // The other pages aren't in this prototype: they open on the live site.
  const openProject = useCallback((p: Project) => { window.open(p.path === '/playground' ? `${LIVE}/playground` : `${LIVE}/works/${p.slug}`, '_blank', 'noopener'); }, []);

  // Playground's arrow points at where its cards land: above the menu, beside it (Left, Spine), or below it, as on the live site (Quiet serif).
  const go = layout === 'serif' && !narrow ? { dir: 's', glyph: '↓' } : narrow || layout === 'left' || (layout === 'spine' && !tight) ? { dir: undefined, glyph: '→' } : { dir: 'n', glyph: '↑' };
  const hand = <a ref={handRef} className={`${base.hand} ${my.hand} ${nu.hand}`} href={`${LIVE}/playground`} target="_blank" rel="noopener" tabIndex={-1} aria-hidden="true"><Cards /></a>;
  const about = { onPointerEnter: showPeek, onPointerLeave: hidePeek, onClick: hidePeek };
  const num = (n: string) => layout !== 'serif' && <span className={base.n}>{n}</span>;
  const parts: Record<string, ReactNode> = {
    name: (
      <h1 key={`name-${page}`} ref={nameRef} className={`${base.name} ${my.name} ${nu.name}`} aria-label="Yankun Wang">
        <span className={`${base.line} ${base.l1} ${my.l1} ${nu.line} ${nu.l1}`} aria-hidden="true"><Letters text="Yankun" line={0} /></span>
        <span className={`${base.line} ${base.l2} ${my.l2} ${nu.line} ${nu.l2}`} aria-hidden="true"><Letters text="Wang" line={1} /></span>
      </h1>
    ),
    bio: <Bio key="bio" links={layout !== 'centre'} marks={layout !== 'serif'} />,
    slot: <button key="slot" ref={slotRef} type="button" className={`${base.slot} ${my.slot} ${nu.slot}`} onClick={openWorks} aria-label="Open the notebook: selected work" aria-expanded={wantOpen} />,
    index: (
      <div key={`index-${page}`} ref={indexRef} className={`${base.index} ${my.index} ${nu.index}`}>
        <ul aria-label="Pages">
          <li data-index-row data-opens-book>
            <button type="button" onClick={openWorks}>{num('01')}<Glyphs text="Works" /><span className={base.arrow}><span className={base.go}>→</span></span></button>
          </li>
          <li data-index-row>
            <a href="/Yankun-Wang-CV-2026.pdf" target="_blank" rel="noopener">{num('02')}<Glyphs text="Résumé" /><span className={base.arrow}>PDF <span className={base.go} data-dir="ne">↗</span></span></a>
          </li>
          <li data-index-row>
            <a href={`${LIVE}/about`} target="_blank" rel="noopener" onPointerEnter={showPeek} onPointerLeave={hidePeek} onClick={hidePeek}>{num('03')}<Glyphs text="About" /><span className={base.arrow}><span className={base.go}>→</span></span></a>
          </li>
          <li ref={playRowRef} data-index-row>
            <a ref={playLinkRef} href={`${LIVE}/playground`} target="_blank" rel="noopener">{num('04')}<Glyphs text="Playground" /><span className={base.arrow}><span className={`${base.go} ${my.go}`} data-dir={go.dir}>{go.glyph}</span></span></a>
          </li>
        </ul>
        {hand}
        <Strings rows={4} />
      </div>
    ),
    elsewhere: <Elsewhere key="elsewhere" active={atRest} reducedMotion={reducedMotion} />,
  };
  // The others read down one column beside the notebook.
  if (layout === 'spine') parts.column = <div key="column-spine" className={nu.column}>{parts.bio}{parts.index}</div>;
  if (layout === 'quiet') parts.column = (
    <div key="column-quiet" className={nu.column}>
      <div className={`${base.aside} ${nu.who}`}><h1 ref={nameRef}>Yankun Wang</h1><p>Senior product designer in San Francisco</p></div>
      {parts.bio}
      <div ref={indexRef} className={`${base.index} ${my.index} ${nu.rows}`}>
        <QuietRows live={LIVE} onWorks={openWorks} about={about} playRowRef={playRowRef} playLinkRef={playLinkRef} />
        {hand}
      </div>
    </div>
  );
  if (layout === 'serif') parts.column = (
    <div key="column-serif" className={nu.column}>
      <div className={`${base.aside} ${nu.who}`}>
        <h1 ref={nameRef} className={nu.serif} aria-label="Yankun Wang">
          <span aria-hidden="true">{[...'Yankun'].map((c, i) => <span key={i} data-swell>{c}</span>)} <em>{[...'Wang'].map((c, i) => <span key={i} data-swell>{c}</span>)}</em></span>
        </h1>
        <p ref={roleRef} className={nu.role}>
          <span className={nu.said}>{TITLES.join(' and ')} {WHERE}</span>
          <span className={nu.seen} aria-hidden="true">
            <span className={nu.title}>
              <span data-role-word>{TITLES[0]}</span>
              <span className={nu.torn} data-role-torn hidden>
                <span className={nu.ghost} data-role-ghost />
                {[0, 1, 2].map((i) => <span key={i} data-role-band />)}
                <span className={nu.barOf} data-role-bar />
              </span>
            </span>{' '}{WHERE}
          </span>
        </p>
      </div>
      {parts.bio}
      {parts.index}
    </div>
  );
  if (layout === 'contents') parts.column = (
    <div key="column-contents" className={nu.column}>
      {parts.bio}
      <div ref={indexRef} className={`${base.index} ${my.index} ${nu.list}`}>
        <ProjectRows live={LIVE} playRowRef={playRowRef} playLinkRef={playLinkRef} glyphs={(t) => <Glyphs text={t} />} />
        {!narrow && <Prints />}
        {hand}
        <Strings rows={6} />
      </div>
    </div>
  );

  return (
    <div ref={rootRef} className={`${base.home} ${my.home} ${nu.home}`} data-layout={layout} data-book={narrow ? (wantOpen ? 'open' : 'closed') : bookState} data-start="closed" data-intro={intro}>
      <div ref={lampRef} className={base.lamp} aria-hidden="true" />
      <main className={`${base.frame} ${my.frame}`} inert={narrow ? wantOpen : bookState !== 'closed'}>
        <header className={`${base.top} ${nu.top}`}>
          {layout === 'contents' ? <h1 ref={nameRef} className={`${base.c1} ${nu.bar}`}>Yankun Wang</h1> : <span className={base.c1}>Yankun Wang</span>}
          <span className={base.c2}>Senior product designer</span>
          <span className={base.c3}>{layout === 'contents' ? <BarMenu live={LIVE} onWorks={openWorks} onPoint={(on) => engine.peek(on && atRest ? 0.026 : 0)} about={about} /> : <LocalTime />}</span>
        </header>
        <svg ref={ruleRef} className={`${base.rule} ${nu.rule}`} aria-hidden="true"><path d="" /></svg>
        {ORDER[layout].map((k) => parts[k])}
      </main>
      <div className={base.bookFade}>
        <Notebook engine={engine} state={bookState} onClose={closeWorks} keyboardOpen={modality === 'keyboard'}>
          <NotebookSketches projects={projects} onOpenProject={openProject} loadPlates={platesWanted} state={bookState} active={!narrow} />
        </Notebook>
      </div>
      {narrow && wantOpen && <MobileContents projects={projects} contents={contents} onOpenProject={openProject} onClose={closeWorks} />}
      <div ref={openLabelRef} className={base.openLabel} aria-hidden="true"><span>Open →</span></div>
      <div ref={peekRef} className={base.peek} aria-hidden="true"><img src="/images/about/me.webp" alt="" /><span>Yankun, 2026</span></div>
      <Grain />
    </div>
  );
}
