// Pictures of a drag from a browser that only runs elsewhere, written into the log as text.   node peek.mjs webkit m1
import * as pw from 'playwright';
import { WEB, close } from './serve.mjs';
const name = process.argv[2] || 'webkit', only = process.argv[3] || 'm1', wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await pw[name].launch(), p = await (await browser.newContext({ viewport: { width: 1200, height: 750 } })).newPage(); let n = 0;
const small = await (await browser.newContext()).newPage();
const show = async (what) => {
  const png = (await p.screenshot({ animations: 'allow' })).toString('base64');
  const j = await small.evaluate(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = 760; c.height = 475; c.getContext('2d').drawImage(i, 0, 0, 760, 475); return c.toDataURL('image/jpeg', 0.55).split(',')[1]; }, png);
  n++; console.log(`@@${n} ${what}`); for (let k = 0; k < j.length; k += 900) console.log(`@${n}:${j.slice(k, k + 900)}`);
};
await p.addInitScript(() => { localStorage.setItem('campus-it-readiness:role', 'admin'); });
await p.goto(WEB); await p.waitForSelector('.viewport');
await p.evaluate(async ([only, real]) => { const walk = (v) => { if (!v) return null; if (v.__c && v.__c.renderValsU) return v.__c; for (const k of v.__k || []) { const f = walk(k); if (f) return f; } return null; }; const a = window.__app = walk(document.getElementById('app').__k); a.switchMap(a.state.data.maps.find((m) => m.id.includes(only)).id); a.setLook({ look: real ? 'real' : 'current' }); }, [only, process.env.LOOK === 'real']);
await wait(1500);
if (process.env.PART === 'area') { // from Tracking, with the view turned by hand, to editing
  await p.locator('nav button', { hasText: 'Tracking' }).first().click(); await wait(2500); await p.evaluate(() => { __app.fitView(null, true, 'track'); __app.setState((st) => ({ view: Object.assign({}, st.view, { rot: st.view.rot + 12, zoom: st.view.zoom * 1.1 }) })); }); await wait(1200); await show('Tracking');
}
await p.locator('nav button', { hasText: 'Edit map' }).first().click(); await wait(2500); await show('editing');
const q = await p.evaluate(() => { const b = __app.state.data.buildings.slice().sort((x, y) => y.w * y.d - x.w * x.d)[0], r = document.querySelector(`[data-obj="b:${b.id}"] .roof`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
await p.mouse.move(...q); await p.mouse.down(); await wait(80); await p.mouse.up(); await wait(500); await show('a click on the biggest building');
await p.mouse.down(); for (let k = 1; k <= 25; k++) { await p.mouse.move(q[0] + k * 3, q[1] - k * 2); await wait(16); } await show('dragging, 75 px to the right and 50 up'); await wait(400); await show('held still');
await p.mouse.up(); await wait(500); await show('let go');
await browser.close(); close();
