import ClothBoard from './ClothBoard';
import ScreenInspector from './ScreenInspector';
import { RunningHead, CaseOpener, ChapterMark, Pair, PosterLine, CaseEnd } from './NotebookCase';
import { contents } from '../../data/projects';
import { casePosition, type Chapter } from '../../data/notebookCase';
import {
  header,
  glance,
  chapters,
  homepage,
  worker,
  profile,
  outcome,
  lessons,
  credits,
} from '../../data/sapFieldglassNotebook';
import s from './NotebookCase.module.css';

export interface SapFieldglassNotebookProps {
  /** Where "← Works" goes: the open notebook. */
  backTo: string;
}

const CHAPTER_IDS = chapters.map((c) => c.id);
const chapterById = (id: string): Chapter => chapters.find((c) => c.id === id) as Chapter;
const TOTAL = chapters.length;
const position = casePosition('sap-fieldglass', contents);

/**
 * SAP Fieldglass — the notebook layout, in the same system as Control Hub
 * Workflows and the Control Hub AI Assistant (NotebookCase.tsx and its
 * stylesheet).
 *
 * A compact showcase, not a long case study: the opener's four answers are
 * the whole opening, then three proofs, the outcome and two lessons. What to
 * keep is on the left page, why on the right; every picture takes the whole
 * spread.
 *
 * The four role homepages sit on vellum boards, two to a board, each a whole
 * page under its role's stamp. The composed slides (the opening, the widget
 * audit, the worker dashboard, the profile) have mats of their own, so they
 * are shown as themselves (`tone: 'bare'`). Every still enlarges on click.
 *
 * The page's one line at poster scale is the outcome, 1,000+. The older
 * page stays at ?v=3 for comparison.
 */
export default function SapFieldglassNotebook({ backTo }: SapFieldglassNotebookProps) {
  return (
    <ScreenInspector ground="vellum">
    <article className={`${s.article} ${s.even}`} data-layout="notebook" data-face="geist">
      <RunningHead
        slug="sap-fieldglass"
        backTo={backTo}
        chapterIds={CHAPTER_IDS}
        chapters={chapters}
        title="SAP Fieldglass"
        ofTotal={position.ofTotal}
      />
      <CaseOpener slug="sap-fieldglass" header={header} glance={glance} />

      {/* ---- 01 Role-based homepage ------------------------------ */}
      <section id="homepage" className={s.chapter} aria-labelledby="homepage-word">
        <ChapterMark total={TOTAL} chapter={chapterById('homepage')}>
          <p className={s.lead}>{homepage.lede}</p>
        </ChapterMark>
        {homepage.boards.map((b, i) => (
          <ClothBoard key={b.caption} board={b} className={i === 0 ? s.board : s.boardNext} />
        ))}
        <Pair kicker={homepage.frameworkLabel} title={homepage.frameworkTitle} className={s.module}>
          <p className={s.body}>{homepage.framework}</p>
        </Pair>
        <ClothBoard board={homepage.widgets} className={s.board} />
      </section>

      {/* ---- 02 Worker management -------------------------------- */}
      <section id="worker" className={s.chapter} aria-labelledby="worker-word">
        <ChapterMark total={TOTAL} chapter={chapterById('worker')}>
          <p className={s.lead}>{worker.lede}</p>
        </ChapterMark>
        <Pair kicker={worker.shiftLabel} title={worker.shiftTitle} className={s.module}>
          <p className={s.body}>{worker.shift}</p>
        </Pair>
        <ClothBoard board={worker.board} className={s.board} />
      </section>

      {/* ---- 03 Worker profile ----------------------------------- */}
      <section id="profile" className={s.chapter} aria-labelledby="profile-word">
        <ChapterMark total={TOTAL} chapter={chapterById('profile')}>
          <p className={s.lead}>{profile.lede}</p>
          <p className={s.body}>{profile.text}</p>
        </ChapterMark>
        <ClothBoard board={profile.board} className={s.board} />
      </section>

      {/* ---- 04 Outcome: the page's one line at poster scale ----- */}
      <section id="outcome" className={s.chapter} aria-labelledby="outcome-word">
        <ChapterMark total={TOTAL} chapter={chapterById('outcome')} />
        {/* The figure on the left page, what it means on the right. */}
        <div className={`${s.row} ${s.posterSpread}`}>
          <div className={s.a}>
            <PosterLine from={outcome.from}>{outcome.figure}</PosterLine>
          </div>
          <div className={s.b}>
            <p className={s.lead}>{outcome.text}</p>
          </div>
        </div>
      </section>

      {/* ---- 05 Reflection --------------------------------------- */}
      <section id="reflection" className={s.chapter} aria-labelledby="reflection-word">
        <ChapterMark total={TOTAL} chapter={chapterById('reflection')} />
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
