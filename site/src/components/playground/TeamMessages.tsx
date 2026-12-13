import { useEffect } from 'react';
import { mountMessages } from '../../interactions/playground/messages';

/**
 * The team — six recognitions from colleagues, as the messages they are. They
 * arrive one at a time; any of them opens all six at length. The words are in
 * data/playground.ts; `mountMessages` fills the log.
 *
 * STAND-IN COPY: the heading is Yankun's to write.
 */
export default function TeamMessages() {
  useEffect(() => mountMessages(), []);
  return (
    <article className="tile t-team" data-detail="team">
      <div className="slot">
        <div className="plate chat" id="chat">
          {/* STAND-IN COPY: the heading is Yankun's to write. */}
          <header className="chat-head"><p className="chat-title">What colleagues wrote to me</p><span className="chat-sub">6 recognitions · Webex, 2025</span></header>
          <ol className="chat-log" id="chatLog" aria-label="Recognitions from colleagues" tabIndex={0}></ol>
          <button type="button" className="chat-more" id="chatMore">Read all six in full <span className="go" aria-hidden="true">→</span></button>
        </div>
      </div>
      <p className="cap"><b>I helped the team become AI-first</b><span className="mono">2025</span></p>
    </article>
  );
}
