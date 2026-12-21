import { Link } from 'react-router';
import ClothBoard from './ClothBoard';
import ScreenInspector from './ScreenInspector';
import RoadmapDrawing from './RoadmapDrawing';
import { RunningHead, CaseOpener, ChapterMark, Pair, StepStrip, Finding, Entry, PosterLine, CaseEnd } from './NotebookCase';
import { contents } from '../../data/projects';
import { casePosition, type Chapter } from '../../data/notebookCase';
import {
  header,
  glance,
  chapters,
  context,
  roadmapStages,
  roadmapNext,
  evolution,
  find,
  understand,
  fix,
  outcome,
  credits,
} from '../../data/chaiNotebook';
import s from './NotebookCase.module.css';

export interface ChaiNotebookProps {
  /** Where "← Works" goes: the open notebook. */
  backTo: string;
}

const CHAPTER_IDS = chapters.map((c) => c.id);
const chapterById = (id: string): Chapter => chapters.find((c) => c.id === id) as Chapter;
const TOTAL = chapters.length;
const position = casePosition('chai', contents);
const workflows = casePosition(roadmapNext.slug, contents);

/**
 * Control Hub AI Assistant (CHAI) — the notebook layout, on the fold, in
 * the same system as Control Hub Workflows (NotebookCase.tsx and its
 * stylesheet): the running head, the title set like the homepage's name,
 * chapters that open like the works page's Contents, every screen on a
 * board, and one type scale.
 *
 * The fold: what to keep (the claim, a title, a quote) is on the left page;
 * why (the reading text) is on the right. Boards and the roadmap take the
 * whole spread.
 *
 * It takes the even setting (`.even`), as Workflows does: one size for every
 * line on the left page, one for the right, no rules over blocks. Its lines
 * are Geist (`data-face`): Fraunces is kept for what is set large.
 *
 * The chapters follow CHAI's own roadmap (find, understand, fix), drawn in
 * ink in the first chapter; each job in the drawing links to its chapter.
 * The page's one poster-scale line is the outcome, 3% → 18%. The v3 page
 * stays at ?v=3 for comparison.
 */
export default function ChaiNotebook({ backTo }: ChaiNotebookProps) {
  return (
    <ScreenInspector ground="vellum">
    <article className={`${s.article} ${s.even}`} data-layout="notebook" data-face="geist">
      <RunningHead
        slug="chai"
        backTo={backTo}
        chapterIds={CHAPTER_IDS}
        chapters={chapters}
        title="Control Hub AI Assistant"
        ofTotal={position.ofTotal}
      />
      <CaseOpener slug="chai" header={header} glance={glance} />

      {/* ---- 01 Context ------------------------------------------ */}
      <section id="context" className={s.chapter} aria-labelledby="context-word">
        <ChapterMark total={TOTAL} chapter={chapterById('context')}>
          <p className={s.lead}>{context.lede}</p>
        </ChapterMark>
        <Pair kicker={context.roadmapLabel} title={context.roadmapTitle} className={s.module}>
          <p className={s.body}>{context.roadmap}</p>
        </Pair>
        <div className={`${s.row} ${s.diagram}`}>
          <div className={s.f}>
            <RoadmapDrawing
              stages={roadmapStages}
              next={{ ...roadmapNext, number: workflows.number }}
              caption="The roadmap · three jobs, each a chapter below, then the agentic work"
            />
          </div>
        </div>
      </section>

      {/* ---- 02 Evolution ---------------------------------------- */}
      <section id="evolution" className={s.chapter} aria-labelledby="evolution-word">
        <ChapterMark total={TOTAL} chapter={chapterById('evolution')}>
          <p className={s.lead}>{evolution.lede}</p>
        </ChapterMark>
        <StepStrip steps={evolution.releases} label="CHAI’s three releases" numbered={false} />
        <ClothBoard board={evolution.board} className={s.board} />
        {evolution.boards.map((b) => (
          <ClothBoard key={b.caption} board={b} className={s.boardNext} />
        ))}
      </section>

      {/* ---- 03 Find --------------------------------------------- */}
      <section id="find" className={s.chapter} aria-labelledby="find-word">
        <ChapterMark total={TOTAL} chapter={chapterById('find')}>
          <p className={s.lead}>{find.lede}</p>
        </ChapterMark>
        <Pair kicker={find.callLabel} title={find.callTitle} className={s.module}>
          <p className={s.body}>{find.call}</p>
        </Pair>
        <ClothBoard board={find.board} className={s.board} />
        {/* The result sits under the state that earned it. */}
        <dl className={`${s.row} ${s.blocks}`}>
          {find.metrics.map((m, i) => (
            <div key={m.big} className={`${i === 0 ? s.a : s.b} ${s.block} ${s.figure}`}>
              <dt>{m.big}</dt>
              <dd className={s.body}>{m.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ---- 04 Understand --------------------------------------- */}
      <section id="understand" className={s.chapter} aria-labelledby="understand-word">
        <ChapterMark total={TOTAL} chapter={chapterById('understand')}>
          <p className={s.lead}>{understand.lede}</p>
        </ChapterMark>
        <ClothBoard board={understand.report} className={s.board} />

        <Pair kicker={understand.acrossLabel} title={understand.acrossTitle} className={s.module}>
          <p className={s.body}>{understand.across}</p>
        </Pair>
        <ClothBoard board={understand.acrossBoard} className={s.board} />

        {/* What an admin asked for, and what I built to answer it. */}
        <Finding label={understand.quote.attribution} phrase={understand.quote.phrase}>
          <p className={s.body}>{understand.widgets}</p>
        </Finding>
        <ClothBoard board={understand.widgetsBoard} className={s.board} />

        <Pair kicker={understand.reportsLabel} title={understand.reports} className={s.module}>
          <p className={s.body}>{understand.reportsNote}</p>
        </Pair>
        <ClothBoard board={understand.reportsBoard} className={s.board} />
      </section>

      {/* ---- 05 Fix ---------------------------------------------- */}
      <section id="fix" className={s.chapter} aria-labelledby="fix-word">
        <ChapterMark total={TOTAL} chapter={chapterById('fix')}>
          <p className={s.lead}>{fix.lede}</p>
        </ChapterMark>
        <ClothBoard board={fix.board} className={s.board} />
      </section>

      {/* ---- 06 Outcome: the page's one line at poster scale ----- */}
      <section id="outcome" className={s.chapter} aria-labelledby="outcome-word">
        <ChapterMark total={TOTAL} chapter={chapterById('outcome')} />
        {/* The figure on the left page, what it means on the right. */}
        <div className={`${s.row} ${s.posterSpread}`}>
          <div className={s.a}>
            <PosterLine from={outcome.from}>{outcome.figure}</PosterLine>
          </div>
          <div className={s.b}>
            <p className={s.lead}>{outcome.text}</p>
            <Entry label="Scope" text={outcome.scope} />
          </div>
        </div>
        <Pair kicker={outcome.nextLabel} title={outcome.nextTitle} className={s.module}>
          <p className={s.body}>{outcome.next}</p>
          <p className={s.linkLine}>
            <Link to={`/works/${roadmapNext.slug}`} className={s.inlineLink}>
              {workflows.number} · {roadmapNext.label} →
            </Link>
          </p>
        </Pair>
      </section>

      <CaseEnd credits={credits} next={position.next} ofTotal={position.ofTotal} />
    </article>
    </ScreenInspector>
  );
}
