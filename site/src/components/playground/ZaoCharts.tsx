/**
 * ZAO charts — six recordings from the design system's gallery, three to a
 * frame, each cut to its own card (`mountRecordings`).
 */
export default function ZaoCharts() {
  return (
    <article className="tile t-zao" data-detail="zao" data-ar="auto">
      <div className="slot">
        <figure className="plate zao" id="zaoPlate" aria-label="ZAO charts: six recordings of the charts being inspected">
          <div className="z-cell" id="zaoA"></div>
          <div className="z-cell" id="zaoB"></div>
          <button type="button" className="open" aria-label="Open ZAO charts"></button>
          <button type="button" className="toggle">Pause</button>
        </figure>
      </div>
      <p className="cap"><b>ZAO charts</b><span className="mono">Data viz · 2026</span></p>
    </article>
  );
}
