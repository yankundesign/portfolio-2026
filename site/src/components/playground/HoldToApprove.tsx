import { useEffect } from 'react';
import { mountHold } from '../../interactions/playground/hold';

/**
 * Hold to approve — a working approval queue at its real size. The approve
 * button is held, not clicked, and one rule sets how long:
 * 0.45 s × (1 + log₁₀ n), doubled when it can't be undone.
 * The four requests are made up, to show the rule, and say so.
 */
export default function HoldToApprove() {
  useEffect(() => mountHold(), []);
  return (
    <article className="tile t-hold">
      <div className="slot">
        <div className="plate hold" id="hold">
          <section className="ap" aria-labelledby="holdHead">
            <header className="ap-head">
              <h3 id="holdHead">Waiting for you</h3>
              <span className="ap-n" id="holdN" aria-label="4 requests waiting">4</span>
              <span className="ap-tag mono">Illustrative</span>
            </header>
            <ul id="holdList" role="list"></ul>
          </section>
          <p className="hold-foot mono"><span>Hold = 0.45 s × (1 + log₁₀ n) · doubled if it can’t be undone</span><button type="button" className="ap-reset" id="holdReset" data-off tabIndex={-1}>Ask again</button></p>
        </div>
      </div>
      <p className="cap"><b>Hold to approve</b><span className="mono">Interaction · 2026</span></p>
    </article>
  );
}
