import { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { MemoryRouter, useNavigate, type NavigateFunction } from 'react-router';
import '../../../../site/src/styles/global.css';
import HomeRoute from '../../../../site/src/routes/HomeRoute';
import FieldCover from '../../../../site/src/components/notebook/FieldCover';
import { SKETCH_INK, SKETCH_ORDER, SKETCH_SHADE, SKETCH_SMALL, SKETCH_THIN, sketches as real } from '../../../../site/src/data/sketches';
import { projects } from '../../../../site/src/data/projects';
import { PAPER } from '../../../../site/src/interactions/sketchBrush';
import { Hand } from './brush';
import { sketches } from './sketches';
import { clothReady } from './hand';
import { shown } from './store';
import './page.css';

let go: NavigateFunction | null = null;
/** Hands the book's own router to the picker: ↻ closes the book and opens it again. */
function Reach() { const navigate = useNavigate(); useEffect(() => { go = navigate; return () => { go = null; }; }, [navigate]); return null; }

/** One drawing, at the size it has in the book and on the same paper. */
function Drawing({ slug }: { slug: string }) {
  const at = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = at.current!, w = box.clientWidth, k = (w / 192) * Math.min(2, window.devicePixelRatio || 1), s = real[slug];
    const b = new Hand({ k, seed: s.seed, ink: SKETCH_INK, thin: SKETCH_SMALL, hue: s.hue, fill: SKETCH_THIN, hueFull: s.full, fillFull: SKETCH_SHADE });
    sketches[slug].draw(b); b.draw();
    Object.assign(b.canvas.style, { position: 'absolute', left: `${(-PAPER / 192) * 100}%`, top: `${(-PAPER / 120) * 100}%`, width: `${((192 + 2 * PAPER) / 192) * 100}%`, height: 'auto' });
    box.replaceChildren(b.canvas);
  }, [slug]);
  return <div className="drawing" ref={at} />;
}

/** The cover, and the six drawings beside it. */
function Beside() {
  return (
    <div className="beside">
      <div className="cover"><FieldCover active /></div>
      <div className="six">{SKETCH_ORDER.map((slug) => <figure key={slug}><Drawing slug={slug} /><figcaption>{projects.find((p) => p.slug === slug)?.title}</figcaption></figure>)}</div>
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
let take = 0, beside = false;
const picker = document.querySelector<HTMLElement>('.proto-picker')!, mark = picker.querySelector<HTMLElement>('.proto-picker-highlight')!;
const items = [...picker.querySelectorAll<HTMLElement>('[data-v]')], both = picker.querySelector<HTMLElement>('[data-beside]')!;

const show = (v: number, side = beside) => {
  shown.v = v; beside = side; take++;
  // the site makes its drawings when the book is made, so a change of hand is a new book, already open
  flushSync(() => root.render(<><MemoryRouter key={take} initialEntries={['/works']}><Reach /><HomeRoute /></MemoryRouter>{beside && <Beside key={`b${take}`} />}</>));
  items.forEach((el, i) => { el.toggleAttribute('data-active', i === v); if (i === v) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); });
  both.toggleAttribute('data-active', beside); both.setAttribute('aria-pressed', String(beside));
  mark.style.width = `${items[v].offsetWidth}px`; mark.style.transform = `translateX(${items[v].offsetLeft}px)`;
  const url = new URL(location.href); url.searchParams.set('v', String(v)); if (beside) url.searchParams.set('beside', ''); else url.searchParams.delete('beside');
  try { history.replaceState(null, '', url); } catch { /* from disk, some browsers keep the address */ }
};
/** Shut the book and open it again: the eraser, then the drawings made. */
const replay = () => { if (beside) { show(shown.v, false); return; } go?.('/'); window.setTimeout(() => go?.('/works', { state: { fromHome: true } }), 1500); };

items.forEach((el, i) => el.addEventListener('click', () => show(i)));
both.addEventListener('click', () => show(shown.v, !beside));
picker.querySelector('.proto-picker-replay')!.addEventListener('click', replay);
window.addEventListener('resize', () => { mark.style.width = `${items[shown.v].offsetWidth}px`; mark.style.transform = `translateX(${items[shown.v].offsetLeft}px)`; });
// Heard before the site hears them: a key of the picker's is not someone reading by keyboard, whose first row would open.
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const n = parseInt(e.key, 10), m = items.length;
  if (n >= 1 && n <= m) show(n - 1);
  else if (e.key === 'ArrowRight') show((shown.v + 1) % m);
  else if (e.key === 'ArrowLeft') show((shown.v + m - 1) % m);
  else if (e.key === 'c' || e.key === 'C') show(shown.v, !beside);
  else if (e.key === 'r' || e.key === 'R') replay();
  else return;
  e.stopImmediatePropagation();
}, true);
// The rows open and rub, but lead nowhere: there are no case studies here.
document.addEventListener('click', (e) => { if ((e.target as Element).closest('a[href]')) { e.preventDefault(); e.stopPropagation(); } }, true);

const q = new URLSearchParams(location.search), v = parseInt(q.get('v') ?? '2', 10);
void clothReady.catch(() => undefined).then(() => {
  show(v >= 0 && v < items.length ? v : 2, q.has('beside'));
  requestAnimationFrame(() => requestAnimationFrame(() => picker.setAttribute('data-ready', '')));
});
