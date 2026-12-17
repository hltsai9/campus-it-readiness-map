// End-to-end checks that need the Python server (phase 2): saving to the server, the change
// history with Undo, and "Move my browser data to the server".
// Usage: node e2e/server.mjs http://127.0.0.1:8000/   (a server started on a throwaway copy of the data)
import { chromium } from 'playwright-core';

const url = process.argv[2];
if (!url) { console.error('Give the server URL'); process.exit(2); }
const results = [];
const errors = [];
async function step(name, fn) {
  try { await fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name + ': ' + String(e.message || e).split('\n')[0]]); }
}
function expect(c, m) { if (!c) throw new Error(m); }

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
const api = async (path) => (await p.request.get(new URL(path, url).href)).json();
const mode = (i) => p.locator('nav[aria-label="Map mode"] button').nth(i).click();
const label = async (n) => {
  const box = await p.locator('.lblpos[data-obj^="b:"] > *').nth(n).boundingBox({ timeout: 5000 });
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};

let original = '';
await step('starts from the server and says so', async () => {
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForSelector('.bld');
  await p.getByRole('button', { name: /Saved on the server/ }).waitFor({ timeout: 5000 });
  original = (await api('api/maps/m1')).buildings[1].name;
});

await step('an edit is saved to the map file on the server', async () => {
  await mode(2);
  await label(1);
  const input = p.locator('label.fld:has(> span:text-is("Name")) input').first();
  await input.fill('Saved by e2e');
  await p.waitForTimeout(1200);
  const names = (await api('api/maps/m1')).buildings.map((b) => b.name);
  expect(names.includes('Saved by e2e'), 'server has ' + names.slice(0, 3).join(', '));
});

await step('the change history lists it and Undo puts it back', async () => {
  await p.getByRole('button', { name: /Saved on the server/ }).click();
  await p.getByRole('dialog', { name: /change history/ }).getByText('Changed map').first().waitFor({ timeout: 5000 });
  await Promise.all([p.waitForEvent('load'), p.getByRole('button', { name: /^Undo:/ }).first().click()]);
  await p.waitForSelector('.bld');
  const names = (await api('api/maps/m1')).buildings.map((b) => b.name);
  expect(!names.includes('Saved by e2e') && names.includes(original), 'after undo: ' + names.slice(0, 3).join(', '));
});

await step('moves maps saved in this browser to the server', async () => {
  await p.evaluate(() => {
    const m = { id: 'm-from-browser', name: 'From this browser', mapW: 800, mapD: 600, buildings: [{ id: 'bx', code: 'BX', name: 'Browser building', phaseId: '', budget: { pos: [] }, steps: [], stages: [] }], roads: [], greens: [], phases: [] };
    localStorage.setItem('campus-it-readiness:v1', JSON.stringify({ templates: [], activeMapId: 'm-from-browser', maps: [m] }));
  });
  await p.reload({ waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /Saved on the server/ }).click();
  await Promise.all([p.waitForEvent('load', { timeout: 10000 }), p.getByRole('button', { name: 'Move my browser data to the server' }).click()]);
  await p.waitForSelector('.bld');
  const st = await api('api/state');
  expect(st.maps.some((m) => m.id === 'm-from-browser'), 'map not on the server');
  expect(await p.locator('.maptabs [role=tab]', { hasText: 'From this browser' }).count() === 1, 'no tab for the moved map');
});

await browser.close();
for (const [s, n] of results) console.log(s.padEnd(4), n);
if (errors.length) console.log('page errors:\n' + errors.slice(0, 20).join('\n'));
const failed = results.some((r) => r[0] === 'FAIL') || errors.length > 0;
console.log(failed ? 'SERVER E2E FAILED' : 'SERVER E2E PASSED');
process.exit(failed ? 1 : 0);
