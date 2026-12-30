// Clicks big buildings in Edit map in as many ways as people do, and lists every way in which something moved that should not have.
//   node sweep.mjs chromium fab21 real 1440x900 1
import * as pw from 'playwright';
import { WEB, close } from './serve.mjs';
const [name = 'chromium', only = 'm1', lookName = 'real', size = '1440x900', dprT = '1'] = process.argv.slice(2), [W, H] = size.split('x').map(Number), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await pw[name].launch(), t0 = Date.now(); let bad = 0, n = 0; const kinds = {};
const say = (s) => console.log(`${String(Math.round((Date.now() - t0) / 1000)).padStart(4)} s ${s}`);
const start = async () => {
  const p = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(dprT) })).newPage(); p.on('pageerror', (e) => say('page error ' + e.message));
  await p.addInitScript((look) => { if (localStorage.getItem('t:s')) return; localStorage.setItem('t:s', '1'); localStorage.setItem('campus-it-readiness:role', 'admin'); }, lookName);
  await p.goto(WEB); await p.waitForSelector('.viewport');
  await p.evaluate(([only, look]) => { const walk = (v) => { if (!v) return null; if (v.__c && v.__c.renderValsU) return v.__c; for (const k of v.__k || []) { const f = walk(k); if (f) return f; } return null; }; const a = window.__app = walk(document.getElementById('app').__k); const id = a.state.data.maps.find((m) => m.id.includes(only)).id; if (a.state.data.activeMapId !== id) a.switchMap(id); a.setLook({ look }); }, [only, lookName]);
  await wait(1500); return p;
};
// what is on the screen, and what is in the data
const now = (p, id) => p.evaluate((id) => {
  const f = (x) => Math.round(x * 10) / 10, v = document.querySelector('.viewport'), r = v.getBoundingClientRect(), e = document.querySelector(`.bld[data-obj="b:${id}"] .roof`).getBoundingClientRect(), b = __app.findObj({ t: 'b', id }), s = __app.state, c = document.querySelector('[data-realcv]'), cr = c && c.getBoundingClientRect(), o = {};
  let up = 0; for (let q = v; q; q = q.parentElement) up += q.scrollTop + q.scrollLeft; up += scrollX + scrollY;
  o.roof = [f(e.left + e.width / 2), f(e.top + e.height / 2)]; o.area = [f(r.left), f(r.top), f(r.width), f(r.height)]; o.scroll = up; o.obj = [b.x, b.y, b.w, b.d]; o.view = ['rot', 'tilt', 'zoom', 'panX', 'panY', 'panZ'].map((k) => Math.round((s.view[k] || 0) * 1000) / 1000); o.n = s.data.buildings.length; o.sel = s.sel && s.sel.t + ':' + s.sel.id;
  if (c) { const k = __app._realIn && __app._realIn.cam; o.pic = [f(cr.left - r.left), f(cr.top - r.top), f(cr.width - r.width), f(cr.height - r.height), f(c.width / c.height - r.width / r.height)]; o.cam = k && [k.rot - s.view.rot, k.tilt - s.view.tilt, k.zoom - s.view.zoom, k.panX - s.view.panX, k.panY - s.view.panY, (k.panZ || 0) - (s.view.panZ || 0)].map((x) => Math.round(x * 100) / 100); }
  return o;
}, id);
const diff = (a, b, move) => { const o = {}; for (const k of ['area', 'scroll', 'view', 'n']) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) o[k] = [a[k], b[k]]; if (Math.hypot(b.roof[0] - a.roof[0] - move[0], b.roof[1] - a.roof[1] - move[1]) > (move[0] || move[1] ? 16 : 1)) o.roof = [a.roof, b.roof, move]; if (!move[0] && !move[1] && JSON.stringify(a.obj) !== JSON.stringify(b.obj)) o.obj = [a.obj, b.obj]; if (a.obj[2] !== b.obj[2] || a.obj[3] !== b.obj[3]) o.size = [a.obj, b.obj]; if (b.pic && b.pic.some((x) => Math.abs(x) > 1)) o.pic = b.pic; if (b.cam && b.cam.some((x) => Math.abs(x) > 0.11)) o.cam = b.cam; return Object.keys(o).length ? o : null; };
const report = (how, label, d) => { n++; if (!d) return; bad++; const k = how + ' | ' + Object.keys(d).join('+'); kinds[k] = (kinds[k] || 0) + 1; if (kinds[k] < 4) say(`MOVED ${how} | ${label}: ${JSON.stringify(d)}`); };
const spots = (p, id) => p.evaluate((id) => { const h = [], v = document.querySelector('.viewport').getBoundingClientRect(), els = document.querySelectorAll(`.bld[data-obj="b:${id}"] .roof, .bld[data-obj="b:${id}"] .face`), seen = {}; for (const el of els) { const r = el.getBoundingClientRect(), kind = el.classList.contains('roof') ? 'roof' : 'wall'; for (const [x, y, w] of [[0.5, 0.5, 'middle'], [0.72, 0.5, 'right'], [0.3, 0.5, 'left'], [0.5, 0.8, 'near'], [0.5, 0.2, 'far']]) { const X = r.left + r.width * x, Y = r.top + r.height * y, q = document.elementFromPoint(X, Y), o = q && q.closest('[data-obj]'), key = kind + ' ' + w; if (seen[key] || !o || o.getAttribute('data-obj') !== 'b:' + id || (q !== el && !el.contains(q)) || X < v.left + 70 || X > v.right - 60 || Y < v.top + 50 || Y > v.bottom - 50) continue; seen[key] = 1; h.push([X, Y, key]); } } return h; }, id);
const big = (p, k) => p.evaluate((k) => __app.state.data.buildings.slice().sort((a, b) => b.w * b.d - a.w * a.d).slice(0, k).map((b) => [b.id, b.name]), k);
const nav = (p, t) => p.locator('nav button', { hasText: t }).first().click();

// 1. Every way into Edit map, and a click soon after it
for (const from of ['start', 'Tracking', 'Tracking, a building picked', 'Tracking, turned', 'Traffic', 'Inside', 'Suggestions']) for (const after of [120, 400, 900, 2500]) {
  if (Date.now() - t0 > 330000) { say('out of time for the ways in'); break; }
  const p = await start(); try {
    const [[id, label]] = await big(p, 1);
    if (from.startsWith('Tracking')) { await nav(p, 'Tracking'); await wait(1400); }
    if (from === 'Tracking, a building picked') { const s = (await spots(p, id))[0]; if (s) await p.mouse.click(s[0], s[1]); await wait(1800); }
    if (from === 'Tracking, turned') { const v = await p.locator('.viewport').boundingBox(); await p.mouse.move(v.x + 30, v.y + v.height - 60); await p.mouse.down(); await p.mouse.move(v.x + 90, v.y + v.height - 80, { steps: 5 }); await p.mouse.up(); await wait(300); }
    if (from === 'Traffic') { await nav(p, 'Traffic'); await wait(1200); } if (from === 'Inside') { await nav(p, 'Inside'); await wait(1200); } if (from === 'Suggestions') { await nav(p, 'Suggestions'); await wait(1200); }
    await nav(p, 'Edit map'); await wait(after);
    const s = (await spots(p, id))[0]; if (!s) { say(`${from}, ${after} ms: the building is not reachable`); continue; }
    await p.mouse.move(s[0], s[1]); await p.mouse.down(); await wait(30); const a = await now(p, id); await wait(50); await p.mouse.up(); await wait(1500); const b = await now(p, id);
    report(`from ${from}, a click after ${after} ms`, label, diff(a, b, [0, 0]));
    await p.mouse.click(s[0], s[1]); await wait(700); report(`from ${from}, a second click`, label, diff(b, await now(p, id), [0, 0]));
  } finally { await p.context().close(); }
}
say('ways in: done');
// 2. Hands: exact, shaky, a flick, a slow and a quick drag, double clicks; whole map and close up; every spot
const p = await start(); await nav(p, 'Edit map'); await wait(2500);
for (const close of [1, 2.2]) for (const [id, label] of [...await big(p, 4)]) for (const how of ['click', 'shaky', 'double', 'drag right down', 'drag left up', 'quick']) {
  if (Date.now() - t0 > 600000) break;
  await p.evaluate(([id, close]) => { const d = __app.state.data, b = __app.findObj({ t: 'b', id }); __app.setState({ sel: null, extra: [] }); __app.fitView(null, true, 'edit'); if (close > 1) __app.setState((st) => ({ view: __app.camZoom(st.view, { x: b.x - d.mapW / 2, y: b.y - d.mapD / 2, h: 0 }, close, [40, 0]) })); }, [id, close]); await wait(300);
  for (const s of (await spots(p, id)).slice(0, how === 'click' ? 9 : 4)) {
    await p.evaluate(() => __app.setState({ sel: null, extra: [] })); await wait(60); const a = await now(p, id); await p.mouse.move(s[0], s[1]); let mv = [0, 0];
    if (how === 'double') await p.mouse.dblclick(s[0], s[1]);
    else {
      await p.mouse.down(); await wait(30);
      if (how === 'shaky') { await p.mouse.move(s[0] + 3, s[1] + 2); await p.mouse.move(s[0] - 2, s[1] + 3); }
      const D = { 'drag right down': [60, 40], 'drag left up': [-60, -40], quick: [50, 30] }[how];
      if (D) { const st = how === 'quick' ? 2 : 24; for (let k = 1; k <= st; k++) { await p.mouse.move(s[0] + D[0] * k / st, s[1] + D[1] * k / st); if (st > 2) await wait(8); } mv = how === 'quick' ? [D[0] / 2, D[1] / 2] : D; }
      await wait(30); await p.mouse.up();
    }
    await wait(450); const b = await now(p, id); report(`${how}, ${close > 1 ? 'close up' : 'whole map'}, ${s[2]}`, label, diff(a, b, mv)); await p.evaluate(() => { if (__app.state.histU) __app.undo(); }); await wait(60);
  }
}
say(`${bad} of ${n} moved: ${JSON.stringify(kinds, null, 1)}`);
await browser.close(); close();
