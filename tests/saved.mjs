// A browser that has used older versions: their saved map and settings (a coarse step, the pull into line), and their tab still open.
// Clicks and drags in the newest page must do only what the hand does. Older pages are in out/old/<commit>.html (see saved.yml).
//   node saved.mjs real 3b2b406 df05d53     (two older pages, one after the other)
import fs from 'node:fs';
import * as pw from 'playwright';
import { WEB, close } from './serve.mjs';
const [look = 'current', ...olds] = process.argv.slice(2), wait = (ms) => new Promise((r) => setTimeout(r, ms)), t0 = Date.now(); let bad = 0, n = 0;
const ok = (what, yes, got) => { n++; if (!yes) bad++; console.log(`${yes ? 'ok  ' : 'FAIL'} ${Math.round((Date.now() - t0) / 1000)} s ${what}${yes ? '' : ' ' + JSON.stringify(got)}`); };
const browser = await pw.chromium.launch();
const app = (p) => p.evaluate(() => { const walk = (v) => { if (!v) return null; if (v.__c && v.__c.renderValsU) return v.__c; for (const k of v.__k || []) { const f = walk(k); if (f) return f; } return null; }; window.__app = walk(document.getElementById('app').__k); });
const at = (p, id) => p.evaluate((id) => { const r = document.querySelector(`.bld[data-obj="b:${id}"] .roof`).getBoundingClientRect(), b = __app.findObj({ t: 'b', id }); return [r.left + r.width / 2, r.top + r.height / 2, b.x, b.y, b.w, b.d].map((x) => Math.round(x * 10) / 10); }, id);
const settle = async (p, id) => { let a = await at(p, id); for (let k = 0; k < 40; k++) { await wait(200); const b = await at(p, id); if (JSON.stringify(a) === JSON.stringify(b)) return b; a = b; } return a; };
for (const old of olds) {
  const c = await browser.newContext({ viewport: { width: 1536, height: 730 }, deviceScaleFactor: 1.25 });
  await c.addInitScript((look) => { if (localStorage.getItem('t:s')) return; localStorage.setItem('t:s', '1'); localStorage.setItem('campus-it-readiness:role', 'admin'); localStorage.setItem('campus-it-readiness:snap', '{"grid":90,"smart":true}'); }, look);
  const o = await c.newPage(); await o.goto(WEB.replace(/[^/]*$/, `tests/out/old/${old}.html`)); await o.waitForSelector('[data-obj^="b:"]'); await app(o);
  await o.evaluate((look) => { __app.setLook({ look }); __app.setMode('edit'); __app.setData((d) => Object.assign({}, d, { buildings: d.buildings.map((b) => b.id === 'b1' ? Object.assign({}, b, { x: b.x + 7.3, y: b.y + 5.1 }) : b) })); }, look); await o.waitForFunction(() => Object.keys(localStorage).some((k) => /"x":(337|337\.3)[,}]/.test(localStorage.getItem(k) || '')), null, { timeout: 30000 }).catch(() => {}); await wait(300);
  const p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(WEB); await p.waitForSelector('[data-obj^="b:"]'); await app(p); await wait(1500);
  ok(`${look}, after ${old}: the saved map is there`, await p.evaluate(() => Math.abs(__app.findObj({ t: 'b', id: 'b1' }).x % 1 - 0.3) < 0.01), await at(p, 'b1'));
  await p.locator('nav button', { hasText: 'Edit map' }).first().click(); await wait(500);
  for (const id of ['b1', 'b2']) {
    const a = await settle(p, id); await p.mouse.move(a[0], a[1]); await p.mouse.down(); await wait(40); await p.mouse.move(a[0] + 1, a[1] + 1); await p.mouse.up();
    const b = await settle(p, id); ok(`${look}, after ${old}: a click on ${id} moves nothing`, JSON.stringify(a) === JSON.stringify(b), [a, b]);
    for (const [how, D, st, ms] of [['a short drag', [18, -10], 6, 20], ['a drag', [70, -30], 25, 15], ['a drag with few reports', [-90, 40], 3, 260]]) {
      const s = await at(p, id); await p.mouse.move(s[0], s[1]); await p.mouse.down(); await wait(40);
      for (let k = 1; k <= st; k++) { await p.mouse.move(s[0] + D[0] * k / st, s[1] + D[1] * k / st); await wait(ms); }
      const during = await at(p, id); await p.mouse.up(); await wait(1200); const e = await settle(p, id), off = (q) => Math.round(Math.hypot(q[0] - s[0] - D[0], q[1] - s[1] - D[1]));
      ok(`${look}, after ${old}: ${how} takes ${id} along, and it stays`, off(during) < 10 && off(e) < 10 && s[4] === e[4] && s[5] === e[5], { from: s, by: D, during, end: e });
    }
  }
  // back in the older tab and here again: nothing it saves puts a building somewhere else
  const b = await at(p, 'b2'); await o.bringToFront(); await wait(700); await p.bringToFront(); await wait(900); ok(`${look}, after ${old}: the older tab changes nothing`, JSON.stringify(await at(p, 'b2')) === JSON.stringify(b), [b, await at(p, 'b2')]);
  ok(`${look}, after ${old}: no errors`, !errs.length, errs.slice(0, 3)); await c.close();
}
console.log(bad ? `${bad} of ${n} failed` : `all ${n} passed`); await browser.close(); close(); process.exit(bad ? 1 : 0);
