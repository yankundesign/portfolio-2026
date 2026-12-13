/**
 * One thing, opened: a ledger beside the picture, and more of it below
 * (`mountOpened` lifts the picture here and sends it back).
 *
 * The sentences are Yankun's: from the Shopping Canvas's README, the earlier
 * Build with AI page, and ZAO's data-visualization notes. Nothing here is new copy.
 */
export default function Opened() {
  return (
    <div className="detail" id="detail" role="dialog" aria-modal="true" aria-label="Details" hidden>
      <div className="d-ledger d-fade">
        <button type="button" className="d-close mono" id="dClose"><i aria-hidden="true">←</i> Playground</button>
        <section data-for="canvas">
          <h2>Shopping Canvas for AI</h2>
          <p className="read">A canvas beside the chat that an AI agent fills with product cards while it shops for you.</p>
          <dl className="facts"><div><dt>Kind</dt><dd>MCP app</dd></div><div><dt>Runs in</dt><dd>Claude and ChatGPT</dd></div><div><dt>Year</dt><dd>2026</dd></div></dl>
          <dl className="notes">
            <div><dt>What you do</dt><dd>You arrange the cards, point at them by selecting, leave requests for the agent (“Wide fit?”, “one more, but cheaper”), and pull finalists up to compare side by side.</dd></div>
            <div><dt>What it does</dt><dd>The agent sees what you selected and answers on the cards.</dd></div>
            <div><dt>The question</dt><dd>With a canvas beside the chat, do people point and leave requests instead of writing prompts?</dd></div>
          </dl>
          <p className="links mono"><a href="https://shopping-canvas.onrender.com" target="_blank" rel="noopener">Try it ↗</a><a href="https://github.com/yankundesign/ai-shopping-canvas" target="_blank" rel="noopener">GitHub ↗</a></p>
        </section>
        <section data-for="wlw">
          <h2>Write Like Webex</h2>
          <p className="read">A Figma plugin that rewrites UI copy to match Webex voice and tone directly inside the design workflow.</p>
          <dl className="facts"><div><dt>Kind</dt><dd>Figma plugin</dd></div><div><dt>Tried by</dt><dd>56 designers</dd></div><div><dt>Year</dt><dd>2025</dd></div></dl>
          <dl className="notes">
            <div><dt>Problem</dt><dd>Webex design team lost dedicated content design support.</dd></div>
            <div><dt>Need</dt><dd>Designers needed a fast way to explore variants while respecting UI constraints.</dd></div>
            <div><dt>Learning</dt><dd>A structured guideline spec beats a giant prompt for consistency.</dd></div>
          </dl>
        </section>
        {/* Sentences from design-system/docs/data-visualization.md. */}
        <section data-for="zao">
          <h2>ZAO charts</h2>
          <p className="read">ZAO charts are quiet instruments. They are complete at rest, exact when inspected, and they move only when their data moves.</p>
          <dl className="facts"><div><dt>Kind</dt><dd>Design system</dd></div><div><dt>Here</dt><dd>6 charts, recorded</dd></div><div><dt>Year</dt><dd>2026</dd></div></dl>
          <dl className="notes">
            <div><dt>One stroke per datum</dt><dd>Draw thin strokes only when each one is a real observation, a bin, or one part of a whole.</dd></div>
            <div><dt>Four slots around the plot</dt><dd>Inspection writes into the readout; there is no floating tooltip.</dd></div>
            <div><dt>One accent square</dt><dd>Mark the value that matters most.</dd></div>
            <div><dt>Motion only from data</dt><dd>Charts are still at rest and never loop.</dd></div>
          </dl>
          <p className="links mono"><a href="https://zaoui.dev/" target="_blank" rel="noopener">zaoui.dev ↗</a></p>
        </section>
        <section data-for="team">
          <h2>I helped the team become AI-first</h2>
          <p className="read">I shared what I was learning, helped teammates understand vibe coding, and turned AI experiments into examples the team could react to.</p>
          <dl className="facts"><div><dt>Recognitions</dt><dd>6, from colleagues</dd></div><div><dt>Where</dt><dd>Cisco Webex</dd></div><div><dt>Year</dt><dd>2025</dd></div></dl>
          <dl className="notes">
            <div><dt>What changed</dt><dd>Made AI prototyping approachable for designers who were curious but unsure where to start.</dd></div>
            <div><dt>How</dt><dd>Shared working examples instead of abstract AI opinions.</dd></div>
          </dl>
        </section>
      </div>
      <div className="d-veil d-fade" aria-hidden="true"></div>
      <div className="d-stage" id="dStage">
        <div className="d-media" id="dMedia"></div>
        <div className="strip d-fade" id="strip" data-for="canvas" role="group" aria-label="Scenes"></div>
        <div className="d-more d-fade" data-for="canvas">
          <figure><img src="/playground/more/canvas-deal.jpg" alt="The agent's six finds dealt onto the canvas as cards" loading="lazy" /><figcaption><b>01</b>Ask your agent as usual. What it finds lands beside the chat, as cards.</figcaption></figure>
          <figure><img src="/playground/more/canvas-point.jpg" alt="Cards selected on the canvas to ask about them" loading="lazy" /><figcaption><b>02</b>Select cards and ask. Your agent sees what you see, and points back.</figcaption></figure>
          <figure><img src="/playground/more/canvas-request.jpg" alt="A request left on the canvas for the agent" loading="lazy" /><figcaption><b>03</b>Add a detail like “Wide fit?” and your agent answers it on every card.</figcaption></figure>
          <figure><img src="/playground/more/canvas-finalists.jpg" alt="Finalists pulled up to compare side by side" loading="lazy" /><figcaption><b>04</b>Drag a few cards up and they line up side by side, with what sets each apart.</figcaption></figure>
        </div>
        <div className="d-more d-fade" data-for="wlw">
          <figure className="wide"><img src="/playground/more/wlw-solution.jpg" alt="Write Like Webex solution screen showing intent, tone, audience, generated variants, and apply controls" loading="lazy" /><figcaption><b>01</b>Select a text layer → choose intent/tone/audience → generate 2–3 variants → compare → apply.</figcaption></figure>
          <figure><img src="/playground/more/wlw-guideline.jpg" alt="The guideline system: source documents distilled into a structured guideline specification" loading="lazy" /><figcaption><b>02</b>50 PDFs → distilled into versioned guidelines-v1.json</figcaption></figure>
          <figure><img src="/playground/more/wlw-intro.jpg" alt="Write Like Webex, the Figma plugin in context" loading="lazy" /><figcaption><b>03</b>Figma plugin for Webex voice and tone.</figcaption></figure>
        </div>
        <div className="d-more d-fade" data-for="zao">
          <figure><video muted loop playsInline preload="none" poster="/playground/zao/01-bar-prism.jpg" src="/playground/zao/01-bar-prism.mp4" aria-label="Bar, prism form: recording of a ZAO chart being inspected"></video><figcaption><b>01</b>Which is larger? Bars on a shared baseline, in an explicit order.</figcaption></figure>
          <figure><video muted loop playsInline preload="none" poster="/playground/zao/02-ring.jpg" src="/playground/zao/02-ring.mp4" aria-label="Ring: recording of a ZAO chart being inspected"></video><figcaption><b>02</b>How much of a whole? A capacity ring for one share.</figcaption></figure>
          <figure><video muted loop playsInline preload="none" poster="/playground/zao/03-line.jpg" src="/playground/zao/03-line.mp4" aria-label="Line: recording of a ZAO chart being inspected"></video><figcaption><b>03</b>How did it change? A line on a time axis, with units and a named period.</figcaption></figure>
          <figure><video muted loop playsInline preload="none" poster="/playground/zao/04-heatmap.jpg" src="/playground/zao/04-heatmap.mp4" aria-label="Heatmap: recording of a ZAO chart being inspected"></video><figcaption><b>04</b>When does it happen? A heatmap across two cycles, such as days and hours.</figcaption></figure>
          <figure><video muted loop playsInline preload="none" poster="/playground/zao/05-histogram.jpg" src="/playground/zao/05-histogram.mp4" aria-label="Histogram: recording of a ZAO chart being inspected"></video><figcaption><b>05</b>How is it spread? A histogram with a named bin width.</figcaption></figure>
          <figure><video muted loop playsInline preload="none" poster="/playground/zao/06-bar.jpg" src="/playground/zao/06-bar.mp4" aria-label="Bar: recording of a ZAO chart being inspected"></video><figcaption><b>06</b>Solid for structure, dashed for comparison.</figcaption></figure>
        </div>
        <ol className="d-team d-fade" id="dTeam" data-for="team" aria-label="Six recognitions from colleagues"></ol>
      </div>
    </div>
  );
}
