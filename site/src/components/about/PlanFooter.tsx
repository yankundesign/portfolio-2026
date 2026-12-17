import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { foot } from '../../data/about';
import { StandsUp, type StandsUpState } from '../../interactions/standsUp';
import { useReducedMotion } from '../../interactions/useReducedMotion';
import styles from './PlanFooter.module.css';

/**
 * PlanFooter — the About page's foot. HELLO is a floor plan; when the foot
 * arrives it stands up, and the cursor is the lamp over it (StandsUp, in
 * interactions/standsUp.ts). Nothing has to be clicked: one click, anywhere on
 * the model or on the button, turns the lights off.
 *
 * “Say hello”, the email and the résumé are links from the start. Without
 * WebGL 2 the foot is those links on the same ground.
 */
export default function PlanFooter() {
  const hostRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<StandsUp | null>(null);
  const reducedMotion = useReducedMotion();
  const [state, setState] = useState<StandsUpState>({ phase: 'plan', seconds: 0 });
  const [dark, setDark] = useState(false);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    const host = hostRef.current, stage = stageRef.current;
    if (!host || !stage) return;
    const model = new StandsUp({ host, stage, cat: foot.cat, reducedMotion, onState: setState, onFail: () => { setFlat(true); setDark(false); } });
    modelRef.current = model;
    return () => { model.destroy(); modelRef.current = null; };
  }, [reducedMotion]);

  useEffect(() => { modelRef.current?.setDark(dark); }, [dark, reducedMotion]);

  const onStageClick = (e: MouseEvent) => {
    if (!flat && !(e.target as HTMLElement).closest('a, button')) setDark((d) => !d);
  };

  return (
    <footer ref={hostRef} className={styles.foot} data-night={dark || undefined} data-flat={flat || undefined}>
      <div className={styles.wrap}>
        {!flat && (
          <div className={styles.row}>
            <p>{foot.label}</p>
            <p className={styles.read}>
              {state.phase === 'plan' || (reducedMotion && state.phase === 'rising') ? (
                foot.read.plan
              ) : reducedMotion ? (
                foot.read.still
              ) : state.phase === 'rising' ? (
                <>{foot.read.rising} <b>{state.seconds.toFixed(1)} s</b></>
              ) : (
                <>{foot.read.standing[0]} <b>{state.seconds.toFixed(1)} s</b>{foot.read.standing[1]}</>
              )}
            </p>
          </div>
        )}

        <div ref={stageRef} className={styles.stage} onClick={onStageClick}>
          <div className={styles.ends}>
            <a className={styles.say} href={`mailto:${foot.email}`} aria-label={`${foot.line}: write to ${foot.email}`}>
              {foot.line} <span aria-hidden="true">→</span>
            </a>
            {!flat && (
              <button type="button" className={styles.link} onClick={() => setDark((d) => !d)}>
                {dark ? 'Lights on' : 'Lights off'}
              </button>
            )}
          </div>
        </div>

        <div className={styles.row}>
          <p className={styles.links}>
            <a className={styles.link} href={`mailto:${foot.email}`}>{foot.email}</a>
            <a className={styles.link} href={foot.resume}>Résumé, PDF <span aria-hidden="true">↗</span></a>
          </p>
          <p className={styles.colophon}>
            Field notebook · About <span aria-hidden="true">·</span> Typeset in Fraunces, Geist &amp; JetBrains Mono
          </p>
        </div>
      </div>
    </footer>
  );
}
