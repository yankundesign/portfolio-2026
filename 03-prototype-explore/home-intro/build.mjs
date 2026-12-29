// Builds the prototype from the homepage's parts in site/src, and from src/before: the homepage as it was before 7 was built into the site.
//   node 03-prototype-explore/home-intro/build.mjs
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { build } from '../../site/node_modules/vite/dist/node/index.js';
import react from '../../site/node_modules/@vitejs/plugin-react/dist/index.js';

const here = path.dirname(fileURLToPath(import.meta.url)), mods = path.resolve(here, '../../site/node_modules');
await build({
  configFile: false, root: here, publicDir: false, logLevel: 'error',
  define: { 'process.env.NODE_ENV': '"production"' },
  resolve: { alias: [{ find: /^(react|react-dom|react-router|framer-motion|scheduler)(\/.*)?$/, replacement: `${mods}/$1$2` }] },
  plugins: [react()],
  build: { outDir: path.join(here, 'assets'), emptyOutDir: false, cssCodeSplit: false, cssMinify: false, lib: { entry: path.join(here, 'src/main.tsx'), name: 'HomeIntro', formats: ['iife'], fileName: () => 'home.js', cssFileName: 'home' } },
});
// The site's files are asked for from the page's own place, so the prototype opens from disk.
for (const f of ['home.js', 'home.css']) {
  const p = path.join(here, 'assets', f), up = f.endsWith('css') ? '../../../site/public/' : '../../site/public/';
  // The cloth is a texture, and from disk a browser won't give a file to WebGL: it goes in with the script.
  const cloth = `data:image/webp;base64,${fs.readFileSync(path.join(here, '../../site/public/notebook/cover-archive.webp')).toString('base64')}`;
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replaceAll('/notebook/cover-archive.webp', cloth).replace(/(["'`(])\/((?:notebook|canvas|images|fonts|playground)\/|Yankun-Wang-CV)/g, `$1${up}$2`));
}
