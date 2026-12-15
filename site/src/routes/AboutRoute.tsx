import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import Grain from '../components/shared/Grain';
import ClothBoard from '../components/project/ClothBoard';
import ScreenInspector from '../components/project/ScreenInspector';
import { ChapterMark, Entry } from '../components/project/NotebookCase';
import SitePlan from '../components/about/SitePlan';
import KitFooter from '../components/about/KitFooter';
import { chapters, glance, offClock, opener, plan, portrait, words } from '../data/about';
import { LetterField } from '../interactions/letterField';
import { useRunningHead } from '../interactions/useRunningHead';
import s from '../components/project/NotebookCase.module.css';
import styles from './AboutRoute.module.css';

const CHAPTER_IDS = chapters.map((c) => c.id);
const TOTAL = chapters.length;
const SF_TIME = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
/** The title's letters are all in by now (the rise, and the last letter's delay). */
const TITLE_IN_MS = 1700;

/** San Francisco time in the running head, the colon breathing, as on the homepage. */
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

/** A line of the title, one span per letter so each can carry its own weight (LetterField). */
function Letters({ text, from }: { text: string; from: number }) {
  return (
    <>
      {[...text].map((c, i) =>
        c === ' ' ? ' ' : (
          <span key={i} className={styles.ch} data-letter style={{ '--i': from + i } as CSSProperties}>{c}</span>
        ),
      )}
    </>
  );
}

/**
 * AboutRoute — /about: who made the notebook.
 *
 * The page is set like a case study (NotebookCase's grid, type and pieces):
 * the title like the homepage's name, with letters that answer the cursor;
 * the portrait on the left page and the words on the right; then two chapters.
 * The first is a drawing, this site as a floor plan, whose rooms are its
 * pages (SitePlan). The second is three photographs on boards, which enlarge
 * as a case study's screens do. The foot is a kit to build (KitFooter).
 */
export default function AboutRoute() {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const active = useRunningHead(CHAPTER_IDS);
  const current = chapters.find((c) => c.id === active) ?? null;

  // The site holds the document still (global.css); this page scrolls with it.
  useEffect(() => {
    const html = document.documentElement.style, body = document.body.style;
    const prev = [html.overflow, body.overflow];
    html.overflow = 'auto'; body.overflow = 'auto';
    window.scrollTo(0, 0);
    return () => { [html.overflow, body.overflow] = prev; };
  }, []);

  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;
    const field = new LetterField(title, TITLE_IN_MS);
    return () => field.destroy();
  }, []);

  return (
    <ScreenInspector ground="vellum">
      <div className={styles.page}>
        <Grain />
        <article className={s.article} data-layout="notebook">
          <div className={s.head} data-running-head>
            <div className={s.headRow}>
              <Link to="/" className={s.back}>
                <span aria-hidden="true">←</span> Home
              </Link>
              <p className={s.headChapter} aria-hidden="true">
                <span key={current?.id ?? 'opener'} className={s.headSwap}>
                  {current ? `${current.n} · ${current.word}` : 'About'}
                </span>
              </p>
              <p className={s.headRight}><LocalTime /></p>
            </div>
          </div>

          <header className={s.opener}>
            <div className={s.titleBlock}>
              <h1 ref={titleRef} className={s.title} aria-label={`${opener.title.roman} ${opener.title.italic}`}>
                <span className={`${s.titleRoman} ${styles.titleLine}`} aria-hidden="true">
                  <Letters text={opener.title.roman} from={0} />
                </span>
                <span className={`${s.titleItalic} ${styles.titleLine}`} aria-hidden="true">
                  <Letters text={opener.title.italic} from={opener.title.roman.length} />
                </span>
              </h1>
              <p className={s.subtitle}>{opener.subtitle}</p>
            </div>

            <dl className={s.facts}>
              {opener.facts.map((f) => (
                <div key={f.label} className={s.fact}>
                  <dt>{f.label}</dt>
                  <dd>
                    {f.href ? (
                      <a href={f.href} className={s.factLink}>
                        {f.value} <span aria-hidden="true">↗</span>
                      </a>
                    ) : (
                      f.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </header>

          {/* The portrait on the left page; what I do, and four short answers, on the right. */}
          <div className={`${s.row} ${styles.spread}`}>
            <div className={s.a}>
              <ClothBoard board={portrait} eager />
            </div>
            <div className={`${s.b} ${styles.words}`}>
              <div>
                <p className={s.lead}>{words.lead}</p>
                <p className={`${s.body} ${styles.point}`}>
                  {words.point.text}{' '}
                  <Link to={words.point.link.to} className={s.inlineLink}>
                    {words.point.link.label} <span aria-hidden="true">→</span>
                  </Link>
                </p>
              </div>
              <dl className={styles.ledger}>
                {glance.map((g) => (
                  <div key={g.label} className={styles.ledgerItem}>
                    <dt>{g.label}</dt>
                    <dd>{g.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* ---- 01 Floor plans ------------------------------------- */}
          <section id="plan" className={s.chapter} aria-labelledby="plan-word">
            <ChapterMark total={TOTAL} chapter={chapters[0]}>
              <p className={s.lead}>{plan.text}</p>
              <Entry label={plan.note.label} text={plan.note.text} />
            </ChapterMark>
            <SitePlan caption={plan.caption} />
          </section>

          {/* ---- 02 Off the clock ----------------------------------- */}
          <section id="off" className={s.chapter} aria-labelledby="off-word">
            <ChapterMark total={TOTAL} chapter={chapters[1]} />
            <div className={styles.trio}>
              {offClock.map((b) => (
                <ClothBoard key={b.caption} board={b} />
              ))}
            </div>
          </section>
        </article>
      </div>
      <KitFooter />
    </ScreenInspector>
  );
}
