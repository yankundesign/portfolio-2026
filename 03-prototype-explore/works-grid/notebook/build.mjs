// Builds the prototype: the real homepage and its real notebook from site/src, with other pages in the book.
//   node 03-prototype-explore/works-grid/notebook/build.mjs
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { build } from '../../../site/node_modules/vite/dist/node/index.js';
import react from '../../../site/node_modules/@vitejs/plugin-react/dist/index.js';

const here = path.dirname(fileURLToPath(import.meta.url)), site = path.resolve(here, '../../../site'), mods = path.join(site, 'node_modules');
/** Only these four imports are answered from here; everything else is the site's own. */
const SWAP = {
  '../components/notebook/Notebook': ['/routes/HomeRoute.tsx', 'src/Notebook.tsx'],
  '../components/notebook/NotebookSketches': ['/routes/HomeRoute.tsx', 'src/Works.tsx'],
  '../components/notebook/MobileContents': ['/routes/HomeRoute.tsx', 'src/Phone.tsx'],
  './notebookEngine': ['/interactions/useNotebook.ts', 'src/engine.ts'],
};
await build({
  configFile: false, root: here, publicDir: false, logLevel: 'error',
  define: { 'process.env.NODE_ENV': '"production"' },
  resolve: { alias: [{ find: /^(react|react-dom|react-router|framer-motion|scheduler)(\/.*)?$/, replacement: `${mods}/$1$2` }] },
  plugins: [react(), { name: 'other-pages', enforce: 'pre', resolveId: (id, by = '') => (SWAP[id] && by.endsWith(SWAP[id][0]) ? path.join(here, SWAP[id][1]) : null) }],
  build: { outDir: path.join(here, 'built'), emptyOutDir: false, cssCodeSplit: false, cssMinify: false, lib: { entry: path.join(here, 'src/main.tsx'), name: 'WorksInTheNotebook', formats: ['iife'], fileName: () => 'notebook.js', cssFileName: 'notebook' } },
});
// The cover's photograph goes in the script: from disk, the browser won't let a page paint with a picture it loads.
const photo = `data:image/webp;base64,${fs.readFileSync(path.join(site, 'public/notebook/cover-archive.webp')).toString('base64')}`;
// Files are asked for from the page's own place, so the prototype opens from disk: the script from ../notebook.html, the styles from here.
for (const [f, covers, pub] of [['notebook.js', 'assets/', '../../site/public/'], ['notebook.css', '../../assets/', '../../../../site/public/']]) {
  const p = path.join(here, 'built', f);
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8')
    .replace(/(["'`])\/notebook\/cover-archive\.webp\1/g, () => JSON.stringify(photo))
    .replace(/(["'`(])\/covers(?=[/"'`])/g, `$1${covers.slice(0, -1)}`)
    .replace(/(["'`(])\/((?:notebook|canvas|images|fonts|playground)\/|Yankun-Wang-CV)/g, `$1${pub}$2`));
}
