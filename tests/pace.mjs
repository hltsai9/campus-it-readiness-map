// How quickly pictures come in the newest page, against an older one (out/old/<commit>.html): at rest with cars driving, and in a drag.
//   node pace.mjs 828fc28 m1
import * as pw from 'playwright';
import { WEB, close } from './serve.mjs';
const [old = '828fc28', only = 'm1'] = process.argv.slice(2), wait = (ms) => new Promise((r) => setTimeout(r, ms)), browser = await pw.chromium.launch(), res = {};
const med = (l) => Math.round(l.slice().sort((a, b) => a - b)[Math.floor(l.length / 2)] || 0);
for (const look of ['current', 'real']) for (const [v, url] of [['older', WEB.replace(/[^/]*$/, `tests/out/old/${old}.html`)], ['newest', WEB]]) {
  const c = await browser.newContext({ viewport: { width: 1200, height: 720 } }), p = await c.newPage(); await p.addInitScript((look) => { localStorage.setItem('campus-it-readiness:role', 'admin'); localStorage.setItem('campus-it-readiness:look', JSON.stringify({ look, light: 'day' })); }, look);
  await p.goto(url); await p.waitForSelector('[data-obj^="b:"]');
  await p.evaluate(([only, look]) => { const walk = (v) => { if (!v) return null; if (v.__c && v.__c.renderValsU) return v.__c; for (const k of v.__k || []) { const f = walk(k); if (f) return f; } return null; }; const a = window.__app = walk(document.getElementById('app').__k), id = a.state.data.maps.find((m) => m.id.includes(only)).id; if (id !== a.state.data.activeMapId) a.switchMap(id); a.setLook({ look }); a.setMode('edit'); }, [only, look]);
  if (look === 'real') await p.waitForFunction(() => !!__app._real, null, { timeout: 60000 }); await wait(4000); if (look === 'real' && v === 'newest') await p.evaluate(() => __app._real.finest()); // the same fineness in both
  const run = (step, ms) => p.evaluate(([step, ms]) => new Promise((ok) => {
    const a = __app, all = [], t0 = performance.now(); let last = 0, k = 0, on = null;
    const b = a.state.data.buildings.slice().sort((x, y) => y.w * y.d - x.w * x.d)[0], el = document.querySelector(`.bld[data-obj="b:${b.id}"] .roof`), r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, ev = (x, buttons) => ({ type: 'pointermove', clientX: x, clientY: y, button: 0, buttons, pointerType: 'mouse', pointerId: 1, target: el, currentTarget: document.querySelector('.viewport'), preventDefault() {} });
    if (step) { a.onDown(ev(x, 1)); on = true; }
    const f = (t) => { if (last) all.push(t - last); last = t; k++; if (performance.now() - t0 > ms && k > 4) { if (on) a.onUp({ ...ev(x + k, 0), type: 'pointerup' }); ok(all); return; } if (step) a.onMove(ev(x + 12 + k * 2, 1)); requestAnimationFrame(f); }; requestAnimationFrame(f);
  }), [step, ms]);
  const rest = med(await run(false, 5000)), drag = med(await run(true, 5000)); res[look + v] = [rest, drag]; console.log(`${look}, ${v}: ${rest} ms from picture to picture at rest, ${drag} ms in a drag`); await c.close();
}
const ok = res.realnewest[0] < res.realolder[0] * 0.8 && res.realnewest[1] < res.realolder[1] * 1.1 && res.currentnewest[0] < Math.max(40, res.currentolder[0] * 1.4) && res.currentnewest[1] < Math.max(60, res.currentolder[1] * 1.4);
console.log(ok ? 'ok   the newest page is not slower, and Realistic 3D is quicker' : 'FAIL the newest page is slower than it should be'); await browser.close(); close(); process.exit(ok ? 0 : 1);
