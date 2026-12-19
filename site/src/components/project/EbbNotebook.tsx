import ClothBoard from './ClothBoard';
import ScreenInspector from './ScreenInspector';
import { RunningHead, CaseOpener, ChapterMark, Pair, Entry, CaseEnd } from './NotebookCase';
import { contents } from '../../data/projects';
import { casePosition, type Chapter } from '../../data/notebookCase';
import {
  header,
  glance,
  chapters,
  why,
  works,
  visualSystem,
  patterns,
  setup,
  build,
  credits,
} from '../../data/ebbNotebook';
import s from './NotebookCase.module.css';

export interface EbbNotebookProps {
  /** Where "← Works" goes: the open notebook. */
  backTo: string;
}

const CHAPTER_IDS = chapters.map((c) => c.id);
const chapterById = (id: string): Chapter => chapters.find((c) => c.id === id) as Chapter;
const TOTAL = chapters.length;
const position = casePosition('ebb', contents);

/**
 * Ebb — the notebook layout, in the same system as Control Hub Workflows, the
 * Control Hub AI Assistant and SAP Fieldglass (NotebookCase.tsx and its
 * stylesheet).
 *
 * The opener's four answers say what Ebb is; six chapters say why it is that
 * way. What to keep is on the left page, why on the right.
 *
 * Pictures: Ebb's composed slides have mats of their own, so they are shown
 * as themselves (`tone: 'bare'`) across the spread, and enlarge on click. Its
 * two phone recordings sit on the page's ground, wash, the watercolour those
 * slides are composed on. A phone's display is a page tall, so each
 * recording's board takes the left page and its text the right (`.beside`).
 *
 * The page has no line at poster scale: its last line, how I design with AI,
 * is set at the claims' size beside the App Store link. The older page stays
 * at ?v=3 for comparison.
 */
export default function EbbNotebook({ backTo }: EbbNotebookProps) {
  return (
    <ScreenInspector ground="wash">
    <article className={`${s.article} ${s.even}`} data-layout="notebook">
      <RunningHead
        slug="ebb"
        backTo={backTo}
        chapterIds={CHAPTER_IDS}
        chapters={chapters}
        title="Ebb"
        ofTotal={position.ofTotal}
      />
      <CaseOpener slug="ebb" header={header} glance={glance} />

      {/* ---- 01 Why Ebb exists ----------------------------------- */}
      <section id="why" className={s.chapter} aria-labelledby="why-word">
        <ChapterMark total={TOTAL} chapter={chapterById('why')}>
          <p className={s.lead}>{why.lede}</p>
          <p className={s.body}>{why.text}</p>
        </ChapterMark>
      </section>

      {/* ---- 02 How it works ------------------------------------- */}
      <section id="works" className={s.chapter} aria-labelledby="works-word">
        <ChapterMark total={TOTAL} chapter={chapterById('works')}>
          <p className={s.lead}>{works.lede}</p>
          {/* The two paces, as the figures they are. */}
          <dl className={s.figurePair}>
            {works.paces.map((p) => (
              <div key={p.figure} className={s.figure}>
                <dt>{p.figure}</dt>
                <dd className={s.body}>{p.label}</dd>
              </div>
            ))}
          </dl>
        </ChapterMark>
        <ClothBoard board={works.frames} className={s.board} />
        {/* The real loop on the left page, the gate behind it on the right. */}
        <div className={`${s.row} ${s.beside}`}>
          <div className={s.a}>
            <ClothBoard board={works.loop} />
          </div>
          <div className={s.b}>
            <h3 className={s.pairTitle}>{works.gateTitle}</h3>
            {works.gate.map((p) => (
              <p key={p} className={s.body}>{p}</p>
            ))}
          </div>
        </div>
      </section>

      {/* ---- 03 Visual system ------------------------------------ */}
      <section id="visual-system" className={s.chapter} aria-labelledby="visual-system-word">
        <ChapterMark total={TOTAL} chapter={chapterById('visual-system')}>
          <p className={s.lead}>{visualSystem.lede}</p>
          <p className={s.body}>{visualSystem.toll}</p>
        </ChapterMark>
        <ClothBoard board={visualSystem.record} className={s.board} />
        {visualSystem.pairs.map((p, i) => (
          <Pair key={p.title} title={p.title} className={i === 0 ? s.module : s.more}>
            <p className={s.body}>{p.text}</p>
          </Pair>
        ))}
        <ClothBoard board={visualSystem.intercept} className={s.board} />
      </section>

      {/* ---- 04 Breath patterns ---------------------------------- */}
      <section id="patterns" className={s.chapter} aria-labelledby="patterns-word">
        <ChapterMark total={TOTAL} chapter={chapterById('patterns')}>
          <p className={s.lead}>{patterns.lede}</p>
          <p className={s.body}>{patterns.text}</p>
          <Entry label={patterns.rule.label} text={patterns.rule.text} />
        </ChapterMark>
        <ClothBoard board={patterns.board} className={s.board} />
        <Pair title={patterns.cutTitle} className={s.module}>
          <p className={s.body}>{patterns.cut}</p>
        </Pair>
      </section>

      {/* ---- 05 Setup guide -------------------------------------- */}
      <section id="setup" className={s.chapter} aria-labelledby="setup-word">
        <ChapterMark total={TOTAL} chapter={chapterById('setup')}>
          <p className={s.lead}>{setup.lede}</p>
          <p className={s.body}>{setup.problem}</p>
        </ChapterMark>
        {/* Each tap drawn, on the left page; why, and what was cut, on the right. */}
        <div className={`${s.row} ${s.beside}`}>
          <div className={s.a}>
            <ClothBoard board={setup.flow} />
          </div>
          <div className={s.b}>
            <h3 className={s.pairTitle}>{setup.drawnTitle}</h3>
            <p className={s.body}>{setup.drawn}</p>
            {setup.ledger.map((e) => (
              <Entry key={e.label} label={e.label} text={e.text} />
            ))}
          </div>
        </div>
        <ClothBoard board={setup.pictures} className={s.board} />
      </section>

      {/* ---- 06 How I built it ----------------------------------- */}
      <section id="build" className={s.chapter} aria-labelledby="build-word">
        <ChapterMark total={TOTAL} chapter={chapterById('build')}>
          <p className={s.lead}>{build.lede}</p>
        </ChapterMark>
        {build.pairs.map((p, i) => (
          <Pair key={p.title} title={p.title} className={i === 0 ? s.module : s.more}>
            <p className={s.body}>{p.text}</p>
          </Pair>
        ))}
        {/* The line to keep closes the page, with where to get the app. */}
        <div className={`${s.row} ${s.lesson} ${s.more}`}>
          <p className={s.lessonLine}>{build.line}</p>
          <div className={s.b}>
            <p className={s.body}>{build.after}</p>
            <p className={s.linkLine}>
              <a href={build.store.href} className={s.inlineLink} target="_blank" rel="noreferrer">
                {build.store.label} <span aria-hidden="true">↗</span>
              </a>
            </p>
          </div>
        </div>
      </section>

      <CaseEnd credits={credits} next={position.next} ofTotal={position.ofTotal} />
    </article>
    </ScreenInspector>
  );
}
