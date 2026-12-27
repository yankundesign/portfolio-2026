// Builds the prototype: the real homepage and works page from site/src, with only the six drawings swapped.
//   node 03-prototype-explore/works-sketchbook/wheat-six/build.mjs
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { build } from '../../../site/node_modules/vite/dist/node/index.js';
import react from '../../../site/node_modules/@vitejs/plugin-react/dist/index.js';

const here = path.dirname(fileURLToPath(import.meta.url)), site = path.resolve(here, '../../../site'), mods = path.join(site, 'node_modules');
/** Only these two imports are answered from here; the rest of the works page is the site's own. */
const swap = (id, by = '') => (id === './sketchHand' && by.endsWith('/interactions/sketchSheet.ts') ? 'src/brush.ts' : id === '../data/sketches' && by.endsWith('/interactions/sketchSpread.ts') ? 'src/sketches.ts' : null);
await build({
  configFile: false, root: here, publicDir: false, logLevel: 'error',
  define: { 'process.env.NODE_ENV': '"production"' },
  resolve: { alias: [{ find: /^(react|react-dom|react-router|framer-motion|scheduler)(\/.*)?$/, replacement: `${mods}/$1$2` }] },
  plugins: [react(), { name: 'swap-the-drawings', enforce: 'pre', resolveId: (id, by) => { const f = swap(id, by); return f && path.join(here, f); } }],
  build: { outDir: path.join(here, 'assets'), emptyOutDir: false, cssCodeSplit: false, cssMinify: false, lib: { entry: path.join(here, 'src/main.tsx'), name: 'WheatSix', formats: ['iife'], fileName: () => 'wheat-six.js', cssFileName: 'wheat-six' } },
});
// The cover's photograph goes in the script: from disk, the browser won't let a page paint with a picture it loads.
const photo = `data:image/webp;base64,${fs.readFileSync(path.join(site, 'public/notebook/cover-archive.webp')).toString('base64')}`;
// The site's files are asked for from the page's own place, so the prototype opens from disk.
for (const f of ['wheat-six.js', 'wheat-six.css']) {
  const p = path.join(here, 'assets', f), up = f.endsWith('css') ? '../../../../site/public/' : '../../../site/public/';
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/(["'`])\/notebook\/cover-archive\.webp\1/g, () => JSON.stringify(photo)).replace(/(["'`(])\/((?:notebook|canvas|images|fonts|playground)\/|Yankun-Wang-CV)/g, `$1${up}$2`));
}
