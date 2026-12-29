import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import '../../../../site/src/styles/global.css';
import HomeRoute from '../../../../site/src/routes/HomeRoute';
import './book.css';
import './covers.css';

// It starts open, since the pages are what this is about; ?from=home starts at the homepage, with the notebook shut.
const start = new URLSearchParams(location.search).get('from') === 'home' ? '/' : '/works';
createRoot(document.getElementById('root')!).render(<MemoryRouter initialEntries={[start]}><HomeRoute /></MemoryRouter>);

// There is only the homepage and the notebook here: the homepage's other pages are the live ones.
document.addEventListener('click', (e) => {
  const to = (e.target as Element).closest('a')?.getAttribute('href');
  if (to !== '/about' && to !== '/playground') return;
  e.preventDefault(); e.stopPropagation(); location.href = `https://yankun.design${to}`;
}, true);
