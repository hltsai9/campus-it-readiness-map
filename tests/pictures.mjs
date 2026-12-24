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
  const spot = (x, y, w, h) => { const f = __app.freeSpotNear(x, y, w, h, 0); return [f.x, f.y]; };
  const mk = (kind, pt, over, note, by, yes, no) => {
    const m = __app.makeObj(kind, pt), votes = {};
    for (let k = 0; k < yes; k++) votes['demo-y' + k] = { v: 1, at: '2026-12-20' };
    for (let k = 0; k < no; k++) votes['demo-n' + k] = { v: -1, at: '2026-12-20' };
    return sugClean({ id: uid('s'), map: __app.state.data.activeMapId, mapName: 'Main campus', kind, t: m.t, obj: { ...m.obj, ...over }, note, by, who: 'demo-' + by, at: '2026-12-23T16:20:00Z', votes, st: 'open' });
  };
  __app.sugPut([
    mk('building', spot(900, 800, 40, 30), { name: 'South guard house', w: 80, d: 60, floors: 1 }, 'Opened last week beside the south gate', 'Alex', 4, 0),
    mk('lot', spot(1150, 760, 110, 35), { w: 220, d: 70 }, 'Gravel lot, already in use', 'Jo', 2, 1),
    mk('palm', spot(780, 640, 12, 12), {}, '', 'Sam', 0, 0)].filter(Boolean));
}); await wait(300); };
await part('suggest', { role: 'view' }, async (p) => {
  await p.nav('Suggestions'); await seed(p); await p.g('suggest-vote');
  await p.click1('Buildings'); await p.g('suggest-pick'); await p.click1('Building');
  const f = await p.st(() => __app.freeSpotNear(700, 800, 75, 55, 0)); await p.mouse.click(...await p.at(f.x, f.y)); await wait(500);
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
  await scroll(p, 'Times of day'); await p.g('security-times'); await scroll(p, 'History'); await p.g('security-history');
  await p.click1('Parking'); await p.st(() => { __app.setState({ trSel: null }); document.querySelector('.panel .tabs').scrollIntoView({ block: 'start' }); }); await wait(500); await p.g('security-parking');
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
await part('tracking', {}, async (p) => {
  await p.nav('Tracking'); await p.g('admin-tracking'); await focusFab(p); await p.g('admin-building');
  await p.st(() => __app.backToCampus()); await wait(900); await p.st(() => __app.setState({ listTab: 'phases' })); await wait(300); await p.g('admin-phases');
});
await part('review-traffic', { role: 'security', storage: TR }, async (p) => {
  await p.nav('Traffic and routes');
  await p.st(() => __app.trPatchRoute(__app.state.data.traffic.routes[0].id, { name: 'Morning arrival, new gate' })); await wait(200);
  await p.st(() => __app.trSet((t) => ({ ...t, routes: t.routes.slice(0, -1).concat([{ id: 'demo-new', name: 'Truck route', color: '#0891B2', pts: [[100, 700], [700, 700]], periods: [] }]) }))); await wait(300);
  const l = await p.saved(() => p.st(() => __app.saveLayerFile())), a = await open(WEB);
  await a.st(() => __app.trPatchRoute(__app.state.data.traffic.routes[0].id, { name: 'Morning arrival (east)' }));
  await a.click1('Files'); await a.upload('.modal input[type=file]', [put('layers.json', l.t)]);
  await a.shot(G + 'admin-review-traffic'); await a.done();
});
await stop();
console.log(bad ? bad + ' failed' : 'All pictures taken');
process.exit(bad ? 1 : 0);
