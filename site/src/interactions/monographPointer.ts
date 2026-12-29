import { CursorLabel } from './cursorLabel';
import { clamp } from './motion';
import { MonographIndex } from './monographIndex';
import type { NotebookEngine } from './notebookEngine';

/**
 * MonographPointer — the homepage's response to the cursor, in one frame loop.
 *
 *  - The lamp: a fixed-size light moved by transform (the GPU moves it; nothing
 *    repaints, and nothing is written on the page root).
 *  - The notebook: tilts toward the cursor, its shadow falls away from it. How
 *    much it is “being pointed at” eases in and out (~400 ms) instead of
 *    switching at its edge.
 *  - “Open →”: over the notebook the label is the cursor (CursorLabel); the
 *    cover cracks a few degrees.
 *  - The name: each letter's weight and softness swell under the cursor, in a
 *    Gaussian field sized to the type, so at 32px it still picks out letters
 *    and not the whole name. The optical size is left to the browser: a cut
 *    made for a poster has hairlines too thin for this size. Letter centres are
 *    measured once (after the intro, on resize), never inside the write loop:
 *    reading a box after writing a weight forced ~9 layouts a frame. Off until
 *    the intro has landed and the real pointer has moved.
 *  - The index (MonographIndex): its rules are strings, its labels swell like
 *    the name, and pointing at Works cracks the cover as the book does.
 *
 * Every part writes only when its value changes; idle frames do nothing.
 * Reduced motion: no lamp, tilt or name; the label still replaces the cursor.
 */

const PEEK = 0.026;

/** The name's field: weight at rest (.name in HomeRoute.module.css), what the cursor adds, and its radius in em of the name. */
const NAME_REST = 340;
const NAME_SWELL = 300;
const NAME_REACH = 1.75;

interface Letter { el: HTMLElement; w: number; soft: number; ww: number; ws: number; cx: number; cy: number }

export interface MonographParts {
  slot: HTMLElement;
  name: HTMLElement;
  lamp: HTMLElement;
  openLabel: HTMLElement;
  index: HTMLElement;
}

export class MonographPointer {
  private engine: NotebookEngine;
  private parts: MonographParts | null = null;
  private label: CursorLabel | null = null;
  private active = false;
  private reduced = false;
  private landed = false;
  private raf = 0;
  private last = 0;

  private mx = 0;
  private my = 0;
  private lastX = 0;
  private lastY = 0;
  private lastT = 0;
  private dirty = true;
  private seen = false;
  /** No cursor on the page: it has left the window, or it is a finger. */
  private away = false;
  private inside = false;
  private hover = 0;
  private peeking = 0;

  private slotBox: DOMRect | null = null;
  private index: MonographIndex | null = null;
  private letters: Letter[] = [];
  private reach = 1;
  private resizeT = 0;

  constructor(engine: NotebookEngine) {
    this.engine = engine;
  }

  attach(parts: MonographParts): void {
    this.parts = parts;
    this.mx = window.innerWidth / 2;
    this.my = window.innerHeight * 0.4;
    this.lastX = this.mx;
    this.lastY = this.my;
    this.index = new MonographIndex(parts.index);
    this.index.configure({ reducedMotion: this.reduced });
    this.letters = Array.from(parts.name.querySelectorAll<HTMLElement>('[data-letter]')).map((el) => ({
      el, w: NAME_REST, soft: 0, ww: NAME_REST, ws: 0, cx: 0, cy: 0,
    }));
    this.label = new CursorLabel(parts.openLabel);
    this.measure();
    window.addEventListener('pointermove', this.onMove, { passive: true });
    window.addEventListener('resize', this.onResize);
    parts.slot.addEventListener('pointerdown', this.onDown);
    document.documentElement.addEventListener('pointerleave', this.onLeaveWindow);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  detach(): void {
    const parts = this.parts;
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('resize', this.onResize);
    parts?.slot.removeEventListener('pointerdown', this.onDown);
    document.documentElement.removeEventListener('pointerleave', this.onLeaveWindow);
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.resizeT);
    this.label?.destroy();
    this.label = null;
    this.index?.destroy();
    this.index = null;
    this.parts = null;
  }

  /** active: the book is closed and the screen is wide. */
  configure(opts: { active: boolean; reducedMotion: boolean }): void {
    const wasActive = this.active;
    this.active = opts.active;
    this.reduced = opts.reducedMotion;
    this.index?.configure({ reducedMotion: this.reduced });
    if (!this.active) {
      this.setInside(false);
      this.index?.locate(-1, -1);
    } else if (!wasActive) {
      // back from the open book under a pointer that may not move: re-check where it is
      this.measure();
      this.dirty = true;
      // (only a real pointer: the default position, the screen's centre, may be on the book)
      if (this.seen) {
        this.setInside(this.pointInSlot(this.mx, this.my));
        this.index?.locate(this.mx, this.my);
      }
    }
  }

  /** The faces are in, and the page has its real size. */
  ready(): void {
    this.measure();
  }

  /** The intro has landed: measure the letters at rest and let the name respond. */
  land(): void {
    this.landed = true;
    this.measure();
  }

  // ─── measurement (never inside the frame loop's writes) ───

  private measure() {
    const parts = this.parts;
    if (!parts) return;
    this.slotBox = parts.slot.getBoundingClientRect();
    this.index?.measure();
    if (this.landed) this.measureLetters(parts.name);
  }

  private measureLetters(name: HTMLElement) {
    this.reach = NAME_REACH * parseFloat(getComputedStyle(name).fontSize);
    for (const L of this.letters) {
      const r = L.el.getBoundingClientRect();
      L.cx = r.left + r.width / 2;
      L.cy = r.top + r.height * 0.55;
    }
  }

  private onResize = () => {
    window.clearTimeout(this.resizeT);
    this.resizeT = window.setTimeout(() => this.measure(), 120);
  };

  // ─── input ───

  private pointInSlot(x: number, y: number) {
    const r = this.slotBox;
    return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  private onMove = (e: PointerEvent) => {
    const now = performance.now(), x = e.clientX, y = e.clientY;
    if (this.active && !this.reduced && this.seen) {
      // every string the pointer crossed since the last event is plucked where it crossed
      this.index?.cross(this.lastX, this.lastY, x, y, now - this.lastT, now);
    }
    this.mx = x; this.my = y;
    this.lastX = x; this.lastY = y; this.lastT = now;
    this.dirty = true;
    this.seen = true;
    this.away = e.pointerType === 'touch';
    if (this.active) {
      this.setInside(this.pointInSlot(x, y));
      this.index?.locate(x, y);
    }
  };

  private onDown = () => { if (this.inside) this.label?.press(true); };
  private onLeaveWindow = () => {
    this.away = true;
    this.setInside(false);
    this.index?.locate(-1, -1);
  };

  private setInside(inside: boolean) {
    if (inside === this.inside) return;
    this.inside = inside;
    if (inside) this.label?.show(this.mx, this.my);
    else this.label?.hide();
  }

  /** The cover cracks while the book is pointed at, or the index's Works row is. */
  private syncPeek() {
    const p = this.active && (this.inside || this.index?.atBook) ? PEEK : 0;
    if (p === this.peeking) return;
    this.peeking = p;
    this.engine.peek(p);
  }

  // ─── the frame ───

  private frame = (now: number) => {
    const parts = this.parts;
    if (!parts) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    const live = this.active && !this.reduced;

    // how much the book is being pointed at, eased (time constant 130 ms)
    const goal = this.inside && live ? 1 : 0;
    const hoverMoving = Math.abs(goal - this.hover) > 0.001;
    this.hover = hoverMoving ? this.hover + (goal - this.hover) * (1 - Math.exp(-dt / 0.13)) : goal;

    if (live && this.dirty) parts.lamp.style.transform = `translate3d(${this.mx}px, ${this.my}px, 0)`;

    if (live && (this.dirty || hoverMoving) && this.slotBox) {
      const r = this.slotBox, vw = window.innerWidth, vh = window.innerHeight, h = this.hover;
      const dx = (this.mx - (r.left + r.width / 2)) / vw;
      const dy = (this.my - (r.top + r.height / 2)) / vh;
      this.engine.aim({
        lx: clamp(-dx * 70, -40, 40),
        ly: clamp(18 - dy * 30, 6, 34),
        tiltY: (3 + 6 * h) * clamp(dx * 2, -1, 1),
        tiltX: (-2 - 5 * h) * clamp(dy * 2, -1, 1),
        lift: 0.025 * h,
        blur: 22 + 8 * h,
        shadow: 0.55 - 0.1 * h,
      });
    }

    if (live && this.landed && this.seen) this.swell(dt);

    this.index?.frame(now, dt, this.mx, this.my, live && this.seen);
    this.syncPeek();
    this.dirty = false;
    this.raf = requestAnimationFrame(this.frame);
  };

  /** The name's letters, eased toward the field around the cursor. */
  private swell(dt: number) {
    const k = 1 - Math.pow(1 - 0.16, dt * 60);
    for (const L of this.letters) {
      const f = this.away ? 0 : Math.exp(-((Math.hypot(this.mx - L.cx, this.my - L.cy) / this.reach) ** 2));
      L.w += (NAME_REST + NAME_SWELL * f - L.w) * k;
      L.soft += (100 * f - L.soft) * k;
      if (Math.abs(L.w - L.ww) > 0.5 || Math.abs(L.soft - L.ws) > 0.5) {
        L.ww = L.w; L.ws = L.soft;
        L.el.style.fontWeight = L.w.toFixed(0);
        L.el.style.fontVariationSettings = `'SOFT' ${L.soft.toFixed(0)}, 'WONK' 1`;
      }
    }
  }
}
