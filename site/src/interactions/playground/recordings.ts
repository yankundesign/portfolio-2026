import { $, $$, reduced, Scope, stage } from './kit';

/** The Shopping Canvas's five films, in the order they play. */
const SCENES: [id: string, name: string][] = [['deal', 'Deal'], ['point', 'Point'], ['request', 'Request'], ['finalists', 'Finalists'], ['craft', 'Craft']];

/** A chart's recording, and the card's own rectangle in the 960 × 720 frame (measured from a frame: the card with its lip). */
type Chart = [id: string, name: string, x0: number, y0: number, cw: number, ch: number];
const CHARTS: Chart[] = [
  ['01-bar-prism', 'Bar, prism form', 31, 112, 894, 513], ['02-ring', 'Ring', 31, 127, 879, 483], ['03-line', 'Line', 31, 94, 894, 549],
  ['04-heatmap', 'Heatmap', 31, 94, 894, 549], ['05-histogram', 'Histogram', 31, 94, 894, 549], ['06-bar', 'Bar', 31, 121, 894, 495],
];

interface Player { sync(): void; resume(): void }

/**
 * The wall's recordings: the Shopping Canvas's five films chained in one
 * frame, Write Like Webex's one, and ZAO's six charts, three to a frame.
 *
 * A recording plays while it is on screen, unless the reader has said
 * otherwise (the Pause key on each frame). With motion reduced nothing plays
 * until asked.
 */
export function mountRecordings(): () => void {
  const life = new Scope();

  function player(plate: HTMLElement, current: () => HTMLVideoElement, toggle: HTMLElement, onPlay?: () => void): Player {
    let seen = false, user: boolean | null = null;
    const wants = () => seen && stage.live && (user === null ? !reduced() : user);
    function sync() {
      const v = current(), play = wants();
      if (play) { v.play().catch(() => {}); onPlay?.(); } else v.pause();
      toggle.textContent = play ? 'Pause' : 'Play';
      plate.toggleAttribute('data-paused', !play && stage.live);
    }
    life.on(toggle, 'click', () => { user = !wants(); sync(); });
    life.seen(plate, 0.4, (on) => { seen = on; sync(); });
    return { sync, resume() { user = null; } };
  }

  /** A recording and its poster: `/playground/<path>.mp4` and `.jpg`. */
  function recording(path: string, label: string): HTMLVideoElement {
    const v = document.createElement('video');
    Object.assign(v, { muted: true, playsInline: true, preload: 'none', poster: `/playground/${path}.jpg`, src: `/playground/${path}.mp4` });
    v.setAttribute('aria-label', label);
    life.add(() => { v.pause(); v.remove(); });
    return v;
  }

  /* The film: five recordings, one after another; the strip under it, in the opened view, is its playhead. */
  const film = (() => {
    const plate = $('#film'), strip = $('#strip'), first = plate.firstElementChild;
    const vids = SCENES.map(([id, name]) => {
      const v = recording(`canvas/${id}`, `${name}: recording of the Shopping Canvas`);
      plate.insertBefore(v, first);
      return v;
    });
    let cur = 0, bar = 0;
    const steps = SCENES.map(([, name], i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'step';
      b.innerHTML = `<i></i><b>${name}</b>`;
      life.on(b, 'click', () => { p.resume(); show(i); });
      strip.appendChild(b);
      life.add(() => b.remove());
      return b;
    });
    const ink = (i: number) => steps[i].firstElementChild as HTMLElement;
    vids[0].classList.add('on');
    function tick() {
      cancelAnimationFrame(bar);
      const v = vids[cur];
      steps[cur].setAttribute('aria-current', 'true');
      if (v.duration) ink(cur).style.transform = `scaleX(${(v.currentTime / v.duration).toFixed(4)})`;
      if (!v.paused) bar = life.frame(tick);
    }
    const p = player(plate, () => vids[cur], $('#filmToggle'), tick);
    function show(i: number) {
      vids[cur].pause(); steps[cur].removeAttribute('aria-current'); ink(cur).style.transform = '';
      const prev = vids[cur];
      cur = i;
      vids[cur].currentTime = 0;
      vids[cur].classList.add('on');
      if (prev !== vids[cur]) life.later(() => prev.classList.remove('on'), 60);   // the next scene's first frame is up before the last one goes
      p.sync();
    }
    vids.forEach((v, i) => life.on(v, 'ended', () => show((i + 1) % vids.length)));
    return p;
  })();

  /* Write Like Webex: one recording. */
  const wlwPlate = $('#wlwPlate');
  const wlw = player(wlwPlate, () => $<HTMLVideoElement>('video', wlwPlate), $('.toggle', wlwPlate));

  /* ZAO charts: six recordings, three to a frame, one after another. Each is cut to its own card. */
  function reel(plate: HTMLElement, cell: HTMLElement, items: Chart[], toggle: HTMLElement): Player {
    const wins = items.map(([id, name, x0, y0, cw, ch]) => {
      const win = document.createElement('div'), v = recording(`zao/${id}`, `${name}: recording of a ZAO chart being inspected`);
      win.className = 'zc';
      win.style.cssText = `--ar:${(cw / ch).toFixed(4)};--x0:${x0};--y0:${y0};--cw:${cw};--chh:${ch}`;
      win.appendChild(v); cell.appendChild(win);
      life.add(() => win.remove());
      return { win, v };
    });
    let cur = 0;
    wins[0].win.classList.add('on');
    const p = player(plate, () => wins[cur].v, toggle);
    wins.forEach(({ v }, i) => life.on(v, 'ended', () => {
      cur = (i + 1) % wins.length;
      wins[cur].v.currentTime = 0; wins[cur].win.classList.add('on'); wins[i].win.classList.remove('on');
      p.sync();
    }));
    return p;
  }
  const zaoPlate = $('#zaoPlate'), zaoToggle = $('.toggle', zaoPlate);
  const zao = [reel(zaoPlate, $('#zaoA'), [CHARTS[0], CHARTS[2], CHARTS[4]], zaoToggle), reel(zaoPlate, $('#zaoB'), [CHARTS[1], CHARTS[3], CHARTS[5]], zaoToggle)];

  // In the opened view the six charts play side by side while they are on screen.
  for (const v of $$<HTMLVideoElement>('.d-more video')) {
    if (reduced()) v.controls = true;
    life.seen(v, 0.35, (on) => { if (on && !reduced()) v.play().catch(() => {}); else v.pause(); });
  }

  const all = [film, wlw, ...zao];
  life.add(stage.watch(() => all.forEach((p) => p.sync())));
  return life.end;
}
