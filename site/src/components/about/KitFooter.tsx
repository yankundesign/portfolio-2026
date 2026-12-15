import { useEffect, useRef, useState, type CSSProperties } from 'react';
import SpringRule from '../shared/SpringRule';
import { kit } from '../../data/about';
import { KitRunner } from '../../interactions/kitRunner';
import { useReducedMotion } from '../../interactions/useReducedMotion';
import styles from './KitFooter.module.css';

/** The line's letters with their places in it, and the same letters racked in alphabetical order. */
const SLOTS = [...kit.line].map((c, at) => ({ c, at })).filter((p) => p.c !== ' ');
const RACK = [...SLOTS].sort((a, b) => a.c.localeCompare(b.c, 'en', { sensitivity: 'base' }) || a.at - b.at);
const N = RACK.length;
const WORDS = kit.line.split(' ');

/**
 * KitFooter — the About page's foot, on the notebook's navy cloth: the back
 * board, stamped in paper like the cover.
 *
 * It is a kit. The letters of “Say hello” stand on a runner, racked and
 * numbered in alphabetical order; under it the line waits in outline. Snip a
 * part (a click, or Enter) and it goes to its place in the line. With all
 * eight seated the line is built, and it is the link to write to me. The
 * email is also in the foot's last row, for a reader who doesn't play.
 *
 * Positions and flights are KitRunner's (interactions/kitRunner.ts).
 */
export default function KitFooter() {
  const stageRef = useRef<HTMLDivElement>(null);
  const rackRef = useRef<HTMLDivElement>(null);
  const runnerRef = useRef<KitRunner | null>(null);
  const reducedMotion = useReducedMotion();
  const [count, setCount] = useState(0);
  const built = count === N;

  useEffect(() => {
    const stage = stageRef.current, rack = rackRef.current;
    if (!stage || !rack) return;
    const all = <T extends HTMLElement>(sel: string) => Array.from(stage.querySelectorAll<T>(sel));
    const slots = RACK.map((p) => stage.querySelector<HTMLElement>(`[data-slot="${p.at}"]`));
    if (slots.some((el) => !el)) return;
    const runner = new KitRunner(
      { stage, rack, parts: all('[data-part]'), seats: all('[data-seat]'), slots: slots as HTMLElement[] },
      { reducedMotion, onCount: setCount },
    );
    runnerRef.current = runner;
    return () => { runner.destroy(); runnerRef.current = null; setCount(0); };
  }, [reducedMotion]);

  const status = count === 0 ? 'Snip a part' : built ? 'Built. The line is a link now' : 'Keep going';

  return (
    <footer className={styles.foot}>
      <div className={styles.wrap}>
        <div className={styles.top}>
          <p className={styles.mono}>Kit 01 · {kit.line}</p>
          <p className={styles.mono}>
            <span aria-live="polite">
              <span className={styles.count}>{count} / {N}</span> · {status}
            </span>
            {count > 0 && (
              <button type="button" className={styles.again} onClick={() => runnerRef.current?.reset()}>
                Rack them again <span aria-hidden="true">↺</span>
              </button>
            )}
          </p>
        </div>

        <div ref={stageRef} className={styles.stage}>
          {/* The runner: a frame, a rail on the baseline, a number over every part. */}
          <div className={styles.runner} aria-hidden="true">
            <div ref={rackRef} className={styles.rack}>
              {RACK.map((p, i) => (
                <span key={p.at} className={styles.cell}>
                  <span className={styles.no}>{i + 1}</span>
                  <span className={styles.seat} data-seat>
                    {p.c}
                    {i === 0 && <i className={styles.baseline} data-baseline />}
                  </span>
                </span>
              ))}
              <span className={styles.rail} />
              <span className={styles.tag}>
                <b>A</b>
                <span>{N} pcs</span>
              </span>
            </div>
          </div>

          {/* The line, waiting in outline. Built, it is the link. */}
          <a
            className={styles.line}
            href={`mailto:${kit.email}`}
            aria-label={`${kit.line}: write to ${kit.email}`}
            aria-hidden={!built}
            tabIndex={built ? 0 : -1}
          >
            <span className={styles.lineText}>
              {WORDS.map((word, w) => {
                const from = WORDS.slice(0, w).join(' ').length + (w ? 1 : 0);
                return (
                  <span key={from} className={styles.word}>
                    {[...word].map((c, i) => (
                      <span key={i} className={styles.slot} data-slot={from + i}>{c}</span>
                    ))}
                  </span>
                );
              })}
            </span>
          </a>

          {RACK.map((p, i) => (
            <button
              key={p.at}
              type="button"
              className={styles.part}
              data-part
              aria-label={`Snip part ${i + 1}, the letter ${p.c}`}
              style={{ '--at': p.at } as CSSProperties}
              onClick={() => runnerRef.current?.snip(i)}
            >
              <span className={styles.glyph}>{p.c}</span>
            </button>
          ))}
        </div>

        {/* the cover's line, in the cover's paper */}
        <div className={styles.spring}>
          <SpringRule atPageEnd />
        </div>

        <div className={styles.bottom}>
          <p className={styles.links}>
            <a href={`mailto:${kit.email}`}>{kit.email}</a>
            <a href={kit.resume}>Résumé, PDF <span aria-hidden="true">↗</span></a>
          </p>
          <p className={styles.colophon}>
            Field notebook · About <span aria-hidden="true">·</span> Typeset in Fraunces, Geist &amp; JetBrains Mono
          </p>
        </div>
      </div>
    </footer>
  );
}
