// node art-source/v20/render.mjs [faces|camp|title]  -> art-source/v20/<name>-raw.png (then post.py writes the webp sheets)
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['faces', 'camp'];
const b = await chromium.launch(), p = await b.newPage();
p.on('pageerror', (e) => console.log('ERROR', e.message));
// the title is painted twice: once for a wide screen, once for a phone held upright
const VARIANTS = {
  title: [
    ['title-wide', [1920, 1080, { ship: [1350, 890, 0.8], sun: [1822, 620], gulls: [[1770, 420, 1], [1840, 380, 0.8], [980, 330, 0.7]], fleet2: [] }]],
    ['title-tall', [1080, 1920, { horizon: 700, sun: [900, 668], ship: [545, 990, 0.76], head: -150, clouds: [[-160, 180, 1.2, '#4c6675', '#7f7f84'], [420, 300, 1.15, '#5b6f7c', '#c39b83'], [-60, 470, 1.0, '#7a7c86', '#d9a681']], gulls: [[930, 470, 1], [990, 430, 0.7]], fleet: [[420, 712, 0.085, '#efe3c5', '#3f6f98', 3], [610, 718, 0.11, '#efe3c5', '#55798f', 4], [300, 706, 0.05, '#a83a2b', '#8d2c20', 5]], fleet2: [] }]],
  ],
};
const jobs = names.flatMap((n) => (VARIANTS[n] ?? [[n, []]]).map(([out, args]) => [n, out, args]));
for (const [n, out, args] of jobs) {
  await p.setContent('<canvas id=c></canvas>');
  await p.addScriptTag({ content: `(()=>{${readFileSync(here + n + '.js', 'utf8')}})()` });
  const url = await p.evaluate(([f, a]) => { const c = document.getElementById('c'); window[f](c, ...a); return c.toDataURL('image/png'); }, ['paint' + n[0].toUpperCase() + n.slice(1), args]);
  writeFileSync(`${here}${out}-raw.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log('painted', out);
}
await b.close();
