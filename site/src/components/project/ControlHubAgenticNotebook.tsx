import ClothBoard from './ClothBoard';
import ScreenInspector from './ScreenInspector';
import SequenceBoard from './SequenceBoard';
import { Journey, Rise, Stops, ModelRows, Legend, Ledger, Results } from './CaseFigures';
import { RunningHead, CaseOpener, ChapterMark, Pair, Finding, Entry, PosterLine, CaseEnd } from './NotebookCase';
import { contents } from '../../data/projects';
import { casePosition } from '../../data/notebookCase';
import {
  header,
  glance,
  chapters,
  task,
  path,
  run,
  briefStops,
  builder,
  outcome,
  lessons,
  credits,
  type Chapter,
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
const beatNumber = (n: number) => `${String(n).padStart(2, '0')} / ${String(briefStops.length).padStart(2, '0')}`;

/**
 * Control Hub Workflows (the slug stays control-hub-agentic) — the notebook
 * layout, v5. Shared pieces and styles: NotebookCase.tsx and
 * NotebookCase.module.css; this page takes their even setting (`.even`): one
 * size for every line on the left page, one for the right, no rules over
 * blocks. Its lines are Geist (`data-face`): Fraunces is kept for what is set
 * large.
 *
 * The story follows the December 2026 deck, and shows the work more than it
 * tells it:
 * - An interaction is shown as its states, on one board whose picture
 *   changes over a strip of its steps (SequenceBoard).
 * - A close-up carries numbered marks in the board's margin, with a legend
 *   under it (ClothBoard's `pins`, Legend).
 * - A list is set as the drawing it describes (CaseFigures): the task by
 *   hand as a journey, what the AI has to earn as a stair, the brief as four
 *   stops that link to their parts, the model as two rows.
 * - The two early recordings carry a tag on the board: an early concept, not
 *   the final design.
 *
 * The prototype is 03-prototype-explore/workflows-case-v5/. The v4 page's
 * references: 00-brief/references/agentic-case-study-v4/README.md. The v3
 * page stays at ?v=3.
 */
export default function ControlHubAgenticNotebook({ backTo }: ControlHubAgenticNotebookProps) {
  const { studio, research, planFirst, pause, model, call } = path;
  const { find, plan, same, work, record } = run;
  const { templates, canvas, block, types, states, surfaces } = builder;

  return (
    <ScreenInspector ground="haze">
    <article className={`${s.article} ${s.even}`} data-layout="notebook" data-face="geist">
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
          <p className={s.lead}>{task.lede}</p>
        </ChapterMark>
        <Finding label={task.ticketLabel} phrase={task.ticket}>
          <p className={s.body}>{task.cost}</p>
        </Finding>
        <Journey {...task.journey} />
      </section>

      {/* ---- 02 How we got there --------------------------------- */}
      <section id="path" className={s.chapter} aria-labelledby="path-word">
        <ChapterMark total={TOTAL} chapter={chapterById('path')}>
          <p className={s.lead}>{path.lede}</p>
        </ChapterMark>

        <div className={s.module}>
          <Pair kicker={studio.kicker} title={studio.title}>
            <p className={s.body}>{studio.text}</p>
          </Pair>
          <ClothBoard board={studio.board} className={s.board} />
        </div>

        <Finding label={research.kicker} phrase={research.phrase}>
          <p className={s.body}>{research.text}</p>
        </Finding>
        <Rise steps={research.earned} label={research.earnedLabel} />
        <Pair title={research.firstTitle} className={s.module}>
          <p className={s.body}>{research.firstTasks}</p>
        </Pair>

        <div className={s.module}>
          <Pair kicker={planFirst.kicker} title={planFirst.title}>
            <p className={s.body}>{planFirst.text}</p>
          </Pair>
          <ClothBoard board={planFirst.board} className={s.board} />
        </div>

        {/* The turn: the page's one line at poster scale. */}
        <div id="turn" className={s.turn}>
          <PosterLine>&ldquo;{pause.phrase}&rdquo;</PosterLine>
          <Pair kicker={pause.kicker} title={pause.title}>
            <p className={s.body}>{pause.text}</p>
          </Pair>
          <ModelRows {...model} />
          <Pair kicker={call.kicker} title={call.title} className={s.afterModel}>
            <p className={s.body}>{call.text}</p>
            <Entry label="Trade-off" text={call.tradeoff} />
          </Pair>
        </div>
      </section>

      {/* ---- 03 Running a workflow ------------------------------- */}
      <section id="run" className={s.chapter} aria-labelledby="run-word">
        <ChapterMark total={TOTAL} chapter={chapterById('run')}>
          <p className={s.lead}>{run.lede}</p>
        </ChapterMark>
        <SequenceBoard sequence={run.whole} />

        <div className={s.module}>
          <Pair kicker={run.brief.kicker} title={run.brief.title} />
          <Stops stops={briefStops} label={run.brief.label} />
        </div>

        {/* 1 of 4 */}
        <Pair id={find.id} kicker={beatNumber(1)} title={find.line} className={s.beat}>
          <p className={s.body}>{find.text}</p>
        </Pair>
        <SequenceBoard sequence={find.ways} />

        {/* 2 of 4 */}
        <Pair id={plan.id} kicker={beatNumber(2)} title={plan.line} className={s.beat}>
          <p className={s.body}>{plan.text}</p>
          <Entry label="Trade-off" text={plan.tradeoff} />
        </Pair>
        <ClothBoard board={plan.closeup} className={s.board} />
        <Legend notes={plan.notes} />
        <SequenceBoard sequence={plan.intake} className={s.module} />

        {/* 3 of 4 */}
        <Pair id={same.id} kicker={beatNumber(3)} title={same.line} className={s.beat}>
          <p className={s.body}>{same.text}</p>
        </Pair>
        <SequenceBoard sequence={same.steps} />

        {/* 4 of 4 */}
        <Pair id={work.id} kicker={beatNumber(4)} title={work.line} className={s.beat}>
          <p className={s.body}>{work.text}</p>
        </Pair>
        <ClothBoard board={work.widget} className={s.board} />
        <Legend notes={work.notes} />

        <div className={s.module}>
          <Pair title={record.title}>
            <p className={s.body}>{record.text}</p>
          </Pair>
          <ClothBoard board={record.log} className={s.board} />
          {/* The entry: its board takes seven tenths of the row, what its marks are beside it. */}
          <div className={`${s.row} ${s.beside} ${s.besideWide} ${s.besideEnd}`}>
            <ClothBoard board={record.entry} className={s.a} />
            <div className={s.b}>
              <Ledger notes={record.notes} />
            </div>
          </div>
        </div>
      </section>

      {/* ---- 04 The builder -------------------------------------- */}
      <section id="builder" className={s.chapter} aria-labelledby="builder-word">
        <ChapterMark total={TOTAL} chapter={chapterById('builder')}>
          <p className={s.lead}>{builder.lede}</p>
        </ChapterMark>
        <ClothBoard board={builder.list} className={s.board} />

        <div className={s.module}>
          <Pair title={templates.title} />
          <ClothBoard board={templates.covers} className={s.board} />
          <ClothBoard board={templates.gallery} className={s.boardNext} />
        </div>

        <div className={s.module}>
          <Pair title={canvas.title}>
            <p className={s.body}>{canvas.text}</p>
          </Pair>
          <SequenceBoard sequence={canvas.building} />
          <ClothBoard board={canvas.inspector} className={s.module} />
          <ClothBoard board={canvas.published} className={s.boardNext} />
        </div>

        <div className={s.module}>
          <Pair title={block.title}>
            <p className={s.body}>{block.text}</p>
          </Pair>
          <ClothBoard board={block.compare} className={s.board} />
          <Legend notes={block.notes} />
        </div>

        <div className={s.module}>
          <Pair title={types.title} />
          <ClothBoard board={types.board} className={s.board} />
        </div>

        <div className={s.module}>
          <Pair title={states.title} />
          <ClothBoard board={states.board} className={s.board} />
        </div>

        <div className={s.module}>
          <Pair title={surfaces.title}>
            <p className={s.body}>{surfaces.text}</p>
          </Pair>
          <ClothBoard board={surfaces.board} className={s.board} />
        </div>
      </section>

      {/* ---- 05 Outcome ------------------------------------------ */}
      <section id="outcome" className={s.chapter} aria-labelledby="outcome-word">
        <ChapterMark total={TOTAL} chapter={chapterById('outcome')}>
          <p className={s.lead}>{outcome.lede}</p>
        </ChapterMark>
        <Results results={outcome.results} />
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
