// Shared by the page tests and the picture scripts: a small web server, Chrome, and helpers to open and click the page.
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
export const WEB = `http://127.0.0.1:${server.address().port}/index.html`;
export const DISK = pathToFileURL(path.join(root, 'index.html')).href;

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function open(url, { phone = false, look = 'current', storage = {} } = {}) {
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
export const pickBuilding = (p) => p.st(() => { const b = __app.state.data.buildings.find((x) => x.steps.length); __app.setState({ sel: { t: 'b', id: b.id }, extra: [] }); return b.id; });
export const stop = async () => { await browser.close(); server.close(); };
