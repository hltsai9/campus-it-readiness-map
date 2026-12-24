// Opens the built page in Chrome, checks that it works, and saves pictures of it in tests/out/.
//   cd tests && npm install && CHROME=/path/to/chrome npm test
// Uses the demo maps only. The page is opened from a small web server and straight from disk.
import { open, wait, pickBuilding, stop, WEB, DISK } from './lib.mjs';

let bad = 0;
const ok = (name, pass, note = '') => { if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${note ? ` (${note})` : ''}`); };
const known = (name, stillThere) => console.log(`${stillThere ? 'bug ' : 'gone'} ${name}`);

for (const [where, url] of [['web', WEB], ['disk', DISK]]) for (const look of ['current', 'real']) {
  const tag = `${where}-${look}`, p = await open(url, { look });
  ok(`${tag}: starts in the right look`, (await p.st(() => __app.lookNow())) === look);
  for (const m of ['Presentation', 'Tracking', 'Edit']) { await p.click1(m); await p.shot(`${tag}-${m.toLowerCase()}`); }
  const n = await p.st(() => __app.state.data.roads.length);
  await p.click1('Road');
  ok(`${tag}: add a road`, (await p.st(() => __app.state.data.roads.length)) === n + 1);
  await p.click1('Undo');
  ok(`${tag}: undo takes it away`, (await p.st(() => __app.state.data.roads.length)) === n);
  await p.click1('Redo');
  // the page saves a moment after each edit, so wait for that before reloading
  await p.waitForFunction((n) => { const t = localStorage.getItem('campus-it-readiness:v1'); return t && JSON.parse(t).maps.some((m) => m.roads.length === n + 1); }, { timeout: 15000 }, n);
  await wait(1000); await p.reload({ waitUntil: 'load' }); await wait(1500); // Chrome itself needs a moment to store it
  ok(`${tag}: the edit is still there after a reload`, await p.st((n) => { const w = document.getElementById('app').__k; const walk = (v) => { if (!v) return null; if (v.__c && v.__c.renderValsU) return v.__c; for (const k of v.__k || []) { const f = walk(k); if (f) return f; } return null; }; return walk(w).state.data.roads.length === n + 1; }, n));
  ok(`${tag}: no page errors`, !p.errs.length, p.errs[0]);
  await p.done();
}
{ // Every Edit tab, and the bugs found in the review
  const p = await open(WEB);
  await p.click1('Edit');
  for (const t of ['Traffic', 'Parking', 'Ground', 'Templates', 'Map layout']) { await p.click1(t); await p.shot('edit-' + t.toLowerCase().replace(/ /g, '-')); }
  await pickBuilding(p); await wait(300); await p.shot('edit-building-selected');
  known('the settings of a picked object start below the bottom of the screen', await p.st(() => [...document.querySelectorAll('.panel h3')].find((h) => h.textContent === 'Selected').getBoundingClientRect().top > innerHeight));
  await p.click1('Templates');
  known('Delete in the Templates tab removes a building', await p.st(async () => {
    const n = __app.state.data.buildings.length, v = document.querySelector('.viewport');
    v.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true })); await new Promise((r) => setTimeout(r, 200));
    const gone = __app.state.data.buildings.length < n; if (gone) __app.undo(); return gone;
  }));
  known('typing a new map width squeezes the objects together', await p.st(async () => {
    const far = () => Math.max(...__app.state.data.buildings.map((b) => b.x)), was = far();
    __app.setMap('mapW', '18'); __app.setMap('mapW', '1800'); await new Promise((r) => setTimeout(r, 200));
    const now = far(); __app.undo(); return now < was;
  }));
  ok('edit tabs: no page errors', !p.errs.length, p.errs[0]);
  await p.done();
}
{ // Phone
  const p = await open(WEB, { phone: true });
  await p.shot('phone-presentation'); await p.click1('Edit'); await p.shot('phone-edit');
  ok('phone: no page errors', !p.errs.length, p.errs[0]);
  await p.done();
}
await stop();
console.log(bad ? `${bad} failed` : 'All checks passed');
process.exit(bad ? 1 : 0);
