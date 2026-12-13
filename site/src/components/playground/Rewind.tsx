import { useEffect } from 'react';
import { mountRewind } from '../../interactions/playground/rewind';

/**
 * Rewind — a finished run, and how far it can be taken back. The strip is the
 * run, each step as wide as the time it took; dragging the handle back undoes
 * steps, as far as the one that can't be undone.
 * The run, its steps and the workspaces are made up, to show the rule.
 */
export default function Rewind() {
  useEffect(() => mountRewind(), []);
  return (
    <article className="tile t-rewind">
      <div className="slot">
        <div className="plate rewind" id="rewind">
          <section className="rw-card" aria-labelledby="rwHead">
            <header className="rw-head">
              <h3 id="rwHead">Tidy the marketing workspaces</h3>
              <p className="rw-status" id="rwStatus" aria-live="polite">Done · 6 steps · 48 s</p>
              <span className="rw-tag mono">Illustrative</span>
            </header>
            <div className="rw-body">
              <ol className="rw-steps" id="rwSteps" aria-label="What the agent did"></ol>
              <div className="rw-world">
                <p className="rw-cap mono"><span>Workspaces</span><span>People</span></p>
                <ul className="rw-rows" id="rwRows" role="list"></ul>
                <p className="rw-mail" id="rwMail"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.8" y="3.3" width="12.4" height="9.4" rx="1.8" /><path d="M2.6 4.8 8 8.8l5.4-4" /></svg>Heads-up sent to 3 owners</p>
              </div>
            </div>
            <div className="rw-rail">
              <div className="rw-track" id="rwTrack">
                <i className="rw-stop" id="rwStop" aria-hidden="true"></i>
                <div className="rw-handle" id="rwHandle" role="slider" tabIndex={0} aria-label="Rewind the run, step by step" aria-valuemin={2} aria-valuemax={6} aria-valuenow={6}><svg id="rwFace" viewBox="0 0 40 40" aria-hidden="true"></svg><span className="rw-hint mono" aria-hidden="true">← Drag back</span></div>
              </div>
              <p className="rw-ends mono" aria-hidden="true"><span>0 s</span><span className="rw-stop-l" id="rwStopL">Email sent</span><span>48 s</span></p>
            </div>
          </section>
          <p className="hold-foot mono"><span>Each step is as wide as the time it took · the hatched part can’t be taken back</span><button type="button" className="ap-reset" id="rwReset">Run again</button></p>
        </div>
      </div>
      <p className="cap"><b>Rewind</b><span className="mono">Interaction · 2026</span></p>
    </article>
  );
}
