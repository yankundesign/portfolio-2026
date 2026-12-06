import ClothBoard from './ClothBoard';
import ScreenInspector from './ScreenInspector';
import TaskPathDiagram from './TaskPathDiagram';
import PivotDiagram from './PivotDiagram';
import LayersDiagram from './LayersDiagram';
import { RunningHead, CaseOpener, ChapterMark, Pair, StepStrip, Finding, Entry, PosterLine, CaseEnd } from './NotebookCase';
import { contents } from '../../data/projects';
import { casePosition } from '../../data/notebookCase';
import {
  header,
  glance,
  chapters,
  task,
  taskRequest,
  taskStops,
  answer,
  prototypesLede,
  prototypes,
  research,
  turn,
  pivot,
  decisions,
  outcome,
  layers,
  lessons,
  credits,
  type Chapter,
  type Prototype,
} from '../../data/controlHubAgenticNotebook';
import s from './NotebookCase.module.css';

export interface ControlHubAgenticNotebookProps {
  /** Where "← Works" goes: the open notebook. */
  backTo: string;
}

const CHAPTER_IDS = chapters.map((c) => c.id);
const chapterById = (id: string): Chapter => chapters.find((c) => c.id === id) as Chapter;
const TOTAL = chapters.length;
const position = casePosition('control-hub-agentic', contents);

/**
 * Control Hub Workflows (the slug stays control-hub-agentic) — the notebook
 * layout. Shared pieces and styles: NotebookCase.tsx and
 * NotebookCase.module.css.
 *
 * The case study in the language of the Monograph homepage and the open
 * notebook: a running head with a hairline, the title set like the
 * homepage's name, chapters that open like the works page's Contents, and
 * every dark screen on a board (ClothBoard).
 *
 * One layout rule, the open notebook's: two edges, the page's left edge and
 * its centre fold. What to keep (the claim, a title, a quote, in Fraunces)
 * is on the left page; why (the reading text, in Geist) is on the right.
 * Boards and wide drawings take the whole spread. A reader with a minute
 * reads down the left page. A sequence is set as a sequence (StepStrip), a
 * trade-off as a ledger entry under its reason (Entry).
 *
 * References and the move taken from each:
 * 00-brief/references/agentic-case-study-v4/README.md. The v3 page stays at
 * ?v=3 for comparison.
 */
export default function ControlHubAgenticNotebook({ backTo }: ControlHubAgenticNotebookProps) {
  const [p01, p02, p03, p04, p05] = prototypes;

  return (
    <ScreenInspector ground="haze">
    <article className={s.article} data-layout="notebook">
      <RunningHead
        slug="control-hub-agentic"
        backTo={backTo}
        chapterIds={CHAPTER_IDS}
        chapters={chapters}
        title="Control Hub Workflows"
        ofTotal={position.ofTotal}
      />
      <CaseOpener slug="control-hub-agentic" header={header} glance={glance} />

      {/* ---- 01 The task ----------------------------------------- */}
      <section id="task" className={s.chapter} aria-labelledby="task-word">
        <ChapterMark total={TOTAL} chapter={chapterById('task')}>
          <p className={s.lead}>{task.brief}</p>
        </ChapterMark>
        {/* What was asked, and what it takes: two blocks, each under its rule. */}
        <div className={`${s.row} ${s.blocks}`}>
          <figure className={`${s.a} ${s.block}`}>
            <figcaption className={s.blockLabel}>
              {task.ticketLabel} <span aria-hidden="true">·</span> {task.ticketFrom}
            </figcaption>
            <blockquote className={s.quote}>
              <p>&ldquo;{taskRequest}&rdquo;</p>
            </blockquote>
            <p className={`${s.body} ${s.after}`}>{task.cost}</p>
          </figure>
          <div className={`${s.b} ${s.block}`}>
            <p className={s.blockLabel}>{task.pathLabel}</p>
            <TaskPathDiagram request={taskRequest} stops={taskStops} bare />
          </div>
        </div>
      </section>

      {/* ---- 02 The answer --------------------------------------- */}
      <section id="answer" className={s.chapter} aria-labelledby="answer-word">
        <ChapterMark total={TOTAL} chapter={chapterById('answer')}>
          <p className={s.lead}>{answer.lede}</p>
        </ChapterMark>
        <StepStrip steps={answer.steps} label="The run, step by step" />
        <Pair kicker={answer.engineLabel} title={answer.engineTitle} className={s.module}>
          <p className={s.body}>{answer.engine}</p>
        </Pair>
        <ClothBoard board={answer.board} className={s.board} />
      </section>

      {/* ---- 03 Five prototypes ---------------------------------- */}
      <section id="prototypes" className={s.chapter} aria-labelledby="prototypes-word">
        <ChapterMark total={TOTAL} chapter={chapterById('prototypes')}>
          <p className={s.lead}>{prototypesLede}</p>
          <nav aria-label="The five prototypes">
            <ol className={s.toc}>
              {prototypes.map((p) => (
                <li key={p.id}>
                  <a href={`#${p.id}`} className={s.tocRow}>
                    <span className={s.tocN}>{p.n}</span>
                    <span className={s.tocTitle}>{p.title}</span>
                    <span className={s.tocMove}>{p.move}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </ChapterMark>

        <PrototypeModule p={p01} />
        <PrototypeModule p={p02} />

        <Finding label={research.from} phrase={research.phrase}>
          <p className={s.body}>{research.text}</p>
        </Finding>

        <PrototypeModule p={p03} />

        {/* The turn: the page's one line at poster scale. */}
        <div id="turn" className={s.turn}>
          <PosterLine from={turn.from}>{turn.phrase}</PosterLine>
          <Pair title={turn.answer} className={s.afterPoster}>
            <p className={s.body}>{turn.text}</p>
          </Pair>
          <div className={`${s.row} ${s.diagram}`}>
            <div className={s.drawing}>
              <PivotDiagram {...pivot} caption={turn.diagramCaption} />
            </div>
          </div>
          <Pair title={turn.call}>
            <p className={s.body}>{turn.agreed}</p>
            <Entry label="Trade-off" text={turn.tradeoff} />
          </Pair>
        </div>

        <PrototypeModule p={p04} />
        <PrototypeModule p={p05} />
      </section>

      {/* ---- 04 Decisions ---------------------------------------- */}
      <section id="decisions" className={s.chapter} aria-labelledby="decisions-word">
        <ChapterMark total={TOTAL} chapter={chapterById('decisions')}>
          <nav aria-label="The three decisions">
            <ol className={`${s.toc} ${s.tocFirst}`}>
              {decisions.map((d, i) => (
                <li key={d.id}>
                  <a href={`#${d.id}`} className={s.tocRow}>
                    <span className={s.tocN}>{String(i + 1).padStart(2, '0')}</span>
                    <span className={s.tocTitle}>{d.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </ChapterMark>
        {decisions.map((d, i) => (
          <section key={d.id} id={d.id} className={s.proto} aria-labelledby={`${d.id}-title`}>
            <Pair kicker={`Decision ${String(i + 1).padStart(2, '0')}`} title={d.title} titleId={`${d.id}-title`}>
              <p className={s.body}>{d.why}</p>
              <Entry label="Trade-off" text={d.tradeoff} />
            </Pair>
            <ClothBoard board={d.board} className={s.board} />
          </section>
        ))}
      </section>

      {/* ---- 05 Outcome ------------------------------------------ */}
      <section id="outcome" className={s.chapter} aria-labelledby="outcome-word">
        <ChapterMark total={TOTAL} chapter={chapterById('outcome')}>
          <p className={s.lead}>{outcome.lede}</p>
        </ChapterMark>
        {/* What happened on the left page; the layer it was about on the right. */}
        <div className={`${s.row} ${s.blocks} ${s.stackEarly}`}>
          <dl className={`${s.a} ${s.results}`}>
            {outcome.facts.map((f) => (
              <div key={f.big} className={s.block}>
                <dt className={s.blockLabel}>{f.big}</dt>
                <dd>{f.text}</dd>
              </div>
            ))}
          </dl>
          <div className={`${s.b} ${s.block}`}>
            <p className={s.blockLabel}>{outcome.diagramCaption}</p>
            <LayersDiagram {...layers} />
          </div>
        </div>
      </section>

      {/* ---- 06 Lessons ------------------------------------------ */}
      <section id="lessons" className={s.chapter} aria-labelledby="lessons-word">
        <ChapterMark total={TOTAL} chapter={chapterById('lessons')} />
        {lessons.map((l) => (
          <div key={l.line} className={`${s.row} ${s.lesson}`}>
            <p className={s.lessonLine}>{l.line}</p>
            <div className={s.b}>
              <p className={s.body}>{l.text}</p>
            </div>
          </div>
        ))}
      </section>

      <CaseEnd credits={credits} next={position.next} ofTotal={position.ofTotal} />
    </article>
    </ScreenInspector>
  );
}

/* ---- Pieces ------------------------------------------------------- */

/** A prototype: which one, its question, the text beside it, then its boards. */
function PrototypeModule({ p }: { p: Prototype }) {
  return (
    <section id={p.id} className={s.proto} aria-labelledby={`${p.id}-title`}>
      <Pair kicker={`Prototype ${p.n} · ${p.move}`} title={p.title} titleId={`${p.id}-title`}>
        {p.text.map((para) => (
          <p key={para.slice(0, 24)} className={s.body}>
            {para}
          </p>
        ))}
      </Pair>
      <ClothBoard board={p.board} className={s.board} />
      {p.more && (
        <>
          {p.more.text?.length ? (
            <div className={`${s.row} ${s.more}`}>
              <div className={s.b}>
                {p.more.text.map((para) => (
                  <p key={para.slice(0, 24)} className={s.body}>
                    {para}
                  </p>
                ))}
              </div>
            </div>
          ) : null}
          {/* After text, the first board takes a board's space; otherwise
              they all continue the run from the first board. */}
          {p.more.boards.map((b, i) => (
            <ClothBoard key={b.caption} board={b} className={i === 0 && p.more?.text?.length ? s.board : s.boardNext} />
          ))}
        </>
      )}
    </section>
  );
}
