// How the plan's two mock-ups were made, from the page as it was on main at 751a79c. Kept for reference: it no longer runs on this page.
import { open, wait, stop, WEB } from './lib.mjs';
const I = (d, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ic = { sel: '<path d="M5 3l14 8-6 1.6L10 19z"/>', bld: '<path d="M4 21V7l8-4 8 4v14M9 21v-5h6v5"/>', road: '<path d="M6 21L9 3M18 21L15 3M12 5v2M12 11v2M12 17v2"/>', lot: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M7 4v5M11 4v5M15 4v5M7 15v5M11 15v5M15 15v5"/>',
  tree: '<path d="M12 22v-5M12 3l6 9h-3l4 5H5l4-5H6z"/>', car: '<path d="M5 16v-5l2-5h10l2 5v5M3 16h18v3H3z"/>', set: '<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><path d="M17 14v6M14 17h6"/>', gnd: '<path d="M4 7l9-3 7 6-3 9-11 1z"/>',
  dup: '<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V4H4v12h4"/>', rot: '<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  undo: '<path d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', redo: '<path d="M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', down: '<path d="M6 9l6 6 6-6"/>',
  no: '<circle cx="12" cy="12" r="9"/><path d="M6 12h12"/>', det: '<path d="M4 18h9V8h6M15 4l4 4-4 4"/>', cone: '<path d="M7 20l4-15h2l4 15zM4 20h16"/>', lane: '<path d="M3 4v16M21 4v16M12 4v3M12 10v3M14 9h6v4h-6z"/>', route: '<circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 19h8a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8h8"/>', p: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>', ok: '<path d="M5 12l5 5L20 7"/>' };
const CSS = `.mk *{box-sizing:border-box}.mk{position:fixed;z-index:99;font:500 13px "Hanken Grotesk",system-ui,sans-serif;color:#0E1726}.mk button,.mk .b{font:inherit;display:inline-flex;align-items:center;gap:7px;border:1px solid #D0D5DD;background:#fff;color:#0E1726;height:36px;padding:0 12px}
.rail{display:flex;flex-direction:column;background:#fff;border:1px solid #D0D5DD}.rail div{width:78px;height:62px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font-size:12px;color:#344054;border-bottom:1px solid #EEF0F3}.rail .on{background:#1B2E4B;color:#fff}
.pn{background:#fff;border-left:1px solid #D5DAE1;padding:20px;width:400px;top:110px;right:0;bottom:0;display:flex;flex-direction:column;gap:14px}.pn h2{font-size:19px;margin:0;font-weight:600}.pn h3{font-size:13.5px;margin:0;font-weight:600}.f{display:flex;flex-direction:column;gap:5px;font-size:12px;color:#475467;flex:1}.f b{font-weight:500;font-size:14px;color:#0E1726;border:1px solid #C9D0D9;height:38px;display:flex;align-items:center;padding:0 10px}.r{display:flex;gap:10px}
.ac{border-top:1px solid #E4E7EC;padding-top:13px;display:flex;justify-content:space-between;align-items:center}.mut{color:#475467;font-size:12.5px;font-weight:400;line-height:1.5}.hd2{display:flex;gap:2px;padding:3px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12)}.hd2 span{height:36px;padding:0 14px;display:inline-flex;align-items:center;color:#C3CCD9}.hd2 .on{background:#fff;color:#0F1E33;font-weight:600}
.role{color:#fff!important;background:rgba(255,255,255,.08)!important;border-color:rgba(255,255,255,.3)!important}.tag{background:#1B2E4B;color:#fff;padding:4px 9px;font-size:12px}.hn{width:13px;height:13px;background:#fff;border:2.5px solid #2563EB}.item{border:1px solid #E4E7EC;padding:11px 12px;display:flex;align-items:center;gap:10px}.item i{width:13px;height:13px;border-radius:3px;flex:none}.pri{background:#1B2E4B!important;color:#fff!important;justify-content:center;height:42px!important}`;
const put = (p, html) => p.st((css, html) => {
  document.querySelectorAll('.panel, .viewport [data-ov], header nav, .dctw, header > div:last-child, .maptab.add').forEach((e) => { e.style.visibility = 'hidden'; });
  const sub = document.querySelector('header p'); if (sub) sub.textContent = 'Main campus · 11 buildings';
  const d = document.createElement('div'); d.innerHTML = `<style>${css}</style>${html}`; document.body.appendChild(d);
}, CSS, html);
const rail = (items) => `<div class="mk rail" style="left:14px;top:126px">${items.map(([k, t], i) => `<div class="${i ? '' : 'on'}">${I(ic[k], 20)}${t}</div>`).join('')}</div>`;
const top = (role, modes, on) => `<div class="mk hd2" style="left:50%;top:14px;transform:translateX(-50%)">${modes.map((m) => `<span class="${m === on ? 'on' : ''}">${m}</span>`).join('')}</div>
<div class="mk" style="right:16px;top:17px;display:flex;gap:8px"><span class="b role">Working as: ${role} ${I(ic.down, 14)}</span></div>
<div class="mk" style="right:16px;top:72px;display:flex;gap:8px;align-items:center;color:#C3CCD9;font-size:12.5px">${I(ic.ok, 15)}Saved 2:15 PM<span class="b role" style="height:32px">Files ${I(ic.down, 14)}</span></div>`;
const base = `<div class="mk" style="left:106px;top:126px;display:flex"><button>${I(ic.undo)}</button><button style="border-left:0">${I(ic.redo)}</button></div><div class="mk" style="right:416px;top:126px"><button>${I(ic.eye)}View and layers ${I(ic.down, 14)}</button></div>`;

{
  const p = await open(WEB);
  await p.click1('Edit');
  const f = await p.st(async () => {
    const b = __app.state.data.buildings.find((x) => x.name === 'Fab 1'); __app.setState({ sel: { t: 'b', id: b.id }, extra: [] });
    await new Promise((r) => setTimeout(r, 400));
    const el = document.querySelector(`.bld[data-obj="b:${b.id}"] .roof`) || document.querySelector(`.bld[data-obj="b:${b.id}"]`);
    const q = el.getBoxQuads ? null : el.getBoundingClientRect();
    return { l: q.left, t: q.top, r: q.right, b: q.bottom, w: Math.round(b.w / 3.6 * 10) / 10, d: Math.round(b.d / 3.6 * 10) / 10, fl: b.floors, code: b.code, type: b.type, x: Math.round(b.x / 3.6), y: Math.round(b.y / 3.6) };
  });
  // the four corners of the turned roof, read off its outline
  const W = f.r - f.l, H = f.b - f.t, cs = [[f.l, f.t + H * 0.44], [f.l + W * 0.815, f.t], [f.r, f.t + H * 0.5], [f.l + W * 0.13, f.b]];
  await put(p, top('Admin', ['Presentation', 'Tracking', 'Edit map', 'Traffic and routes'], 'Edit map') + base +
    rail([['sel', 'Select'], ['bld', 'Building'], ['road', 'Roads'], ['lot', 'Parking'], ['tree', 'Plants'], ['car', 'Moving'], ['gnd', 'Ground'], ['set', 'My sets']]) +
    cs.map(([x, y]) => `<div class="mk hn" style="left:${x - 6}px;top:${y - 6}px"></div>`).join('') +
    `<div class="mk" style="left:${f.l + W * 0.42}px;top:${f.t - 62}px;display:flex;box-shadow:0 4px 14px rgba(14,23,38,.16)"><button>${I(ic.dup)}Duplicate</button><button style="border-left:0">${I(ic.rot)}Turn</button><button style="border-left:0">${I(ic.lock)}Lock</button><button style="border-left:0;color:#B42318">${I(ic.del)}Delete</button></div>
    <div class="mk tag" style="left:${f.r - 40}px;top:${f.b - 30}px">${f.w} × ${f.d} m</div>
    <div class="mk b" style="left:50%;margin-left:-370px;bottom:18px;border:1px solid #D0D5DD;background:#fff;padding:9px 14px">Drag to move it. Drag a corner to resize it. Click empty ground to let go.</div>
    <div class="mk pn"><div><h2>Fab 1</h2><span class="mut">Building · ${f.type}</span></div>
      <div class="r"><div class="f">Name<b>Fab 1</b></div><div class="f" style="flex:0 0 110px">Code<b>${f.code}</b></div></div>
      <div class="r"><div class="f">Width (m)<b>${f.w}</b></div><div class="f">Depth (m)<b>${f.d}</b></div><div class="f">Floors<b>${f.fl}</b></div></div>
      <div class="r"><div class="f">From the west edge (m)<b>${f.x}</b></div><div class="f">From the north edge (m)<b>${f.y}</b></div></div>
      ${['Logos', 'Two halves', 'Construction template', 'Line up and mirror'].map((t) => `<div class="ac"><h3>${t}</h3>${I(ic.down, 16)}</div>`).join('')}
      <div class="ac"><span class="mut">Only the picked object shows here. Click empty ground to see the map’s own settings.</span></div></div>`);
  await p.shot('mockup-admin'); await p.done();
}
{
  const p = await open(WEB, { storage: { 'campus-it-readiness:traffic': '1' } });
  await p.click1('Edit'); await p.click1('Traffic');
  const rs = await p.st(() => { __app.setState({ trTime: 'all' }); return __app.state.data.traffic.routes.slice(0, 4).map((r) => [r.name, r.color]); });
  await wait(500);
  await put(p, top('Security team', ['Presentation', 'Traffic and routes'], 'Traffic and routes') + base +
    rail([['sel', 'Select'], ['route', 'Route'], ['no', 'Closed'], ['det', 'Detour'], ['cone', 'Cones'], ['lane', 'Close lane'], ['p', 'Parking']]) +
    `<div class="mk" style="left:206px;top:126px;height:36px;display:flex;align-items:center;gap:8px;background:#EEF2F8;border:1px solid #C6D2E3;padding:0 12px;color:#1B2E4B">${I(ic.lock, 16)}The map is locked. You draw on top of it.</div>
    <div class="mk pn"><div><h2>Traffic and routes</h2><span class="mut">Pick a tool on the left, then click on the map.</span></div>
      <div class="f" style="flex:none">Show<b style="justify-content:space-between">All times of day ${I(ic.down, 16)}</b></div>
      <h3>Routes</h3>${rs.map(([n, c]) => `<div class="item"><i style="background:${c}"></i>${n}</div>`).join('')}
      <div style="margin-top:auto;display:flex;flex-direction:column;gap:9px"><h3>Share</h3><span class="mut">Saves a small file with only your traffic work. The admin opens it, sees what changed, and accepts it. The map itself is never in the file.</span>
      <button class="pri">Save my changes for the admin</button><button style="justify-content:center;height:42px">Open the latest map from the admin</button></div></div>`);
  await p.shot('mockup-security'); await p.done();
}
await stop();
