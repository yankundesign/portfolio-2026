// Builds the prototype: the real homepage from site/src, with only the cover swapped for src/Cover.tsx.
//   node 03-prototype-explore/notebook-covers/build.mjs
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { build } from '../../site/node_modules/vite/dist/node/index.js';
import react from '../../site/node_modules/@vitejs/plugin-react/dist/index.js';

const here = path.dirname(fileURLToPath(import.meta.url)), site = path.resolve(here, '../../site'), mods = path.join(site, 'node_modules');
await build({
  configFile: false, root: here, publicDir: false, logLevel: 'error',
  define: { 'process.env.NODE_ENV': '"production"' },
  resolve: { alias: [{ find: /^(react|react-dom|react-router|framer-motion|scheduler)(\/.*)?$/, replacement: `${mods}/$1$2` }] },
  plugins: [react(), { name: 'swap-the-cover', enforce: 'pre', resolveId: (id) => (id.endsWith('/FieldCover') ? path.join(here, 'src/Cover.tsx') : id === 'real:cover' ? path.join(here, 'src/SettleCover.tsx') : null) }],
  build: { outDir: path.join(here, 'assets'), emptyOutDir: false, cssCodeSplit: false, cssMinify: false, lib: { entry: path.join(here, 'src/main.tsx'), name: 'Covers', formats: ['iife'], fileName: () => 'covers.js', cssFileName: 'covers' } },
});
// The site's files are asked for from the page's own place, so the prototype opens from disk.
for (const f of ['covers.js', 'covers.css']) {
  const p = path.join(here, 'assets', f), up = f.endsWith('css') ? '../../../site/public/' : '../../site/public/';
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/(["'`(])\/((?:notebook|canvas|images|fonts|playground)\/|Yankun-Wang-CV)/g, `$1${up}$2`));
}
