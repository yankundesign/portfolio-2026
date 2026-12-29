// Builds the prototype: the site's own homepage and open notebook (site/src), untouched, with src/tones.ts laid over the covers' grounds.
//   node 03-prototype-explore/works-tone/build.mjs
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
  plugins: [react()],
  build: { outDir: path.join(here, 'built'), emptyOutDir: true, cssCodeSplit: false, lib: { entry: path.join(here, 'src/main.tsx'), name: 'WorksTone', formats: ['iife'], fileName: () => 'tone.js', cssFileName: 'tone' } },
});
// The cover's photograph goes in the script: from disk, the browser won't let a page paint with a picture it loads.
const photo = `data:image/webp;base64,${fs.readFileSync(path.join(site, 'public/notebook/cover-archive.webp')).toString('base64')}`;
// Files are the site's, asked for from the page's own place: the script from ../index.html, the styles from here.
for (const [f, pub] of [['tone.js', '../../site/public/'], ['tone.css', '../../../site/public/']]) {
  const p = path.join(here, 'built', f);
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8')
    .replace(/(["'`])\/notebook\/cover-archive\.webp\1/g, () => JSON.stringify(photo))
    .replace(/(["'`(])\/((?:covers|notebook|canvas|images|fonts|playground)\/|Yankun-Wang-CV)/g, `$1${pub}$2`));
}
