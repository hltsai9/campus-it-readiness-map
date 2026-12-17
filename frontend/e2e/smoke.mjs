// End-to-end smoke test in headless Chrome. It checks the main flows work with no page errors:
// load, the three modes, editing a building, box select + duplicate, a traffic version,
// a PO upload, the Realistic 3D look, and that edits are still there after a reload.
// Usage: node e2e/smoke.mjs [url]   (default: serves ../dist; CHROME=/path/to/chrome)
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let url = process.argv[2];
let srv = null;
if (!url) {
  const root = path.join(here, '..', 'dist');
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
  srv = http.createServer((req, res) => {
    let u = decodeURIComponent(req.url.split('?')[0]);
    if (u === '/') u = '/index.html';
    const f = path.join(root, u);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
    res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream');
    res.end(fs.readFileSync(f));
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${srv.address().port}/`;
}

const results = [];
const errors = [];
async function step(name, fn) {
  try { await fn(); results.push(['ok', name]); }
  catch (e) { results.push(['FAIL', name + ': ' + String(e.message || e).split('\n')[0]]); }
}
function expect(cond, msg) { if (!cond) throw new Error(msg); }

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });

const mode = (i) => p.locator('nav[aria-label="Map mode"] button').nth(i).click();
const label = async (n) => {
  const box = await p.locator('.lblpos[data-obj^="b:"] > *').nth(n).boundingBox({ timeout: 5000 });
  expect(box, 'no building label on the map');
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};

await step('loads with the map and tabs', async () => {
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForSelector('.bld');
  expect(await p.locator('.maptabs [role=tab]').count() >= 1, 'no map tabs');
});

await step('Presentation views switch', async () => {
  await p.getByRole('button', { name: 'Construction progress' }).click();
  await p.getByRole('button', { name: 'Budget', exact: true }).click();
  await p.getByRole('button', { name: 'Overview' }).click();
});

await step('Tracking shows a building', async () => {
  await mode(1);
  await label(0);
  await p.getByText('Overall progress').waitFor({ timeout: 5000 });
});

let name = 'Smoke test building';
await step('Edit renames a building', async () => {
  await mode(2);
  await label(0);
  const input = p.locator('label.fld:has(> span:text-is("Name")) input').first();
  await input.click();
  await p.keyboard.press('Control+a');
  await p.keyboard.type(name, { delay: 15 });
  await p.waitForTimeout(400);
  expect((await input.inputValue()) === name, 'typed name came out as ' + (await input.inputValue()));
  const floors = p.locator('label.fld:has(> span:text-is("Floors")) input').first();
  await floors.click();
  await p.keyboard.press('Control+a');
  await p.keyboard.type('12', { delay: 15 });
  expect((await floors.inputValue()) === '12', 'floors typed as ' + (await floors.inputValue()));
  expect(await p.locator('.lblpos').filter({ hasText: name }).count() >= 1, 'new name not on the map label');
});

await step('box select and duplicate', async () => {
  const before = await p.locator('.bld').count();
  const vp = await p.locator('[data-viewport]').boundingBox();
  await p.keyboard.press('Escape');
  await p.mouse.move(vp.x + 380, vp.y + 180);
  await p.mouse.down();
  await p.mouse.move(vp.x + vp.width - 120, vp.y + vp.height - 60, { steps: 12 });
  await p.mouse.up();
  await p.waitForTimeout(300);
  await p.locator('[data-viewport]').focus();
  await p.keyboard.press('Control+d');
  await p.waitForTimeout(500);
  const after = await p.locator('.bld').count();
  expect(after > before, `buildings ${before} -> ${after}`);
});

await step('saves a traffic version', async () => {
  await p.getByRole('tab', { name: 'Traffic' }).click().catch(() => p.getByRole('button', { name: 'Traffic', exact: true }).first().click());
  const note = p.getByPlaceholder(/changed/i).first();
  if (await note.count()) await note.fill('Smoke test version');
  await p.getByRole('button', { name: 'Save version' }).click();
  await p.waitForTimeout(300);
  expect(await p.getByRole('button', { name: 'Restore' }).count() >= 1, 'no saved version listed');
});

await step('uploads a PO list for a phase', async () => {
  await mode(1);
  await p.getByRole('tab', { name: /Phases/ }).click();
  await p.getByRole('button', { name: /Open phase|Phase 1/ }).first().click().catch(() => {});
  const file = p.locator('input[type=file][accept*=csv]').first();
  await file.waitFor({ state: 'attached', timeout: 5000 });
  const code = await p.evaluate(() => {
    const t = document.querySelector('.lblpos[data-obj^="b:"]');
    return t ? t.textContent : '';
  });
  // Use the template the page itself offers, so the building codes match this map.
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Download template' }).first().click()]);
  const csv = fs.readFileSync(await dl.path(), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  expect(csv.length >= 2, 'template has no PO rows to reuse ' + code);
  const cells = csv[1].split(',');
  cells[3] = 'PO-SMOKE-1';
  cells[8] = '12345';
  await file.setInputFiles({ name: 'pos.csv', mimeType: 'text/csv', buffer: Buffer.from(csv.concat([cells.join(',')]).join('\r\n')) });
  await p.getByRole('button', { name: 'Apply' }).click();
  await p.getByText(/PO list applied/).waitFor({ timeout: 5000 });
});

await step('Realistic 3D look draws', async () => {
  await mode(0);
  await p.getByRole('button', { name: 'Realistic 3D' }).click();
  await p.waitForSelector('canvas.realcv', { timeout: 5000 });
  await p.waitForTimeout(1500);
  await p.getByRole('button', { name: 'Current' }).click();
});

await step('edits survive a reload', async () => {
  await p.waitForTimeout(800);
  await p.reload({ waitUntil: 'networkidle' });
  await p.waitForSelector('.bld');
  expect(await p.locator('.lblpos').filter({ hasText: name }).count() >= 1, 'renamed building not found after reload');
});

await browser.close();
if (srv) srv.close();
for (const [s, n] of results) console.log(s.padEnd(4), n);
if (errors.length) console.log('page errors:\n' + errors.slice(0, 20).join('\n'));
const failed = results.some((r) => r[0] === 'FAIL') || errors.length > 0;
console.log(failed ? 'SMOKE FAILED' : 'SMOKE PASSED');
process.exit(failed ? 1 : 0);
