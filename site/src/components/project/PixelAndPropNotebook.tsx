import ClothBoard from './ClothBoard';
import ScreenInspector from './ScreenInspector';
import LiveBoard from './LiveBoard';
import { Said, Ways } from './PixelAndPropFigures';
import { CaseEnd, CaseOpener, ChapterMark, Entry, RunningHead } from './NotebookCase';
import { contents } from '../../data/projects';
import { casePosition, type Chapter } from '../../data/notebookCase';
import {
  REPO, SITE, chapters, close, credits, glance, header, lesson, sheets, terms, tiles, who, word,
} from '../../data/pixelAndPropNotebook';
import s from './NotebookCase.module.css';
import f from './PixelAndPropFigures.module.css';

export interface PixelAndPropNotebookProps {
  /** Where "← Works" goes: the works page. */
  backTo: string;
}

const SLUG = 'pixel-and-prop';
const CHAPTER_IDS = chapters.map((c) => c.id);
const TOTAL = chapters.length;
const chapterById = (id: string) => chapters.find((c) => c.id === id) as Chapter;
const position = casePosition(SLUG, contents);

/**
 * Pixel & Prop — a glossary of interface details, in the notebook layout
 * (NotebookCase.tsx), on Vellum, with the even setting and Geist.
 *
 * The product is a set of running demos, so the page is too, and it is short: a
 * chapter is one claim and the product proving it. Three boards are the site
 * itself with one demo showing (LiveBoard); two are recordings of it in use.
 */
export default function PixelAndPropNotebook({ backTo }: PixelAndPropNotebookProps) {
  return (
    <ScreenInspector ground="vellum">
      <article className={`${s.article} ${s.even}`} data-layout="notebook" data-face="geist">
        <RunningHead slug={SLUG} backTo={backTo} chapterIds={CHAPTER_IDS} chapters={chapters} title="Pixel & Prop" ofTotal={position.ofTotal} />
        <CaseOpener slug={SLUG} header={header} glance={glance} />

        {/* ---- 01 The word ------------------------------------------ */}
        <section id="word" className={s.chapter} aria-labelledby="word-word">
          <ChapterMark total={TOTAL} chapter={chapterById('word')} />
          <LiveBoard
            solo="menus"
            label="Two menus open under an Options button, over and over. The left one swells from its own middle; the right one grows out of the button."
            caption={word.menus}
            slow
            side={4}
            className={s.board}
          />
          <Ways ways={word.ways} />
        </section>

        {/* ---- 02 The glossary -------------------------------------- */}
        <section id="glossary" className={s.chapter} aria-labelledby="glossary-word">
          <ChapterMark total={TOTAL} chapter={chapterById('glossary')} />
          <Said terms={terms} label="The Pixel & Prop logo. Its ampersand acts out the term that is picked." />
          <ClothBoard board={lesson} className={s.board} />
        </section>

        {/* ---- 03 One blue ------------------------------------------ */}
        <section id="blue" className={s.chapter} aria-labelledby="blue-word">
          <ChapterMark total={TOTAL} chapter={chapterById('blue')} />
          <LiveBoard
            solo="tiles"
            label="Five cards in a row, each running a demo of its term. In each, one thing is blue."
            caption={tiles}
            slow
            side={3}
            className={s.board}
          />
        </section>

        {/* ---- 04 One file ------------------------------------------ */}
        <section id="file" className={s.chapter} aria-labelledby="file-word">
          <ChapterMark total={TOTAL} chapter={chapterById('file')}>
            <p className={s.lead}>{who}</p>
          </ChapterMark>
          <ClothBoard board={sheets} className={s.board} />
          <div className={`${s.row} ${f.close}`}>
            <p className={s.lessonLine}>{close.line}</p>
            <div className={s.b}>
              <p className={f.links}>
                <a href={SITE} className={s.inlineLink} target="_blank" rel="noreferrer">pixelandprop.dev <span aria-hidden="true">↗</span></a>
                <a href={REPO} className={s.inlineLink} target="_blank" rel="noreferrer">The source <span aria-hidden="true">↗</span></a>
              </p>
              <Entry label={close.sourcesLabel} text={close.sources} />
            </div>
          </div>
        </section>

        <CaseEnd credits={credits} next={position.next} ofTotal={position.ofTotal} />
      </article>
    </ScreenInspector>
  );
}
