// Opens the built page in Chrome, checks that it works, and saves pictures of it in tests/out/.
//   cd tests && npm install && CHROME=/path/to/chrome npm test
// Uses the demo maps only. The page is opened from a small web server and straight from disk.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..'), out = path.join(here, 'out');
fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.js': 'text/javascript' };
const server = http.createServer((q, r) => {
  const p = path.normalize(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
  const f = p.endsWith(path.sep) || p === root ? path.join(p, 'index.html') : p;
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const WEB = `http://127.0.0.1:${server.address().port}/index.html`, DISK = pathToFileURL(path.join(root, 'index.html')).href;

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
let bad = 0;
const ok = (name, pass, note = '') => { if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${note ? ` (${note})` : ''}`); };
const known = (name, stillThere) => console.log(`${stillThere ? 'bug ' : 'gone'} ${name}`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(url, { phone = false, look = 'current', storage = {} } = {}) {
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage();
  page.errs = [];
  page.on('pageerror', (e) => page.errs.push(String(e.message || e)));
  await page.setViewport(phone ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 1440, height: 900 });
  await page.evaluateOnNewDocument((look, storage) => {
    try {
      if (localStorage.getItem('t:seeded')) return;
      localStorage.setItem('t:seeded', '1');
      localStorage.setItem('campus-it-readiness:look', JSON.stringify({ look, light: 'day' }));
      localStorage.setItem('campus-it-readiness:tweaks', JSON.stringify({ animation: false }));
      for (const k in storage) localStorage.setItem(k, storage[k]);
    } catch (e) {}
  }, look, storage);
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector('.viewport');
  await page.evaluate(() => {
    const walk = (v) => { if (!v) return null; if (v.__c && v.__c.renderValsU) return v.__c; for (const k of v.__k || []) { const f = walk(k); if (f) return f; } return null; };
    window.__app = walk(document.getElementById('app').__k);
  });
  await wait(look === 'real' ? 2500 : 900);
  page.click1 = async (text) => {
    const hit = await page.evaluate((t) => {
      const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && (x.textContent.trim() === t || x.title === t || x.getAttribute('aria-label') === t));
      if (b) b.click(); return !!b;
    }, text);
    if (!hit) throw new Error('No button: ' + text);
    await wait(400);
  };
  page.shot = async (name) => { await wait(300); await page.screenshot({ path: path.join(out, name + '.webp'), type: 'webp', quality: 82 }); };
  page.st = (fn, ...a) => page.evaluate(fn, ...a);
  page.done = () => ctx.close();
  return page;
}
const pickBuilding = (p) => p.st(() => { const b = __app.state.data.buildings.find((x) => x.steps.length); __app.setState({ sel: { t: 'b', id: b.id }, extra: [] }); return b.id; });

for (const [where, url] of [['web', WEB], ['disk', DISK]]) for (const look of ['current', 'real']) {
  const tag = `${where}-${look}`, p = await open(url, { look });
  ok(`${tag}: starts in the right look`, (await p.st(() => __app.lookNow())) === look);
  for (const m of ['Presentation', 'Tracking', 'Edit']) { await p.click1(m); await p.shot(`${tag}-${m.toLowerCase()}`); }
  const n = await p.st(() => __app.state.data.roads.length);
  await p.click1('Road');
  ok(`${tag}: add a road`, (await p.st(() => __app.state.data.roads.length)) === n + 1);
  await p.click1('Undo');
  ok(`${tag}: undo takes it away`, (await p.st(() => __app.state.data.roads.length)) === n);
  await p.click1('Redo');
  // the page saves a moment after each edit, so wait for that before reloading
  await p.waitForFunction((n) => { const t = localStorage.getItem('campus-it-readiness:v1'); return t && JSON.parse(t).maps.some((m) => m.roads.length === n + 1); }, { timeout: 15000 }, n);
  await p.reload({ waitUntil: 'load' }); await wait(900);
  ok(`${tag}: the edit is still there after a reload`, await p.st((n) => { const w = document.getElementById('app').__k; const walk = (v) => { if (!v) return null; if (v.__c && v.__c.renderValsU) return v.__c; for (const k of v.__k || []) { const f = walk(k); if (f) return f; } return null; }; return walk(w).state.data.roads.length === n + 1; }, n));
  ok(`${tag}: no page errors`, !p.errs.length, p.errs[0]);
  await p.done();
}
{ // Every Edit tab, and the bugs found in the review
  const p = await open(WEB);
  await p.click1('Edit');
  for (const t of ['Traffic', 'Parking', 'Ground', 'Templates', 'Map layout']) { await p.click1(t); await p.shot('edit-' + t.toLowerCase().replace(/ /g, '-')); }
  await pickBuilding(p); await wait(300); await p.shot('edit-building-selected');
  known('the settings of a picked object start below the bottom of the screen', await p.st(() => [...document.querySelectorAll('.panel h3')].find((h) => h.textContent === 'Selected').getBoundingClientRect().top > innerHeight));
  await p.click1('Templates');
  known('Delete in the Templates tab removes a building', await p.st(async () => {
    const n = __app.state.data.buildings.length, v = document.querySelector('.viewport');
    v.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true })); await new Promise((r) => setTimeout(r, 200));
    const gone = __app.state.data.buildings.length < n; if (gone) __app.undo(); return gone;
  }));
  known('typing a new map width squeezes the objects together', await p.st(async () => {
    const far = () => Math.max(...__app.state.data.buildings.map((b) => b.x)), was = far();
    __app.setMap('mapW', '18'); __app.setMap('mapW', '1800'); await new Promise((r) => setTimeout(r, 200));
    const now = far(); __app.undo(); return now < was;
  }));
  ok('edit tabs: no page errors', !p.errs.length, p.errs[0]);
  await p.done();
}
{ // Phone
  const p = await open(WEB, { phone: true });
  await p.shot('phone-presentation'); await p.click1('Edit'); await p.shot('phone-edit');
  ok('phone: no page errors', !p.errs.length, p.errs[0]);
  await p.done();
}
await browser.close(); server.close();
console.log(bad ? `${bad} failed` : 'All checks passed');
process.exit(bad ? 1 : 0);
