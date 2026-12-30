import { useEffect, useState, type CSSProperties } from 'react';
import { useInView } from '../../interactions/useInView';
import { useReducedMotion } from '../../interactions/useReducedMotion';
import s from './NotebookCase.module.css';
import f from './PixelAndPropFigures.module.css';
import LiveBoard from './LiveBoard';

export interface Way { says: string; code?: boolean; gets: string }

/** Ways — one request, said three ways, each more exact than the last: what is said, and what an agent gets from it. */
export function Ways({ ways }: { ways: readonly Way[] }) {
  return (
    <ol className={`${s.row} ${f.ways}`} aria-label="One request, said three ways, each more exact than the last">
      {ways.map((way) => (
        <li key={way.says}>
          <p className={f.says} data-quote={way.code ? undefined : ''}>{way.code ? <code>{way.says}</code> : <>“{way.says}”</>}</p>
          <p className={f.gets}>{way.gets}</p>
        </li>
      ))}
    </ol>
  );
}

export interface SaidTerm { id: string; said: string; term: string }
const DWELL_MS = 5200;

/** Said — five complaints, and the word for each. The logo beside them acts out the one that is up; its rule inks for as long as it is. */
export function Said({ terms, label }: { terms: readonly SaidTerm[]; label: string }) {
  const reduced = useReducedMotion();
  const [now, setNow] = useState(0);
  const [held, setHeld] = useState(false);
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.35, once: false, rootMargin: '0px' });
  const running = inView && !held && !reduced;
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setNow((i) => (i + 1) % terms.length), DWELL_MS);
    return () => window.clearTimeout(timer);
  }, [running, now, terms.length]);
  const hold = (i: number) => { setHeld(true); setNow(i); };
  return (
    <div ref={ref} className={`${s.row} ${f.said}`}>
      <ol
        className={`${s.a} ${f.saidList}`}
        style={{ '--dwell': `${DWELL_MS}ms` } as CSSProperties}
        onPointerLeave={() => setHeld(false)}
        onBlur={() => setHeld(false)}
      >
        {terms.map((t, i) => (
          <li key={t.id}>
            <button
              type="button"
              className={f.saidRow}
              aria-pressed={i === now}
              data-now={i === now || undefined}
              data-run={(i === now && running) || undefined}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') hold(i); }}
              onFocus={() => hold(i)}
              onClick={() => hold(i)}
            >
              <span className={f.saidWords}>“{t.said}”</span>
              <code className={f.saidTerm}>{t.term}</code>
            </button>
          </li>
        ))}
      </ol>
      <div className={s.b}>
        <LiveBoard solo="logo" label={label} term={terms[now]?.id} />
      </div>
    </div>
  );
}
