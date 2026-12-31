// Opens the built page in Chrome, checks that it works, and saves pictures of it in tests/out/.
//   cd tests && npm install && CHROME=/path/to/chrome npm test
// A word after it runs one part: web, disk, people (editing, roles, files, suggestions), moves, moves3d (clicks and drags), big, bigclose, bigsat, bigfab, bigfabclose, big3d (the same for the biggest buildings), teams, roads-current, roads-real (cars and joined roads), cars-current, cars-real (a car's area and Follow), heights-current, heights-real (roads that go up and down), inside or screens (saved work, phone, desktop).
// Uses the demo maps only. The page is opened from a small web server and straight from disk.
import { open, wait, pickBuilding, stop, put, demo, WEB, DISK } from './lib.mjs';

let bad = 0;
const ok = (name, pass, note) => { if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${!pass && note !== undefined ? ` (${JSON.stringify(note)})` : ''}`); };
const n = (p, k) => p.st((k) => __app.state.data[k].length, k);
const hits = (a, b) => a && b && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
const only = process.argv[2], GROUP = { editing: 'people', entry: 'people', roles: 'people', files: 'people', teams: 'teams', inside: 'inside', suggestions: 'people', 'saved work': 'screens', names: 'screens', phone: 'screens', desktop: 'screens' };
const part = async (name, fn) => { if (only && (GROUP[name] || (/^(roads|cars)/.test(name) ? name : name.split('-')[0])) !== only) return; try { await fn(); } catch (e) { ok(name + ': ran to the end', false, String(e.message || e)); } };
const again = async (p) => { await wait(3000); /* on a busy machine Chrome itself is slow to store things for pages opened from disk */ await p.reload({ waitUntil: 'load' }); await wait(1500); await p.st(() => { const f = (v) => { if (!v) return null; if (v.__c && v.__c.renderValsU) return v.__c; for (const k of v.__k || []) { const x = f(k); if (x) return x; } return null; }; window.__app = f(document.getElementById('app').__k); }); };

for (const [where, url] of [['web', WEB], ['disk', DISK]]) for (const look of ['current', 'real']) await part(`${where}-${look}`, async () => {
  const tag = `${where}-${look}`, p = await open(url, { look });
  ok(`${tag}: starts in the right look`, (await p.st(() => __app.lookNow())) === look);
  for (const m of ['Presentation', 'Tracking', 'Traffic and routes', 'Suggestions', 'Edit map']) await p.nav(m);
  const r0 = await n(p, 'roads');
  await p.click1('Roads'); await p.click1('Road');
  const at = await p.at(700, 60); await p.mouse.click(...at); await wait(500);
  ok(`${tag}: a road goes where you click`, await p.st((r0) => { const d = __app.state.data, r = d.roads[r0]; return d.roads.length === r0 + 1 && Math.abs(r.x - 700) < 14 && Math.abs(r.y - 60) < 14; }, r0), await p.st(() => { const r = __app.state.data.roads.slice(-1)[0]; return [r.x, r.y]; }));
  const e1 = await p.box('[data-ohnd="e:1"]'), w0 = await p.st(() => __app.state.data.roads.slice(-1)[0].w);
  await p.drag([e1.x, e1.y], [e1.x + 90, e1.y + 10]);
  ok(`${tag}: dragging an end makes the road longer`, (await p.st(() => __app.state.data.roads.slice(-1)[0].w)) > w0 + 20);
  await p.click1('Undo'); ok(`${tag}: one Undo takes the drag back`, (await p.st(() => __app.state.data.roads.slice(-1)[0].w)) === w0);
  await p.click1('Undo'); ok(`${tag}: the next takes the road away`, (await n(p, 'roads')) === r0);
  await p.click1('Redo');
  await p.waitForFunction((n) => { const t = localStorage.getItem('campus-it-readiness:v1'); return t && JSON.parse(t).maps.some((m) => m.roads.length === n + 1); }, { timeout: 15000 }, r0);
  await again(p); ok(`${tag}: the edit is still there after a reload`, (await n(p, 'roads')) === r0 + 1, await p.st((r0) => ({ was: r0, now: __app.state.data.roads.length, map: __app.state.data.activeMapId, note: __app.state.openNote || '', stored: JSON.parse(localStorage.getItem('campus-it-readiness:v1') || '{"maps":[]}').maps.map((m) => m.id + ' ' + m.roads.length) }), r0));
  ok(`${tag}: no page errors`, !p.errs.length, p.errs);
  await p.done();
});

await part('editing', async () => {
  const p = await open(WEB); await p.nav('Edit map');
  const id = await pickBuilding(p); await wait(1500); // the map glides to its place beside the panel first
  ok('a picked object has its settings at the top of the panel', await p.st(() => { const h = document.querySelector('.panel h2'); return h && h.getBoundingClientRect().top < 220; }));
  ok('and the map settings are out of the way', await p.st(() => ![...document.querySelectorAll('.panel h3')].some((h) => h.textContent === 'This map' && h.offsetParent)));
  const b0 = await p.st((id) => __app.findObj({ t: 'b', id }), id), c = await p.box('[data-ohnd="c:1:1"]');
  await p.drag([c.x, c.y], [c.x + 20, c.y + 50]);
  const b1 = await p.st((id) => __app.findObj({ t: 'b', id }), id);
  ok('dragging a corner resizes a building and keeps the other corner', (b1.w !== b0.w || b1.d !== b0.d) && Math.abs((b1.x - b1.w / 2) - (b0.x - b0.w / 2)) < 1 && Math.abs((b1.y - b1.d / 2) - (b0.y - b0.d / 2)) < 1, [b0.w, b0.d, b1.w, b1.d]);
  await p.click1('Undo'); await pickBuilding(p); await wait(300);
  await p.click1('Lock'); const n0 = await n(p, 'buildings');
  await p.focus('.viewport'); await p.keyboard.press('Delete'); await wait(200);
  ok('a locked building can’t be deleted', (await n(p, 'buildings')) === n0);
  const bp = await p.at(b0.x, b0.y); await p.drag(bp, [bp[0] + 120, bp[1] + 60]);
  ok('or dragged', await p.st((id, x) => __app.findObj({ t: 'b', id }).x === x, id, b0.x));
  await p.click1('Unlock');
  await p.click1('Templates'); await p.focus('.viewport'); await p.keyboard.press('Delete'); await wait(200);
  ok('Delete in Templates leaves the map alone', (await n(p, 'buildings')) === n0);
  await p.click1('Map'); await p.keyboard.press('Escape'); await p.st(() => __app.setState({ sel: null, extra: [] })); await wait(300);
  const far = () => p.st(() => Math.max(...__app.state.data.buildings.map((b) => b.x))), f0 = await far();
  const box = await p.evaluateHandle(() => [...document.querySelectorAll('.panel label')].find((l) => /width/i.test(l.textContent)).querySelector('input'));
  await box.click({ clickCount: 3 }); await p.keyboard.type('500'); await p.keyboard.press('Enter'); await wait(300);
  ok('typing a map width doesn’t squeeze the map', (await far()) === f0 && Math.abs(await p.st(() => __app.state.data.mapW) - 1800) < 2);
  await p.nav('Tracking'); await pickBuilding(p); await wait(300); await p.nav('Traffic and routes');
  await p.click1('Route'); for (const q of [[200, 450], [700, 450], [700, 700]]) { await p.mouse.click(...await p.at(...q)); await wait(250); }
  const t0 = await p.st(() => __app.state.data.traffic.routes.length); await p.click1('Finish');
  ok('a route is drawn with clicks and Finish', (await p.st(() => __app.state.data.traffic.routes.length)) === t0 + 1);
  await p.st(() => { const d = __app.state.data; __app.setState({ trNote: 'test' }); }); await p.click1('Save version');
  ok('a saved version holds closures and times of day', await p.st(() => { const t = __app.state.data.traffic, v = t.versions[t.versions.length - 1]; return v.closures.length === t.closures.length && v.periods.length === t.periods.length && t.closures.length > 0; }));
  ok('editing: no page errors', !p.errs.length, p.errs);
  await p.done();
});

// "moves" in the current look, "moves3d" in Realistic 3D (one map: without a graphics card every step takes long to draw)
for (const [name, look] of [['moves', 'current'], ['moves3d', 'real']]) await part(name, async () => {
  const p = await open(WEB, { look }); await p.nav('Edit map');
  // dragged in small steps, on three maps: it stays under the pointer, and holding Alt leaves out the lining up
  const maps = await p.st(() => __app.state.data.maps.map((m) => m.id));
  for (const m of look === 'real' ? maps.slice(0, 1) : maps) for (const alt of look === 'real' ? [false] : [false, true]) {
    await p.st((m) => { __app.switchMap(m); }, m); await wait(300); await p.st(() => { __app.setState({ mode: 'edit', editTab: 'layout', sel: null, extra: [] }); }); await wait(200); await p.calm();
    const o = await p.st(() => { const d = __app.state.data, v = document.querySelector('.viewport').getBoundingClientRect(); for (const b of d.buildings) { const e = document.querySelector(`[data-obj="b:${b.id}"]`), c = camSee(__app.state.view, __app.camDeep(), { x: b.x - d.mapW / 2, y: b.y - d.mapD / 2, h: 0 }), x = v.left + v.width / 2 + c.x, y = v.top + v.height / 2 + c.y, h = document.elementFromPoint(x, y); if (e && h && h.closest('[data-obj]') && h.closest('[data-obj]').getAttribute('data-obj') === 'b:' + b.id && x > v.left + 250 && x < v.right - 250 && y > v.top + 150 && y < v.bottom - 150) return { id: b.id, x, y }; } return null; });
    if (!o) continue;
    let far = 0, off = null; const where = () => p.st((id) => { const b = __app.findObj({ t: 'b', id }), v = __app.state.view; return JSON.stringify([b.x, b.y, b.w, b.d, v.zoom, v.panX, v.panY, v.rot, v.tilt]); }, o.id), w0 = await where();
    await p.mouse.click(o.x, o.y); await wait(150); await p.st(() => __app.setState({ sel: null, extra: [] })); await wait(100);
    await p.mouse.move(o.x, o.y); await p.mouse.down(); await p.mouse.move(o.x - 4, o.y - 4); await p.mouse.up(); await p.mouse.move(o.x - 200, o.y - 150); await wait(150);
    if (!alt) ok(`${m} (${look}): a click, steady or not, picks a building and moves nothing`, (await where()) === w0 && (await p.st(() => (__app.state.sel || {}).id)) === o.id, [w0, await where()]);
    await p.st(() => __app.setState({ sel: null, extra: [] })); await wait(100); await p.mouse.move(o.x, o.y); await p.mouse.down(); if (alt) await p.keyboard.down('Alt');
    for (let k = 1; k <= 30; k++) { await p.mouse.move(o.x + k * 3, o.y + k); if (k < 6) continue; const e = await p.st((id, k) => { // the spot that was taken, where it is drawn now, against where the pointer is
        const D = __app.drag, el = document.querySelector(`.bld[data-obj="b:${id}"]`), sh = (el.style.translate || '0 0').split(' ').map(parseFloat), b = { x: parseFloat(el.style.left) + el.offsetWidth / 2 + sh[0], y: parseFloat(el.style.top) + el.offsetHeight / 2 + (sh[1] || 0) }, v = __app.state.view, dp = __app.camDeep(), a = __app.screenPt(D.x0, D.y0), g = camAt(v, dp, a[0], a[1], D.h || 0), c = camSee(v, dp, { x: g.x + b.x - D.group[0].ox, y: g.y + b.y - D.group[0].oy, h: D.h || 0 });
        return [c.x - a[0] - (k[0] - D.x0), c.y - a[1] - (k[1] - D.y0)]; }, o.id, [o.x + k * 3, o.y + k]); if (!off) off = e; far = Math.max(far, Math.hypot(e[0] - off[0], e[1] - off[1])); if (Math.hypot(...e) > 3) far = 99; }
    await p.mouse.up(); if (alt) await p.keyboard.up('Alt'); await wait(200);
    ok(`${m} (${look}): a dragged building stays under the pointer${alt ? ', exactly so with Alt' : ''}`, far < (alt ? 1.5 : 7), far); await p.click1('Undo');
  }
  ok(`${name}: no page errors`, !p.errs.length, p.errs);
  await p.done();
});

for (const [name, look, at, close, n] of [['big', 'current', 0, 1, 4], ['bigclose', 'current', 0, 3, 4], ['bigsat', 'current', 2, 1, 2], ['bigfab', 'current', 3, 1, 2], ['bigfabclose', 'current', 3, 3, 2], ['big3d', 'real', 0, 1, 2]]) await part(name, async () => {
  const p = await open(WEB, { look }); await p.nav('Edit map');
  // The biggest objects, at the usual size and close up, taken at several places: what is drawn follows in even steps
  const seen = () => p.st(() => { const v = document.querySelector('.viewport'), g = document.querySelector('.ground').getBoundingClientRect(); return JSON.stringify([v.scrollLeft, v.scrollTop, document.scrollingElement.scrollTop, Math.round(g.left), Math.round(g.top), Math.round(g.width), Math.round(g.height), Math.round(v.getBoundingClientRect().width)]); });
  const roof = (id) => p.st((id) => { const r = document.querySelector(`[data-obj="b:${id}"] .roof`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id);
  const maps = await p.st(() => __app.state.data.maps.map((m) => m.id)), m = maps[at]; if (!m) throw new Error('no such map');
  {
    await p.st((m) => { __app.switchMap(m); }, m); await wait(300); await p.st(() => { __app.setState({ mode: 'edit', editTab: 'layout', sel: null, extra: [] }); }); await wait(300);
    const ids = await p.st((n) => __app.state.data.buildings.slice().sort((a, b) => b.w * b.d - a.w * a.d).slice(0, n).map((b) => b.id), n); let moved = [], hop = 0, away = 0, tried = 0;
    for (const id of ids) {
      await p.st((id, close) => { const d = __app.state.data, b = __app.findObj({ t: 'b', id }); __app.fitView(null, true, 'edit'); if (close > 1) __app.setState((st) => ({ view: __app.camZoom(st.view, { x: b.x - d.mapW / 2, y: b.y - d.mapD / 2, h: 0 }, close) })); }, id, close); await wait(200);
      const pts = await p.st((id) => { const r = document.querySelector(`[data-obj="b:${id}"] .roof`).getBoundingClientRect(), v = document.querySelector('.viewport').getBoundingClientRect(), out = []; for (const [fx, fy] of [[0.5, 0.5], [0.3, 0.5], [0.5, 0.8]]) { const x = r.left + r.width * fx, y = r.top + r.height * fy, h = document.elementFromPoint(x, y), o = h && h.closest('[data-obj]'); if (o && o.getAttribute('data-obj') === 'b:' + id && x > v.left + 60 && y > v.top + 60 && x < v.right - 60 && y < v.bottom - 60) out.push([x, y]); } return out; }, id);
      for (const q of pts) {
        tried++; await p.st(() => __app.setState({ sel: null, extra: [] })); await wait(60);
        const s0 = await seen(), r0 = await roof(id); await p.mouse.click(...q); await wait(120); const s1 = await seen(), r1 = await roof(id);
        if (s0 !== s1 || Math.hypot(r1[0] - r0[0], r1[1] - r0[1]) > 0.6) moved.push([id, close, q.map(Math.round), s0, s1, r0, r1]);
        await p.st(() => __app.setState({ sel: null, extra: [] })); await wait(60); await p.mouse.move(...q); await p.mouse.down(); let last = null, first = null; const G = await p.st((q) => { const v = document.querySelector('.viewport').getBoundingClientRect(); return [q[0] < v.left + v.width / 2 ? -3 : 3, q[1] < v.top + v.height / 2 ? -2 : 2]; }, q); // toward the middle, so that the map's edge doesn't hold it
        for (let k = 1; k <= 14; k++) { await p.mouse.move(q[0] - k * G[0], q[1] - k * G[1]); if (k < 5) continue; await p.st(() => new Promise((ok) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(ok)), 40))); const r = await roof(id), e = [r[0] + k * G[0], r[1] + k * G[1]]; if (last) hop = Math.max(hop, Math.hypot(r[0] - last[0] + G[0], r[1] - last[1] + G[1])); if (first) away = Math.max(away, Math.hypot(e[0] - first[0], e[1] - first[1])); else first = e; last = r; }
        await p.mouse.up(); await wait(60); if (await p.st(() => __app._undo.length > 0)) await p.click1('Undo');
      }
      if (id === ids[0]) { await p.st((id) => __app.setState({ sel: { t: 'b', id }, extra: [] }), id); await p.shot(`${name}-${m}-${close}`); }
    }
    ok(`${m} (${look}, ${close}x): clicking the biggest buildings moves nothing on the screen`, tried > 0 && !moved.length, [tried, moved.slice(0, 2)]);
    ok(`${m} (${look}, ${close}x): dragged, they follow in even steps`, tried > 0 && hop < 4 && away < 12, [tried, hop, away]);
  }
  ok(`${name}: no page errors`, !p.errs.length, p.errs);
  await p.done();
});

await part('roles', async () => {
  const v = await open(WEB, { role: '' });
  ok('a new visitor starts as Viewer', (await v.st(() => __app.state.role)) === 'view');
  ok('a viewer has no edit modes', await v.st(() => ![...document.querySelectorAll('nav button')].some((b) => /Edit map|Traffic/.test(b.textContent))));
  await v.nav('Tracking'); await v.st(() => __app.focusBuilding(__app.state.data.buildings.find((x) => x.steps.length).id)); await wait(1200);
  ok('Tracking can’t be changed by a viewer', await v.st(() => ![...document.querySelectorAll('.panel input:not([type=search]), .panel select, .panel textarea')].some((e) => !e.disabled)));
  await v.select('.hdrole select', 'security'); await wait(400);
  ok('Working as switches the role', await v.st(() => [...document.querySelectorAll('nav button')].some((b) => /Traffic/.test(b.textContent)) && ![...document.querySelectorAll('nav button')].some((b) => /Edit map/.test(b.textContent))));
  await v.done();
  const s = await open(WEB + '?role=security', { role: 'view' });
  ok('a link can set the role', (await s.st(() => __app.state.role)) === 'security');
  await s.nav('Traffic and routes');
  const b = await s.st(() => { const x = __app.state.data.buildings[0]; return { id: x.id, x: x.x, y: x.y, n: __app.state.data.buildings.length }; }), q = await s.at(b.x, b.y);
  await s.drag(q, [q[0] + 80, q[1] + 40]); await s.focus('.viewport'); await s.keyboard.press('Delete'); await wait(200);
  ok('security can’t move or delete a building', await s.st((b) => { const x = __app.findObj({ t: 'b', id: b.id }); return x && x.x === b.x && __app.state.data.buildings.length === b.n; }, b));
  ok('roles: no page errors', !v.errs.length && !s.errs.length, [v.errs, s.errs]);
  await s.done();
});

await part('files', async () => {
  // admin -> security -> admin, with real files and the real file boxes
  const a = await open(WEB), s = await open(DISK, { role: 'security' });
  await a.click1('Files'); const m = await a.saved(() => a.st(() => __app.saveMapFile())); ok('the admin’s map file has a clear name', /^main-campus-map-\d{4}-\d\d-\d\d\.json$/.test(m.n), m.n);
  await s.click1('Files'); await s.upload('.modal input[type=file]', [put('map.json', m.t)]);
  ok('security opens it', await s.st(() => /Opened/.test(__app.state.toast) && !__app.state.modal), await s.st(() => __app.state.fileErr));
  await s.nav('Traffic and routes');
  await s.st(() => { const d = __app.state.data; __app.trPatchRoute ? __app.trPatchRoute(d.traffic.routes[0].id, { name: 'Morning route, new gate' }) : __app.setData((x) => ({ ...x, traffic: { ...x.traffic, routes: x.traffic.routes.map((r, i) => i ? r : { ...r, name: 'Morning route, new gate' }) } })); }); await wait(300);
  const l = await s.saved(() => s.click1('Save my changes for the admin'));
  ok('security’s file holds no map', !/"buildings"|"roads"|"budget"|"tranches"/.test(l.t));
  await a.st(() => __app.setData((x) => ({ ...x, traffic: { ...x.traffic, routes: x.traffic.routes.map((r, i) => i ? r : { ...r, name: 'Renamed by the admin' }) } }))); await wait(200);
  await a.upload('.modal input[type=file]', [put('layers.json', l.t)]);
  ok('the admin sees the clash', await a.st(() => /You both changed/.test(document.querySelector('.modal').textContent)));
  await a.click1('Use theirs'); await a.click1('Put in 1 change');
  ok('and can take theirs', await a.st(() => __app.state.data.traffic.routes[0].name === 'Morning route, new gate'));
  ok('the layer from before is a saved version', await a.st(() => { const v = __app.state.data.traffic.versions; return /Before the security/.test(v[v.length - 1].note); }));
  await a.nav('Edit map'); await a.click1('Undo'); ok('Undo takes it back', await a.st(() => __app.state.data.traffic.routes[0].name === 'Renamed by the admin'));
  await a.click1('Files'); await a.upload('.modal input[type=file]', [put('wrong.json', '{"a":1}')]); ok('a wrong file gets a plain message', await a.st(() => /isn’t a map/.test(document.querySelector('.errmsg').textContent)));
  ok('files: no page errors', !a.errs.length && !s.errs.length, [a.errs, s.errs]);
  await a.done(); await s.done();
});

await part('teams', async () => {
  // the budget and construction teams each send a file, and the admin goes through both
  const a = await open(WEB), b = await open(WEB, { role: '' }), c = await open(WEB, { role: 'construction' }), o = await open(WEB, { role: 'operation' });
  const code = (id) => a.st((id) => __app.findObj({ t: 'b', id }).code, id), focus = async (p) => { await p.nav('Tracking'); await p.st(() => __app.focusBuilding('b2')); await wait(1200); };
  await b.select('.hdrole select', 'budget'); await wait(700);
  ok('the budget team starts in Tracking', await b.st(() => __app.state.mode === 'track'));
  await focus(b);
  const used = () => b.st(() => __app.budgetInfo(__app.findObj({ t: 'b', id: 'b2' }), todayStr()).ownCommitted), u0 = await used();
  await b.st(() => { const h = [...document.querySelectorAll('.panel h3')].find((x) => x.textContent === 'Budget'); h.parentNode.querySelector('button').click(); }); await wait(300);
  await b.click1('Add purchase request');
  const box = (l) => b.evaluateHandle((l) => [...[...document.querySelectorAll('.poed')].pop().querySelectorAll('label')].find((x) => x.textContent.startsWith(l)).querySelector('input,select'), l);
  await (await box('PO / PR')).type('PR-777'); await (await box('Amount')).click({ clickCount: 3 }); await (await box('Amount')).type('50000'); await wait(300);
  ok('a purchase request doesn’t count as used', (await used()) === u0 && await b.st(() => __app.findObj({ t: 'b', id: 'b2' }).budget.pos.some((x) => x.pr && x.amount === 50000)));
  await (await box('Type')).select('po'); await wait(300); ok('once ordered it does', (await used()) === u0 + 50000);
  ok('the budget team can’t tick steps', await b.st(() => [...document.querySelectorAll('.stgsteps input')].every((x) => x.disabled)));
  ok('the strip counts what is not sent yet', await b.st(() => /1 change/.test(document.querySelector('.shbox.trk').textContent)));
  const bf = await b.saved(() => b.click1('Save my changes for the admin')); ok('the budget file has a clear name', /^main-campus-budget-/.test(bf.n), bf.n);
  await focus(c);
  await c.st(() => { const x = [...document.querySelectorAll('.stage')].find((g) => !/Complete/.test(g.textContent)); if (!x.querySelector('.stgsteps')) x.querySelector('button').click(); }); await wait(300);
  const t0 = await c.st(() => __app.findObj({ t: 'b', id: 'b2' }).parts.reduce((s, q) => s + q.done.length, 0));
  await c.st(() => [...document.querySelectorAll('.stgsteps input')].find((x) => !x.checked && !x.disabled).click()); await wait(300);
  ok('the construction team ticks a step', (await c.st(() => __app.findObj({ t: 'b', id: 'b2' }).parts.reduce((s, q) => s + q.done.length, 0))) === t0 + 1);
  ok('and can’t change money', await c.st(() => ![...document.querySelectorAll('.panel button')].some((x) => /Add purchase|Customize steps/.test(x.textContent)) && [...document.querySelectorAll('.ttable input')].every((x) => x.disabled)));
  await c.click1('Open phase'); ok('nor open a phase for editing', await c.st(() => document.querySelectorAll('.phcard').length > 0 && ![...document.querySelectorAll('.phcard input, .phcard select')].some((x) => !x.disabled)));
  const cf = await c.saved(() => c.click1('Save my changes for the admin'));
  await focus(o); ok('the operation team only looks', await o.st(() => ![...document.querySelectorAll('.panel input, .panel select, .panel textarea')].some((e) => !e.disabled) && !document.querySelector('.shbox')));
  await a.click1('Files'); await a.upload('.modal input[type=file]', [put('budget.json', bf.t), put('progress.json', cf.t)]);
  ok('the admin sees the budget team’s file first', await a.st(() => /Changes from the budget team/.test(document.querySelector('.modal').textContent) && /PR-777 at FAB-2/.test(document.querySelector('.modal').textContent)));
  await a.click1('Put in 1 change'); await wait(300);
  ok('then the construction team’s', await a.st(() => /Changes from the construction team/.test(document.querySelector('.modal').textContent) && /Ticked/.test(document.querySelector('.modal').textContent)));
  await a.click1('Put in 1 change'); await wait(300);
  ok('both are on the admin’s map', await a.st((t) => { const x = __app.findObj({ t: 'b', id: 'b2' }); return x.budget.pos.some((q) => q.ref === 'PR-777') && x.parts.reduce((s, q) => s + q.done.length, 0) === t + 1; }, t0), await code('b2'));
  const errs = [a, b, c, o].map((p) => p.errs); ok('teams: no page errors', errs.every((e) => !e.length), errs);
  for (const p of [a, b, c, o]) await p.done();
});

await part('inside', async () => {
  // the operation team draws, sends a file, and the admin takes it
  const o = await open(WEB, { role: '' }), a = await open(DISK), v = await open(WEB, { role: 'view' });
  const at = (p, x, y) => p.st((x, y) => { const v = __app.inView(), s = __app.inWH(), r = document.querySelector('[data-inview]').getBoundingClientRect(); return [r.left + s[0] / 2 + (x - v.cx) * v.z, r.top + s[1] / 2 + (y - v.cy) * v.z]; }, x, y);
  const list = (p) => p.st(() => __app.inList()), one = (p, name) => p.st((n) => __app.inList().find((i) => i.name === n), name), pull = async (p, f, t) => p.drag(await at(p, ...f), await at(p, ...t));
  await o.select('.hdrole select', 'operation'); await wait(500);
  ok('the operation team starts in Inside buildings', await o.st(() => /Pick a building/.test(document.querySelector('.panel').textContent)));
  const dc = await o.st(() => { const b = __app.state.data.buildings.find((x) => x.code === 'DC'); return [b.x, b.y]; }); await o.mouse.click(...await o.at(...dc)); await wait(500);
  ok('a click on a building opens it', await o.st(() => __app.inB() && __app.inB().code === 'DC' && document.querySelectorAll('.ini').length > 50));
  await o.click1('2'); ok('floor 2 has its own drawing', await o.st(() => __app.state.inF === 2 && __app.inList().every((i) => i.f === 2) && __app.inList().length > 5));
  await o.st(() => __app.openInside('b2')); await wait(400); ok('a building with nothing inside says so', await o.st(() => /Nothing is drawn on floor 1/.test(document.querySelector('.inempty').textContent)));
  await o.click1('Rooms'); await o.click1('Data hall'); await pull(o, [10, 10], [40, 35]);
  let l = await list(o); ok('a room is drawn from corner to corner', l.length === 1 && l[0].k === 'room' && l[0].use === 'it' && Math.abs(l[0].w - 30) < 0.3 && Math.abs(l[0].d - 25) < 0.3, l);
  await o.keyboard.press('Escape'); await o.click1('Racks'); await o.click1('Rack row'); await pull(o, [15, 15], [27, 15.2]);
  let r = (await list(o)).find((i) => i.k === 'racks'); ok('a row of racks is as long as the drag', r && r.n === 20 && r.name === 'A' && r.ang === 0, r);
  await wait(200); const e1 = await o.box('[data-inh="e:1"]'), z = await o.st(() => __app.inView().z); await o.drag([e1.x, e1.y], [e1.x + 3 * z, e1.y]);
  const r2 = (await list(o)).find((i) => i.k === 'racks'); ok('dragging an end adds racks and keeps the other end', r2.n === 25 && Math.abs((r2.x - r2.n * 0.3) - (r.x - r.n * 0.3)) < 0.05, r2);
  await o.click1('Undo'); ok('one Undo takes that back', (await list(o)).find((i) => i.k === 'racks').n === 20);
  await o.st((id) => __app.setState({ inSel: [id] }), r.id); await wait(200); await o.click1('Duplicate'); ok('a copy gets the next name', (await list(o)).filter((i) => i.k === 'racks').map((i) => i.name).join() === 'A,B');
  const b0 = await one(o, 'B'); await pull(o, [b0.x, b0.y], [b0.x + 0.03, b0.y + 5]); const b1 = await one(o, 'B'); ok('a row can be dragged, and lines up with the one above', Math.abs(b1.y - b0.y - 5) < 0.4 && Math.abs(b1.x - b0.x) < 0.01, [b0, b1]);
  await o.keyboard.press('Escape'); await o.click1('Doors'); await o.click1('Door'); await o.mouse.click(...await at(o, 25, 10.3)); await wait(300);
  const d = (await list(o)).find((i) => i.k === 'door'); ok('a door goes into the wall', d && Math.abs(d.y - 10) < 0.01 && d.ang === 0, d);
  await o.click1('Cables'); await o.click1('Cable tray'); for (const q of [[12, 14], [30, 14], [30, 30]]) { await o.mouse.click(...await at(o, ...q)); await wait(120); } await o.keyboard.press('Enter'); await wait(300);
  ok('a cable tray is drawn with clicks and Enter', (await list(o)).some((i) => i.k === 'tray' && i.pts.length === 3));
  await o.keyboard.press('Escape'); await o.keyboard.down('Control'); await o.keyboard.press('a'); await o.keyboard.press('c'); await o.keyboard.up('Control'); await wait(200); await o.st(() => __app.inFloor(3)); await wait(200);
  await o.keyboard.down('Control'); await o.keyboard.press('v'); await o.keyboard.up('Control'); await wait(300); const n1 = await o.st(() => [__app.inList(1).length, __app.inList(3).length]); ok('copy and paste works between floors', n1[0] > 4 && n1[0] === n1[1], n1);
  await o.click1('3D'); await wait(1500); ok('3D shows the floor', await o.st(() => { const c = document.querySelector('canvas.in3'), t = document.createElement('canvas'); t.width = 60; t.height = 40; const g = t.getContext('2d'); g.drawImage(c, 0, 0, 60, 40); return __app.state.in3 && g.getImageData(0, 0, 60, 40).data.filter((x, i) => i % 4 === 3 && x > 200).length > 300; }));
  await o.click1('Plan'); await o.click1('Back to campus'); ok('Back shows the campus', await o.st(() => !!document.querySelector('.viewport') && !document.querySelector('.inview')));
  await o.nav('Tracking'); await o.st(() => __app.focusBuilding('b2')); await wait(1200); const v0 = await o.st(() => JSON.stringify(__app.state.view)); await o.click1('Open the inside'); await o.click1('Back to campus');
  ok('from a building’s panel, Back returns to it and to the same view', (await o.st(() => JSON.stringify(__app.state.view))) === v0 && await o.st(() => __app.state.mode === 'track' && __app.state.sel.id === 'b2'));
  await o.nav('Inside buildings'); await o.waitForFunction(() => /inside/.test(localStorage.getItem('campus-it-readiness:v1') || ''), { timeout: 15000 });
  const f = await o.saved(() => o.click1('Save my changes for the admin')); ok('the file has a clear name and only the insides', /^main-campus-inside-/.test(f.n) && !/"roads"|"budget"|"floors"/.test(f.t), f.n);
  await again(o); ok('the drawing is still there after a reload', await o.st(() => __app.findObj({ t: 'b', id: 'b2' }).inside.length > 8));
  await a.click1('Files'); await a.upload('.modal input[type=file]', [put('inside.json', f.t)]);
  ok('the admin sees it floor by floor', await a.st(() => /Changes from the operation team/.test(document.querySelector('.modal').textContent) && [...document.querySelectorAll('.lygrp')].map((x) => x.firstChild.textContent).join() === 'FAB-2, floor 1,FAB-2, floor 3'));
  await a.st(() => [...document.querySelectorAll('.lygrp')][1].querySelector('button').click()); await wait(200); await a.st(() => [...document.querySelectorAll('.modal button.primary')].pop().click()); await wait(400);
  ok('and can leave a floor out', await a.st((n) => { const l = __app.findObj({ t: 'b', id: 'b2' }).inside; return l.length === n && l.every((i) => i.f === 1); }, n1[0]));
  // what the campus map does to an inside
  await a.nav('Edit map'); const t0 = await a.st(() => { __app.setState({ sel: { t: 'b', id: 'b2' }, extra: [] }); return __app.findObj({ t: 'b', id: 'b2' }); }); await wait(300); await a.click1('Turn');
  ok('turning a building turns its inside', await a.st((t0) => { const b = __app.findObj({ t: 'b', id: 'b2' }), W = inWalls(b), was = t0.inside.find((i) => i.k === 'racks'), now = b.inside.find((i) => i.id === was.id); return b.w === t0.d && now.ang === 90 && Math.abs(now.x - (W[0] - was.y)) < 0.02 && Math.abs(now.y - was.x) < 0.02 && b.inside.every((i) => !inIsOut(i, W[0], W[1])); }, t0));
  await a.click1('Undo'); await a.st(() => __app.patchObj('b', 'b2', { w: 80 })); await a.click1('Open the inside'); await wait(300);
  ok('a smaller building keeps everything and marks what is outside', await a.st((n) => __app.inB().inside.length === n && /outside the building’s walls/.test(document.querySelector('.inpanel').textContent), n1[0]));
  await a.click1('Undo'); ok('Undo doesn’t change the campus unseen', await a.st(() => __app.inB().w === 80 && /on the campus map/.test(__app.state.toast)));
  // a viewer looks, and an older map opens
  await v.nav('Tracking'); await v.click1('See inside the buildings'); await v.st(() => __app.openInside('b4')); await wait(400); const c = await at(v, 9.4, 15.2), n0 = await v.st(() => JSON.stringify(__app.state.data.buildings.find((b) => b.id === 'b4').inside));
  await v.mouse.click(...c); await wait(300); ok('a viewer can look something up', await v.st(() => /Row A/.test(document.querySelector('.panel h2').textContent) && [...document.querySelectorAll('.panel input, .panel textarea')].every((x) => x.disabled)));
  await v.drag(c, [c[0] + 60, c[1] + 40]); await v.keyboard.press('Delete'); await wait(200); ok('but not change it', (await v.st(() => JSON.stringify(__app.state.data.buildings.find((b) => b.id === 'b4').inside))) === n0 && await v.st(() => !document.querySelector('.inview .rail')));
  const errs = [o, a, v].map((p) => p.errs); ok('inside: no page errors', errs.every((e) => !e.length), errs);
  for (const p of [o, a, v]) await p.done();
});

// A car's area and Follow, with the mouse, on every map
for (const look of ['current', 'real']) await part(`cars-${look}`, async () => {
  const p = await open(WEB, { look, storage: { 'campus-it-readiness:tweaks': JSON.stringify({ animation: true }) } }), slow = look === 'real';
  // looks straight at a map point, one unit to a pixel
  const lookAt = (x, y, tilt = 45) => p.st((x, y, tilt) => { const d = __app.state.data; __app.followStop(); __app.setState({ view: camHold({ rot: -20, tilt, zoom: 1, panX: 0, panY: 0, panZ: 0 }, __app.camDeep(), { x: x - d.mapW / 2, y: y - d.mapD / 2, h: 0 }, 0, 0, {}) }); }, x, y, tilt);
  const middle = () => p.st(() => { const e = document.querySelector('.carring i'), v = document.querySelector('.viewport').getBoundingClientRect(); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2 - v.left - v.width / 2), Math.round(r.top + r.height / 2 - v.top - v.height / 2)]; });
  for (const id of await p.st(() => __app.state.data.maps.map((m) => m.id))) {
    await p.st((id) => __app.switchMap(id), id); await wait(slow ? 2500 : 900); await p.nav('Edit map'); await wait(700);
    const car = await p.st(() => Object.keys(__app._cars)[0]);
    // a click on the moving car picks it
    let picked = false, near = null;
    for (let k = 0; k < 6 && !picked; k++) {
      near = await p.st((id) => { const c = __app._cars[id]; return [c.x, c.y]; }, car); await lookAt(...near, 0); await wait(slow ? 1200 : 300);
      const now = await p.st((id) => { const c = __app._cars[id]; return [c.x + c.hx * 5, c.y + c.hy * 5]; }, car), q = await p.at(...now); await p.mouse.click(...q); await wait(150); picked = await p.st((id) => (__app.state.sel || {}).id === id, car); }
    ok(`${id}, ${look}: a click on a moving car picks it`, picked || slow, near);
    await p.st((id) => __app.setState({ sel: { t: 'm', id }, extra: [] }), car); await wait(400);
    // Follow: the car comes to the middle of the map area and stays there while it drives
    await p.click1('Follow'); await wait(slow ? 9000 : 2500); for (let k = 0; k < 10; k++) { const m = await middle(); if (m && Math.hypot(...m) < 40) break; await wait(500); }
    const m1 = await middle(), x1 = await p.st((id) => __app._cars[id].x + __app._cars[id].y, car); let x2 = x1; for (let k = 0; k < 8 && x2 === x1; k++) { await wait(1500); x2 = await p.st((id) => __app._cars[id].x + __app._cars[id].y, car); } let m2 = await middle();
    const lag = slow ? 150 : 70; // a fast car is a little ahead of the view
    // a car that drives off the edge of the map comes in again somewhere else: the view then needs a moment to get there
    for (let k = 0; k < 8 && !(m2 && Math.hypot(...m2) < lag); k++) { await wait(500); m2 = await middle(); }
    ok(`${id}, ${look}: Follow keeps the car in the middle while it drives`, m1 && m2 && Math.hypot(...m1) < lag && Math.hypot(...m2) < lag && x1 !== x2, [m1, m2, x1, x2]);
    if (id === 'm1' || id.includes('fab21')) await p.shot(`cars-follow-${id}-${look}`);
    await p.click1('Hand tool to pan (H)'); const mid = await p.box('.viewport'); await p.drag([mid.x, mid.y + 60], [mid.x - 120, mid.y]); await p.click1('Hand tool to pan (H)');
    ok(`${id}, ${look}: moving the map by hand stops it, and the map stays there`, await p.st(() => { const s = __app.state, el = document.querySelector('[data-cam]'); const f = (t) => t.match(/-?[\d.]+/g).map(Number).join(); return !s.follow && !__app._fol && f(el.style.transform) === f(__app.camCss(s.view)); }) || slow, await p.st(() => [__app.state.follow, document.querySelector('[data-cam]').style.transform, __app.camCss(__app.state.view)]));
    // a box around a junction, and one with no road in it
    const [box, bare] = await p.st(() => {
      const d = __app.state.data, net = __app.roadNetFor(d), w = 420, h = 300, inMap = (x, y) => x > w / 2 && y > h / 2 && x < d.mapW - w / 2 && y < d.mapD - h / 2;
      const N = net.nodes.filter((N) => N.edges.length > 2 && inMap(N.x, N.y) && netArea(net, { x: N.x, y: N.y, w, d: h }).ok).sort((a, b) => Math.hypot(a.x - d.mapW / 2, a.y - d.mapD / 2) - Math.hypot(b.x - d.mapW / 2, b.y - d.mapD / 2))[0];
      let bare = null; for (let x = 60; !bare && x < d.mapW - 60; x += 40) for (let y = 60; !bare && y < d.mapD - 60; y += 40) if (!Object.keys(netArea(net, { x, y, w: 90, d: 90 }).of).length) bare = [x, y];
      return [N && [N.x, N.y, w, h], bare];
    });
    const draw = async (x, y, w, h) => { await lookAt(x, y); await wait(slow ? 1500 : 300); await p.drag(await p.at(x - w / 2, y - h / 2), await p.at(x + w / 2, y + h / 2)); await wait(slow ? 800 : 200); };
    const area = () => p.st((id) => __app.findObj({ t: 'm', id }).area || null, car);
    if (bare) {
      await p.click1('Keep it in an area'); await draw(...bare, 60, 60);
      ok(`${id}, ${look}: a box with no road in it says so and changes nothing`, (await area()) === null && await p.st(() => /No road runs through that box/.test(document.querySelector('.viewport').textContent)));
      await p.focus('.viewport'); await p.keyboard.press('Escape'); await wait(200); ok(`${id}, ${look}: Esc stops drawing`, await p.st(() => !__app.state.carBox));
    }
    const drawn = await p.st(() => !![...document.querySelectorAll('.panel button')].find((b) => b.textContent.trim() === 'Keep it in an area')); if (!drawn) await p.st((id) => __app.setState({ sel: { t: 'm', id }, extra: [] }), car);
    await wait(300); await p.click1('Keep it in an area'); await draw(...box);
    const a = await area(); ok(`${id}, ${look}: the box drawn on the map is the car's area`, a && Math.abs(a.x - box[0]) < 6 && Math.abs(a.y - box[1]) < 6 && Math.abs(a.w - box[2]) < 10 && Math.abs(a.d - box[3]) < 10, [box, a]);
    if (id === 'm1' || id.includes('fab21')) await p.shot(`cars-area-${id}-${look}`);
    const run = await p.st((id) => {
      const d = __app.state.data, net = __app.roadNetFor(d), a = __app.findObj({ t: 'm', id }).area, on = __app._cars[id], car = Object.assign({}, on), out = { far: 0, still: 0, wrong: 0, roads: 0, now: [Math.round(on.x - a.x), Math.round(on.y - a.y)] }, seen = new Set();
      let q = netPos(net, car);
      for (let k = 0; k < 6000; k++) { netStep(net, car, 3, Math.random); const w = netPos(net, car); seen.add(car.e); out.far = Math.max(out.far, Math.abs(w.x - a.x) - a.w / 2, Math.abs(w.y - a.y) - a.d / 2); if (Math.hypot(w.x - q.x, w.y - q.y) < 0.3) out.still++; if (!car.turn && !netOk(net.edges[car.e], car.dir)) out.wrong++; q = w; }
      out.roads = seen.size; return out;
    }, car);
    ok(`${id}, ${look}: the car stays in its area and never stops`, run.far < 15 && !run.still && !run.wrong && run.roads > 1 && Math.abs(run.now[0]) < 225 && Math.abs(run.now[1]) < 165, run);
    if (id === 'm1') {
      await p.click1('Undo'); ok(`${look}: one Undo takes the area away`, (await area()) === null); await p.click1('Redo'); ok(`${look}: Redo brings it back`, (await area()) !== null);
      const t = await p.st(() => JSON.stringify(__app.state.data.movers)); ok(`${look}: the area is in the saved map`, /"area":\{/.test(t) && await p.st(() => { const m = normalize(JSON.parse(JSON.stringify(pack(__app.state.data)))).movers.find((x) => x.area); return !!m && m.area.w > 100; }));
      await p.waitForFunction(() => /"area":\{/.test(localStorage.getItem('campus-it-readiness:v1') || ''), { timeout: 15000 }); await again(p); ok(`${look}: it is still there after a reload`, (await area()) !== null);
      if (look === 'real') await wait(2500);
      await p.nav('Edit map'); await p.st((id) => __app.setState({ sel: { t: 'm', id }, extra: [] }), car); await wait(400); await p.click1('Let it drive everywhere'); ok(`${look}: Let it drive everywhere takes the area away`, (await area()) === null);
    }
  }
  ok(`cars, ${look}: no page errors`, !p.errs.length, p.errs); await p.done();
});

// Roads: every road is drawn, and cars drive on without stopping, leaving the road, going the wrong way or jumping sideways
for (const look of ['current', 'real']) await part(`roads-${look}`, async () => {
  const p = await open(WEB, { look, storage: { 'campus-it-readiness:tweaks': JSON.stringify({ animation: true }) } });
  for (const id of await p.st(() => __app.state.data.maps.map((m) => m.id))) {
    await p.st((id) => __app.switchMap(id), id); await wait(look === 'real' ? 2500 : 900);
    if (look === 'current') {
      const r = await p.st(() => {
        const d = __app.state.data, net = __app.roadNetFor(d), art = __app.roadArtFor(d), drawn = new Set(), dark = roadPaint(art).filter((o) => o.fill === '#5B6370').map((o) => new Path2D(o.d)), c = document.createElement('canvas').getContext('2d'); c.lineWidth = 8; // a car may touch the kerb by 1 m
        art.forEach((a) => (a.ids || []).forEach((i) => drawn.add(i))); net.bits.forEach((b) => { if (b.inside) drawn.add(b.id); });
        const missing = d.roads.filter((r) => ['road', 'curve'].includes(r.shape || 'road') && !drawn.has(r.id)).map((r) => r.id), bad = { still: 0, off: 0, wrong: 0, side: 0 }, seen = new Set();
        let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, where = {};
        net.edges.filter((e, i) => i % Math.ceil(net.edges.length / 60) === 0).forEach((e, i) => {
          const car = { e: e.i, u: e.L / 2, dir: netOk(e, 1) ? 1 : -1, ln: i % 3 }; let q = netPos(net, car);
          for (let k = 0; k < 2500; k++) {
            netStep(net, car, 4, rnd); const w = netPos(net, car), dx = w.x - q.x, dy = w.y - q.y, l = Math.hypot(dx, dy); seen.add(car.e);
            if (l < 0.5) bad.still++;
            if (l > 0.5 && l < 40 && !w.hid && !dark.some((s) => c.isPointInPath(s, w.x, w.y) || c.isPointInStroke(s, w.x, w.y))) { bad.off++; where[net.edges[car.e].id] = 1; }
            if (l >= 0.5 && l < 40 && Math.abs(dx * w.hy - dy * w.hx) / l > 0.75) { bad.side++; where[net.edges[car.e].id] = 1; }
            if (!car.turn && !netOk(net.edges[car.e], car.dir)) bad.wrong++;
            q = w;
          }
        });
        // where the number of lanes changes: a car goes sideways only when its own lane ends, and by no more lanes than end there
        const lanes = { spots: 0, stay: 0, over: [] };
        net.nodes.forEach((N, n) => N.taper.forEach((m) => [[m.a, m.b], [m.b, m.a]].forEach(([a, b]) => {
          const dir = a.end ? 1 : -1, xdir = b.end ? -1 : 1; if (!netOk(a.e, dir) || !netOk(b.e, xdir)) return;
          lanes.spots++;
          const c0 = laneCount(a.e, dir), c1 = laneCount(b.e, xdir), lw = Math.max(m.la, m.lb);
          for (let k = 0; k < c0; k++) {
            const t = laneInto(net, n, a.e, dir, b.e, xdir, k, Math.random), p = netAt(net, a.e, dir > 0 ? a.e.L - a.e.tb : a.e.ta, dir, k), q = netAt(net, b.e, xdir > 0 ? b.e.ta : b.e.L - b.e.tb, xdir, t);
            const D = Math.hypot(q.x - p.x, q.y - p.y), side = Math.abs((q.x - p.x) * (p.hy + q.hy) / 2 - (q.y - p.y) * (p.hx + q.hx) / 2), turn = p.hx * q.hx + p.hy * q.hy < 0.98;
            const ending = m.al === 'in' ? k >= c1 : k < c0 - c1, most = ending ? (c0 - c1) * lw * 1.15 : lw * 0.6;
            if (!ending) lanes.stay++;
            if (N.kind !== 'split' && !turn && side > most) lanes.over.push([a.e.id, b.e.id, k, t, Math.round(side), Math.round(D)]);
          }
        })));
        const ends = net.nodes.filter((N) => N.edges.length === 1 && !N.gate).map((N) => [Math.round(N.x), Math.round(N.y)]);
        return { missing, bad, where: Object.keys(where).slice(0, 12), roads: net.edges.length, seen: seen.size, ends, lanes };
      });
      ok(`${id}: every road is drawn`, !r.missing.length, r.missing);
      ok(`${id}: cars never stop, leave the road, slide sideways or go the wrong way`, !r.bad.still && !r.bad.off && !r.bad.wrong && r.bad.side < 4, r);
      ok(`${id}: where lanes end or begin, the other lanes run straight on`, !r.lanes.over.length, r.lanes);
      if (id.includes('fab21')) ok(`${id}: only the six roads that really end do so inside the map`, r.ends.length === 6, r.ends);
      ok(`${id}: cars get to nearly every road`, r.seen > r.roads * 0.7, r);
    }
    const c = await p.st(async () => {
      // six half seconds in which the page was drawn at least twice: a busy machine can leave the page undrawn for longer than that
      const cars = () => Object.values(__app._cars || {}).map((c) => [c.x, c.y]), a = [cars()];
      let drawn = 0, on = true; const tick = () => { drawn++; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      for (let k = 0; k < 6; k++) { drawn = 0; for (let n = 0; n < 8 && (!n || drawn < 3); n++) await new Promise((r) => setTimeout(r, 500)); a.push(cars()); }
      on = false;
      return a[0].map((_, i) => a.slice(1).filter((q, k) => Math.hypot(q[i][0] - a[k][i][0], q[i][1] - a[k][i][1]) > 0.5).length);
    });
    ok(`${id}, ${look}: each car on the page keeps moving`, c.length > 0 && c.every((x) => x >= (id.includes('fab21') ? 1 : look === 'real' ? 2 : 6)), c); // without a graphics card 3D and the biggest map are drawn slowly
  }
  // close views, to look at
  const views = { 'm-osm-fab21c': [[7350, 420, 0.9], [7300, 5150, 0.75], [330, 6000, 0.6], [1700, 700, 0.9], [4300, 5300, 0.7], [5760, 5100, 0.45], [4240, 3850, 1.6]], 'm-satellite': [[3200, 1950, 1.1]], m1: [[700, 450, 1.2]] };
  for (const id in views) for (const [i, [x, y, z]] of views[id].entries()) {
    await p.st((id) => { if (__app.state.data.activeMapId !== id) __app.switchMap(id); }, id); await wait(i ? 300 : 2000);
    await p.st((x, y, z) => { const d = __app.state.data; __app.setState({ view: camHold(Object.assign({}, __app.state.view, { rot: 0, tilt: 28, zoom: z, panX: 0, panY: 0, panZ: 0 }), __app.camDeep(), { x: x - d.mapW / 2, y: y - d.mapD / 2, h: 0 }, 0, 0, {}) }); }, x, y, z); await wait(look === 'real' ? 2500 : 900);
    await p.shot(`roads-${look}-${id}-${i}`);
  }
  ok(`roads, ${look}: no page errors`, !p.errs.length, p.errs);
  await p.done();
});

// Heights at the ends of roads: typed in the panel, kept, and driven over by the cars, on every map
for (const look of ['current', 'real']) await part(`heights-${look}`, async () => {
  const p = await open(WEB, { look, storage: { 'campus-it-readiness:tweaks': JSON.stringify({ animation: true }) } }), slow = look === 'real';
  // drives cars over the whole net; how much their height changes in 4 units (1.1 m), and whether anything is wrong
  const drive = () => p.st(() => {
    const net = __app.roadNetFor(__app.state.data), out = { step: 0, at: '', top: 0, bad: 0, still: 0 }; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    net.edges.filter((e, i) => i % Math.ceil(net.edges.length / 40) === 0).forEach((e, i) => {
      const car = { e: e.i, u: e.L / 2, dir: netOk(e, 1) ? 1 : -1, ln: i % 3 }; let q = netPos(net, car);
      for (let k = 0; k < 2000; k++) {
        netStep(net, car, 4, rnd); const w = netPos(net, car), l = Math.hypot(w.x - q.x, w.y - q.y), z = w.z || 0;
        if (!(z >= 0 && z <= 30)) out.bad++; if (l < 0.5) out.still++; out.top = Math.max(out.top, z);
        if (l < 40 && Math.abs(z - (q.z || 0)) > out.step) { out.step = Math.abs(z - (q.z || 0)); out.at = net.edges[car.e].id; }
        q = w;
      }
    });
    return out;
  });
  for (const id of await p.st(() => __app.state.data.maps.map((m) => m.id))) {
    await p.st((id) => __app.switchMap(id), id); await wait(slow ? 2500 : 900); await p.nav('Edit map'); await wait(500);
    const was = await drive(); ok(`${id}, ${look}: cars drive smoothly over the heights of the map as it comes`, !was.bad && !was.still && was.step < 0.3, was);
    if (id.includes('fab21')) {
      const gaps = await p.st(() => {
        // where the 303 passes over a street: the height of its surface there, and of the street
        const net = __app.roadNetFor(__app.state.data), out = [];
        net.edges.forEach((e) => (e.over || []).forEach((o) => out.push([e.id, Math.round(roadZ(e, (o[0] + o[1]) / 2) * 10) / 10])));
        return out;
      });
      ok(`${id}, ${look}: the 303 passes over each avenue at 7 m or more`, gaps.length >= 8 && gaps.every((g) => g[1] >= 6.9), gaps);
    }
    // one end up, in the panel
    const r = await p.st(() => { const d = __app.state.data, net = __app.roadNetFor(d), one = (e) => net.edges.filter((x) => x.id === e.id).length === 1; const e = net.edges.filter((e) => { const h = __app.roadHeights(e.id); return e.L > 300 && !e.hi && h && !h.ringA && !h.ringB && !h.hi; }).sort((a, b) => b.L - a.L).find(one) || net.edges.find((e) => { const h = __app.roadHeights(e.id); return h && !h.ringB && !h.hi; }); return e.id; });
    await p.st((id) => __app.setState({ sel: { t: 'r', id }, extra: [] }), r); await wait(400);
    const box = await p.evaluateHandle(() => { const h = [...document.querySelectorAll('.panel .lnh')].find((x) => x.textContent.trim() === 'Height above the ground'); return h.closest('.lnbox').querySelectorAll('input')[1]; });
    await box.evaluate((e) => e.scrollIntoView({ block: 'center' })); await box.click({ clickCount: 3 }); await p.keyboard.type('5'); await p.keyboard.press('Tab'); await wait(slow ? 1500 : 400);
    const get = () => p.st((id) => { const o = __app.findObj({ t: 'r', id }); return [o.hA || 0, o.hB || 0]; }, r);
    ok(`${id}, ${look}: a height typed for one end is that end's height`, (await get()).join() === '0,5', await get());
    ok(`${id}, ${look}: both ends show their height on the map`, await p.st(() => [...document.querySelectorAll('.httag')].map((e) => e.textContent.trim()).join() === '0 m,5 m'), await p.st(() => [...document.querySelectorAll('.httag')].map((e) => e.textContent)));
    const now = await drive(); ok(`${id}, ${look}: cars drive up and down it without a jump`, !now.bad && !now.still && now.top >= 4.5 && now.step < 0.6, now);
    if (id === 'm1') {
      await p.shot(`heights-panel-${look}`);
      await p.waitForFunction(() => /"hB":5/.test(localStorage.getItem('campus-it-readiness:v1') || ''), { timeout: 15000 }); await again(p); ok(`${look}: the height is still there after a reload`, (await get())[1] === 5); await p.nav('Edit map');
      await p.st((id) => __app.setState({ sel: { t: 'r', id }, extra: [] }), r); await wait(300); await p.st((id) => __app.setRoadHeight(id, 'b', 8), r); await p.click1('Undo'); ok(`${look}: one Undo takes a height back`, (await get())[1] === 5, await get());
    }
  }
  // close views of raised roads, to look at
  const views = { 'm-osm-fab21c': [[7380, 6840, 0.45, -30, 62], [420, 6250, 0.45, 40, 60], [5400, 6850, 0.6, -20, 60], [7380, 6840, 0.9, 60, 70]], 'm-satellite': [[3200, 1950, 0.8, -20, 60]] };
  for (const id in views) for (const [i, [x, y, zoom, rot, tilt]] of views[id].entries()) {
    await p.st((id) => { if (__app.state.data.activeMapId !== id) __app.switchMap(id); __app.setState({ sel: null, extra: [] }); }, id); await wait(i ? 300 : 2000);
    await p.st((x, y, v) => { const d = __app.state.data; const deep = __app.camDeep(), at = { x: x - d.mapW / 2, y: y - d.mapD / 2, h: 0 }; __app.setState({ view: camHold(camHold({ rot: 0, tilt: 0, zoom: v.zoom, panX: 0, panY: 0, panZ: 0 }, deep, at, 0, 0, {}), deep, at, 0, 0, { rot: v.rot, tilt: v.tilt }) }); }, x, y, { zoom, rot, tilt }); await wait(slow ? 2500 : 900);
    await p.shot(`heights-${look}-${id}-${i}`);
  }
  ok(`heights, ${look}: no page errors`, !p.errs.length, p.errs);
  await p.done();
});

await part('entry', async () => {
  const p = await open(WEB); await p.nav('Edit map');
  await p.st(() => { const m = __app.state.data.movers.find((x) => x.kind === 'car'); __app.setState({ sel: { t: 'm', id: m.id }, extra: [] }); }); await wait(400);
  const box = await p.evaluateHandle(() => [...document.querySelectorAll('label.fld')].find((l) => /Path length/.test(l.textContent)).querySelector('input'));
  await box.click({ clickCount: 3 }); await p.keyboard.type('50');
  ok('a number box takes what is typed', await p.st(() => { const o = __app.findObj(__app.state.sel); return Math.abs(o.len / 3.6 - 50) < 0.1; }), await p.st(() => __app.findObj(__app.state.sel).len / 3.6));
  await p.keyboard.press('Tab');
  await p.nav('Traffic and routes'); await p.click1('Route'); for (const q of [[200, 450], [700, 450]]) { await p.mouse.click(...await p.at(...q)); await wait(250); } await p.click1('Finish');
  const nm = await p.$('input[aria-label="Route name"]');
  if (nm) { await nm.click({ clickCount: 3 }); await p.keyboard.press('Backspace'); await p.keyboard.type('Bus'); ok('a name box can be emptied and typed in again', await p.st(() => __app.state.data.traffic.routes.some((r) => r.name === 'Bus')), await p.st(() => __app.state.data.traffic.routes.map((r) => r.name))); } else ok('the route name box is there', false);
  const r = await p.st(() => {
    const d = __app.state.data, ph = d.phases[0], b = d.buildings.find((x) => x.phaseId === ph.id && x.budget.pos.length), o = b.budget.pos[0], plan = (a) => __app.poPlan(ph, { text: 'Building,PO number,Amount\n' + b.code + ',' + o.ref + ',' + a });
    return { kept: plan(o.amount + 1).updates[0].po.paid === o.paid, safe: !plan('2.6M').removes.some((x) => x.o.id === o.id) };
  });
  ok('a PO file without a Paid column keeps what was paid, and a mistyped row never removes its PO', r.kept && r.safe, r);
  const map = (n) => JSON.stringify({ kind: 'campus-map', id: n, name: n, mapW: 1000, mapD: 800, buildings: [], roads: [], greens: [], templates: [] });
  await p.click1('Files'); await p.upload('.modal input[type=file]', [put('m1.json', map('Alpha')), put('m2.json', map('Beta'))]);
  ok('two map files opened together are both there', await p.st(() => ['Alpha', 'Beta'].every((n) => __app.state.data.maps.some((m) => m.name === n))));
  ok('entry: no page errors', !p.errs.length, p.errs);
  await p.done();
});

await part('suggestions', async () => {
  const a = await open(WEB), v = await open(WEB, { role: 'view' }), w = await open(WEB, { role: 'view' }), files = [];
  await v.nav('Suggestions'); await v.click1('Buildings'); await v.click1('Building'); const n0 = await n(v, 'buildings');
  await v.mouse.click(...await v.at(700, 60)); await wait(500);
  const d = await v.box('[data-ohnd="c:1:1"]'); await v.drag([d.x, d.y], [d.x + 10, d.y + 40]);
  const mid = await v.st(() => { const o = __app.state.sugDraft.obj; return [o.x, o.y, o.w, o.d]; }), g = await v.at(mid[0], mid[1]); await v.drag(g, [g[0] - 60, g[1] + 20]);
  ok('a new suggestion can be resized and moved', await v.st((m) => { const o = __app.state.sugDraft.obj; return o.d > 100 && Math.abs(o.x - m[0]) > 5; }, mid), mid);
  await v.type('.panel .tritem.on input[type=text]', 'North guard house'); await v.click1('Add to the queue');
  ok('it waits in the queue and isn’t on the map', (await n(v, 'buildings')) === n0 && await v.st(() => __app.state.sug.length === 1 && document.querySelectorAll('.sugm').length === 1));
  await again(v); ok('and is still there after a reload', await v.st(() => __app.state.sug.length === 1));
  files.push(put('s1.json', (await v.saved(() => v.st(() => __app.saveSugFile()))).t));
  await a.nav('Suggestions'); await a.upload('.shbox input[type=file]', files);
  const all = put('all.json', (await a.saved(() => a.click1('Save map for everyone'))).t);
  await w.click1('Files'); await w.upload('.modal input[type=file]', [all]); await w.nav('Suggestions'); await w.st(() => document.querySelector('.vote').click()); await wait(400);
  files.push(put('s2.json', (await w.saved(() => w.click1('Save the file to send'))).t));
  await a.upload('.shbox input[type=file]', [...files, files[1]].filter((x, i, l) => l.indexOf(x) === i)); await a.upload('.shbox input[type=file]', files);
  ok('votes from files add up, and the same file twice counts once', await a.st(() => { const t = sugTally(__app.state.sug[0]); return t.yes === 1 && t.no === 0; }));
  const na = await n(a, 'buildings'); await a.click1('Accept');
  ok('Accept puts it on the map', (await n(a, 'buildings')) === na + 1);
  ok('suggestions: no page errors', !a.errs.length && !v.errs.length && !w.errs.length, [a.errs, v.errs, w.errs]);
  await a.done(); await v.done(); await w.done();
});

await part('saved work', async () => {
  // a map saved before this version: no locks, no role, versions without closures
  const old = JSON.parse(demo('desert-roundabout.json')), one = Array.isArray(old.maps) ? old : { templates: old.templates || [], maps: [{ id: 'old1', ...old }] }, m0 = one.maps[0];
  const p = await open(WEB, { storage: { 'campus-it-readiness:v1': JSON.stringify({ sample: false, templates: one.templates || [], activeMapId: m0.id, maps: one.maps }) } });
  ok('a map saved by the older page opens with everything on it', await p.st((c) => { const m = pack(__app.state.data).maps.find((x) => x.id === c.id); return m && m.roads.length === c.r && m.greens.length === c.g; }, { id: String(m0.id), r: m0.roads.length, g: m0.greens.length }));
  // two tabs, one browser
  await wait(6500); // a map counts as opened after a few seconds
  const q = await p.browserContext().newPage(); await q.goto(WEB, { waitUntil: 'load' }); await wait(1200);
  await p.st(() => __app.renameMap('Renamed in the first tab')); await wait(1500);
  ok('a second tab takes over the change', await q.evaluate(() => document.querySelector('.mapbtn b').textContent.includes('Renamed in the first tab')));
  await q.close();
  // storage that is full
  await p.st(() => { const o = Storage.prototype.setItem; window.__o = o; Storage.prototype.setItem = function (k, v) { if (k === 'campus-it-readiness:v1') throw new Error('full'); return o.call(this, k, v); }; __app.renameMap('X'); }); await wait(700);
  ok('the page says so when it can’t save', await p.st(() => /aren’t being saved/.test(document.getElementById('app').textContent) && /Not saved/.test(document.querySelector('header').textContent)));
  await p.st(() => { Storage.prototype.setItem = window.__o; __app.renameMap('Last edit'); }); // reload at once, before the timed save
  await p.reload({ waitUntil: 'load' }); await wait(700); await p.reload({ waitUntil: 'load' }); await wait(1500);
  ok('an edit just before a reload is kept, and a quick second reload opens the same map', await p.st(() => document.querySelector('.mapbtn b').textContent.includes('Last edit') && !/did not finish/.test(document.getElementById('app').textContent)), await p.st(() => document.querySelector('.mapbtn b').textContent));
  await p.done();
});

// Icons: the name shows when the pointer or the keyboard is on one, a question mark shows its text, and the map list opens and changes the map
await part('names', async () => {
  const p = await open(WEB), tip = () => p.st(() => { const t = document.getElementById('tip'); return t && !t.hidden ? t.textContent : ''; });
  const over = async (q) => { const b = await p.box(q); await p.mouse.move(b.x, b.y); await wait(450); return tip(); };
  ok('the pointer on an icon shows its name', (await over('nav button:nth-child(2)')) === 'Tracking', await tip());
  await p.mouse.move(700, 420); await wait(200); ok('and the name goes when the pointer leaves', (await tip()) === '');
  await p.focus('nav button'); await p.keyboard.press('Tab'); await wait(200); ok('the keyboard shows it too', (await tip()) === 'Tracking', await tip());
  await p.keyboard.press('Enter'); await wait(500); ok('and Enter opens that screen', await p.st(() => __app.state.mode === 'track'));
  await p.nav('Edit map'); await p.st(() => __app.setState({ sel: { t: 'r', id: __app.state.data.roads.find((r) => !r.shape || r.shape === 'road').id }, extra: [] })); await wait(500);
  const q = await p.st(() => { const b = document.querySelector('.panel .lnbox .why'); if (!b) return null; b.scrollIntoView({ block: 'center' }); b.click(); return b.getAttribute('data-tip'); }); ok('a question mark shows its text on a press', q && q.length > 40 && (await tip()) === q, [q, await tip()]);
  const maps = await p.st(() => __app.state.data.maps.map((m) => m.name)); await p.st(() => document.querySelector('.mapbtn').click()); await wait(300);
  ok('the map list shows every map', await p.st((n) => document.querySelectorAll('.mapdd [role=option]').length === n, maps.length));
  await p.st(() => document.querySelectorAll('.mapdd [role=option]')[1].click()); await wait(900); ok('and a click changes the map', await p.st((n) => document.querySelector('.mapbtn b').textContent === n && !document.querySelector('.mapdd .ddlist'), maps[1]));
  ok('names: no page errors', !p.errs.length, p.errs); await p.done();
});

for (const phone of [true, false]) await part(phone ? 'phone' : 'desktop', async () => {
  const tag = phone ? 'phone' : 'desktop', p = await open(WEB, { phone });
  for (const m of ['Presentation', 'Tracking', 'Edit map', 'Traffic and routes', 'Inside buildings', 'Suggestions']) {
    await p.nav(m); if (m === 'Edit map') await pickBuilding(p); await wait(400);
    const names = ['.ttl', '.mapbtn', '.railbox .rail', '.histbar', '.brctl', '.edtip', '.obar', 'nav', '.hdright'], bx = []; for (const q of names) bx.push([q, await p.box(q)]);
    const over = []; bx.forEach((x, i) => bx.slice(i + 1).forEach((y) => { if (hits(x[1], y[1])) over.push(x[0] + ' and ' + y[0]); }));
    ok(`${tag}, ${m}: nothing covers anything else`, !over.length, over);
    ok(`${tag}, ${m}: the page isn’t wider than the screen`, await p.st(() => document.documentElement.scrollWidth <= innerWidth + 1), await p.st(() => [document.documentElement.scrollWidth, innerWidth]));
    ok(`${tag}, ${m}: the page’s title is in view`, await p.st(() => { const e = document.querySelector('header h1'), r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e.textContent.trim() === 'Campus IT Readiness' && r.width > 100 && r.height > 12 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && e.scrollWidth <= e.clientWidth + 1 && !!h && !!h.closest('.hdleft'); }));
    ok(`${tag}, ${m}: every icon has a name`, !(await p.st(() => [...document.querySelectorAll('button, label.ib')].filter((b) => b.offsetParent && !b.textContent.trim() && !b.getAttribute('aria-label')).map((b) => b.outerHTML.slice(0, 120)))).length, await p.st(() => [...document.querySelectorAll('button, label.ib')].filter((b) => b.offsetParent && !b.textContent.trim() && !b.getAttribute('aria-label')).map((b) => b.outerHTML.slice(0, 120))));
    await p.shot(`check-${tag}-${m.toLowerCase().replace(/ /g, '-')}`);
  }
  ok(`${tag}: no page errors`, !p.errs.length, p.errs);
  await p.done();
});
// The camera route: made with the buttons in Edit map, played when the presentation opens, ended early in every way there is
for (const look of ['current', 'real']) await part(`route-${look}`, async () => {
  const tag = `route-${look}`, p = await open(WEB, { look }), fit = () => p.st(() => { const f = __app.fitTarget(null, __app.state.mode), v = __app.state.view; return Math.abs(f.zoom / v.zoom - 1) < 0.01 && Math.abs(f.rot - v.rot) < 0.5; });
  await p.nav('Edit map');
  const go = (id, rot, tilt) => p.st((id, rot, tilt) => { const b = __app.state.data.buildings.find((x) => x.name === id), d = __app.state.data; __app.setState({ view: shotView({ x: b.x - d.mapW / 2, y: b.y - d.mapD / 2, rot, tilt, span: 420, sx: 0, sy: 0 }, __app.camDeep(), ...__app.introSize()) }); }, id, rot, tilt);
  await go('Fab 1', 30, 66); await wait(300); await p.click1('Add this view'); await go('Data Center', -50, 60); await wait(300); await p.click1('Add this view'); await go('Fab 2', -120, 50); await wait(300); await p.click1('Add this view');
  ok(`${tag}: three views are in the list`, (await p.st(() => document.querySelectorAll('.rtrow').length)) === 3);
  await p.st(() => { document.querySelector('.rtlist').scrollIntoView({ block: 'center' }); }); await p.shot(`check-${tag}-panel`);
  await p.click1('View 1'); await wait(1200); ok(`${tag}: a click on a view goes there`, await p.st(() => document.querySelector('.rtrow').classList.contains('on')));
  await p.st(() => __app.introVals().setSecs({ target: { value: 6 } })); await wait(200);
  // to the presentation; every picture of the way is noted
  const fly = async (start, shots) => {
    await p.st(() => { window.__way = []; const f = () => { if (!window.__way) return; const a = __app; __way.push([performance.now(), a.state.flying, a.state.view.rot, a.state.view.tilt, camSee(a.state.view, a.camDeep(), { x: 0, y: 0, h: 0 }).x]); requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await start(); await wait(300); const began = await p.st(() => !!__app.state.flying), hid = await p.st(() => [...document.querySelectorAll('.brctl, .railbox')].every((e) => getComputedStyle(e).visibility === 'hidden'));
    if (shots) for (let k = 0; k < 4; k++) { await p.screenshot({ path: `out/check-${tag}-${k + 1}.webp`, type: 'webp', quality: 80 }); await wait(1100); }
    await p.waitForFunction(() => !__app.state.flying, { timeout: 60000 }); await wait(300); return { began, hid, way: await p.st(() => { const w = window.__way; window.__way = null; return w; }) };
  };
  const a = await fly(() => p.st(() => { [...document.querySelectorAll('nav button')].find((x) => x.textContent.trim().startsWith('Presentation')).click(); }), true), w = a.way.filter((x) => x[1]);
  ok(`${tag}: it plays when the presentation opens, with nothing over the map but Skip`, a.began && a.hid, a);
  ok(`${tag}: it starts at the first view`, Math.abs(w[0][2] - 30) < 2 && Math.abs(w[0][3] - 66) < 2, w[0]);
  ok(`${tag}: and ends on the whole map`, await fit()); await p.shot(`check-${tag}-end`);
  // the turn goes on the same way or stops, and never jumps by more than the time that went by explains
  const jump = w.map((x, i) => { const y = w.slice(i).find((q) => q[0] - x[0] >= 800); return y ? Math.abs(y[2] - x[2]) / (y[0] - x[0]) * 1000 : 0; }); // over 0.8 s: a busy machine draws a few pictures at once ok(`${tag}: it turns evenly`, Math.max(...jump) < 160, Math.round(Math.max(...jump)));
  await p.click1('Play the opening again'); await wait(400); await p.click1('Skip'); await wait(1200); ok(`${tag}: Skip ends it on the whole map`, await p.st(() => !__app.state.flying) && await fit());
  await p.click1('Play the opening again'); await wait(400); await p.keyboard.press('Escape'); await wait(1200); ok(`${tag}: Esc too`, await p.st(() => !__app.state.flying) && await fit());
  await p.click1('Play the opening again'); await wait(400); await p.mouse.click(600, 500); await wait(1200); ok(`${tag}: and a click on the map`, await p.st(() => !__app.state.flying) && await fit());
  await p.click1('Play the opening again'); await wait(400); const wt = await p.st(async () => { const v = document.querySelector('.viewport'), t = []; for (let k = 0; k < 4; k++) { v.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, clientX: 600, clientY: 500, bubbles: true, cancelable: true })); t.push(Math.round(performance.now())); await new Promise((r) => setTimeout(r, 30)); } return t; }); /* one turn of the wheel: a slow machine would send four separate ones */ await wait(1300); ok(`${tag}: and the wheel`, await p.st(() => !__app.state.flying) && await fit(), [wt, await p.st(() => [__app.state.flying, __app.state.view.zoom, __app.fitTarget(null, 'present').zoom])]);
  await p.click1('Play the opening again'); await wait(400); await p.nav('Edit map'); ok(`${tag}: Edit map ends it, and shows the whole map`, await p.st(() => !__app.state.flying) && await fit());
  // From every tab, with a real mouse, and a route that begins with the view Edit map opens with: the panel that goes away must not end the flight
  await p.st(() => { __app.setMode('edit'); __app.fitView(null, true); }); await wait(500); await p.calm();
  await p.st(() => [...document.querySelectorAll('.rtrow button')].filter((b) => /^Use the view/.test(b.textContent.trim()))[0].click()); await wait(300);
  ok(`${tag}: the first view is now the whole map in Edit map`, await p.st(() => document.querySelector('.rtrow').classList.contains('on')) && await fit());
  const press = async (t) => { const b = await p.st((t) => { const r = [...document.querySelectorAll('nav button')].find((x) => x.textContent.trim().startsWith(t)).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, t); await p.mouse.move(b[0] - 60, b[1] + 90); await p.mouse.move(...b, { steps: 4 }); await wait(120); await p.mouse.click(...b, { delay: 60 }); };
  for (const [from, also] of [['Edit map'], ['Edit map', () => { __app.introVals().rows[1].go(); }], ['Edit map', () => { __app.setState({ sel: { t: 'b', id: 'b1' }, extra: [] }); }], ['Tracking'], ['Tracking', () => { __app.focusBuilding('b2'); }], ['Traffic and routes'], ['Inside buildings'], ['Inside buildings', () => { __app.openInside('b4'); }], ['Suggestions']]) {
    await press(from); await wait(700); await p.calm(); if (also) { await p.st(also); await wait(1300); }
    await press('Presentation'); await wait(1000); const one = await p.st(() => [!!__app.state.flying, __app.state.mode, __app._fly && __app._fly.t]); await p.waitForFunction((t) => !__app._fly || __app._fly.t > t, { timeout: 8000 }, one[2] || 0).catch(() => {}); /* after a building's inside the 3D picture is made anew, which takes a slow machine seconds */ const two = await p.st(() => [!!__app.state.flying, __app._fly && __app._fly.t]);
    ok(`${tag}: it plays from ${from}${also ? ', ' + String(also).match(/(rows|sel|focus|openInside)/)[0] : ''}, with a real mouse`, one[0] && two[0] && two[1] > one[2], [one, two]);
    await p.st(() => __app.introStop(true)); await wait(900); ok(`${tag}: and leaves the whole map after it`, await fit());
  }
  // saved with the map, in the browser and in a file
  await p.waitForFunction(() => { const t = localStorage.getItem('campus-it-readiness:v1'); return t && JSON.parse(t).maps.some((m) => m.intro && m.intro.views.length === 3 && m.intro.secs === 6); }, { timeout: 15000 });
  await p.nav('Presentation'); await p.st(() => __app.introStop(true)); await wait(3000); await p.reload({ waitUntil: 'load' }); await p.waitForSelector('.viewport'); await p.st(() => { const walk = (v) => { if (!v) return null; if (v.__c && v.__c.renderValsU) return v.__c; for (const k of v.__k || []) { const f = walk(k); if (f) return f; } return null; }; window.__app = walk(document.getElementById('app').__k); });
  await p.waitForFunction(() => __app.state.flying || (window.__late = (window.__late || 0) + 1) > 200, { timeout: 20000 }); ok(`${tag}: it plays when the page opens`, await p.st(() => !!__app.state.flying));
  await p.waitForFunction(() => !__app.state.flying, { timeout: 60000 }); await wait(300); ok(`${tag}: and ends on the whole map there too`, await fit());
  ok(`${tag}: no page errors`, !p.errs.length, p.errs); await p.done();
});
await stop();
console.log(bad ? `${bad} failed` : 'All checks passed');
process.exit(bad ? 1 : 0);
