import { useEffect, useRef, type CSSProperties } from 'react';
import type { Stage } from '../../interactions/playground/kit';
import { mountRadio } from '../../interactions/playground/radio';

export interface RadioReceiverProps {
  /** The page it is on, which says when it may run. The playground, if not given. */
  page?: Stage;
}

/**
 * RadioReceiver — the radio itself, on its ground, with its five materials
 * under it. Three stations on the band, each a different kind of sound; the
 * screen is an oscilloscope and the speaker's dots carry the sound and answer
 * the cursor (`mountRadio`). Sound is off until it is switched on.
 *
 * The same one stands on the playground's wall (Radio) and on /radio.
 */
export default function RadioReceiver({ page }: RadioReceiverProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current ? mountRadio(ref.current, page) : undefined), [page]);
  return (
    <div ref={ref} className="plate radio-stage" id="radioStage">
      <div className="radio" id="radio" data-mat="paper">
        <i className="r-screw" aria-hidden="true"></i><i className="r-screw" aria-hidden="true"></i><i className="r-screw" aria-hidden="true"></i><i className="r-screw" aria-hidden="true"></i>
        <div className="r-speaker" id="rSpeaker" role="button" tabIndex={0} aria-label="The speaker. Tap it"><canvas id="grille" aria-hidden="true"></canvas></div>
        <div className="r-mid">
          <div className="r-screen">
            <div className="r-top"><span>FM</span><span className="r-lamp" id="rLamp" aria-hidden="true"></span><span className="r-say" id="rSay">A voice · the station's intro</span></div>
            <canvas id="scope" role="img" aria-label="The sound on air, drawn as its wave"></canvas>
            <div className="r-read" aria-live="polite"><b id="rFreq">98.6</b><span>MHz</span><span className="r-name" id="rName">Indigo</span><span className="r-meter" id="rMeter" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div>
          </div>
          <div className="r-scale" aria-hidden="true">
            <i className="r-st" style={{ '--at': 0.175 } as CSSProperties}></i><i className="r-st" style={{ '--at': 0.53 } as CSSProperties}></i><i className="r-st" style={{ '--at': 0.815 } as CSSProperties}></i>
            <i className="r-needle"></i><span>88</span><span>92</span><span>96</span><span>100</span><span>104</span><span>108</span>
          </div>
          <div className="r-row">
            <button type="button" className="r-key" data-f="91.5" aria-label="Station 1, Keys, music, 91.5"><b>1</b>Music</button>
            <button type="button" className="r-key" data-f="98.6" aria-label="Station 2, Indigo, a voice, 98.6"><b>2</b>Voice</button>
            <button type="button" className="r-key" data-f="104.3" aria-label="Station 3, Tide, the sea, 104.3"><b>3</b>Sea</button>
          </div>
        </div>
        <div className="r-side">
          <div className="r-dial">
            <svg viewBox="0 0 176 176" aria-hidden="true"><path id="rTicks" /></svg>
            <div className="r-knob" id="rKnob" role="slider" tabIndex={0} aria-label="Tuning, MHz" aria-valuemin={88} aria-valuemax={108} aria-valuenow={98.6}><i></i></div>
          </div>
          <div className="r-ctl"><span id="volLabel">Vol</span><div className="r-fader" id="rVol" role="slider" tabIndex={0} aria-labelledby="volLabel" aria-valuemin={0} aria-valuemax={100} aria-valuenow={70}><i className="r-cap"></i></div></div>
          <div className="r-ctl"><span id="sndLabel">Sound</span><button type="button" className="r-switch" id="rSound" role="switch" aria-checked="false" aria-labelledby="sndLabel"><i></i></button></div>
        </div>
        <span className="r-sheen" aria-hidden="true"></span>
      </div>
      <div className="swatches">
        <span className="mono"><b id="matName">Paper</b> <span id="matNo">01/05</span></span>
        <span className="mono r-hint">Turn the dial · tap the speaker · sound is off until you switch it on</span>
        <div className="sw-row" role="radiogroup" aria-label="Material">
          <button type="button" className="sw" role="radio" aria-checked="true" data-mat="paper" aria-label="Paper"></button>
          <button type="button" className="sw" role="radio" aria-checked="false" data-mat="cloth" aria-label="Cloth"></button>
          <button type="button" className="sw" role="radio" aria-checked="false" data-mat="steel" aria-label="Steel"></button>
          <button type="button" className="sw" role="radio" aria-checked="false" data-mat="blueprint" aria-label="Blueprint"></button>
          <button type="button" className="sw" role="radio" aria-checked="false" data-mat="lacquer" aria-label="Lacquer"></button>
        </div>
      </div>
    </div>
  );
}
