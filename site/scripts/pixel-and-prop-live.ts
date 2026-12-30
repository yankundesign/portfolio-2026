/**
 * The Pixel & Prop case study shows the product running: its real page, in a frame,
 * with one of its demos showing (LiveBoard.tsx). This makes that copy.
 *
 *   node scripts/pixel-and-prop-live.ts [the glossary's site folder]
 *
 * Nothing in the page is changed: a style and a script are added that hide
 * everything but the demo asked for (?solo=menus | tiles | logo). Run it again
 * when the glossary changes. The stills the boards stand on until it has loaded
 * are in public/images/pixel-and-prop/ (live-*.png).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const from = path.resolve(process.argv[2] ?? path.join(os.homedir(), 'design-eng-learning/site/v0-static'));
const to = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/pixel-and-prop/live');
fs.mkdirSync(to, { recursive: true });
fs.cpSync(path.join(from, 'fonts'), path.join(to, 'fonts'), { recursive: true });

const HEAD = `
<script>
/* Added for the portfolio: which demo to show alone, always in light and in English. */
document.documentElement.dataset.theme = 'light';
document.documentElement.dataset.solo = new URLSearchParams(location.search).get('solo') || '';
try { const get = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return k === 'pp-lang' ? null : get.call(this, k); }; } catch {}
</script>
<style>
html[data-solo]:not([data-solo=""]) { overflow: hidden; }
html[data-solo]:not([data-solo=""]) body { background: none; overflow: hidden; }
[data-off] { display: none !important; }
[data-way] { display: block !important; max-width: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important; }
[data-solo] [data-one] { margin: 0 !important; }
/* the cards' rings are 1px outside them, and the glow 6px more */
[data-solo=menus] body { padding: 2px; }
[data-solo=tiles] body { padding: 12px; }
[data-solo=tiles] .grid { grid-template-columns: repeat(5, minmax(0, 1fr)); padding: 0 !important; }
[data-solo=tiles] .grid li:last-child { display: none; }
@media (max-width: 800px) { [data-solo=tiles] .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } [data-solo=tiles] .grid li:last-child { display: block; } }
[data-solo=logo] body { background: var(--bg) !important; display: grid; place-items: center; height: 100vh; }
[data-solo=logo] h1 { font-size: 21vw !important; }
</style>
</head>`;

const FOOT = `
<script>
/* Added for the portfolio: hide everything but the demo asked for, and talk to the page it is on. */
{
  const WHAT = { menus: '[data-cmp=origin]', tiles: '.grid', logo: '#hdr h1' };
  const solo = document.documentElement.dataset.solo, one = WHAT[solo] && document.querySelector(WHAT[solo]);
  if (one) {
    one.dataset.one = '';
    for (let el = one; el !== document.body; el = el.parentElement) {
      if (el !== one) el.dataset.way = '';
      for (const s of el.parentElement.children) if (s !== el && !/^(SCRIPT|STYLE)$/.test(s.tagName)) s.dataset.off = '';
    }
    const say = (m) => parent.postMessage({ pp: solo, ...m }, '*');
    if (solo !== 'logo') new ResizeObserver(() => say({ height: Math.ceil(one.getBoundingClientRect().bottom + parseFloat(getComputedStyle(document.body).paddingBottom)) })).observe(one);
    addEventListener('message', (e) => {
      const { term, slow } = e.data || {};
      if (term) document.querySelector('#ddl [data-m="' + CSS.escape(term) + '"]')?.click();
      if (slow !== undefined && String(slow) !== document.querySelector('#slow').getAttribute('aria-pressed')) document.querySelector('#slow').click();
    });
    /* a tile opens its lesson on the real site, not in this frame */
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (a) { e.preventDefault(); e.stopPropagation(); open('https://pixelandprop.dev/terms/' + a.hash.slice(1), '_blank', 'noopener'); }
    }, true);
    (document.fonts?.ready ?? Promise.resolve()).then(() => say({ ready: true }));
  }
}
</script>
</body>`;

let html = fs.readFileSync(path.join(from, 'index.html'), 'utf8');
const once = (s: string, a: string, b: string) => { if (s.split(a).length !== 2) throw new Error(`expected one ${a}`); return s.replace(a, () => b); };
html = html.replace(/<link rel="(?:preload|canonical|icon|apple-touch-icon)"[^>]*>\n?/g, '').replace(/<meta (?:property="og:|name="twitter:)[^>]*>\n?/g, '');
html = once(html, '</head>', HEAD);
html = html.includes('</body>') ? once(html, '</body>', FOOT) : html + FOOT.replace('</body>', '');
fs.writeFileSync(path.join(to, 'index.html'), html.replace('<title>', '<meta name="robots" content="noindex">\n<title>'));
console.log(`${path.relative(process.cwd(), to)}: ${(html.length / 1024).toFixed(0)} KB`);
