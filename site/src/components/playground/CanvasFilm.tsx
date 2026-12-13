/**
 * Shopping Canvas for AI — the five marketing films, chained, playing in place
 * (`mountRecordings` adds the recordings). Opens to its ledger and stills.
 */
export default function CanvasFilm() {
  return (
    <article className="tile t-canvas" data-detail="canvas" data-ar="1.7778">
      <div className="slot">
        <figure className="plate film" id="film" aria-label="Shopping Canvas for AI, five recordings of the real canvas">
          <button type="button" className="open" aria-label="Open Shopping Canvas for AI"></button>
          <button type="button" className="toggle" id="filmToggle">Pause</button>
        </figure>
      </div>
      <p className="cap"><b>Shopping Canvas for AI</b><span className="mono">MCP app · 2026</span></p>
    </article>
  );
}
