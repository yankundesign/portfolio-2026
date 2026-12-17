import { DOORS, NOTES, NOTE_LEVEL, PlanHouse, ROOM_BOX, type HouseState, type RoomId } from './planHouse';
import { PlanPen } from './planPen';

/**
 * SitePlanModel — runs the About page's floor plan (SitePlan, drawn by
 * PlanHouse).
 *
 * The cursor is the eye: lean over a room and you look down into it, while the
 * cut walls stay where they are. Turned, on a phone, the eye is over whatever
 * part of the plan is in the middle of the window. Focus brings it too. When the plan is first reached it
 * is an ordinary flat plan, and the floors drop away under the cut. Doors are
 * springs. Frames run only while something is moving and the plan is on screen.
 */

export interface SitePlanOptions {
  canvas: HTMLCanvasElement;
  /** The element the plan is drawn over: its box is the drawing's window. */
  sheet: HTMLElement;
  /** The element the canvas covers, garden and all. */
  board: HTMLElement;
  view: { x: number; y: number; w: number; h: number };
  turned: boolean;
  /** The layer the small notes are on, if they are shown: it rides with the floor. */
  notes: HTMLElement | null;
  reducedMotion: boolean;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const REST = { x: 6, y: 2.55 };

export class SitePlanModel {
  private o: SitePlanOptions;
  private pen: PlanPen;
  private house: PlanHouse;
  private state: HouseState = {
    doors: { works: 0, home: 0, playground: 0, resume: 0, about: 1, front: 1 },
    light: { works: 0, home: 0, playground: 0, resume: 0, about: 1 },
    cat: null,
  };
  private speed: Record<string, number> = {};
  private lit: RoomId | null = null;
  private eye = { ...REST };
  private want = { ...REST };
  private depth = 0;
  private dropAt = 0;
  private arrived = false;
  private seen = false;
  private raf = 0;
  private last = 0;
  private off: (() => void)[] = [];

  constructor(o: SitePlanOptions) {
    this.o = o;
    const ctx = o.canvas.getContext('2d');
    if (!ctx) throw new Error('no 2d context');
    this.pen = new PlanPen(ctx);
    this.pen.turned = o.turned;
    this.house = new PlanHouse(this.pen);
    if (o.reducedMotion) { this.arrived = true; this.depth = 1; }

    const cat = new Image();
    cat.onload = () => { this.state.cat = cat; this.wake(); };
    cat.src = '/cats/sleep.webp';

    const size = new ResizeObserver(() => { this.measure(); this.wake(); });
    size.observe(o.board);
    const view = new IntersectionObserver((es) => { this.seen = es[es.length - 1].isIntersecting; if (this.seen) this.wake(); });
    view.observe(o.board);
    const reach = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting) || this.arrived) return;
      this.arrived = true;
      this.dropAt = performance.now() + 260;
      this.wake();
    }, { threshold: 0.35 });
    reach.observe(o.board);
    this.off.push(() => { size.disconnect(); view.disconnect(); reach.disconnect(); cat.onload = null; });

    if (!o.reducedMotion) {
      const move = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return;
        const b = o.sheet.getBoundingClientRect(), u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height;
        const X = o.view.x + u * o.view.w, Y = o.view.y + v * o.view.h;
        const [x, y] = o.turned ? [Y, 5 - X] : [X, Y];
        this.look(x, y);
      };
      const leave = () => { this.want = { ...REST }; this.wake(); };
      o.board.addEventListener('pointermove', move);
      o.board.addEventListener('pointerleave', leave);
      if (o.turned) {
        // the page's scroller is the body, so listen on the way down
        const scroll = () => {
          const b = o.sheet.getBoundingClientRect();
          this.look(o.view.y + ((window.innerHeight / 2 - b.top) / b.height) * o.view.h, REST.y);
        };
        document.addEventListener('scroll', scroll, { capture: true, passive: true });
        this.off.push(() => document.removeEventListener('scroll', scroll, { capture: true }));
        scroll();
      }
      this.off.push(() => { o.board.removeEventListener('pointermove', move); o.board.removeEventListener('pointerleave', leave); });
    }
    this.measure();
    this.wake();
  }

  setLit(room: RoomId | null) {
    this.lit = room;
    this.wake();
  }

  /** Bring the eye over a room, for a reader on the keyboard. */
  lean(room: RoomId | null) {
    if (this.o.reducedMotion) return;
    if (!room) { this.want = { ...REST }; this.wake(); return; }
    const [x, y, w, h] = ROOM_BOX[room];
    this.look(x + w / 2, y + h / 2);
  }

  /** The eye goes part of the way there, and never past the house's walls. */
  private look(x: number, y: number) {
    this.want.x = clamp(REST.x + (x - REST.x) * 0.62, 2.7, 9.6);
    this.want.y = clamp(REST.y + (y - REST.y) * 0.5, 1.5, 2.92);
    this.wake();
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.off.forEach((f) => f());
  }

  private measure() {
    const { canvas, board, sheet, view } = this.o, p = this.pen;
    const b = board.getBoundingClientRect(), s = sheet.getBoundingClientRect();
    // the board may still be settling onto the page: measure it as it will lie
    const fit = board.offsetWidth / (b.width || 1);
    p.density = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(board.offsetWidth * p.density);
    canvas.height = Math.round(board.offsetHeight * p.density);
    p.k = (s.width * fit) / view.w;
    p.ox = (s.left - b.left) * fit - view.x * p.k;
    p.oy = (s.top - b.top) * fit - view.y * p.k;
    p.setWeights(p.k < 68);
  }

  private wake() {
    if (!this.raf && this.seen) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); }
  }

  private frame = (now: number) => {
    this.raf = 0;
    const dt = Math.min(0.033, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    const still = this.step(now, dt);
    this.draw();
    if (!still && this.seen) this.raf = requestAnimationFrame(this.frame);
  };

  private step(now: number, dt: number): boolean {
    const jump = this.o.reducedMotion;
    let moving = false;
    for (const d of DOORS) {
      const open = d.room === 'about' || d.room === 'front' || d.room === this.lit ? 1 : 0;
      const at = this.state.doors[d.room], v = this.speed[d.room] ?? 0;
      if (jump) { this.state.doors[d.room] = open; continue; }
      const nv = v + ((open - at) * 150 - v * 17) * dt, next = at + nv * dt;
      if (Math.abs(open - next) < 0.0015 && Math.abs(nv) < 0.01) { this.state.doors[d.room] = open; this.speed[d.room] = 0; continue; }
      this.state.doors[d.room] = next;
      this.speed[d.room] = nv;
      moving = true;
    }
    for (const id of Object.keys(this.state.light) as RoomId[]) {
      const want = id === 'about' || id === this.lit ? 1 : 0, at = this.state.light[id];
      if (jump || Math.abs(want - at) < 0.01) { this.state.light[id] = want; continue; }
      this.state.light[id] = at + (want - at) * (1 - Math.exp(-dt * 11));
      moving = true;
    }
    for (const a of ['x', 'y'] as const) {
      const d = this.want[a] - this.eye[a];
      if (Math.abs(d) < 0.002) { this.eye[a] = this.want[a]; continue; }
      this.eye[a] += d * (1 - Math.exp(-dt * 6));
      moving = true;
    }
    if (this.arrived && this.depth < 1) {
      const t = clamp((now - this.dropAt) / 1300, 0, 1);
      this.depth = t < 1 ? 1 - (1 - t) ** 4 : 1;
      moving = true;
    }
    return !moving;
  }

  private draw() {
    const p = this.pen, { canvas } = this.o;
    p.ex = this.eye.x;
    p.ey = this.eye.y;
    p.depth = this.depth;
    p.ctx.setTransform(p.density, 0, 0, p.density, 0, 0);
    p.ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.house.draw(this.state, p.k < 68);
    if (this.o.notes) {
      const ride = 1 - p.s(NOTE_LEVEL), dx = (p.ex - REST.x) * ride, dy = (p.ey - REST.y) * ride;
      this.o.notes.style.transform = `translate3d(${(dx * p.k).toFixed(2)}px, ${(dy * p.k).toFixed(2)}px, 0)`;
      this.house.leaders(NOTES, dx, dy);
    }
  }
}
