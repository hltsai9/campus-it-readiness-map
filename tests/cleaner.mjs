// Before and after pictures of the main screens for the cleaner interface. before/ holds the page as it was.
import { open, wait, stop, WEB } from './lib.mjs';
const BEFORE = WEB.replace('/index.html', '/before/index.html'), only = process.argv[2]; let bad = 0;
const TR = { 'campus-it-readiness:traffic': '1' };
const each = async (name, opt, fn) => {
  if (only && !name.includes(only)) return;
  for (const [k, url] of [['before', BEFORE], ['after', WEB]]) {
    if (opt.after && k === 'before') continue;
    const p = await open(url, opt); p.after = k === 'after';
    try { await fn(p, (n) => p.shot('guide/' + n + '-' + k)); if (p.errs.length) throw new Error(p.errs[0]); } catch (e) { bad++; console.log('FAIL ' + name + ' ' + k + ': ' + (e.message || e)); await p.shot('guide/fail-' + name + '-' + k); }
    await p.done();
  }
};
const focus = async (p, id) => { await p.st((id) => __app.focusBuilding(id), id); await wait(1300); };
const pickB = async (p) => { await p.st(() => { const b = __app.state.data.buildings.find((x) => x.name === 'Fab 1'); __app.setState({ sel: { t: 'b', id: b.id }, extra: [] }); }); await wait(400); };
const tip = async (p, sel) => { const b = await p.box(sel); if (b) { await p.mouse.move(b.x, b.y); await wait(450); } };
await each('present', { role: 'admin', look: 'real' }, async (p, g) => { await wait(1500); await g('01-presentation'); await p.click1('View and layers'); await g('02-view'); });
await each('presentcur', { role: 'view' }, async (p, g) => { await g('03-current'); await p.st(() => { __app.setTrOn(true); __app.setState({ trTime: 'all' }); }); await wait(500); await g('04-trafficlayer'); });
await each('track', { role: 'admin' }, async (p, g) => { await p.nav('Tracking'); await g('05-tracking'); await p.st(() => __app.setState({ listTab: 'phases' })); await wait(300); await g('06-phases'); await p.st(() => __app.setState({ listTab: 'unpaid' })); await wait(300); await g('06b-unpaid'); });
await each('detail', { role: 'budget' }, async (p, g) => { await p.nav('Tracking'); await focus(p, 'b2'); await g('07-building'); });
await each('edit', { role: 'admin' }, async (p, g) => { await p.nav('Edit map'); await g('08-edit'); await pickB(p); await g('09-picked'); await p.click1('Buildings'); await g('10-add'); await p.click1('Close');
  await p.st(() => { const r = __app.state.data.roads.find((x) => x.shape === 'road'); __app.setState({ sel: { t: 'r', id: r.id }, extra: [] }); }); await wait(300); await g('11-road');
  await p.click1('Ground'); await wait(400); await g('12-ground'); await p.click1('Templates'); await wait(400); await g('13-templates'); await p.click1('Files'); await g('14-files'); await p.st(() => __app.setState({ modal: null })); await wait(200); await p.click1('Display'); await g('14b-display'); });
await each('traffic', { role: 'security', storage: TR }, async (p, g) => { await p.nav('Traffic and routes'); await p.st(() => __app.setState({ trTime: 'all' })); await wait(400); await g('15-traffic');
  await p.st(() => { const r = __app.state.data.traffic.routes[0]; __app.trPatchRoute(r.id, { name: 'Morning arrival' }); __app.setState({ trSel: 'r:' + r.id }); }); await wait(300); await g('16-route'); await p.click1('Parking'); await wait(500); await g('17-parking'); });
await each('inside', { role: 'operation' }, async (p, g) => { await p.st(() => __app.openInside('b4')); await wait(500); await g('18-inside'); await p.st(() => __app.setState({ inSel: [__app.inList().find((i) => i.name === 'C').id] })); await wait(300); await g('19-insiderow'); });
await each('suggest', { role: 'admin' }, async (p, g) => { await p.nav('Suggestions'); await p.st(() => {
  const mk = (kind, pt, over, note, by, yes, no) => {
    const m = __app.makeObj(kind, pt), votes = {};
    for (let k = 0; k < yes; k++) votes['demo-y' + k] = { v: 1, at: '2026-12-20' };
    for (let k = 0; k < no; k++) votes['demo-n' + k] = { v: -1, at: '2026-12-20' };
    return sugClean({ id: uid('s'), map: __app.state.data.activeMapId, mapName: 'Main campus', kind, t: m.t, obj: { ...m.obj, ...over }, note, by, who: 'demo-' + by, at: '2026-12-23T16:20:00Z', votes, st: 'open' });
  };
  __app.sugPut([mk('building', [850, 800], { name: 'South guard house', w: 80, d: 60, floors: 1 }, 'Opened last week beside the south gate', 'Alex', 4, 0), mk('lot', [190, 850], { w: 220, d: 70 }, 'Gravel lot, already in use', 'Jo', 2, 1)].filter(Boolean)); }); await wait(400); const er = await p.st(() => window.__sugErr); if (er) console.log('sug ' + er); await g('20-suggestions'); });
await each('tips', { role: 'admin', after: true }, async (p, g) => { await p.nav('Edit map'); await pickB(p); await tip(p, '.rail button:nth-child(5)'); await g('21-tip-tool'); await tip(p, 'nav button:nth-child(4)'); await g('22-tip-mode'); await p.nav('Tracking'); await tip(p, '.tabend .why'); await g('23-tip-help'); await p.st(() => document.querySelector('.mapbtn').click()); await wait(300); await g('24-maps'); await p.click1('Desert roundabout0%'); await wait(900); await g('25-othermap'); });
await each('phone', { role: 'admin', phone: true }, async (p, g) => { await g('30-phone'); await p.nav('Tracking'); await g('31-phone-tracking'); await p.nav('Edit map'); await g('32-phone-edit'); await p.click1('Buildings'); await g('33-phone-add'); await p.click1('Close');
  if (p.after) { const b = await p.box('.rail button:nth-child(4)'); const c = await p.createCDPSession(); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x, y: b.y }] }); await wait(700); await g('34-phone-hold'); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } });
await stop(); console.log(bad ? bad + ' failed' : 'All pictures taken'); process.exit(0);
