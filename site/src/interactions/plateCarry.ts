import { openingStill } from '../data/caseOpeners';
import { ease, lerp, tween, type Tween } from './motion';

/**
 * PlateCarry — a cover from the works page, carried into its case study and back.
 *
 * One rule: the frame moves, the picture changes inside it. On the works page
 * the frame is the project's cover (WorkCover); a click carries it on, across
 * the change of page, to the case study's opening board. "← Works" carries the
 * board home to the cover.
 *
 * What is carried is a copy of the cover itself, as it was when it was clicked.
 * A cover measures itself by its own width, so the copy is laid out by the
 * carrier's box and stays the same picture at any size.
 *
 * Out, from the works page:
 *   take   the cover is picked up: its copy (in the carrier, which lives
 *          outside the pages) takes its exact place and comes up a little;
 *          the notebook fades. Then the page changes.
 *   land   the case study has its opening board in place. The board starts
 *          at the carrier's box and both fly to where the board belongs, the
 *          carrier by its box in px, the board under
 *          it by transform. One frame loop writes both, so they can't drift
 *          apart (a compositor animation runs ahead of a layout one whenever
 *          the page is busy, and a page that has just mounted is). On the way
 *          the carrier's picture gives way to the board, once the board's own
 *          picture is ready to show.
 *
 * Back, from the top of a case study (the opening board still on screen):
 *   bring  the board is picked up: the carrier takes its place holding a copy
 *          of the board, and the page fades. Then the page changes.
 *   home   the open notebook is back, nothing selected. The carrier flies to
 *          the project's cover while a copy of it comes in over the board;
 *          the cover itself takes over in the frame it lands.
 *
 * Interruptions: a resize, a scroll or the wheel sets everything down at once.
 * If nothing comes for the carrier, it fades. Reduced motion, phones and case
 * studies without an opening board never start a carry.
 */
interface Box { left: number; top: number; width: number; height: number }

/** A cover's corner, in px (WorkCovers.module.css). */
const CORNER = 2;
/** Picked up: how long, and how much larger (about its centre). */
const LIFT_MS = 180;
const LIFT = 0.025;
/** The flight: the notebook's camera curve. It leaves from rest and lands softly. */
const FLY_MS = 780;
const FLY_EASE = ease.push;
/** Flying home is a shorter trip to a small target. */
const HOME_MS = 680;
/** The picture changes on the way, and takes this long. */
const TURN_MS = 340;
/**
 * How far into the flight it starts to: sooner the more the frame grows, so a
 * small cover is never seen as large as the board. A large cover's board is 2.6
 * times its width (0.35), a small one's 5.3 times (0.17).
 */
const turnAt = (cover: Box, board: Box) => 0.9 / (board.width / cover.width);
/** How long the carrier waits for somewhere to land, and for a board's picture. */
const LOST_MS = 900;
/** On the way home, the frames to wait for the works page to be laid out before giving up. */
const HOME_LOOKS = 12;
const PICTURE_MS = 1400;
/** To be carried back, the board's top edge must be on screen, at least this far above the window's foot. */
const SEEN_PX = 120;

/** The frames a carrier stands in its place unseen before it is shown, and the longest it may take over them. */
const READY_FRAMES = 3;
const READY_MS = 160;

const wait = (ms: number) => new Promise<void>((r) => { window.setTimeout(r, ms); });
const boxOf = (r: DOMRect): Box => ({ left: r.left, top: r.top, width: r.width, height: r.height });
const px = (b: Box) => ({ left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` });
const mix = (a: Box, b: Box, e: number): Box => ({
  left: lerp(a.left, b.left, e),
  top: lerp(a.top, b.top, e),
  width: lerp(a.width, b.width, e),
  height: lerp(a.height, b.height, e),
});
/**
 * A board in a frame of another shape: it fills the frame, whole in one
 * direction and cropped evenly in the other. It is never squeezed. `x` and `y`
 * are what is cut off each side, in the board's own px.
 */
const fill = (frame: Box, board: { width: number; height: number }) => {
  const scale = Math.max(frame.width / board.width, frame.height / board.height);
  return { scale, x: (board.width - frame.width / scale) / 2, y: (board.height - frame.height / scale) / 2 };
};
/** What lands and is carried: the board, or on a bare one (a slide with a ground of its own) the slide, at its top left. */
const faceOf = (board: HTMLElement) => board.querySelector<HTMLElement>('[data-face]') ?? board;
const cornerOf = (board: HTMLElement) => parseFloat(getComputedStyle(board.querySelector('[data-face] img') ?? board).borderTopLeftRadius) || 0;
const lifted = (b: Box): Box => ({
  left: b.left - (b.width * LIFT) / 2,
  top: b.top - (b.height * LIFT) / 2,
  width: b.width * (1 + LIFT),
  height: b.height * (1 + LIFT),
});

class PlateCarry {
  private el: HTMLElement | null = null;
  /** The project being carried, and which way. */
  private slug: string | null = null;
  private way: 'out' | 'back' = 'out';
  /** Where it lands: the case study's board (out) or the project's cover (back). */
  private target: HTMLElement | null = null;
  private gone = false;
  /** The size the board was picked up at, on the way back: its copy is laid out at that size. */
  private size = { width: 0, height: 0 };
  private anims: Animation[] = [];
  private flight: Tween | null = null;
  private lost = 0;
  private run = 0;
  private fetched = new Set<string>();

  /** The carrier element (PlateCarrier), mounted once for the whole app. */
  attach(el: HTMLElement | null): void {
    if (!el) this.clear();
    this.el = el;
  }

  /** Does this project's case study open on a board a plate can land on? */
  lands(slug: string): boolean { return slug in openingStill; }

  /** A plate is in the air, or being picked up. */
  get carrying(): boolean { return this.slug !== null; }

  /** Is a plate on its way to this case study? Read once, as its opener mounts. */
  arriving(slug: string): boolean { return this.way === 'out' && this.slug === slug; }

  /** The project whose board is on its way back to the works page, if one is. */
  get returning(): string | null { return this.way === 'back' ? this.slug : null; }

  /** A cover is pointed at: fetch its case study's opening still, so the board is ready to land on. */
  expect(slug: string): void {
    const src = openingStill[slug];
    if (!src || this.fetched.has(src)) return;
    this.fetched.add(src);
    new Image().src = src;
  }

  // ─── out: works page → case study ───

  /**
   * Pick the cover up. `onUp` runs when the carrier has taken its place (the
   * page may let go of it); the promise resolves when the page may change.
   */
  async take(slug: string, cover: HTMLElement, onUp: () => void): Promise<void> {
    const el = this.el;
    if (!el) return;
    this.clear();
    const run = ++this.run;
    this.slug = slug;
    this.way = 'out';

    const settle = this.print(cover);
    Object.assign(el.style, px(boxOf(cover.getBoundingClientRect())));
    el.style.borderRadius = `${CORNER}px`;
    await this.painted(el);
    if (run !== this.run) return;
    settle();
    const from = boxOf(cover.getBoundingClientRect());
    Object.assign(el.style, px(from));
    el.dataset.on = 'plate';
    onUp();
    await this.lift(from);
    if (run !== this.run) return;
    // If no board comes for it, the plate fades where it is.
    this.lost = window.setTimeout(() => this.fade(), LOST_MS);
  }

  /** The case study's opening board is in place: fly the plate onto it. */
  land(opening: HTMLElement): void {
    const board = faceOf(opening);
    if (this.target === board) { this.gone = false; return; }
    const el = this.el;
    const plate = el?.querySelector<HTMLElement>('[data-plate]');
    if (!el || !plate || this.way !== 'out' || !this.slug || !el.dataset.on) return;
    window.clearTimeout(this.lost);
    const run = this.run;
    this.target = board;
    this.gone = false;

    const from = boxOf(el.getBoundingClientRect()); // read before the lift is let go
    const to = boxOf(board.getBoundingClientRect());
    if (!to.width || !to.height) { this.clear(); return; }
    const radius = cornerOf(opening);

    // The carrier's box, and the board's transform and crop, from one number.
    const write = (k: number) => {
      const e = FLY_EASE(k);
      const box = mix(from, to, e), corner = lerp(CORNER, radius, e);
      Object.assign(el.style, px(box));
      el.style.borderRadius = `${corner.toFixed(2)}px`;
      const { scale, x, y } = fill(box, to);
      board.style.transformOrigin = '0 0';
      board.style.transform = k >= 1 ? '' : `translate(${box.left - to.left - x * scale}px, ${box.top - to.top - y * scale}px) scale(${scale})`;
      board.style.clipPath = k >= 1 ? '' : `inset(${y}px ${x}px round ${corner / scale}px)`;
    };
    this.anims.forEach((a) => a.cancel());
    this.anims = [];
    write(0); // before the first paint: the board starts where the plate is
    const flight = tween(FLY_MS, write);
    this.flight = flight;
    this.listen(true, true);

    // The picture changes once the board has one to show, and not before the flight is under way. The carrier stays,
    // empty, to cast the board's shadow: the board's own is cropped until it lands.
    const turned = Promise.all([wait(FLY_MS * turnAt(from, to)), Promise.race([this.picture(board), wait(PICTURE_MS)])]).then(() => {
      if (run !== this.run) return;
      const turn = plate.animate([{ opacity: 1 }, { opacity: 0 }], { duration: TURN_MS, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'forwards' });
      this.anims.push(turn);
      return turn.finished;
    });
    Promise.all([flight.promise, turned]).then(() => { if (run === this.run) this.clear(); }, () => undefined);
  }

  // ─── back: case study → works page ───

  /**
   * Can this case study's opening board be carried back? Only while its top
   * edge is on screen below the running head (`under`, the head's foot), on a
   * wide screen, with motion allowed.
   */
  canBring(slug: string, page: HTMLElement, under: number): boolean {
    if (this.carrying || !this.el || !this.lands(slug)) return false;
    if (!window.matchMedia('(min-width: 901px)').matches) return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const board = page.querySelector<HTMLElement>('[data-opening-board]');
    if (!board) return false;
    const top = board.getBoundingClientRect().top;
    return top >= under && top <= window.innerHeight - SEEN_PX;
  }

  /**
   * Pick the opening board up: the carrier takes its place with a copy of it,
   * and the page fades. The promise resolves when the page may change.
   */
  async bring(slug: string, page: HTMLElement): Promise<void> {
    const el = this.el;
    const board = page.querySelector<HTMLElement>('[data-opening-board]');
    const holder = el?.querySelector<HTMLElement>('[data-copy]');
    if (!el || !board || !holder) return;
    this.clear();
    const run = ++this.run;
    this.slug = slug;
    this.way = 'back';

    const from = boxOf(faceOf(board).getBoundingClientRect());
    this.copy(board, holder);
    Object.assign(el.style, px(from));
    el.style.borderRadius = `${cornerOf(board)}px`;
    this.size = { width: from.width, height: from.height };
    await this.painted(el);
    if (run !== this.run) return;
    el.dataset.on = 'board';
    page.dataset.leaving = 'true';
    await this.lift(from);
    if (run !== this.run) return;
    this.lost = window.setTimeout(() => this.fade(), LOST_MS);
  }

  /** The open notebook is back: fly the board home to this cover. */
  home(cover: HTMLElement): void {
    if (this.target === cover) { this.gone = false; return; }
    const el = this.el;
    const plate = el?.querySelector<HTMLElement>('[data-plate]');
    const holder = el?.querySelector<HTMLElement>('[data-copy]');
    if (!el || !plate || !holder || this.way !== 'back' || !this.slug || !el.dataset.on) return;
    window.clearTimeout(this.lost);
    const run = this.run;
    this.target = cover;
    this.gone = false;
    // Its copy rides over the board's; the cover itself waits, hidden, for the carrier to land on it.
    this.print(cover);
    cover.dataset.carried = 'true';
    // The works page doesn't scroll, and the page that just left may still report one: only a resize counts.
    this.listen(true, false);

    // The notebook is placed by the page's own effects, after this call: measure on the next frame, or on the first
    // after it that has something to measure.
    let looks = 0;
    const fly = () => {
      if (run !== this.run) return;
      const from = boxOf(el.getBoundingClientRect());
      const to = boxOf(cover.getBoundingClientRect());
      if (!to.width || !to.height) {
        if (++looks < HOME_LOOKS) requestAnimationFrame(fly); else this.clear();
        return;
      }
      const radius = parseFloat(el.style.borderRadius) || 0;
      const board = this.size;
      const write = (k: number) => {
        const e = FLY_EASE(k);
        const box = mix(from, to, e);
        Object.assign(el.style, px(box));
        el.style.borderRadius = `${lerp(radius, CORNER, e).toFixed(2)}px`;
        const { scale, x, y } = fill(box, board);
        holder.style.transform = `translate(${-x * scale}px, ${-y * scale}px) scale(${scale})`;
      };
      this.anims.forEach((a) => a.cancel());
      this.anims = [];
      write(0);
      const flight = tween(HOME_MS, write);
      this.flight = flight;
      // The cover comes in over the board as it shrinks: the way out, played backwards.
      const turned = wait(HOME_MS * (1 - turnAt(to, from)) - TURN_MS).then(() => {
        if (run !== this.run) return;
        const turn = plate.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TURN_MS, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'both' });
        this.anims.push(turn);
        return turn.finished;
      });
      Promise.all([flight.promise, turned]).then(() => { if (run === this.run) this.clear(); }, () => undefined);
    };
    requestAnimationFrame(fly);
  }

  /** Where the carrier was going went away. If it isn't back by the next frame, set everything down. */
  leave(left: HTMLElement): void {
    const target = faceOf(left);
    if (this.target !== target) return;
    this.gone = true;
    requestAnimationFrame(() => { if (this.gone && this.target === target) this.clear(); });
  }

  // ─── internals ───

  /**
   * A copy of a cover, put in the carrier. It fills the carrier's box, and a
   * cover's parts are measured by its width, so it is the same picture at any
   * size. What the cover shows more of while it is pointed at may still be
   * moving: the function it returns puts the copy's parts where the cover's
   * are at that moment.
   */
  private print(cover: HTMLElement): () => void {
    const plate = this.el?.querySelector<HTMLElement>('[data-plate]');
    if (!plate) return () => undefined;
    const clone = this.still(cover);
    delete clone.dataset.carried;
    plate.replaceChildren(clone);
    return () => {
      const parts = clone.querySelectorAll<HTMLElement>('*');
      const unit = cover.offsetWidth / 100;
      cover.querySelectorAll<HTMLElement>('*').forEach((part, i) => {
        const at = getComputedStyle(part).transform, copy = parts[i];
        if (!copy || at === 'none') return;
        // in the cover's own units, so it keeps its place as the copy grows
        const m = new DOMMatrix(at);
        copy.style.transition = 'none';
        copy.style.transform = `translate(${(m.m41 / unit).toFixed(3)}cqw, ${(m.m42 / unit).toFixed(3)}cqw)`;
      });
    };
  }

  /**
   * The carrier stands in its place and is painted there, unseen, so its
   * pictures are ready when it is shown. Don't call decode() on a copy's
   * pictures instead: Safari shares a decoded picture between the copy and the
   * original, and the original goes blank for a frame.
   */
  private async painted(el: HTMLElement): Promise<void> {
    el.dataset.on = 'ready';
    const frame = () => new Promise<void>((r) => { requestAnimationFrame(() => r()); });
    const frames = (async () => { for (let i = 0; i < READY_FRAMES; i++) await frame(); })();
    await Promise.race([frames, wait(READY_MS)]);
  }

  /** A copy of the board, at the board's own size, for the carrier to hold. */
  private copy(board: HTMLElement, holder: HTMLElement) {
    const clone = this.still(board);
    clone.removeAttribute('data-opening-board');
    clone.style.transform = '';
    clone.style.transformOrigin = '';
    clone.querySelectorAll('button').forEach((b) => { b.tabIndex = -1; });
    holder.replaceChildren(clone);
    holder.style.width = `${board.offsetWidth}px`;
    holder.style.height = `${board.offsetHeight}px`;
    holder.style.transform = '';
  }

  /**
   * An element's copy. A recording in it is copied as the frame it is showing
   * (or its poster), never as a second player.
   */
  private still(el: HTMLElement): HTMLElement {
    const clone = el.cloneNode(true) as HTMLElement;
    const copies = clone.querySelectorAll('video');
    el.querySelectorAll('video').forEach((video, i) => {
      const copied = copies[i];
      let still: HTMLElement | null = null;
      if (video.videoWidth && video.readyState >= 2) {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          canvas.getContext('2d')?.drawImage(video, 0, 0);
          still = canvas;
        } catch {
          still = null;
        }
      }
      if (!still && video.poster) {
        const img = new Image();
        img.src = video.poster;
        img.width = video.width;
        img.height = video.height;
        still = img;
      }
      if (!still) still = document.createElement('span'); // a cover's recording that never played: the picture under it shows
      still.className = copied.className;
      Object.assign(still.dataset, copied.dataset);
      copied.replaceWith(still);
    });
    return clone;
  }

  /** Picked up: it comes a little toward the reader. */
  private lift(from: Box): Promise<unknown> {
    const el = this.el;
    if (!el) return Promise.resolve();
    const up = lifted(from);
    const holder = el.querySelector<HTMLElement>('[data-copy]');
    const anim = el.animate([px(from), px(up)], { duration: LIFT_MS, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'forwards' });
    this.anims.push(anim);
    if (holder?.firstChild) {
      // the board's copy grows with the box
      this.anims.push(holder.animate(
        [{ transform: 'scale(1)' }, { transform: `scale(${1 + LIFT})` }],
        { duration: LIFT_MS, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'forwards' },
      ));
    }
    return anim.finished.catch(() => undefined);
  }

  /** The board's own picture, ready to paint: its image, or its recording's poster. */
  private picture(board: HTMLElement): Promise<void> {
    const video = board.querySelector('video');
    const img = board.querySelector('img');
    const src = video?.poster || img?.currentSrc || img?.src;
    if (!src) return Promise.resolve();
    const probe = new Image();
    probe.src = src;
    return probe.decode().then(() => undefined, () => undefined);
  }

  private fade() {
    const el = this.el;
    if (!el || !el.dataset.on) { this.clear(); return; }
    const run = this.run;
    const out = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
    this.anims.push(out);
    out.finished.then(() => { if (run === this.run) this.clear(); }, () => undefined);
  }

  /** Everything is set down: the board and the cover are themselves, the carrier is put away. */
  private clear = () => {
    this.run += 1;
    window.clearTimeout(this.lost);
    this.listen(false, true);
    this.anims.forEach((a) => a.cancel());
    this.anims = [];
    this.flight?.cancel();
    this.flight = null;
    if (this.target) {
      this.target.style.transform = '';
      this.target.style.transformOrigin = '';
      this.target.style.clipPath = '';
      delete this.target.dataset.carried;
    }
    this.slug = null;
    this.way = 'out';
    this.target = null;
    this.gone = false;
    const el = this.el;
    if (!el) return;
    delete el.dataset.on;
    el.style.borderRadius = '';
    el.querySelector<HTMLElement>('[data-plate]')?.replaceChildren();
    const holder = el.querySelector<HTMLElement>('[data-copy]');
    if (holder) { holder.replaceChildren(); holder.style.transform = ''; }
  };

  /** While something flies: a resize, and (where the page scrolls) a scroll or the wheel, sets it down. */
  private listen(on: boolean, scrolls: boolean) {
    const passive = { passive: true };
    const capture = { capture: true, passive: true };
    if (on) {
      window.addEventListener('resize', this.clear);
      if (!scrolls) return;
      window.addEventListener('wheel', this.clear, passive);
      window.addEventListener('touchmove', this.clear, passive);
      document.addEventListener('scroll', this.clear, capture);
    } else {
      window.removeEventListener('resize', this.clear);
      window.removeEventListener('wheel', this.clear);
      window.removeEventListener('touchmove', this.clear);
      document.removeEventListener('scroll', this.clear, capture);
    }
  }
}

/** The one carry for the app: it outlives the page that starts it. */
export const plateCarry = new PlateCarry();
