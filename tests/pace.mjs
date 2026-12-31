// How quickly pictures come in the newest page, against an older one (old-<commit>.html, beside index.html so that it reads config.json too): at rest with cars driving, and in a drag.
//   node pace.mjs 828fc28 m1
import * as pw from 'playwright';
import { WEB, close } from './serve.mjs';
const [old = '828fc28', only = 'm1'] = process.argv.slice(2), wait = (ms) => new Promise((r) => setTimeout(r, ms)), browser = await pw.chromium.launch(), res = {};
const med = (l) => Math.round(l.slice().sort((a, b) => a - b)[Math.floor(l.length / 2)] || 0), mean = (l) => Math.round(l.reduce((a, b) => a + b, 0) / Math.max(1, l.length));
const O = ['older', WEB.replace(/[^/]*$/, `old-${old}.html`)], N = ['newest', WEB];
for (const look of ['current', 'real']) for (const [v, url] of [O, N, N, O]) { // there and back, so that a machine getting slower counts for both
  const c = await browser.newContext({ viewport: { width: 1200, height: 720 } }), p = await c.newPage(); await p.addInitScript((look) => { localStorage.setItem('campus-it-readiness:role', 'admin'); localStorage.setItem('campus-it-readiness:look', JSON.stringify({ look, light: 'day' })); }, look);
  await p.goto(url); await p.waitForSelector('[data-obj^="b:"]');
  await p.evaluate(([only, look]) => { const walk = (v) => { if (!v) return null; if (v.__c && v.__c.renderValsU) return v.__c; for (const k of v.__k || []) { const f = walk(k); if (f) return f; } return null; }; const a = window.__app = walk(document.getElementById('app').__k), id = a.state.data.maps.find((m) => m.id.includes(only)).id; if (id !== a.state.data.activeMapId) a.switchMap(id); if (a.props.animation === false) throw new Error('nothing moves here: config.json was not read'); a.setLook({ look }); a.setMode('edit'); }, [only, look]);
  if (look === 'real') await p.waitForFunction(() => !!__app._real, null, { timeout: 60000 }); await wait(4000); if (look === 'real' && v === 'newest') await p.evaluate(() => __app._real.finest()); // the same fineness in both
  const run = (step, ms) => p.evaluate(([step, ms]) => new Promise((ok) => {
    const a = __app, all = [], t0 = performance.now(); let last = 0, k = 0, on = null;
    const b = a.state.data.buildings.slice().sort((x, y) => y.w * y.d - x.w * x.d)[0], el = document.querySelector(`.bld[data-obj="b:${b.id}"] .roof`), r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, ev = (x, buttons) => ({ type: 'pointermove', clientX: x, clientY: y, button: 0, buttons, pointerType: 'mouse', pointerId: 1, target: el, currentTarget: document.querySelector('.viewport'), preventDefault() {} });
    if (step) { a.onDown(ev(x, 1)); on = true; }
    const f = (t) => { if (last) all.push(t - last); last = t; k++; if (performance.now() - t0 > ms && k > 4) { if (on) a.onUp({ ...ev(x + k, 0), type: 'pointerup' }); ok(all); return; } if (step) a.onMove(ev(x + 12 + k * 2, 1)); requestAnimationFrame(f); }; requestAnimationFrame(f);
  }), [step, ms]);
  // what one step of the cars, and one step of a dragged building, costs in Realistic 3D, drawn to the end
  const cost = look === 'real' ? await p.evaluate(() => {
    const a = __app, r = a._real, gl = r.canvas.getContext('webgl2') || r.canvas.getContext('webgl'), px = new Uint8Array(4), end = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), b = a.state.data.buildings[0], out = [];
    for (const step of [() => { a._carDrawn = 0; a.netDraw(true); }, (k) => { r.slide('b', b.id, b.x + k, b.y); r.render(); }]) { end(); const l = []; for (let k = 0; k < 7; k++) { const t = performance.now(); step(k); end(); l.push(performance.now() - t); } out.push(l.sort((x, y) => x - y)[3]); } return out.map(Math.round);
  }) : [0, 0];
  const rest = mean(await run(false, 4000)), drag = mean(await run(true, 4000)), e = res[look + v]; res[look + v] = e ? e.map((x, i) => (x + [rest, drag, ...cost][i]) / 2) : [rest, drag, ...cost];
  console.log(`${look}, ${v}: ${rest} ms from picture to picture at rest, ${drag} ms in a drag; a step of the cars ${cost[0]} ms, of a building ${cost[1]} ms`); await c.close();
}
const n = res.realnewest, o = res.realolder, cn = res.currentnewest, co = res.currentolder, ok = n[1] < o[1] * 0.85 && n[0] < o[0] * 1.1 && n[2] < o[2] * 1.1 && cn[0] < co[0] * 1.25 && cn[1] < co[1] * 1.25;
console.log(ok ? 'ok   the newest page is not slower, and drags in Realistic 3D are quicker' : 'FAIL the newest page is slower than it should be'); await browser.close(); close(); process.exit(ok ? 0 : 1);
