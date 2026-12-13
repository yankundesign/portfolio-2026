/**
 * Write Like Webex — one recording of the Figma plugin, as large as the canvas.
 */
export default function WriteLikeWebex() {
  return (
    <article className="tile t-wlw" data-detail="wlw" data-ar="1.8286">
      <div className="slot">
        <figure className="plate wlw" id="wlwPlate">
          <video muted playsInline loop preload="none" poster="/playground/wlw-flow.jpg" src="/playground/wlw-flow.mp4" aria-label="Write Like Webex generating and comparing copy variants from a selected Figma text layer"></video>
          <button type="button" className="open" aria-label="Open Write Like Webex"></button>
          <button type="button" className="toggle">Pause</button>
        </figure>
      </div>
      <p className="cap"><b>Write Like Webex</b><span className="mono">Figma plugin · 2025</span></p>
    </article>
  );
}
