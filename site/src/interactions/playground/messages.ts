import { RECOGNITIONS, type Recognition } from '../../data/playground';
import { silhouette } from './inky';
import { $, reduced, Scope, stage } from './kit';

/**
 * What colleagues wrote
 *
 * Six recognitions, as the messages they are. On the wall each is a bubble with
 * its title and one line; opened, each is given at length. Arriving, they come
 * in one at a time, each after a moment of typing, and the log follows the
 * newest unless the reader has scrolled back. */
export function mountMessages(): () => void {
  const life = new Scope();
  const log = $('#chatLog');
  log.textContent = '';
  // Faces: a silhouette, 38 units across, with eyes and a mouth. Which face goes with which message is by what it says.
  const EYES: Record<string, string> = {
    happy: '<path class="s" d="M10.2 17.2q2.6-3.4 5.2 0M22.6 17.2q2.6-3.4 5.2 0" />',
    wide: '<circle class="f" cx="13" cy="16.4" r="2.5" /><circle class="f" cx="25" cy="16.4" r="2.5" /><path class="s" d="M10.4 11.2q2.6-1.6 5.2 0M22.4 11.2q2.6-1.6 5.2 0" />',
    star: [13, 25].map((x) => `<path class="f" d="M${x} 12.6l1.15 2.65 2.65 1.15-2.65 1.15L${x} 20.2l-1.15-2.65-2.65-1.15 2.65-1.15z" />`).join(''),
    wink: '<circle class="f" cx="13" cy="16.4" r="2.2" /><path class="s" d="M22.4 16.8q2.6-2.4 5.2 0" />',
    dots: '<circle class="f" cx="13" cy="16.4" r="2.2" /><circle class="f" cx="25" cy="16.4" r="2.2" />',
  };
  const MOUTH: Record<string, string> = {
    smile: '<path class="s" d="M12.6 23.4q6.4 5.6 12.8 0" />',
    grin: '<path class="f" d="M12 22.6h14a7 6.6 0 0 1-14 0z" />',
    kiss: '<circle class="f" cx="19" cy="25" r="2.3" /><path class="f" d="M29.6 21.6c1-1.5 3.1-.3 2 1.4l-2 2.3-2-2.3c-1.1-1.7 1-2.9 2-1.4z" />',
    wow: '<ellipse class="f" cx="19" cy="25.2" rx="2.6" ry="3.2" />',
  };
  const FACES: [string, string, string, number][] = [['brush', 'happy', 'grin', 3], ['cut', 'wide', 'smile', 1], ['brush', 'star', 'grin', 5], ['brush', 'wink', 'smile', 0], ['cut', 'happy', 'kiss', 2], ['brush', 'wide', 'wow', 4]];   // how it is drawn, eyes, mouth, silhouette
  const face = (i: number) => { const [how, e, m, k] = FACES[i % FACES.length]; return `<span class="face ${how}" style="--i:${i}" aria-hidden="true"><svg viewBox="0 0 38 38"><path class="sil" pathLength="100" d="${silhouette(k, 19, 19.6, 17)}" /><g class="eyes">${EYES[e]}</g>${MOUTH[m]}</svg></span>`; };
  const STAR = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 .4l1.4 3 3.2.4-2.4 2.2.7 3.2L5 7.6 2.1 9.2l.7-3.2L.4 3.8l3.2-.4z" /></svg>';
  const item = (m: Recognition, i: number, tag: 'div' | 'button', text: string) => `<li class="msg">${face(i)}<div class="msg-body"><p class="who mono">${m.who || 'Colleague'}</p><${tag} class="bubble"${tag === 'button' ? ' type="button"' : ''}><b>${m.title}</b><span class="q">${text}</span><span class="react">${STAR}${m.award}</span></${tag}></div></li>`;
  $('#dTeam').innerHTML = RECOGNITIONS.map((m, i) => item(m, i, 'div', m.full)).join('');
  let started = false, follow = true;
  life.on(log, 'scroll', () => { follow = log.scrollHeight - log.scrollTop - log.clientHeight < 40; }, { passive: true });
  const toEnd = () => { if (follow) log.scrollTo({ top: log.scrollHeight, behavior: reduced() ? 'auto' : 'smooth' }); };
  function add(m: Recognition, i: number): HTMLElement {
    log.insertAdjacentHTML('beforeend', item(m, i, 'button', m.line));
    return log.lastElementChild as HTMLElement;
  }
  function next(i: number) {
    if (i >= RECOGNITIONS.length) return;
    log.insertAdjacentHTML('beforeend', `<li class="msg typing in">${face(i)}<div class="msg-body"><span class="bubble"><i></i><i></i><i></i></span></div></li>`);
    const dots = log.lastElementChild as HTMLElement;
    toEnd();
    life.later(() => {
      dots.remove();
      const li = add(RECOGNITIONS[i], i);
      li.classList.add('in'); $('.face', li).style.animation = 'none';   // the face is already here: it was typing
      toEnd();
      life.later(() => next(i + 1), 1500);
    }, 1000);
  }
  function arrive() {
    if (started || !stage.live) return;
    const r = log.getBoundingClientRect();
    if (r.top > innerHeight * 0.85 || r.bottom < innerHeight * 0.15) return;
    started = true;
    if (reduced()) { RECOGNITIONS.forEach(add); return; }
    life.later(() => next(0), 500);
  }
  // The page scrolls in the window, or in its own frame when it lies over the notebook: hear both.
  life.on(window, 'scroll', arrive, { passive: true, capture: true });
  life.add(stage.watch(arrive));
  arrive();
  return life.end;
}
