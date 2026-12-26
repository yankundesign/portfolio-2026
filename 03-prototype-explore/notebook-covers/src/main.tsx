import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import '../../../site/src/styles/global.css';
import HomeRoute from '../../../site/src/routes/HomeRoute';
import { CoverOf } from './Cover';
import { covers, ribbonBack } from './covers';
import { lands } from './round4';
import { shown, useShown } from './store';
import './page.css';

/** The covers this page's picker lists, in its order; and, on round two, the one each came from. */
const picked = [...document.querySelectorAll<HTMLElement>('.proto-picker [data-v]')].map((el) => +el.dataset.v!);
const before: Record<number, number> = { 8: 1, 9: 5, 10: 5, 11: 8, 12: 8, 13: 8, 14: 9, 15: 9, 16: 9, 22: 17, 23: 22 };
const round = picked.includes(17) ? 4 : picked.includes(11) ? 3 : picked.includes(8) ? 2 : 1, names = round === 4 ? picked : round === 3 ? [8, 11, 12, 13, 9, 14, 15, 16] : round === 2 ? [1, 8, 5, 9, 10] : picked;
const label = (i: number) => (!i ? (round === 4 ? 'Field, today' : 'Today') : lands[i] ? lands[i].name : round === 1 ? `${i}. ${covers[i].name}` : picked.includes(i) ? covers[i].name : `${covers[i].name}, before`);

/** All of them at the size they have on the homepage, under one lamp. */
function All() {
  const { all, take } = useShown();
  if (!all) return null;
  return (
    <div className="all" data-round={round} key={take}>
      {names.map((i) => (
        <figure key={i}>
          <button type="button" className="board" aria-label={`See ${i ? (lands[i] ?? covers[i]).name : 'today’s cover'} on the homepage`} onClick={() => shown.set({ cover: i, all: false, take: take + 1 })}><CoverOf id={i} /></button>
          <figcaption><b>{label(i)}</b><span>{lands[i] ? lands[i].note : i ? covers[i].note : round === 4 ? 'The cover you picked last round: rows of one stroke, as tall as it is near.' : 'Settle: one damped spring, drawn as a line.'}</span>{lands[i] ? <small>After {lands[i].ref}</small> : i && picked.includes(i) ? <small>{round === 1 ? 'After' : 'From covers'} {covers[i].after}</small> : null}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function App() {
  const { cover } = useShown();
  document.documentElement.dataset.cover = String(cover);
  return (<><MemoryRouter initialEntries={['/']}><HomeRoute /></MemoryRouter><All /></>);
}

// ─── the picker (emil-prototype, PICKER.md). 0 is today's cover, so the rest keep the numbers they were asked for with. ───
const picker = document.querySelector<HTMLElement>('.proto-picker')!, mark = picker.querySelector<HTMLElement>('.proto-picker-highlight')!;
const items = [...picker.querySelectorAll<HTMLElement>('[data-v]')], everything = picker.querySelector<HTMLElement>('[data-all]')!;
/** The last of this page's own covers that was up. */
let kept = picked[1];
const sync = () => {
  const { cover, all } = shown.get();
  if (cover && picked.includes(cover)) kept = cover;
  const on = all ? everything : items[Math.max(0, picked.indexOf(picked.includes(cover) ? cover : kept))];
  for (const el of [...items, everything]) { el.toggleAttribute('data-active', el === on); if (el === on) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); }
  mark.style.width = `${on.offsetWidth}px`; mark.style.transform = `translateX(${on.offsetLeft}px)`;
  picker.scrollLeft = on.offsetLeft - (picker.clientWidth - on.offsetWidth) / 2; // on a phone the row is wider than the screen
  const url = new URL(location.href); url.searchParams.set('v', all ? 'all' : String(cover)); try { history.replaceState(null, '', url); } catch { /* from disk, some browsers keep the address */ }
  if (all || cover !== 7) ribbonBack();
};
const go = (cover: number) => shown.set({ cover, all: false, take: shown.get().take + 1 });
shown.on(sync);
items.forEach((el, i) => el.addEventListener('click', () => go(picked[i])));
everything.addEventListener('click', () => shown.set({ all: true }));
picker.querySelector('.proto-picker-replay')!.addEventListener('click', () => shown.set({ take: shown.get().take + 1 }));
window.addEventListener('resize', sync);
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const { cover, all, take } = shown.get(), n = parseInt(e.key, 10);
  const i = Math.max(0, picked.indexOf(cover)), step = (d: number) => go(picked[(i + d + picked.length) % picked.length]);
  if (n >= 0 && n < picked.length) go(picked[n]);
  else if (e.key === 'ArrowRight') step(1);
  else if (e.key === 'ArrowLeft') step(-1);
  // B flips to the cover it came from, and back
  else if ((e.key === 'b' || e.key === 'B') && round > 1 && !all && cover) go(picked.includes(cover) ? before[cover] ?? 0 : kept);
  else if ((e.key === 'b' || e.key === 'B') && round === 4 && !all) go(kept);
  else if (e.key === 'r' || e.key === 'R') shown.set({ take: take + 1 });
  else if (e.key === 'a' || e.key === 'A') shown.set({ all: !all });
  else if (e.key === 'Escape' && all) shown.set({ all: false });
});
const v = new URLSearchParams(location.search).get('v');
shown.set(v === 'all' ? { cover: picked[1], all: true } : { cover: v && (+v === 0 || covers[+v] || lands[+v]) ? +v : picked[1] });
createRoot(document.getElementById('root')!).render(<App />);
requestAnimationFrame(() => requestAnimationFrame(() => picker.setAttribute('data-ready', '')));
