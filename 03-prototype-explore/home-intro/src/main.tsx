import { useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import '../../../site/src/styles/global.css';
import Home, { type Layout } from './Home';

const LAYOUTS: Layout[] = ['right', 'left', 'centre', 'quiet', 'spine', 'contents', 'serif'];
const q = new URLSearchParams(location.search);
let at = { v: Math.min(LAYOUTS.length, Math.max(1, parseInt(q.get('v') ?? '', 10) || 1)) - 1, icons: q.get('icons') === 'colour' ? 'colour' : 'ink', take: 0 };
const subs = new Set<() => void>();
const set = (next: Partial<typeof at>) => { at = { ...at, ...next }; sync(); subs.forEach((f) => f()); };

function App() {
  const { v, take } = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => at);
  // Switching keeps the notebook on the page and moves it at once; only R (and the first load) plays the entrance.
  return <MemoryRouter><Home key={take} layout={LAYOUTS[v]} entrance /></MemoryRouter>;
}

// ─── the picker (emil-prototype, PICKER.md), with one more pair on it: the icons in ink or in the brands' colours ───
const picker = document.querySelector<HTMLElement>('.proto-picker')!, mark = picker.querySelector<HTMLElement>('.proto-picker-highlight')!;
const items = [...picker.querySelectorAll<HTMLElement>('[data-v]')], icons = picker.querySelector<HTMLElement>('[data-icons]')!;
function sync() {
  items.forEach((el, i) => { el.toggleAttribute('data-active', i === at.v); if (i === at.v) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); });
  const on = items[at.v];
  mark.style.width = `${on.offsetWidth}px`; mark.style.transform = `translateX(${on.offsetLeft}px)`;
  document.documentElement.dataset.icons = at.icons;
  icons.textContent = at.icons === 'ink' ? 'Icons: ink' : 'Icons: colour';
  const url = new URL(location.href); url.searchParams.set('v', String(at.v + 1)); url.searchParams.set('icons', at.icons);
  try { history.replaceState(null, '', url); } catch { /* from disk, some browsers keep the address */ }
}
const flip = () => set({ icons: at.icons === 'ink' ? 'colour' : 'ink' }), replay = () => set({ take: at.take + 1 });
items.forEach((el, i) => el.addEventListener('click', () => set({ v: i })));
icons.addEventListener('click', flip);
picker.querySelector('.proto-picker-replay')!.addEventListener('click', replay);
window.addEventListener('resize', sync);
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const n = parseInt(e.key, 10), N = LAYOUTS.length;
  if (n >= 1 && n <= N) set({ v: n - 1 });
  else if (e.key === 'ArrowRight') set({ v: (at.v + 1) % N });
  else if (e.key === 'ArrowLeft') set({ v: (at.v - 1 + N) % N });
  else if (e.key === 'i' || e.key === 'I') flip();
  else if (e.key === 'r' || e.key === 'R') replay();
});
sync();
createRoot(document.getElementById('root')!).render(<App />);
requestAnimationFrame(() => requestAnimationFrame(() => picker.setAttribute('data-ready', '')));
