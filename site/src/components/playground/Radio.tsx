import { Link } from 'react-router';
import RadioReceiver from './RadioReceiver';

/** History state on /radio: it was opened from the wall, so back is back. */
export interface RadioState { fromPlayground?: boolean }

const FROM_WALL: RadioState = { fromPlayground: true };

/** Radio — the receiver on the playground's wall. It has a page to itself at /radio. */
export default function Radio() {
  return (
    <article className="tile t-radio">
      <div className="slot">
        <RadioReceiver />
      </div>
      <p className="cap"><b>Radio</b><Link className="mono" to="/radio" state={FROM_WALL}>Full page →</Link></p>
    </article>
  );
}
