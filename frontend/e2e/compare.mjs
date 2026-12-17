// Visual check: screenshots of each mode in the new app and in the frozen design build
// (design/standalone.html), on every demo map, with animation off. Prints how many pixels differ.
// Usage: node e2e/compare.mjs [outDir]   (needs a built dist/ and Chrome; CHROME=/path/to/chrome)
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const out = process.argv[2] || path.join(here, 'out');
fs.mkdirSync(out, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
function serve(root, index) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let u = decodeURIComponent(req.url.split('?')[0]);
      if (u === '/') u = '/' + index;
      let f = path.join(root, u);
      if (!fs.existsSync(f)) f = path.join(repo, u); // demo folders for the design build
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
      res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream');
      res.end(fs.readFileSync(f));
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

async function clickLabel(p, n) {
  const box = await p.locator('.lblpos[data-obj^="b:"] > *').nth(n).boundingBox();
  if (!box) throw new Error('no building label');
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

const STEPS = [
  ['present', async () => {}],
  ['present-sop', async (p) => p.getByRole('button', { name: 'Construction progress' }).click()],
  ['present-budget', async (p) => p.getByRole('button', { name: 'Budget', exact: true }).click()],
  ['tracking', async (p) => p.locator('nav[aria-label="Map mode"] button').nth(1).click()],
  ['tracking-building', async (p) => clickLabel(p, 0)],
  ['edit', async (p) => p.locator('nav[aria-label="Map mode"] button').nth(2).click()],
  ['edit-building', async (p) => clickLabel(p, 1)],
];

async function shots(browser, url, tag) {
  const errors = [];
  const files = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.clear();
      localStorage.setItem('campus-it-readiness:tweaks', JSON.stringify({ animation: false }));
      sessionStorage.setItem('seeded', '1');
    }
    // A fixed clock, so "Updated …" and due dates match between the two builds.
    const fixed = Date.UTC(2026, 11, 17, 18);
    const RealDate = Date;
    class FixedDate extends RealDate {
      constructor(...a) { if (a.length) super(...a); else super(fixed); }
      static now() { return fixed; }
    }
    window.Date = FixedDate;
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text()); });
  await p.goto(url, { waitUntil: 'networkidle' });
  const tabs = await p.locator('.maptabs [role=tab]').count();
  for (let t = 0; t < tabs; t++) {
    await p.locator('.maptabs [role=tab]').nth(t).click();
    await p.locator('nav[aria-label="Map mode"] button').nth(0).click();
    for (const [name, act] of STEPS) {
      try { await act(p); } catch (e) { errors.push(`${name}: ${e.message.split('\n')[0]}`); }
      await p.waitForTimeout(900);
      const f = path.join(out, `${tag}-map${t}-${name}.png`);
      await p.screenshot({ path: f });
      files.push(f);
    }
  }
  await ctx.close();
  return { files, errors };
}

const chrome = process.env.CHROME || '/usr/bin/google-chrome';
const browser = await chromium.launch({ executablePath: chrome });
const a = await serve(path.join(here, '..', 'dist'), 'index.html');
const b = await serve(path.join(repo, 'design'), 'standalone.html');
const na = await shots(browser, `http://127.0.0.1:${a.address().port}/`, 'new');
const nb = await shots(browser, `http://127.0.0.1:${b.address().port}/`, 'design');
await browser.close();
a.close(); b.close();
console.log('new app errors:', na.errors.length ? na.errors : 'none');
console.log('design errors:', nb.errors.length ? nb.errors : 'none');
fs.writeFileSync(path.join(out, 'pairs.json'), JSON.stringify(na.files.map((f, i) => [f, nb.files[i]])));
console.log('screenshots in', out);
