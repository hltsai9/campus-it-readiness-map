// How long one frame takes on a map: at rest, while the camera moves, while a building is dragged, and what a bare move of that building costs.
//   node speed.mjs webkit fab21
import * as pw from 'playwright';
import { WEB, close } from './serve.mjs';
const name = process.argv[2] || 'webkit', only = process.argv[3] || 'm1', wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await pw[name].launch({ headless: process.env.HEADED !== '1' }), p = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: Number(process.env.DPR) || 1 })).newPage(), t0 = Date.now(), say = (w, x) => console.log(`${String(Math.round((Date.now() - t0) / 1000)).padStart(4)} s  ${name} ${only}: ${w}  ${JSON.stringify(x)}`);
await p.addInitScript(() => { localStorage.setItem('campus-it-readiness:role', 'admin'); });
await p.goto(WEB); await p.waitForSelector('.viewport');
await p.evaluate((only) => {
  const walk = (v) => { if (!v) return null; if (v.__c && v.__c.renderValsU) return v.__c; for (const k of v.__k || []) { const f = walk(k); if (f) return f; } return null; };
  const a = window.__app = walk(document.getElementById('app').__k); a.switchMap(a.state.data.maps.find((m) => m.id.includes(only)).id);
  // runs "step" once a frame for up to 4 seconds and gives the time from frame to frame, and how much of it was the page's own work
  window.run = async (step, ms = 4000) => {
    const frame = () => new Promise(requestAnimationFrame), all = [], own = []; await frame(); const start = performance.now(); let last = performance.now(), k = 0;
    while (performance.now() - start < ms && k < 60) { const t = performance.now(); if (step) step(k); await Promise.resolve(); await new Promise((r) => setTimeout(r)); own.push(performance.now() - t); await frame(); const n = performance.now(); all.push(n - last); last = n; k++; }
    const mid = (x) => { x.sort((a, b) => a - b); return [Math.round(x[Math.floor(x.length / 2)]), Math.round(x[Math.floor(x.length * 0.9)])]; }; return { frames: k, frame: mid(all), own: mid(own) };
  };
}, only);
if (process.env.LOOK === 'real') { await p.evaluate(() => window.__app.setLook({ look: 'real' })); await p.waitForFunction(() => !!window.__app._real || window.__app.state.realErr, null, { timeout: 60000 }); say('Realistic 3D', await p.evaluate(() => { const c = document.querySelector('[data-realcv]'), g = c && (c.getContext('webgl2') || c.getContext('webgl')), x = g && g.getExtension('WEBGL_debug_renderer_info'); return window.__app._real ? 'on, ' + (x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '') : 'NOT ON'; })); }
await wait(2500); say('at rest, cars driving', await p.evaluate(() => run()));
await p.evaluate(() => { const a = window.__app; a.setState({ mode: 'edit', editTab: 'layout', sel: null, extra: [] }); }); await wait(2500);
for (const near of [false, true]) {
  const w = near ? 'close up, ' : 'whole map, ';
  const id = await p.evaluate((near) => { const a = window.__app, d = a.state.data, b = d.buildings.slice().sort((x, y) => y.w * y.d - x.w * x.d)[0]; a._fitSoon = false; a.fitView(null, true, 'edit'); if (near) a.setState((st) => ({ view: a.camZoom(st.view, { x: b.x - d.mapW / 2, y: b.y - d.mapD / 2, h: 0 }, 2.5, [40, 0]) })); return b.id; }, near); await wait(2000);
  say(w + 'at rest', await p.evaluate(() => run()));
  say(w + 'the camera moves', await p.evaluate(() => { const v = window.__app.state.view, el = document.querySelector('[data-cam]'); return run((k) => { el.style.transform = window.__app.camCss(Object.assign({}, v, { panX: v.panX + k })); }); })); await p.evaluate(() => window.__app.forceUpdate());
  for (const kind of ['big', 'small']) {
    const q = kind === 'big' ? id : await p.evaluate(() => window.__app.state.data.buildings.slice().sort((x, y) => x.w * x.d - y.w * y.d)[0].id);
    say(w + kind + ' building dragged as now', await p.evaluate((q) => { const a = window.__app, b = a.findObj({ t: 'b', id: q }), x = b.x, y = b.y; a.setState({ sel: { t: 'b', id: q }, extra: [] }); return run((k) => a.applyUpdates({ ['b:' + q]: { x: x + k * 4, y: y } })); }, q)); await wait(300);
    say(w + kind + ' building, only its place on the page changes', await p.evaluate((q) => { const el = document.querySelector(`[data-obj="b:${q}"]`), l = parseFloat(el.style.left); return run((k) => { el.style.left = l + k * 4 + 'px'; }); }, q));
    say(w + kind + ' building, moved as a layer', await p.evaluate((q) => { const el = document.querySelector(`[data-obj="b:${q}"]`); return run((k) => { el.style.transform = `translate3d(${k * 4}px,0,0)`; }).then((r) => { el.style.transform = ''; return r; }); }, q));
    await p.evaluate(() => { while (window.__app._undo.length) window.__app.undo(); }); await wait(300);
  }
}
for (const [w, off] of [['without cars', '.ncar'], ['without the names on the roofs', '.roofname'], ['without the road drawing', '.mapart'], ['without buildings', '.bld'], ['without road boxes', '.road'], ['without plants', '[data-obj^="g:"]']]) {
  await p.evaluate((off) => { let s = document.getElementById('t-off'); if (!s) { s = document.createElement('style'); s.id = 't-off'; document.head.appendChild(s); } s.textContent = off + '{display:none!important}'; }, off); await wait(700); say('close up at rest, ' + w, await p.evaluate(() => run(null, 2500)));
}
say('how much is on the page', await p.evaluate(() => ({ all: document.querySelectorAll('.viewport *').length, buildings: document.querySelectorAll('.bld *').length, roads: document.querySelectorAll('.road').length, plants: document.querySelectorAll('[data-obj^="g:"]').length, dpr: devicePixelRatio, cores: navigator.hardwareConcurrency })));
await browser.close(); close();
