// Clicks and drags in Safari's engine, Firefox and Chrome, judged by what is drawn: the picked building's roof is painted pink,
// and pictures taken on the way show where it is.   cd tests && npm ci && npx playwright install webkit && node drag.mjs webkit
import * as pw from 'playwright';
import { WEB, close } from './serve.mjs';

const name = process.argv[2] || 'webkit', only = process.argv[3] || '', headed = process.env.HEADED === '1', real = process.env.LOOK === 'real', dpr = Number(process.env.DPR) || 1;
const browser = await pw[name].launch({ headless: !headed });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0, n = 0;
const ok = (what, good, seen) => { n++; if (!good) bad++; console.log(`${good ? 'ok  ' : 'FAIL'} ${name}: ${what}${good && !process.env.TALK ? '' : ' ' + JSON.stringify(seen)}`); };
console.log(name, browser.version(), process.platform, headed ? 'with a window' : 'without a window');

const open = async (storage = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e.message || e)));
  await p.addInitScript((storage) => { try { if (localStorage.getItem('t:seeded')) return; localStorage.setItem('t:seeded', '1'); localStorage.setItem('campus-it-readiness:role', 'admin'); localStorage.setItem('campus-it-readiness:tweaks', JSON.stringify({ animation: true })); for (const k in storage) localStorage.setItem(k, storage[k]); } catch (e) {} }, storage);
  await p.goto(WEB); await p.waitForSelector('.viewport');
  await p.evaluate(() => {
    const walk = (v) => { if (!v) return null; if (v.__c && v.__c.renderValsU) return v.__c; for (const k of v.__k || []) { const f = walk(k); if (f) return f; } return null; };
    window.__app = walk(document.getElementById('app').__k);
    window.__ev = {}; for (const k of ['selectstart', 'dragstart', 'pointercancel', 'lostpointercapture', 'scroll']) document.addEventListener(k, () => { window.__ev[k] = (window.__ev[k] || 0) + 1; }, true);
  });
  await p.evaluate((look) => { __app.setLook({ look }); }, real ? 'real' : 'current'); await wait(300); // the page starts in Realistic 3D where the browser can draw it
  if (real) { // in Realistic 3D the picture is a canvas: the picked building gets a pink outline on the ground there, and the others are left out
    await p.waitForFunction(() => !!__app._real || __app.state.realErr, null, { timeout: 60000 });
    console.log('Realistic 3D is ' + (await p.evaluate(() => __app._real ? 'on' : 'NOT ON')));
    await p.evaluate(() => { const r = __app._real, f = r.sync; r.finest(); /* a thin line on a coarser picture can't be measured this well; its own check is below */ r.sync = (sd) => f(window.__pink ? Object.assign({}, sd, { blds: sd.blds.filter((b) => 'b:' + b.id === window.__pink).map((b) => Object.assign({}, b, { ring: '#ff00ff', dim: false })), greens: [], bridges: [] }) : sd); });
  }
  await wait(900); return p;
};
const calm = async (p) => { let a = '', same = 0; for (let k = 0; k < 40 && same < 3; k++) { await wait(120); const b = await p.evaluate(() => JSON.stringify([__app.state.view, document.querySelector('.viewport').clientWidth])); same = b === a ? same + 1 : 0; a = b; } };
// Everything that could move on a click: the roof as laid out, the ground, whether the map area has scrolled, and what is selected as text
const look = (p, id) => p.evaluate((id) => {
  const v = document.querySelector('.viewport'), g = document.querySelector('.ground').getBoundingClientRect(), e = document.querySelector(`[data-obj="${id}"] .roof`) || document.querySelector(`[data-obj="${id}"]`), r = e.getBoundingClientRect(), b = __app.findObj({ t: id[0], id: id.slice(2) }), f = (n) => Math.round(n * 10) / 10;
  let up = 0; for (let q = v; q; q = q.parentElement) up += q.scrollTop + q.scrollLeft; for (const q of v.querySelectorAll('*')) up += q.scrollTop + q.scrollLeft;
  return { roof: [f(r.left + r.width / 2), f(r.top + r.height / 2)], ground: [f(g.left), f(g.top), f(g.width)], area: [v.clientWidth, v.clientHeight], scroll: up, text: String(getSelection()).trim().slice(0, 40), at: [b.x, b.y] };
}, id);
// The middle of the pink roof on a picture of the page: what somebody really sees
const seen = async (p, id) => {
  const png = (await p.screenshot({ animations: 'allow', caret: 'initial' })).toString('base64');
  return p.evaluate(async (src) => { const i = new Image(); i.src = 'data:image/png;base64,' + src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let x = 0, y = 0, n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] > 200 && d[k + 1] < 70 && d[k + 2] > 200) { n++; x += (k / 4) % c.width; y += Math.floor(k / 4 / c.width); } const s = innerWidth / c.width; return n ? [Math.round(x / n * s * 10) / 10, Math.round(y / n * s * 10) / 10, n] : null; }, png);
};
const paint = (p, id) => p.evaluate((id) => { window.__pink = id; if (__app._real) __app.forceUpdate(); let s = document.getElementById('t-pink'); if (!s) { s = document.createElement('style'); s.id = 't-pink'; document.head.appendChild(s); } s.textContent = id ? `[data-obj="${id}"] .roof,[data-obj="${id}"] .roof *{background:#ff00ff!important;border-color:#ff00ff!important;box-shadow:none!important;outline:0!important} .obar,.httag,.ohnd{display:none!important} [data-obj]:not([data-obj="${id}"]):not([data-obj="${id}"] *){visibility:hidden!important} [data-obj]:not([data-obj="${id}"]) *{visibility:hidden!important}` : ''; }, id);
const pick = (p) => p.evaluate(() => { const b = __app.state.data.buildings.slice().sort((a, b) => b.w * b.d - a.w * a.d); return b.length > 3 ? [b[0], b[b.length - 1]].map((x, i) => ['b:' + x.id, i < 1 ? 'big' : 'small', x.name]) : b.map((x) => ['b:' + x.id, 'big', x.name]); });
// places on the roof that belong to it: the middle (where the name is) and off to a side. Whole pixels, as a mouse reports them (Firefox cuts off the rest, and then misses a tiny roof)
const spots = (p, id) => p.evaluate((id) => { const r = document.querySelector(`[data-obj="${id}"] .roof`).getBoundingClientRect(), v = document.querySelector('.viewport').getBoundingClientRect(), out = []; for (const [x, y] of [[0.5, 0.5], [0.3, 0.5], [0.65, 0.4]]) { const X = Math.round(r.left + r.width * x), Y = Math.round(r.top + r.height * y), h = document.elementFromPoint(X, Y), o = h && h.closest('[data-obj]'); if (o && o.getAttribute('data-obj') === id && X > v.left + 120 && X < v.right - 60 && Y > v.top + 60 && Y < v.bottom - 60) out.push([X, Y]); } return out.slice(0, 1); }, id);
const far = (a, b) => a && b ? Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) * 10) / 10 : 999;

const half = process.env.HALF; // '1' or '2': this part in two jobs, where every picture takes long to draw
const t0 = Date.now(), p = await open(), maps = await p.evaluate(() => __app.state.data.maps.map((m) => m.id));
const nav = async (t) => { await p.locator('nav button', { hasText: t }).first().click(); await wait(400); await calm(p); };
// Realistic 3D gets coarser on a slow computer. Everything has to stay in its place then, and the picture must never be empty.
if (real && half !== '2') {
  await p.evaluate((m) => { __app.switchMap(m); }, maps.find((m) => !only || m.includes(only))); await wait(700); await nav('Edit map');
  const id = (await pick(p))[0][0]; await paint(p, id); await wait(300);
  const box = async () => { const png = (await p.screenshot({ animations: 'allow', caret: 'initial' })).toString('base64'); return p.evaluate(async (src) => { const i = new Image(); i.src = 'data:image/png;base64,' + src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, b = [1e9, 1e9, -1, -1]; for (let k = 0; k < d.length; k += 4) if (d[k] > 150 && d[k + 2] > 150 && d[k + 1] < Math.min(d[k], d[k + 2]) * 0.7) { const x = k / 4 % c.width, y = Math.floor(k / 4 / c.width); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; }, png); };
  const n = await p.evaluate(() => __app._real.fineness(99)), got = []; for (let k = n - 1; k >= 0; k--) { await p.evaluate((k) => { __app._real.fineness(k); }, k); await wait(150); got.push(await box()); }
  ok(`a coarser picture shows the building in the same place (${n} steps)`, n > 1 && got.every((b) => b[2] > 0 && b.every((v, i) => Math.abs(v - got[n - 1][i]) <= 4)), got); await paint(p, '');
}
for (const m of process.env.PART === 'clicks' ? [] : maps.filter((m) => m !== 'm-desert' && (!only || m.includes(only)))) for (const close of [1, 2.5]) {
  await p.evaluate((m) => { __app.switchMap(m); }, m); await wait(700); await nav('Edit map');
  let worst = 0; const res = { clicks: [], hops: [], roof: [], pics: [], slow: [], text: [], scroll: [] };
  for (const [id, size, label] of await pick(p)) {
    await p.evaluate(([id, close]) => { const d = __app.state.data, b = __app.findObj({ t: 'b', id: id.slice(2) }); __app.setState({ sel: null, extra: [] }); __app.fitView(null, true, 'edit'); if (close > 1) __app.setState((st) => ({ view: __app.camZoom(st.view, { x: b.x - d.mapW / 2, y: b.y - d.mapD / 2, h: 0 }, close, [40, 0]) })); }, [id, close]); await wait(400); await paint(p, id); await wait(100);
    for (const q of await spots(p, id)) {
      const tag = `${label} (${size})`, tiny = await p.evaluate((id) => { const r = document.querySelector(`[data-obj="${id}"] .roof`).getBoundingClientRect(); return r.width * r.height < 250; }, id); // too small to find on a picture
      // a click
      await p.evaluate(() => __app.setState({ sel: null, extra: [] })); await wait(80); const a0 = await look(p, id), s0 = await seen(p, id);
      await p.mouse.move(...q); await p.mouse.down(); await wait(60); await p.mouse.up(); await wait(350); const a1 = await look(p, id), s1 = await seen(p, id);
      if (far(a0.roof, a1.roof) > 1 || far(a0.ground, a1.ground) > 1 || (!tiny && far(s0, s1) > 6) || a1.scroll) res.clicks.push([tag, a0, a1, s0, s1]);
      if (a1.text) res.text.push([tag, 'click', a1.text]); if (a1.scroll) res.scroll.push([tag, 'click', a1.scroll]);
      // three drags in a row, at the speed of a hand; every frame is noted
      let go1 = null; for (let turn = 0; turn < 3; turn++) {
        const at = (await spots(p, id))[0] || q; await p.mouse.move(...at);
        // towards the middle of the map and back, so that its edge doesn't stop the building
        if (!turn) { const c = await p.evaluate(() => { const v = document.querySelector('.viewport').getBoundingClientRect(), c = camSee(__app.state.view, __app.camDeep(), { x: 0, y: 0, h: 0 }); return [v.left + v.width / 2 + c.x, v.top + v.height / 2 + c.y]; }), l = Math.hypot(c[0] - at[0], c[1] - at[1]); go1 = l > 60 ? [(c[0] - at[0]) / l * 2.6, (c[1] - at[1]) / l * 2.6] : [2.4, 1]; }
        const D = turn % 2 ? [-go1[0], -go1[1]] : go1;
        await p.evaluate((id) => {
          const el = document.querySelector(`[data-obj="${id}"] .roof`), log = window.__log = []; let m = [0, 0]; window.__go = true;
          window.__mv = (e) => { m = [e.clientX, e.clientY]; }; addEventListener('pointermove', window.__mv, true);
          if (!__app._om) { __app._om = __app.onMove; window.__cost = []; const f = __app.onMove.bind(__app); __app.onMove = (e) => { const t = performance.now(); f(e); const c = window.__cost; requestAnimationFrame(() => setTimeout(() => c.push(performance.now() - t))); }; __app.forceUpdate(); }
          const tick = () => { if (!window.__go) return; const r = (el.isConnected ? el : document.querySelector(`[data-obj="${id}"] .roof`)).getBoundingClientRect(); log.push([performance.now(), m[0], m[1], r.left + r.width / 2, r.top + r.height / 2]); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
        }, id);
        const before = await seen(p, id); await p.mouse.down(); const steps = 40; let start = null, pics = [];
        for (let k = 1; k <= steps; k++) {
          await p.mouse.move(at[0] + D[0] * k, at[1] + D[1] * k); await wait(12);
          if (k === 8 || k === 40) { await wait(120); const s = await seen(p, id); pics.push([s, k, (await look(p, id)).roof]); }
        }
        const mid = await look(p, id); await p.mouse.up(); await wait(150); const after = await look(p, id), s2 = await seen(p, id);
        const log = await p.evaluate(() => { window.__go = false; removeEventListener('pointermove', window.__mv, true); return window.__log; });
        // between two frames the roof goes about as far as the pointer went
        let hop = 0; for (let k = 6; k < log.length; k++) { const a = log[k - 3], b = log[k], dr = [b[3] - a[3], b[4] - a[4]], back = (dr[0] * D[0] + dr[1] * D[1]) / 2.6; hop = Math.max(hop, -back, Math.hypot(...dr) - 60); }
        if (hop > 2) res.hops.push([tag, turn, Math.round(hop)]);
        // and on the pictures, from the first to the last, as far as the pointer
        const [f, l] = pics; const go = (a, b) => a[0] && b[0] ? far([a[0][0] + D[0] * (b[1] - a[1]), a[0][1] + D[1] * (b[1] - a[1])], b[0]) : 999;
        const whole = pics.every((x) => x[0] && before && Math.abs(x[0][2] / before[2] - 1) < 0.12); // not cut off by the edge of the map area
        // The building itself: the middle of its roof goes exactly as far as the pointer, which took it there
        const rf = far([f[2][0] + D[0] * (l[1] - f[1]), f[2][1] + D[1] * (l[1] - f[1])], l[2]); worst = Math.max(worst, rf); if (rf > 5) res.roof.push([tag, turn, Math.round(rf * 10) / 10, f[2], l[2], D]);
        // In Realistic 3D the pictures show a line around the foot of the building. The building hides a part of it, another one as it moves: less exact
        const e = whole ? go(f, l) : 0; if (!tiny && (e > (real ? 32 : 20) || far(l && l[0], s2) > 6)) res.pics.push([tag, turn, before, pics, s2, mid.at, after.at]);
        if (mid.text || after.text) res.text.push([tag, 'drag ' + turn, mid.text || after.text]); if (mid.scroll || after.scroll) res.scroll.push([tag, 'drag ' + turn, mid.scroll, after.scroll]);
      }
      const cost = await p.evaluate(() => { const c = window.__cost.splice(0).sort((a, b) => a - b); return [c.length, Math.round(c[Math.floor(c.length / 2)] || 0), Math.round(c[Math.floor(c.length * 0.95)] || 0)]; }); res.slow.push([tag, ...cost]);
    }
  }
  const w = `${m}, ${close === 1 ? 'whole map' : 'close up'}`, ev = await p.evaluate(() => { const e = window.__ev; window.__ev = {}; return e; });
  ok(`${w}: a click leaves everything where it is`, !res.clicks.length, res.clicks.slice(0, 2));
  ok(`${w}: a dragged building never goes back or hops`, !res.hops.length, res.hops.slice(0, 6));
  ok(`${w}: the building goes exactly as far as the pointer (${worst} px off at most)`, !res.roof.length, res.roof.slice(0, 3));
  ok(`${w}: on pictures it goes as far as the pointer, and stays where it was let go`, !res.pics.length, res.pics.slice(0, 2));
  ok(`${w}: no text gets selected, and the map area never scrolls`, !res.text.length && !res.scroll.length && !ev.dragstart && !ev.pointercancel, [res.text.slice(0, 4), res.scroll.slice(0, 4), ev]);
  console.log(`     time for one step, [building, steps, middle, slowest 5%] in ms: ${JSON.stringify(res.slow)} ${JSON.stringify(ev)}`);
  await paint(p, ''); console.log('     ' + Math.round((Date.now() - t0) / 1000) + ' s');
}
// One wrong report of the pointer during a click or a drag (another pointing device, a remote screen): it moves nothing, and a click soon after coming from Tracking neither
if (process.env.PART === 'clicks') for (const m of maps.filter((m) => m !== 'm-desert' && (!only || m.includes(only)))) {
  await p.evaluate((m) => { __app.switchMap(m); }, m); await wait(700); await nav('Edit map'); const out = [];
  const stray = (x, y, id = 1) => p.evaluate(([x, y, id]) => { document.querySelector('.viewport').dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerId: id, pointerType: 'mouse', buttons: 1, bubbles: true })); }, [x, y, id]);
  for (const [id, size, label] of half === '2' ? [] : await pick(p)) {
    await p.evaluate(() => { __app.setState({ sel: null, extra: [] }); __app.fitView(null, true, 'edit'); }); await wait(300); const q = (await spots(p, id))[0]; if (!q) continue;
    for (const [how, bad, end, D] of [['a stray in the middle of a click', [0, 0], false, 0], ['a stray at the end of a click', [2, 3], true, 0], ['a stray at the lower right', [1430, 890], false, 0], ['a stray in a drag', [0, 0], false, 40]]) {
      await p.evaluate(() => __app.setState({ sel: null, extra: [] })); await wait(60); const a = await look(p, id); await p.mouse.move(...q); await p.mouse.down();
      for (let k = 1; k <= 10; k++) { await p.mouse.move(q[0] + (D ? D * k / 10 : k % 2), q[1]); if (k === 6) { await stray(...bad); if (!end) await p.mouse.move(q[0] + (D ? D * 0.62 : 1), q[1]); else { await wait(150); break; } } }
      await p.mouse.move(q[0] + D, q[1] + (D ? 0 : 1)); await p.mouse.up(); await wait(350); const b = await look(p, id), off = Math.hypot(b.roof[0] - a.roof[0] - D, b.roof[1] - a.roof[1]);
      if (off > (D ? 16 : 1) || (!D && String(a.at) !== String(b.at))) out.push([label, size, how, a, b]); await p.evaluate(() => { if (__app.state.histU) __app.undo(); }); await wait(100);
    }
  }
  if (half !== '2') ok(`${m}: a stray pointer report moves nothing`, !out.length, out.slice(0, 2));
// Every way into Edit map: from the first picture on, nothing glides any more, also with a click right away
  const slid = []; let ways = 0;
  for (const from of ['Presentation', 'Tracking', 'Tracking, a building picked', 'Tracking, still moving', 'Traffic', 'Inside', 'Suggestions']) for (const click of half ? [half === '2'] : [false, true]) {
    const [id, , label] = (await pick(p))[0]; await p.locator('nav button', { hasText: 'Presentation' }).first().click(); await wait(300); await p.evaluate(() => __app.fitView(null, true)); await wait(200);
    if (from !== 'Presentation') { await p.locator('nav button', { hasText: from.split(',')[0] }).first().click(); await wait(from.includes('moving') ? 80 : 1000); }
    if (from.includes('picked')) { const q = (await spots(p, id))[0]; if (q) { await p.mouse.click(...q); await wait(1300); } }
    await p.evaluate((id) => {
      const log = window.__in = []; window.__go = true; const t0 = performance.now(), tick = () => { if (!window.__go) return; const e = document.querySelector(`[data-obj="${id}"] .roof`); if (e && __app.state.mode === 'edit' && document.querySelector('.mode-edit')) { const r = e.getBoundingClientRect(); log.push([performance.now() - t0, r.left + r.width / 2, r.top + r.height / 2, r.width].map((n) => Math.round(n * 10) / 10)); } requestAnimationFrame(() => setTimeout(tick)); }; // after the page has drawn
      document.querySelectorAll('nav button').forEach((b) => { if (b.textContent.includes('Edit map')) b.click(); }); requestAnimationFrame(() => setTimeout(tick)); }, id);
    await wait(60); if (click) { const q = (await spots(p, id))[0]; if (q) await p.mouse.click(...q); } await p.waitForFunction(() => { const l = window.__in; return l.length > 3 && l[l.length - 1][0] - l[0][0] > 900; }, null, { timeout: 60000 }).catch(() => {});
    const l = await p.evaluate(() => { window.__go = false; return window.__in; }), f = l[0]; ways++;
    let gap = f ? f[0] : 0; l.forEach((x, i) => { if (i) gap = Math.max(gap, x[0] - l[i - 1][0]); }); const off = l.length > 1 ? Math.max(...l.map((x) => Math.hypot(x[1] - f[1], x[2] - f[2]) + Math.abs(x[3] - f[3]))) : 999; console.log(`     into Edit map from ${from}${click ? ', a click' : ''}: ${l.length} pictures (longest wait ${Math.round(gap)} ms), moved ${Math.round(off * 10) / 10} px, first ${f}`); if (off > 1.5) slid.push([from, click ? 'with a click' : '', label, Math.round(off), f, l[l.length - 1], l.length]);
  }
  ok(`${m}: nothing glides once Edit map is open, from every tab, with a click right away or not (${ways})`, !slid.length, slid.slice(0, 4));
}
// From here on the page's clock goes 40 ms for each frame, however long a frame takes here: so a flight is seen in as many steps as on a fast computer
await p.evaluate(() => { const R = window.requestAnimationFrame.bind(window), N = performance.now.bind(performance); let t = N(); performance.now = () => t; window.requestAnimationFrame = (f) => R(() => f(t)); const go = () => { t += 40; R(go); }; R(go); });
// a click in Tracking: the camera goes to the building, which ends up whole and in the middle
if (half !== '1') for (const m of maps.filter((m) => m !== 'm-desert' && (!only || m.includes(only)))) {
  await p.evaluate((m) => { __app.switchMap(m); }, m); await wait(500); await nav('Tracking'); const out = [], stray = [];
  for (const [id, size, label] of await pick(p)) {
    await p.evaluate(() => { __app.setState({ sel: null, extra: [] }); __app.fitView(null, true, 'track'); }); await wait(300); const q = (await spots(p, id))[0]; if (!q) { out.push([label, 'not reachable']); continue; }
    await p.evaluate((id) => { const el = document.querySelector(`[data-obj="${id}"] .roof`), log = window.__path = []; window.__go = true; const t0 = performance.now(), tick = () => { if (!window.__go) return; const v = document.querySelector('.viewport').getBoundingClientRect(), r = (el.isConnected ? el : document.querySelector(`[data-obj="${id}"] .roof`)).getBoundingClientRect(); log.push([performance.now() - t0, v.width, r.left + r.width / 2 - v.left, r.top + r.height / 2 - v.top].map(Math.round)); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, id);
    await p.mouse.click(...q); await p.waitForFunction(() => { const l = window.__path; return l.length > 1 && l[l.length - 1][0] - l[0][0] > 1100; }, null, { timeout: 90000 }); await calm(p);
    const path = await p.evaluate(() => { window.__go = false; return window.__path; }), a = path[0], z = path[path.length - 1]; let off = 0, pic = []; // how far it strays from the straight way there
    for (const c of path) { const lx = z[2] - a[2], ly = z[3] - a[3], l = Math.hypot(lx, ly) || 1, u = Math.max(0, Math.min(1, ((c[2] - a[2]) * lx + (c[3] - a[3]) * ly) / l / l)); off = Math.max(off, Math.hypot(c[2] - a[2] - lx * u, c[3] - a[3] - ly * u)); if (!pic.length || c[0] - pic[pic.length - 1][0] > 70) pic.push(c); }
    stray.push([label, size, Math.round(off)]);
    console.log(`     ${label} (${size}) strays ${Math.round(off)} px; [ms, map area's width, x, y]: ${JSON.stringify(pic.slice(0, 16))}`);
    out.push([label, size, await p.evaluate((id) => { const v = document.querySelector('.viewport').getBoundingClientRect(), r = document.querySelector(`[data-obj="${id}"] .roof`).getBoundingClientRect(); return [Math.round(r.left + r.width / 2 - v.left - v.width / 2), Math.round(r.top + r.height / 2 - v.top - v.height / 2), Math.round(r.width / v.width * 100), Math.round(r.height / v.height * 100)]; }, id)]);
  }
  ok(`${m}, Tracking: the picked building is in the middle, and fits`, out.every((o) => o[1] === 'not reachable' || (Math.abs(o[2][0]) < 120 && Math.abs(o[2][1]) < 140 && o[2][2] < 95 && o[2][3] < 95)), out);
  ok(`${m}, Tracking: a clicked building goes straight to the middle, without a swing to the far side`, stray.every((x) => x[2] < 20), stray);
}
// From Tracking, with the view turned by hand, to editing: the map area gets wider. The picture has to follow it at once, not at the next click.
if (real && half !== '1') for (const m of maps.filter((m) => m !== 'm-desert' && (!only || m.includes(only)))) {
  await p.evaluate((m) => { __app.switchMap(m); }, m); await wait(500); await nav('Tracking'); const [id, , label] = (await pick(p))[0];
  await p.evaluate(() => { __app.fitView(null, true, 'track'); __app.setState((st) => ({ view: Object.assign({}, st.view, { rot: st.view.rot + 12, zoom: st.view.zoom * 0.9 }) })); }); await paint(p, ''); await wait(200); await nav('Edit map'); await wait(1500);
  const size = () => p.evaluate(() => { const c = document.querySelector('[data-realcv]'), v = document.querySelector('.viewport'); return { picture: Math.round(c.width / __app._real.ratio()), area: v.clientWidth }; });
  const s0 = await size(); await p.screenshot({ path: `out/area-${name}-${m}-1.png` });
  const q = await p.evaluate((id) => { const r = document.querySelector(`[data-obj="${id}"] .roof`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id); await p.mouse.click(...q); await wait(400);
  ok(`${m}: the picture fits the map area as soon as editing starts, before any click`, Math.abs(s0.picture - s0.area) <= 1, { label, before: s0, 'after a click': await size() });
}
ok('no page errors', !p.errs.length, p.errs);
await browser.close(); close();
console.log(bad ? `${bad} of ${n} failed` : `all ${n} passed`);
process.exit(bad ? 1 : 0);
