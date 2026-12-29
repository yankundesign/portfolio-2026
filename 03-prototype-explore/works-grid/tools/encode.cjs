// PNG → WebP through Chromium (no cwebp on this machine).
// node encode.cjs <out dir> <quality> <in.png>:<name>:<width>[:x,y,w,h] …
const { chromium } = require('/Users/yankunwang/ai-shopping/marketing/node_modules/playwright-core');
const fs = require('fs'), path = require('path');
(async () => {
  const [out, q, ...jobs] = process.argv.slice(2);
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto('about:blank');
  for (const j of jobs) {
    const [src, name, width, crop] = j.split(':');
    const url = 'data:image/png;base64,' + fs.readFileSync(src).toString('base64');
    const [data, w, h] = await p.evaluate(async ([url, width, crop, q]) => {
      const im = await createImageBitmap(await (await fetch(url)).blob());
      const [x, y, w, h] = crop ? crop.split(',').map(Number) : [0, 0, im.width, im.height];
      const W = Math.min(+width, w), H = Math.round((W * h) / w);
      const s = await createImageBitmap(im, x, y, w, h, { resizeWidth: W, resizeHeight: H, resizeQuality: 'high' });
      const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(s, 0, 0);
      return [c.toDataURL('image/webp', +q), W, H];
    }, [url, width, crop, q]);
    const f = path.join(out, name + '.webp');
    fs.writeFileSync(f, Buffer.from(data.split(',')[1], 'base64'));
    console.log(name, w + 'x' + h, Math.round(fs.statSync(f).size / 1024) + ' KB');
  }
  await b.close();
})();
