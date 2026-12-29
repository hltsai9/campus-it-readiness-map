// The pictures in docs/pictures/ for the guides, taken from the real page with the demo maps. Run after a change to the page:
//   cd tests && npm install && CHROME=/path/to/chrome node pictures.mjs     (they land in tests/out/guide/)
import { open, wait, stop, put, WEB } from './lib.mjs';

let bad = 0;
const G = 'guide/', TR = { 'campus-it-readiness:traffic': '1' }, only = process.argv[2];
const part = async (name, opt, fn) => {
  if (only && !name.includes(only)) return;
  const p = await open(WEB, opt); p.g = (n) => p.shot(G + n);
  try { await fn(p); if (p.errs.length) throw new Error(p.errs[0]); } catch (e) { bad++; console.log('FAIL ' + name + ': ' + (e.message || e)); }
  await p.done();
};
const fab = (p) => p.st(() => { const b = __app.state.data.buildings.find((x) => x.name === 'Fab 1') || __app.state.data.buildings[0]; __app.setState({ sel: { t: 'b', id: b.id }, extra: [] }); });
const focusFab = async (p) => { await p.st(() => __app.focusBuilding((__app.state.data.buildings.find((x) => x.name === 'Fab 1') || __app.state.data.buildings.find((x) => x.steps.length)).id)); await wait(1200); };
const scroll = (p, text) => p.st((t) => { const h = [...document.querySelectorAll('.panel h3, .panel summary')].find((x) => x.offsetParent && x.textContent.trim().startsWith(t)); if (h) h.scrollIntoView({ block: 'start' }); }, text);

// ---- everyone ----
await part('look', { role: 'view' }, async (p) => {
  await p.g('look-presentation');
  await p.click1('View and layers'); await p.g('look-view-and-layers'); await p.click1('View and layers');
  await p.st(() => { __app.setTrOn(true); __app.setState({ trTime: 'all' }); }); await wait(400); await p.g('look-traffic');
  await p.st(() => __app.setTrOn(false)); await p.nav('Tracking'); await focusFab(p); await p.g('look-tracking');
  await p.click1('Files'); await p.g('look-files');
});
await part('realistic', { role: 'view', look: 'real' }, async (p) => { await p.g('look-realistic'); await p.click1('View and layers'); await p.click1('Dusk'); await p.click1('View and layers'); await wait(1800); await p.g('look-dusk'); });
await part('budget', { role: 'view' }, async (p) => { await p.click1('View and layers'); await p.click1('Budget'); await p.click1('View and layers'); await p.g('look-budget'); });
await part('phone', { role: 'view', phone: true }, async (p) => { await p.g('phone-presentation'); await p.nav('Suggestions'); await p.g('phone-suggestions'); });

// ---- suggestions, with invented people and places ----
const seed = async (p) => { await p.st(() => {
  const mk = (kind, pt, over, note, by, yes, no) => {
    const m = __app.makeObj(kind, pt), votes = {};
    for (let k = 0; k < yes; k++) votes['demo-y' + k] = { v: 1, at: '2026-12-20' };
    for (let k = 0; k < no; k++) votes['demo-n' + k] = { v: -1, at: '2026-12-20' };
    return sugClean({ id: uid('s'), map: __app.state.data.activeMapId, mapName: 'Main campus', kind, t: m.t, obj: { ...m.obj, ...over }, note, by, who: 'demo-' + by, at: '2026-12-23T16:20:00Z', votes, st: 'open' });
  };
  __app.sugPut([
    mk('building', [850, 800], { name: 'South guard house', w: 80, d: 60, floors: 1 }, 'Opened last week beside the south gate', 'Alex', 4, 0),
    mk('lot', [190, 850], { w: 220, d: 70 }, 'Gravel lot, already in use', 'Jo', 2, 1),
    mk('palm', [620, 850], {}, '', 'Sam', 0, 0)].filter(Boolean));
}); await wait(300); };
await part('suggest', { role: 'view' }, async (p) => {
  await p.nav('Suggestions'); await seed(p); await p.g('suggest-vote');
  await p.click1('Buildings'); await p.g('suggest-pick'); await p.click1('Building');
  await p.mouse.click(...await p.at(1080, 810)); await wait(500);
  await p.st(() => __app.sugDraftSet({ floors: 1, w: 110, d: 60 }));
  const t = await p.$$('.panel .tritem.on input[type=text]');
  await t[0].type('Bike shelter'); await t[1].type('Next to the main entrance'); await t[2].type('Pat');
  await p.g('suggest-new');
});
await part('review-suggestions', {}, async (p) => { await p.nav('Suggestions'); await seed(p); await p.click1('Show'); await wait(1000); await p.g('admin-suggestions'); });

// ---- security team ----
await part('security', { role: 'security', storage: TR }, async (p) => {
  await p.nav('Traffic and routes'); await p.st(() => __app.setState({ trTime: 'all' })); await wait(400); await p.g('security-traffic');
  await p.click1('Route');
  for (const q of [[60, 450], [420, 450], [420, 700]]) { await p.mouse.click(...await p.at(...q)); await wait(250); }
  await p.g('security-draw-route'); await p.click1('Finish'); await wait(400); await p.g('security-route-settings');
  await p.st(() => { const c = __app.state.data.traffic.closures[0]; __app.setState({ trSel: 'c:' + c.id }); }); await wait(300); await scroll(p, 'Cones'); await p.g('security-cones');
  await scroll(p, 'Times of day'); await p.g('security-times'); await p.st(() => __app.setState({ trNote: 'New route past the main gate' })); await wait(200); await p.click1('Save version'); await scroll(p, 'History'); await p.g('security-history');
  await p.click1('Parking'); await p.st(() => { __app.setState({ trSel: null }); document.querySelector('.panel .tabs').scrollIntoView({ block: 'start' }); }); await wait(500); await p.g('security-parking');
});

// ---- operation team ----
await part('inside', { role: 'operation' }, async (p) => {
  const pick = async (n) => { await p.st((n) => __app.setState({ inSel: n ? [__app.inList().find((i) => i.name === n).id] : [] }), n); await wait(300); };
  await p.st(() => __app.openInside('b4')); await wait(500); await p.g('inside-plan');
  await pick('C'); await p.g('inside-edit'); await pick('');
  await p.click1('Rooms'); await p.g('inside-add'); await p.keyboard.press('Escape');
});
await part('inside-look', { role: 'view' }, async (p) => { await p.st(() => { __app.openInside('b4'); __app.inShow3(true); }); await wait(3500); await p.g('inside-3d'); });
await part('review-inside', { role: 'operation' }, async (p) => {
  await p.st(() => __app.openInside('b4')); await wait(300);
  await p.st(() => { const l = __app.inList(), by = (n) => l.find((i) => i.name === n); __app.inUpdate({ [by('L').id]: { n: 16, x: by('L').x + 1.2 }, [by('Staging').id]: { name: 'Staging and burn-in' } }); __app.inAddItems([{ id: 'demo-cab', f: 1, k: 'cabinet', name: 'Patch panel cabinet', x: 30.5, y: 6 }]); }); await wait(200);
  await p.st(() => { __app.inFloor(2); }); await wait(200); await p.st(() => __app.inAddItems([{ id: 'demo-r', f: 2, k: 'racks', name: 'R', n: 24, x: 12.2, y: 12 }])); await wait(200);
  const l = await p.saved(() => p.st(() => __app.saveTeamFile())), a = await open(WEB);
  await a.click1('Files'); await a.upload('.modal input[type=file]', [put('inside.json', l.t)]); await a.shot(G + 'admin-review-inside'); await a.done();
});

// ---- admin ----
await part('admin', {}, async (p) => {
  await p.nav('Edit map'); await p.g('admin-map-settings');
  await fab(p); await wait(400); await p.g('admin-picked');
  await p.click1('Site'); await p.g('admin-add'); await p.click1('Close');
  await p.st(() => { const b = __app.state.data.buildings; __app.setState({ sel: { t: 'b', id: b[0].id }, extra: b.slice(1, 4).map((x) => ({ t: 'b', id: x.id })) }); }); await wait(300); await p.g('admin-several');
  await p.st(() => { const r = __app.state.data.roads.find((x) => x.shape === 'road'); __app.setState({ sel: { t: 'r', id: r.id }, extra: [] }); }); await wait(300); await p.g('admin-road');
  await p.click1('View and layers'); await p.g('admin-locks'); await p.click1('View and layers');
  await p.click1('Ground'); await wait(400); await p.g('admin-ground');
  await p.click1('Templates'); await wait(400); await p.g('admin-templates');
  await p.click1('Files'); await p.g('admin-files'); await p.click1('Import'); await p.g('admin-openstreetmap'); await p.st(() => __app.setState({ modal: null })); await wait(300);
  await p.click1('Display'); await p.g('admin-display');
});
// Road heights: the 303 over 43rd Avenue on Fab 21, before (bridges without heights) and after
const lookTo = (p, x, y, v) => p.st((x, y, v) => { const d = __app.state.data; __app.setState({ sel: null, extra: [], view: camHold(Object.assign({ panX: 0, panY: 0, panZ: 0 }, v), __app.camDeep(), { x: x - d.mapW / 2, y: y - d.mapD / 2, h: 0 }, 0, 0, {}) }); }, x, y, v);
await part('road-heights', { look: 'real' }, async (p) => {
  await p.st(() => __app.switchMap('m-osm-fab21c')); await wait(4000);
  await lookTo(p, 7330, 6830, { zoom: 0.62, rot: -30, tilt: 64 }); await wait(5000); await p.g('road-heights');
  await p.st(() => __app.setData((d) => Object.assign({}, d, { roads: d.roads.map((r) => r.hA == null ? r : Object.assign({}, r, { hA: undefined, hB: undefined, lvl: 1 })) }))); await wait(6000); await p.g('road-heights-before');
});
await part('road-ends', {}, async (p) => {
  await p.st(() => __app.switchMap('m-osm-fab21c')); await wait(1500); await p.nav('Edit map'); await wait(1500);
  await p.st(() => { __app._fitSoon = false; __app.setState({ sel: { t: 'r', id: 'r72' }, extra: [] }); }); await wait(900); await p.st(() => { const h = [...document.querySelectorAll('.panel .lnh')].find((x) => x.textContent.trim() === 'Height above the ground'); if (h) h.scrollIntoView({ block: 'center' }); });
  await p.st(() => { const d = __app.state.data; __app.setState({ view: camHold({ rot: -20, tilt: 45, zoom: 0.9, panX: 0, panY: 0, panZ: 0 }, __app.camDeep(), { x: 560 - d.mapW / 2, y: 6330 - d.mapD / 2, h: 0 }, 0, 0, {}) }); });
  const where = async () => JSON.stringify([await p.at(631, 6392), await p.st(() => [__app.state.view, document.querySelector('[data-cam]').style.transform, __app.camDeep(), [...document.querySelectorAll('.httag')].map((e) => { const r = e.firstElementChild.getBoundingClientRect(); return [e.style.transform, Math.round(r.left), Math.round(r.top), Math.round(r.width)]; })])]);
  await wait(1200); console.log('road-ends after 1 s ' + await where()); await wait(6000); console.log('road-ends after 7 s ' + await where()); // the big map takes a while to be drawn close up
  await p.g('admin-road-heights');
});
await part('car-area', { storage: { 'campus-it-readiness:tweaks': JSON.stringify({ animation: true }) } }, async (p) => {
  await p.nav('Edit map'); const c = await p.st(() => { const d = __app.state.data, net = __app.roadNetFor(d), N = net.nodes.filter((n) => n.edges.length > 2).sort((a, b) => Math.hypot(a.x - d.mapW / 2, a.y - d.mapD / 2) - Math.hypot(b.x - d.mapW / 2, b.y - d.mapD / 2))[0], id = Object.keys(__app._cars)[0]; __app.patchObj('m', id, { area: { x: N.x, y: N.y, w: 420, d: 300 } }); return [N.x, N.y, id]; });
  await lookTo(p, c[0], c[1], { zoom: 1.1, rot: -20, tilt: 45 }); await p.st((id) => __app.setState({ sel: { t: 'm', id }, extra: [] }), c[2]); await wait(1500); await p.g('admin-car-area');
});
await part('tracking', {}, async (p) => {
  await p.nav('Tracking'); await p.g('admin-tracking'); await focusFab(p); await p.g('admin-building');
  await p.st(() => __app.backToCampus()); await wait(900); await p.st(() => __app.setState({ listTab: 'phases' })); await wait(300); await p.g('admin-phases');
});
await part('review-traffic', { role: 'security', storage: TR }, async (p) => {
  await p.nav('Traffic and routes');
  await p.st(() => __app.trPatchRoute(__app.state.data.traffic.routes[0].id, { name: 'Morning arrival, new gate' })); await wait(200);
  await p.st(() => __app.trSet((t) => ({ ...t, routes: t.routes.slice(0, -1).concat([{ id: 'demo-new', name: 'Truck route', color: '#0891B2', pts: [[100, 700], [700, 700]], periods: [] }]) }))); await wait(300);
  const l = await p.saved(() => p.st(() => __app.saveTeamFile())), a = await open(WEB);
  await a.st(() => __app.trPatchRoute(__app.state.data.traffic.routes[0].id, { name: 'Morning arrival (east)' }));
  await a.click1('Files'); await a.upload('.modal input[type=file]', [put('layers.json', l.t)]);
  await a.shot(G + 'admin-review-traffic'); await a.done();
});
// The budget and construction teams, and the admin going through what they send
const toText = (p, sel, re) => p.st((sel, src) => { const e = [...document.querySelectorAll(sel)].find((x) => new RegExp(src).test(x.textContent)); if (e) e.scrollIntoView({ block: 'start' }); return !!e; }, sel, re);
await part('teams', { role: 'budget' }, async (p) => {
  await p.nav('Tracking'); await p.st(() => __app.setState({ listTab: 'phases', phEdit: 'ph2' })); await wait(400); await toText(p, '.phcard', 'Phase 2'); await p.g('budget-phase');
  await p.st(() => { __app.setState({ phEdit: null, listTab: 'buildings' }); __app.focusBuilding('b2'); }); await wait(1300); await toText(p, '.panel p.subh', 'purchase requests'); await p.g('budget-requests');
  await p.st(() => __app.setState({ budEdit: true })); await wait(300); await p.st(() => [...document.querySelectorAll('.poed')].slice(-2)[0].scrollIntoView({ block: 'start' })); await p.g('budget-edit');
  await p.st(() => { __app.editPhase('ph2', (q) => ({ ...q, tranches: q.tranches.map((t, i) => i === 4 ? { ...t, received: true } : t) })); }); await wait(100);
  await p.st(() => __app.editBudget('b2', (g) => ({ ...g, pos: g.pos.map((o) => o.ref === 'PR-25140' ? { ...o, pr: undefined, ref: 'PO-25433' } : o).concat([{ id: 'demo-pr', pr: true, ref: 'PR-25460', desc: 'Spare switches', amount: 85000, paid: 0, source: '', owner: '', supplier: '', notes: '' }]) }))); await wait(200);
  const f = await p.saved(() => p.st(() => __app.saveTeamFile())), a = await open(WEB);
  await a.click1('Files'); await a.upload('.modal input[type=file]', [put('budget.json', f.t)]); await a.shot(G + 'admin-review-budget'); await a.done();
});
await part('construction', { role: 'construction' }, async (p) => {
  await p.nav('Tracking'); await p.st(() => __app.focusBuilding('b2')); await wait(1300); await toText(p, '.panel h3', 'Construction checklist'); await p.g('construction-steps');
  await p.st(() => __app.setState({ msEdit: true })); await wait(300); await toText(p, '.panel h3', 'Milestones'); await p.g('construction-milestones');
  await p.st(() => __app.toggleStep('b2', __app.state.data.buildings[1].parts[0].id, 's10')); await wait(100);
  await p.st(() => __app.editMs('b2', (l) => l.concat([{ id: 'demo-ms', name: 'Clean room open', date: '2027-06-01', stepId: '', done: false }]))); await wait(100);
  await p.st(() => __app.patchObj('b', 'b5', { blocked: true, blockNote: 'Waiting for the ceiling in room 2' }, true)); await wait(200);
  const f = await p.saved(() => p.st(() => __app.saveTeamFile())), a = await open(WEB);
  await a.click1('Files'); await a.upload('.modal input[type=file]', [put('progress.json', f.t)]); await a.shot(G + 'admin-review-construction'); await a.done();
});
await stop();
console.log(bad ? bad + ' failed' : 'All pictures taken');
process.exit(bad ? 1 : 0);
