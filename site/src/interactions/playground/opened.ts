import { $, $$, narrow, reduced, Scope, stage } from './kit';

interface Opened { slot: HTMLElement; plate: HTMLElement | null; btn: HTMLElement; closing: boolean }

/**
 * One thing, opened.
 *
 * The picture is lifted out of its place on the wall and grows to the stage
 * (one move, its own frame); the ledger and the stage's ground come up under
 * it, with more of the thing below. Closing sends it back to its place. The
 * recognitions have no picture to lift: their six messages come up at length.
 */
export function mountOpened(pg: HTMLElement): { close: () => void; end: () => void } {
  const life = new Scope();
  const detail = $('#detail'), dMedia = $('#dMedia'), dStage = $('#dStage'), ledger = $('.d-ledger', detail), closeBtn = $('#dClose');
  const fades = $$('.d-fade', detail);
  let opened: Opened | null = null, fading: Animation[] = [];
  const plain = () => reduced() || narrow();

  function fade(to: number, ms: number) {
    fading.forEach((a) => a.cancel());
    fading = (plain() ? [detail] : fades).map((el) => el.animate([{ opacity: 1 - to }, { opacity: to }], { duration: ms, easing: 'ease-out', fill: 'forwards' }));
  }

  function open(tile: HTMLElement) {
    if (opened || !stage.live) return;
    const slot = $('.slot', tile), plate = tile.dataset.ar ? $('.plate', slot) : null, btn = $('.open, .chat-more', tile);
    const from = plate?.getBoundingClientRect();
    detail.dataset.for = tile.dataset.detail ?? '';
    detail.setAttribute('aria-label', $('.cap b', tile).textContent ?? 'Details');
    dStage.style.setProperty('--ar', tile.dataset.ar === 'auto' && from ? (from.width / from.height).toFixed(4) : tile.dataset.ar || '1.7778');
    detail.hidden = false;
    dStage.scrollTop = 0; ledger.scrollTop = 0;
    if (plate) { slot.dataset.out = ''; dMedia.appendChild(plate); }
    opened = { slot, plate, btn, closing: false };
    pg.inert = true;
    fade(1, plain() ? 240 : 360);
    if (plate && from && !plain()) {
      const to = plate.getBoundingClientRect();
      plate.animate([
        { transformOrigin: '0 0', transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})` },
        { transformOrigin: '0 0', transform: 'none' },
      ], { duration: 560, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
    stage.set({ opened: true });
    closeBtn.focus({ preventScroll: true });
  }

  /** The picture goes back to its slot, and the wall is the page again. */
  function restore(o: Opened) {
    if (o.plate) { o.slot.appendChild(o.plate); delete o.slot.dataset.out; }
    detail.hidden = true; pg.inert = false; opened = null;
  }

  function close() {
    if (!opened || opened.closing) return;
    const o = opened, { slot, plate } = o;
    o.closing = true;
    const done = () => {
      restore(o);
      stage.set({ opened: false });
      o.btn.focus({ preventScroll: true });
    };
    fade(0, 260);
    // Only from the top of the stage does the picture go back to its place; further down, it changes plainly.
    if (!plate || plain() || dStage.scrollTop > 8) {
      if (plate && !plain()) plate.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' });
      life.later(done, 260);
      return;
    }
    const from = plate.getBoundingClientRect(), to = slot.getBoundingClientRect();
    const back = plate.animate([
      { transformOrigin: '0 0', transform: 'none' },
      { transformOrigin: '0 0', transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width})` },
    ], { duration: 460, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
    back.onfinish = () => { done(); back.cancel(); };
  }

  // A tile's picture, the messages' “Read all six”, and any one message open it.
  life.on(pg, 'click', (e) => {
    const hit = e.target instanceof Element ? e.target.closest('.open, .chat-more, .chat-log button.bubble') : null;
    const tile = hit?.closest<HTMLElement>('.tile[data-detail]');
    if (tile) open(tile);
  });
  life.on(closeBtn, 'click', close);
  life.on(dStage, 'click', (e) => { if (e.target === dStage) close(); });
  life.add(() => {
    fading.forEach((a) => a.cancel());
    if (opened) { restore(opened); stage.opened = false; }
  });
  return { close, end: life.end };
}
