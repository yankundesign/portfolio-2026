import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import '../../../site/src/styles/global.css';
import HomeRoute from '../../../site/src/routes/HomeRoute';
import { mountChrome } from './chrome';
import './chrome.css';

// It starts open, since the pages are what this is about; ?from=home starts at the homepage, with the notebook shut.
const start = new URLSearchParams(location.search).get('from') === 'home' ? '/' : '/works';
mountChrome();
createRoot(document.getElementById('root')!).render(<MemoryRouter initialEntries={[start]}><HomeRoute /></MemoryRouter>);

// There is only the homepage and the notebook here: every other page is the live one, in a tab of its own.
document.addEventListener('click', (e) => {
  const to = (e.target as Element).closest('a')?.getAttribute('href');
  if (!to?.startsWith('/')) return;
  e.preventDefault(); e.stopPropagation(); window.open(`https://yankun.design${to}`, '_blank', 'noopener');
}, true);
