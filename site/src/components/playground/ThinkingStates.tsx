import { useEffect } from 'react';
import { mountThinking } from '../../interactions/playground/thinking';

/**
 * Thinking states — an agent's six states (reading, planning, waiting on you,
 * acting, stuck, done) worn by one character in ink. Its body is one closed
 * curve and each state has a silhouette of its own; it is drawn with a brush,
 * or cut out (the two swatches). Left alone it plays the run; the dock holds
 * the six. Drawn each frame by `mountThinking`.
 *
 * STAND-IN COPY: the six one-line descriptions (in thinking.ts).
 */
export default function ThinkingStates() {
  useEffect(() => mountThinking(), []);
  return (
    <article className="tile t-think">
      <div className="slot">
        <div className="plate think" id="think" data-draw="brush">
          {/* The brush's edge: turbulence nudges the brushed line. */}
          <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><defs><filter id="thinkRough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="4" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G" /></filter></defs></svg>
          <div className="th-col">
            <section className="th-card" aria-label="An agent, and the state it is in">
              <div className="th-draw" role="group" aria-label="How it is drawn">
                <button type="button" data-draw="brush" aria-pressed="true" aria-label="Drawn with a brush" title="Brush"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.02 4.66A5.2 5.2 0 1 1 2.88 7.1" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg></button>
                <button type="button" data-draw="cut" aria-pressed="false" aria-label="Cut from ink" title="Cut-out"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.6" fill="currentColor" /></svg></button>
              </div>
              <svg className="th-face" id="thinkFace" viewBox="0 0 200 200" aria-hidden="true"></svg>
              <h3 className="th-name" id="thinkName"></h3>
              <p className="th-line" id="thinkLine"></p>
              <div className="th-slot"><span className="th-ix mono" id="thinkIx"></span><button type="button" className="th-act" id="thinkAct" hidden></button></div>
            </section>
            <div className="th-dock" id="thinkDock" role="group" aria-label="The six states"><span className="th-hi" aria-hidden="true"></span></div>
          </div>
          <p className="think-foot mono">One curve · six silhouettes</p>
        </div>
      </div>
      <p className="cap"><b>Thinking states</b><span className="mono">Interaction · 2026</span></p>
    </article>
  );
}
