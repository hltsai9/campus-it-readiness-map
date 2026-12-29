// Shared by the page tests and the picture scripts: a small web server, Chrome, and helpers to open and click the page.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..'), out = path.join(here, 'out');
fs.mkdirSync(path.join(out, 'guide'), { recursive: true });
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.js': 'text/javascript' };
const server = http.createServer((q, r) => {
  const p = path.normalize(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
  const f = p.endsWith(path.sep) || p === root ? path.join(p, 'index.html') : p;
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
export const WEB = `http://127.0.0.1:${server.address().port}/index.html`;
export const DISK = pathToFileURL(path.join(root, 'index.html')).href;

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function open(url, { role = 'admin', phone = false, look = 'current', storage = {} } = {}) {
  // Chrome's private windows can drop what a page opened from disk has saved, so those pages use a normal one, emptied first.
  const disk = url.startsWith('file:'), ctx = disk ? null : await browser.createBrowserContext(), page = await (ctx || browser).newPage();
  if (disk) { await page.goto(url, { waitUntil: 'load' }); await page.evaluate(() => { localStorage.clear(); }); await page.goto('about:blank'); }
  page.errs = [];
  page.on('pageerror', (e) => page.errs.push(String(e.message || e)));
  await page.setViewport(phone ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 1440, height: 900 });
  await page.evaluateOnNewDocument((role, look, storage) => {
    try {
      if (localStorage.getItem('t:seeded')) return;
      localStorage.setItem('t:seeded', '1');
      localStorage.setItem('campus-it-readiness:look', JSON.stringify({ look, light: 'day' }));
      localStorage.setItem('campus-it-readiness:tweaks', JSON.stringify({ animation: false }));
      if (role) localStorage.setItem('campus-it-readiness:role', role);
      for (const k in storage) localStorage.setItem(k, storage[k]);
    } catch (e) {}
  }, role, look, storage);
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
  // waits until the map area has its size and the view has come to rest: on a busy machine that takes a while
  page.calm = async () => { const now = () => page.evaluate(() => { const v = document.querySelector('.viewport'); return !v || window.__app._fol ? '' : JSON.stringify([window.__app.state.view, v.clientWidth, v.clientHeight]); }); let a = await now(); for (let k = 0, same = 0; k < 30 && same < 3; k++) { await wait(150); const b = await now(); same = b === a ? same + 1 : 0; a = b; } };
  // the mode buttons at the top; Suggestions has a number after it
  page.nav = async (text) => { if (!await page.evaluate((t) => { const b = [...document.querySelectorAll('nav button')].find((x) => x.textContent.trim().startsWith(t)); if (b) b.click(); return !!b; }, text)) throw new Error('No mode: ' + text); await wait(500); await page.calm(); };
  // where a map point (in map units) is on the screen
  page.at = (x, y) => page.evaluate((x, y) => { const s = __app.state, d = s.data, c = camSee(s.view, __app.camDeep(), { x: x - d.mapW / 2, y: y - d.mapD / 2, h: 0 }), r = document.querySelector('.viewport').getBoundingClientRect(); return [r.left + r.width / 2 + c.x, r.top + r.height / 2 + c.y]; }, x, y);
  page.drag = async (a, b) => { await page.mouse.move(...a); await page.mouse.down(); for (let k = 1; k <= 8; k++) await page.mouse.move(a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8); await page.mouse.up(); await wait(300); };
  page.box = (sel) => page.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; }, sel);
  // the file a button saves, as text
  page.saved = async (go) => { await page.evaluate(() => { window.__file = null; window.__save = window.__save || saveTextFile; saveTextFile = (n, t) => { window.__file = { n, t }; }; }); await go(); await wait(300); return page.evaluate(() => window.__file); };
  page.upload = async (sel, files) => { const el = await page.$(sel); await el.uploadFile(...files); await wait(900); };
  page.shot = async (name) => { await wait(300); await page.screenshot({ path: path.join(out, name + '.webp'), type: 'webp', quality: 82 }); };
  page.st = (fn, ...a) => page.evaluate(fn, ...a);
  page.done = () => (ctx || page).close();
  return page;
}
export const pickBuilding = (p) => p.st(() => { const b = __app.state.data.buildings.find((x) => x.steps.length); __app.setState({ sel: { t: 'b', id: b.id }, extra: [] }); return b.id; });
export const stop = async () => { await browser.close(); server.close(); };
export const outDir = out;
export const put = (name, text) => { const f = path.join(out, name); fs.writeFileSync(f, text); return f; };
export const demo = (name) => fs.readFileSync(path.join(root, 'demomap', name), 'utf8');
