// The map view: draws the drawing tool on the page, adds the camera part to its panel, and keeps the map in this browser.
// The page starts with the map in maps/room-map.js, if that file is there. Changes made on the page are kept in this browser
// until the file itself changes: then the file's map opens, and Undo brings the changes back.
var MAP_KEY = 'camera-map-1';
function h(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function icon(d, n) { return '<svg width="' + (n || 18) + '" height="' + (n || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"></path></svg>'; }
// Makes the page like the new html while keeping the elements that are there, so a click, a drag or a text box isn't lost
function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || (a.nodeType === 1 && a.getAttribute('data-key') !== b.getAttribute('data-key'))) { a.replaceWith(b); return; }
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.nodeName === 'CANVAS') return;
  var i, t; for (i = 0; i < b.attributes.length; i++) { t = b.attributes[i]; if (a.getAttribute(t.name) !== t.value) a.setAttribute(t.name, t.value); }
  for (i = a.attributes.length - 1; i >= 0; i--) { t = a.attributes[i].name; if (!b.hasAttribute(t) && !(t === 'style' && a.hasAttribute('data-i3l'))) a.removeAttribute(t); }
  if (a.nodeName === 'TEXTAREA') { if (a !== document.activeElement && a.value !== b.textContent) a.value = b.textContent; return; }
  morphKids(a, b);
  if (a.nodeName === 'INPUT' && a !== document.activeElement) { if (a.type === 'checkbox') a.checked = b.hasAttribute('checked'); else if (a.value !== b.getAttribute('value')) a.value = b.getAttribute('value') || ''; }
  if (a.nodeName === 'SELECT') a.value = b.getAttribute('data-v');
}
function morphKids(a, b) { var x = Array.prototype.slice.call(a.childNodes), y = Array.prototype.slice.call(b.childNodes), i; for (i = 0; i < y.length; i++) { if (x[i]) morph(x[i], y[i]); else a.appendChild(y[i]); } for (; i < x.length; i++) x[i].remove(); }
var MAP_FILE = 'maps/room-map.js';
// The text of a map file. It is a script, because a page opened from a folder may load scripts but not read other files.
function mapText(b) { var o = { name: b.name, w: b.w, d: b.d, floors: b.floors }; return 'window.CAMERA_MAP = ' + JSON.stringify(o).slice(0, -1) + ',"inside":[\n' + b.inside.map(function (i) { return JSON.stringify(i); }).join(',\n') + '\n]};\n'; }
// A map from such text. Reads only the data and never runs it. Plain text of a map copied earlier works too.
function readMap(t) { t = String(t); try { return normMap(JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1))); } catch (e) { return null; } }
function mapMark(b) { var t = mapText(b), n = 5381, i; for (i = 0; i < t.length; i++) n = (n * 33 ^ t.charCodeAt(i)) >>> 0; return n.toString(36) + '-' + t.length; }
function setHtml(el, html) { morphKids(el, domFrom(html)); }

function sampleMap() {
  var b = { id: 'dc', name: 'Sample data center', w: 41.67, d: 33.33, floors: 2, inside: demoInsides().b4 };
  [1, 2].forEach(function (f) { b.inside = b.inside.concat(suggested(b, f)); }); return b;
}
function suggested(b, f) { var W = inWalls(b); return camSuggest(b.inside.filter(function (i) { return i.f === f; }), W[0], W[1]).map(function (c) { return normInsideItem(Object.assign({ id: uid('c'), f: f, k: 'camera' }, c)); }); }
function normMap(m) {
  if (!m || typeof m !== 'object' || !Array.isArray(m.inside)) return null;
  var inside = normInside(m.inside) || [];
  return { id: 'dc', name: String(m.name || 'Data center').slice(0, 80), w: r2(clamp(Number(m.w) || 40, 5, 400)), d: r2(clamp(Number(m.d) || 30, 5, 400)), floors: floorList(mapFloors(m).concat(inside.map(function (i) { return i.f; }))), inside: inside };
}

class CamMap extends Drawer {
  constructor(root) {
    super(); this.root = root; this.on = false; this.listeners = []; var m = null, self = this;
    try { m = normMap(JSON.parse(localStorage.getItem(MAP_KEY))); } catch (e) {}
    var f = window.CAMERA_MAP ? normMap(window.CAMERA_MAP) : null, base = '';
    try { base = localStorage.getItem(MAP_KEY + '-file') || ''; } catch (e) {}
    this.fileMap = f; this.mark = f ? mapMark(f) : ''; this.edited = !!m;
    if ((window.CAMERA_MAP && !f) || window.cameraMapError) this.fileError = this.state.toast = 'The file ' + MAP_FILE + ' could not be read, so it was left out. Its text has to be the whole text of a saved map, starting with window.CAMERA_MAP.';
    if (f && !(m && base === this.mark)) { // the folder's map is new here
      if (m && mapMark(m) !== this.mark) { this._undo.push({ buildings: [m] }); this.state.toast = 'The map from the maps folder is open. Undo brings back the one you had in this browser.'; }
      m = f; this.edited = false;
    }
    this.state.data = { buildings: [m || sampleMap()] }; this.isSample = !m || !this.edited; this.state.inF = this.firstFloor(this.b);
    fill(root, '<section class="inview" data-inview="1" tabindex="0" aria-label="The map of the data center"></section><div class="panel"></div>');
    this.view = root.firstChild; this.panel = root.lastChild; this.acts = [];
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(function (n) { self.view.addEventListener(n, function (e) { if (n === 'pointerdown' && e.target.closest('[data-ov]')) return; self[n === 'pointerdown' ? 'inDown' : n === 'pointermove' ? 'inMove' : 'inUp'](e); }); });
    this.view.addEventListener('dblclick', function (e) { if (!e.target.closest('[data-ov]') && self.state.inPlace === 'tray') self.inTrayEnd(); });
    this.view.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    root.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (b && !b.disabled) self.acts[b.getAttribute('data-c')](e); });
    root.addEventListener('change', function (e) { var b = e.target.closest('[data-h]'); if (b) self.acts[b.getAttribute('data-h')]({ target: b }); });
    document.addEventListener('keydown', function (e) { if (self.on) self.keys(e); });
    document.addEventListener('keyup', function (e) { if (e.key === ' ' && self.state.spaceHand) self.setState({ spaceHand: false }); });
    addEventListener('pagehide', function () { self.saveNow(); });
  }
  get b() { return this.state.data.buildings[0]; }
  setState(p, cb) { super.setState(p, cb); var self = this; if (p && p.toast) { clearTimeout(this._tt); this._tt = setTimeout(function () { self.setState({ toast: '' }); }, 7000); } }
  // ---- cameras of a floor, worked out once per drawing ----
  floor(f) { var b = this.b, k = this._fk; if (!k || k.b !== b) this._fk = k = { b: b, f: {} }; if (!k.f[f]) { var W = inWalls(b); k.f[f] = camFloor(b.inside.filter(function (i) { return i.f === f; }), W[0], W[1]); } return k.f[f]; }
  // ---- saving ----
  queueSave() { var self = this; this.isSample = false; this.edited = true; clearTimeout(this._st); this._st = setTimeout(function () { self.saveNow(); }, 400); this.listeners.forEach(function (f) { f(); }); }
  saveNow() { if (this.isSample) return; clearTimeout(this._st); try { localStorage.setItem(MAP_KEY, JSON.stringify(this.b)); localStorage.setItem(MAP_KEY + '-file', this.mark); if (this.state.saveBad) this.setState({ saveBad: false }); } catch (e) { if (!this.state.saveBad) this.setState({ saveBad: true }); } }
  // ---- changes to the building itself ----
  firstFloor(b) { var l = mapFloors(b), f = l.filter(function (f) { return b.inside.some(function (i) { return i.f === f; }); }); return f.length ? f[0] : l[0]; }
  histStep(back) { super.histStep(back); if (mapFloors(this.b).indexOf(this.state.inF) < 0) this.inFloor(this.firstFloor(this.b)); }
  // Which floors have a map: give the shown one its real number, add one, or take one away
  floorNo(n) {
    var f = this.state.inF, l = mapFloors(this.b), b = this.b; if (!isFinite(n)) return; n = clamp(Math.round(n), 1, 60); if (n === f) return;
    if (b.inside.some(function (i) { return i.f === n; })) { this.setState({ toast: 'Floor ' + n + ' already has a drawing. Open it and remove it first, or pick another number.' }); return; }
    this.setB({ floors: floorList(l.filter(function (x) { return x !== f; }).concat([n])), inside: b.inside.map(function (i) { return i.f === f ? Object.assign({}, i, { f: n }) : i; }) });
    this.setState({ inF: n, inSel: [], inCopy: '', toast: 'This drawing is on floor ' + n + ' now.' });
  }
  floorAdd() { var l = mapFloors(this.b), n = l[l.length - 1] + 1; if (n > 60) for (n = 1; l.indexOf(n) >= 0;) n++; if (n > 60) return; this.setB({ floors: floorList(l.concat([n])) }); this.inFloor(n); this.setState({ toast: 'Floor ' + n + ' is added. Change its number in the panel if it is another floor.' }); }
  floorCut() {
    var f = this.state.inF, l = mapFloors(this.b).filter(function (x) { return x !== f; }), b = this.b, n = b.inside.filter(function (i) { return i.f === f; }).length; if (!l.length) return;
    this.setB({ floors: floorList(l), inside: b.inside.filter(function (i) { return i.f !== f; }) }); this.inFloor(l.filter(function (x) { return x < f; }).pop() || l[0]);
    this.setState({ toast: 'Floor ' + f + ' is removed' + (n ? ', with its drawing' : '') + '. Undo brings it back.' });
  }
  setB(up) { this.setData(function (d) { return Object.assign({}, d, { buildings: [Object.assign({}, d.buildings[0], up)] }); }); }
  replace(m, msg) { this._hTick = false; this._hTok = null; this.setData(function (d) { return Object.assign({}, d, { buildings: [m] }); }); this.setState({ inSel: [], inF: this.firstFloor(m), inV: null, inCam: null, inDraft: null, inPlace: null, box: '', toast: msg }); }
  inPatch(fn) { this.setData(function (d) { var b = d.buildings[0], now = fn(b.inside); return !now || now === b.inside ? d : Object.assign({}, d, { buildings: [Object.assign({}, b, { inside: now.slice(0, IN_MAX) })] }); }); }
  // Saving and opening a map file. Inside claude.ai a page can't save files, so there the text is copied instead.
  canSave() { return window.top === window.self; }
  saveFile() {
    var a = document.createElement('a'), u = URL.createObjectURL(new Blob([mapText(this.b)], { type: 'text/javascript' })); a.href = u; a.download = 'room-map.js'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
    this.setState({ toast: 'Saved as room-map.js in your downloads. Move it into the maps folder, in place of the one there, and reload the page.' });
  }
  useFile() { this.replace(this.fileMap, 'The map from the maps folder is back. Undo brings your changes back.'); this.edited = false; this.isSample = true; clearTimeout(this._st); try { localStorage.removeItem(MAP_KEY); } catch (e) {} this.queueDraw(); }
  openFile(f) { var self = this; if (!f) return; f.text().then(function (t) { var m = readMap(t); if (m) self.replace(m, 'The map is open. Undo brings the earlier one back.'); else self.setState({ toast: 'This file isn’t a map saved from this page.' }); }, function () { self.setState({ toast: 'The file could not be opened.' }); }); }
  suggest() { var l = suggested(this.b, this.state.inF); if (!l.length) { this.setState({ toast: 'Nothing to add here. Draw a room first, or the cameras already see what is drawn.' }); return; } this.inAddItems(l); this.setState({ inSel: [], showCones: true, toast: l.length + (l.length === 1 ? ' camera' : ' cameras') + ' added on floor ' + this.state.inF + '. Undo takes them back.' }); }
  leaveInside() { location.hash = 'cameras'; }
  keys(e) {
    var k = String(e.key).toLowerCase(), t = e.target, typing = /^(TEXTAREA|SELECT)$/.test(t.tagName) || (t.tagName === 'INPUT' && !/^(checkbox|radio|button)$/i.test(t.type || ''));
    if ((e.metaKey || e.ctrlKey) && !e.altKey && (k === 'z' || k === 'y')) { if (typing || this.drag) return; e.preventDefault(); this.histStep(k === 'z' && !e.shiftKey); return; }
    if (this.state.box) { if (e.key === 'Escape') this.setState({ box: '' }); return; }
    if (e.key === 'Escape' && !this.state.inDraft && !this.state.inPlace && !this.state.inFly && !this.state.inSel.length) return;
    this.inKey(e);
  }
  inShow3(on) {
    var self = this, go = function () { self.setState({ in3: on, wait3: false, inPlace: null, inDraft: null, inFly: '' }); };
    if (!on || window.THREE) { go(); return; }
    var bad = function () { self.setState({ wait3: false, toast: '3D could not be loaded, so the flat plan is shown.' }); }, load = function (src, next) { var s = document.createElement('script'); s.src = src; s.onload = next; s.onerror = bad; document.head.appendChild(s); };
    this.setState({ wait3: true }); load('three.min.js', function () { load('RoomEnvironment.js', go); });
  }
  // ---- drawing ----
  show(on) { this.on = on; if (on) { this.queueDraw(); } else this.saveNow(); }
  queueDraw() { var self = this; if (this._raf || !this.root) return; this._raf = requestAnimationFrame(function () { self._raf = 0; self.draw(); }); }
  act(fn) { this.acts.push(fn); return this.acts.length - 1; }
  draw() {
    if (!this.on) return;
    var s = this.state, o = this.inVals(); this.acts = [];
    this.view.className = o.cls; setHtml(this.view, this.viewHtml(o, s)); setHtml(this.panel, this.panelHtml(o, s)); this.syncInside();
  }
  viewHtml(o, s) {
    var self = this, C = function (f) { return ' data-c="' + self.act(f) + '"'; }, F = this.floor(s.inF), sel = this.inPicked(), one = sel.length === 1 ? sel[0] : null, x = '';
    if (o.is3) x += '<canvas class="in3" aria-hidden="true"></canvas>' + o.tags.map(function (t) { return '<span class="' + t.cls + '" data-i3l="' + h(t.id) + '">' + h(t.t) + '</span>'; }).join('');
    if (o.plan) {
      var cones = '', marks = '', by = {}; F.cams.forEach(function (c) { by[c.id] = c; });
      if (s.showCones || s.inPlace === 'camera') cones = F.cams.map(function (c) { return '<path class="cone" d="' + F.shape(c.it) + '"></path>'; }).join('');
      var dr = s.inDraft && s.inDraft.it; if (dr && dr.k === 'camera') cones += '<path class="cone sel" d="' + camShape(dr, F.segs) + '"></path>';
      if (one && by[one.id]) cones += '<path class="cone sel" d="' + F.shape(one) + '"></path>';
      if (one && by[one.id]) marks = '<path class="seen" d="' + this.faces(function (k, side) { var l = F[side][k]; return l && l.some(function (q) { return q.c === one.id; }); }) + '"></path>';
      else if (s.showCones && F.cams.length && F.racks) marks = '<path class="unseen" d="' + this.faces(function (k, side) { return side === 'front' && !F.front[k]; }) + '"></path>';
      x += '<svg class="insvg" width="' + o.w + '" height="' + o.h + '" aria-hidden="true"><g transform="' + o.tf + '"><path class="inwall" d="' + o.wall + '"></path><path class="infloor" d="' + o.floorRect + '"></path>'
        + o.items.map(function (i) { return '<g class="' + i.cls + '" data-ini="' + h(i.id) + '" transform="' + i.tf + '">' + (by[i.id] ? '<title>' + h(by[i.id].label) + '</title>' : '') + i.parts.map(function (p) { return '<path d="' + p.d + '" style="' + p.st + '"></path>'; }).join('') + '</g>'; }).join('')
        + '<path class="ingrid" d="' + o.grid + '"></path><g>' + cones + marks + '</g>'
        + o.texts.map(function (t) { return '<text class="intx" x="' + t.x + '" y="' + t.y + '" style="' + t.st + '">' + h(t.t) + '</text>'; }).join('')
        + o.frames.map(function (f) { return '<path class="inframe" d="' + f.d + '" transform="' + f.tf + '"></path>'; }).join('')
        + (o.dots || []).map(function (d) { return '<circle class="indot" cx="' + d.x + '" cy="' + d.y + '" r="' + d.r + '"></circle>'; }).join('')
        + '<path class="inguide" d="' + o.gx + '"></path><path class="inguide" d="' + o.gy + '"></path></g></svg>'
        + o.hnd.map(function (k) { return '<div class="' + k.cls + '" data-inh="' + k.k + '" title="' + k.title + '" style="' + k.st + '"></div>'; }).join('')
        + (o.hasMarq ? '<div class="' + o.marqCls + '" style="' + o.marq + '"></div>' : '') + (o.hasSize ? '<div class="osize" style="' + o.sizeSt + '">' + o.size + '</div>' : '');
      if (o.hasBar) x += '<div class="card obar" role="toolbar" aria-label="Picked object" data-ov="1" style="' + o.barSt + '"><button type="button" title="Duplicate (Ctrl/Cmd+D)"' + C(o.dup) + '>' + icon('M8 8h12v12H8zM16 8V4H4v12h4') + '<span>Duplicate</span></button>'
        + (o.canTurn ? '<button type="button" title="Turn a quarter"' + C(o.turn) + '>' + icon('M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7') + '<span>Turn</span></button>' : '') + '<button type="button" title="' + o.lockLabel + '"' + C(o.lock) + '>' + icon('M5 11h14v9H5zM8 11V7a4 4 0 0 1 8 0v4') + '<span>' + o.lockLabel + '</span></button>'
        + (o.unlocked ? '<button type="button" class="del" title="Delete (Del)"' + C(o.del) + '>' + icon('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13') + '<span>Delete</span></button>' : '') + '</div>';
      x += '<div class="railbox" data-ov="1"><div class="card rail" role="toolbar" aria-label="Tools" aria-orientation="vertical">' + o.rail.map(function (r) { return '<button type="button" class="' + r.cls + '" aria-pressed="' + r.on + '"' + C(r.pick) + '>' + icon(r.icon, 20) + r.label + '</button>'; }).join('') + '</div>'
        + (o.fly ? '<div class="card fly" role="group" aria-label="' + o.flyTitle + '"><div class="flyhd"><b>' + o.flyTitle + '</b><button type="button" class="link-btn"' + C(o.flyClose) + '>Close</button></div><div class="flygrid">' + o.flyItems.map(function (i) { return '<button type="button" class="' + i.cls + '"' + C(i.pick) + '><span class="insw" style="' + i.sw + '"></span>' + i.label + '</button>'; }).join('') + '</div></div>' : '') + '</div>';
      if (o.hasTip) x += '<div class="card edtip" data-ov="1" role="status"><span>' + o.tip + '</span>' + (o.placeOn ? '<span class="edact">' + (o.trayGo ? '<button type="button" class="btn primary sm"' + (o.trayBad ? ' disabled' : '') + C(o.trayEnd) + '>Finish</button><button type="button" class="btn sm"' + C(o.trayBack) + '>Undo point</button>' : '') + '<button type="button" class="btn sm"' + C(o.cancel) + '>Cancel</button></span>' : '') + '</div>';
      x += '<div class="scalebar" aria-label="Scale"><div class="sbbar" style="width:' + o.sbPx + 'px"><span></span><span></span></div><div class="sblbl"><span>0</span><span>' + o.sbLabel + '</span></div></div>';
    }
    if (o.empty) x += '<p class="card inempty">' + o.emptyText + '</p>';
    x += '<div class="intop" data-ov="1"><button type="button" class="backbtn"' + C(o.back) + '>' + icon('M15 18l-6-6 6-6', 16) + 'Back to cameras</button><div class="card inhist" role="group" aria-label="Undo and redo"><button type="button" aria-label="Undo" title="Undo (Ctrl/Cmd+Z)"' + (this._undo.length ? '' : ' disabled') + C(function () { self.histStep(true); }) + '>' + icon('M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11') + '</button><button type="button" aria-label="Redo" title="Redo (Ctrl/Cmd+Shift+Z)"' + (this._redo.length ? '' : ' disabled') + C(function () { self.histStep(false); }) + '>' + icon('M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13') + '</button></div></div>'
      + '<div class="card inseg" role="group" aria-label="Flat plan or 3D" data-ov="1"><button type="button" class="' + o.segPlan + '" aria-pressed="' + o.plan + '"' + C(o.show2) + '>Plan</button><button type="button" class="' + o.seg3 + '" aria-pressed="' + o.is3 + '"' + C(o.show3) + '>' + (s.wait3 ? 'Loading' : '3D') + '</button></div>'
      + '<div class="card infl" role="group" aria-label="Floor" data-ov="1"><span>Floor</span>' + (o.fewFloors ? o.floors.map(function (f) { return '<button type="button" class="' + f.cls + '" aria-pressed="' + f.on + '" title="' + f.title + '"' + C(f.pick) + '>' + f.n + '</button>'; }).join('') : '<select aria-label="Floor" data-v="' + o.floor + '" data-h="' + this.act(o.setFloor) + '">' + o.floors.map(function (f) { return '<option value="' + f.n + '">' + f.n + '</option>'; }).join('') + '</select>') + '</div>'
      + '<div class="mapmsgs">' + (s.saveBad ? '<div class="mapmsg bad" role="alert" data-ov="1"><span><b>Your map isn’t being saved.</b> This browser blocks saving or has no room. Copy the map as text before you close the page.</span></div>' : '') + (s.toast ? '<div class="mapmsg" role="status" data-ov="1"><span>' + h(s.toast) + '</span><button type="button" class="btn sm"' + C(function () { self.setState({ toast: '' }); }) + '>OK</button></div>' : '') + '</div>'
      + '<div class="inctl" data-ov="1"><div class="card vc" role="group" aria-label="Pointer"><button type="button" class="' + o.arrowCls + '" aria-label="Select (V)" title="Select (V)"' + C(o.setArrow) + '>' + icon('M5 3l6.5 16 2.2-6.3L20 10.5z') + '</button><button type="button" class="' + o.handCls + '" aria-label="Hand, slide the map (H, or hold Space)" title="Hand, slide the map (H, or hold Space)"' + C(o.setHand) + '>' + icon('M8 12V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v7M17 10a1.5 1.5 0 0 1 3 0v4a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.5-2.7L3.5 14.5a1.6 1.6 0 0 1 2.5-2L8 14.5') + '</button></div>'
      + '<div class="card vc"><button type="button" aria-label="Zoom in"' + C(o.zin) + '>' + icon('M12 5v14M5 12h14') + '</button><button type="button" aria-label="Zoom out"' + C(o.zout) + '>' + icon('M5 12h14') + '</button><button type="button" aria-label="Show the whole floor" title="Show the whole floor"' + C(o.zfit) + '>' + icon('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5') + '</button></div></div>';
    if (s.box) x += this.boxHtml(s, C);
    return x;
  }
  // Lines along the racks' fronts (or backs) that pass the test
  faces(test) {
    var p = ''; this.inList().forEach(function (r) { if (r.k !== 'racks') return; ['front', 'back'].forEach(function (side) { for (var i = 0; i < r.n; i++) if (test(r.id + ':' + inRackNo(r, i), side)) { var c = (side === 'front' ? -1 : 1) * (r.rd / 2 + 0.12), a = -r.n * r.rw / 2 + i * r.rw, u = inAt(r, a + 0.05, c), v = inAt(r, a + r.rw - 0.05, c); p += 'M' + r2(u[0]) + ' ' + r2(u[1]) + 'L' + r2(v[0]) + ' ' + r2(v[1]); } }); }); return p;
  }
  boxHtml(s, C) {
    var self = this, copy = s.box === 'copy', close = function () { self.setState({ box: '', boxMsg: '' }); };
    return '<div class="modal" data-ov="1" data-key="' + s.box + '"><div class="card mbox" role="dialog" aria-modal="true" aria-label="' + (copy ? 'Copy the map' : 'Open a copied map') + '"><h2 class="hd">' + (copy ? 'Copy the map as text' : 'Open a copied map') + '</h2><p class="muted">' + (copy ? 'Save this text as room-map.js in the maps folder beside the page, and the page opens with this map. Open a copied map takes it too.' : 'Paste the text of a map you copied earlier. It takes the place of the map you have now, and Undo brings yours back.') + '</p><textarea class="inp" id="maptext" rows="8" spellcheck="false" aria-label="The map as text"' + (copy ? ' readonly' : '') + '>' + (copy ? h(mapText(this.b)) : '') + '</textarea>'
      + (s.boxMsg ? '<p class="' + (s.boxBad ? 'errmsg' : 'okmsg') + '" role="status">' + h(s.boxMsg) + '</p>' : '') + '<div class="mrow"><button type="button" class="btn primary"' + C(copy ? function () { var bad = function () { var t = document.getElementById('maptext'); t.focus(); t.select(); self.setState({ boxBad: true, boxMsg: 'Copying was blocked. The text is selected, so press Ctrl/Cmd+C.' }); }; try { navigator.clipboard.writeText(mapText(self.b)).then(function () { self.setState({ boxBad: false, boxMsg: 'Copied.' }); }, bad); } catch (e) { bad(); } } : function () { var m = readMap(document.getElementById('maptext').value); if (!m) { self.setState({ boxBad: true, boxMsg: 'This isn’t the text of a map. Copy all of it, from the first bracket to the last.' }); return; } self.replace(m, 'The map is open. Undo brings the earlier one back.'); }) + '>' + (copy ? 'Copy' : 'Open this map') + '</button><button type="button" class="btn"' + C(close) + '>' + (copy ? 'Done' : 'Cancel') + '</button></div></div></div>';
  }
  panelHtml(o, s) {
    var self = this, C = function (f) { return ' data-c="' + self.act(f) + '"'; }, H = function (f) { return ' data-h="' + self.act(f) + '"'; }, F = this.floor(s.inF), b = this.b, x = '', ro = o.ro ? ' disabled' : '';
    var num = function (l, v, set, more) { return '<label class="fld"><span>' + l + '</span><input class="inp" type="number" value="' + v + '" ' + (more || 'step="0.1"') + ro + H(set) + '></label>'; }, sum = function (l) { return l.map(function (i) { return '<div class="insum"><span>' + i.l + '</span><b>' + i.n + '</b></div>'; }).join(''); };
    if (o.lostOn) x += '<p class="trwarn">' + o.lostText + '</p>';
    if (o.one) {
      var it = this.inPicked()[0], cam = o.isCam ? F.cams.filter(function (c) { return c.id === it.id; })[0] : null, set = function (k, lo, hi) { return function (e) { var v = parseFloat(e.target.value), u = {}; if (!isFinite(v)) return; u[it.id] = {}; u[it.id][k] = lo === undefined ? v : clamp(v, lo, hi); self.inUpdate(u); }; };
      x += '<div class="ptop"><div><h2 class="hd">' + h(cam ? cam.label : o.title) + '</h2><p class="muted">' + h(o.kind) + '</p></div><button type="button" class="link-btn"' + C(o.done) + '>Done</button></div>';
      if (o.canUnlock) x += '<div class="trwarn">This is locked, so it can’t be moved, changed or deleted.<div style="margin-top:8px"><button type="button" class="btn sm"' + C(o.unlock) + '>Unlock</button></div></div>';
      x += '<div class="infields"><label class="fld wide"><span>' + (cam ? 'Name (use your camera’s own number if you like)' : it.k === 'door' ? 'Name (the same as in your access control system)' : o.nmLabel) + '</span><input class="inp" type="text" maxlength="120" value="' + h(o.nm) + '"' + (cam ? ' placeholder="' + h(cam.auto) + '"' : it.k === 'door' ? ' placeholder="' + h(doorLabel(this.inList(), it)) + '"' : '') + ro + H(o.setNm) + '></label>';
      if (cam) x += '<div class="fld wide"><span>Looks toward</span><div class="infaces">' + [['North', 0], ['East', 90], ['South', 180], ['West', 270]].map(function (q) { return '<button type="button" class="btn' + (it.ang === q[1] ? ' primary' : '') + '" aria-pressed="' + (it.ang === q[1]) + '"' + ro + C(function () { var u = {}; u[it.id] = { ang: q[1] }; self.inUpdate(u); }) + '>' + q[0] + '</button>'; }).join('') + '</div></div>' + num('Degrees from north', it.ang, set('ang'), 'step="5"') + num('How wide it sees (degrees)', it.fov, set('fov', 10, 360), 'min="10" max="360" step="5"') + num('How far it sees (m)', it.reach, set('reach', 1, 80), 'min="1" max="80" step="0.5"');
      if (it.k === 'door') { var dl = this.inList(), dr = doorRooms(dl, it), di = doorInto(dl, it); if (dr.length) x += '<label class="fld wide"><span>Leads into (for badge records)</span><select class="inp" data-v="' + h(di.id) + '"' + ro + H(function (e) { var u = {}; u[it.id] = { into: e.target.value }; self.inUpdate(u); }) + '>' + dr.map(function (r) { return '<option value="' + h(r.id) + '">' + h(inName(r)) + '</option>'; }).join('') + '</select></label>'; }
      if (o.isRoom) x += '<label class="fld wide"><span>Used for</span><select class="inp" data-v="' + o.use + '"' + ro + H(o.setUse) + '>' + o.uses.map(function (u) { return '<option value="' + u.id + '">' + u.label + '</option>'; }).join('') + '</select></label>';
      if (o.isRow) x += num('Racks', o.n, o.setN, 'min="1" max="200" step="1"') + num('First number', o.first, o.setFirst, 'min="0" step="1"') + '<p class="muted wide">' + h(o.firstTag) + ' to ' + h(o.lastTag) + '. ' + (o.rw ? '<button type="button" class="link-btn"' + C(o.flip) + '>Count from the other end</button>' : '') + '</p>' + num('Rack width (mm)', o.rwm, o.setRw, 'min="300" max="2000" step="50"') + num('Rack depth (mm)', o.rdm, o.setRd, 'min="300" max="2000" step="50"')
        + '<div class="fld wide"><span>Rack fronts face</span><div class="infaces">' + o.faces.map(function (f) { return '<button type="button" class="' + f.cls + '" aria-pressed="' + f.on + '"' + ro + C(f.pick) + '>' + f.label + '</button>'; }).join('') + '</div></div>';
      if (o.isBox) x += num(o.wLabel, o.iw, o.setW, 'min="0.1" step="0.1"') + num(o.dLabel, o.idp, o.setD, 'min="0.05" step="0.1"');
      if (o.isTray) x += num('Tray width (m)', o.iw, o.setW, 'min="0.05" max="3" step="0.05"');
      if (o.hasPos) x += num(cam ? 'From west (m)' : 'Middle, from west (m)', o.px, o.setPx) + num(cam ? 'From north (m)' : 'Middle, from north (m)', o.py, o.setPy);
      if (o.hasAng) x += num('Turned (degrees)', o.ang, o.setAng, 'step="15"');
      x += '<label class="fld wide"><span>Note</span><textarea class="inp" rows="2" maxlength="1000"' + ro + H(o.setNote) + '>' + h(o.note) + '</textarea></label></div>';
      if (cam) x += '<div><h3 class="sh">What it sees</h3>' + this.seesHtml(cam) + '</div>';
      if (o.isRow) { var nf = 0, nb = 0, i, k; for (i = 0; i < it.n; i++) { k = it.id + ':' + inRackNo(it, i); if (F.front[k]) nf++; if (F.back[k]) nb++; } x += '<div><h3 class="sh">Cameras</h3>' + sum([{ l: 'Fronts seen by a camera', n: nf + ' of ' + it.n }, { l: 'Backs seen by a camera', n: nb + ' of ' + it.n }]) + '</div>'; }
      if (o.hasInn) x += '<button type="button" class="btn"' + C(o.pickInn) + '>' + o.innText + '</button>';
      if (o.isRoom) x += '<div>' + sum(o.roomSum) + '</div>';
    } else if (o.many) x += '<div class="ptop"><h2 class="hd">' + o.manyText + '</h2><button type="button" class="link-btn"' + C(o.done) + '>Done</button></div><p class="muted">Drag one to move them together. Copy (Ctrl/Cmd+C) and paste (Ctrl/Cmd+V) also work on another floor.</p><div class="mrow"><button type="button" class="btn"' + C(o.dupAll) + '>Duplicate</button><button type="button" class="btn danger"' + C(o.delAll) + '>Delete</button></div>';
    else {
      ro = ''; var setN = function (k, lo, hi) { return function (e) { var v = parseFloat(e.target.value), u = {}; if (!isFinite(v)) return; u[k] = clamp(r2(v), lo, hi); self.setB(u); }; };
      x += '<div><h2 class="hd">' + h(b.name) + '</h2><p class="muted">Draw your rooms and racks, then place the cameras. The camera wall and the alerts use this map.</p></div>'
        + '<div class="infields"><label class="fld wide"><span>Name</span><input class="inp" type="text" maxlength="80" value="' + h(b.name) + '"' + H(function (e) { self.setB({ name: e.target.value.trim() || 'Data center' }); }) + '></label>' + num('Width (m)', b.w, setN('w', 5, 400), 'min="5" max="400" step="0.1"') + num('Depth (m)', b.d, setN('d', 5, 400), 'min="5" max="400" step="0.1"') + '</div>';
      var FL = mapFloors(b);
      x += '<div><h3 class="sh">Floors with a map</h3><p class="muted">' + (FL.length > 1 ? 'Floors ' + FL.slice(0, -1).join(', ') + ' and ' + FL[FL.length - 1] + '. You are on floor ' + s.inF + '.' : 'Only floor ' + FL[0] + '. Floors without a map are left out everywhere.') + '</p><div class="infields">' + num('Number of this floor', s.inF, function (e) { self.floorNo(parseFloat(e.target.value)); }, 'min="1" max="60" step="1"') + '</div><div class="mrow wrap"><button type="button" class="btn"' + C(function () { self.floorAdd(); }) + '>Add a floor</button>' + (FL.length > 1 ? '<button type="button" class="btn"' + C(function () { self.floorCut(); }) + '>Remove floor ' + s.inF + '</button>' : '') + '</div></div>';
      x += '<div><h3 class="sh">Cameras on floor ' + s.inF + '</h3>' + sum([{ l: 'Cameras', n: F.cams.length }].concat(F.racks ? [{ l: 'Rack fronts seen', n: F.nFront + ' of ' + F.racks }, { l: 'Rack backs seen', n: F.nBack + ' of ' + F.racks }] : [])) + '<label class="chk"><input type="checkbox"' + (s.showCones ? ' checked' : '') + H(function (e) { self.setState({ showCones: e.target.checked }); }) + '> Show what the cameras see</label>' + (s.showCones && F.cams.length && F.nFront < F.racks ? '<p class="muted"><i class="key"></i> An orange edge means no camera sees that rack’s front.</p>' : '') + '<button type="button" class="btn full"' + C(function () { self.suggest(); }) + '>Suggest cameras for this floor</button></div>';
      if (o.hasRooms) x += '<div><h3 class="sh">Rooms on floor ' + s.inF + '</h3>' + o.rooms.map(function (r) { return '<button type="button" class="inroom"' + C(r.pick) + '><span class="insw" style="' + r.sw + '"></span><b>' + h(r.name) + '</b><span>' + r.t + '</span></button>'; }).join('') + '</div>';
      if (o.copyOn) x += '<div><h3 class="sh">Copy this floor to</h3><div class="mrow"><select class="inp" aria-label="Copy this floor to" data-v="' + o.copyTo + '"' + H(o.setCopy) + '><option value="">Pick a floor</option>' + o.copyOpts.map(function (c) { return '<option value="' + c.id + '">' + c.label + '</option>'; }).join('') + '</select><button type="button" class="' + o.copyCls + '"' + (o.noCopy ? ' disabled' : '') + C(o.doCopy) + '>' + o.copyLabel + '</button></div>' + (o.copyAsk ? '<p class="errmsg">' + o.copyAskText + '</p>' : '') + '</div>';
      x += '<div><h3 class="sh">This map</h3><p class="muted">' + (this.fileMap ? (this.edited ? 'You changed the map from the maps folder. The changes are in this browser only, until you put a new file in the folder.' : 'This is the map from the maps folder.') : 'It is saved in this browser only, and nobody else sees it. The sample is made up.' + (this.canSave() ? ' To keep yours as a file, save it and put it in the maps folder beside the page.' : '')) + '</p><div class="mrow wrap">' + (this.canSave() ? '<button type="button" class="btn primary"' + C(function () { self.saveFile(); }) + '>Save as a file</button><label class="btn fbtn">Open a file<input type="file" accept=".js,.json,.txt"' + H(function (e) { self.openFile(e.target.files && e.target.files[0]); e.target.value = ''; }) + '></label>' : '') + (this.fileMap && this.edited ? '<button type="button" class="btn"' + C(function () { self.useFile(); }) + '>Back to the folder’s map</button>' : '') + '<button type="button" class="btn"' + C(function () { self.replace({ id: 'dc', name: 'My data center', w: 40, d: 30, floors: 1, inside: [] }, 'The map is empty now. Set the size and the floor in the panel, then start with the rooms. Undo brings the earlier map back.'); }) + '>Start empty</button><button type="button" class="btn"' + C(function () { self.replace(sampleMap(), 'The sample is back. Undo brings your map back.'); }) + '>Back to the sample</button><button type="button" class="btn"' + C(function () { self.setState({ box: 'copy', boxMsg: '' }); }) + '>Copy as text</button><button type="button" class="btn"' + C(function () { self.setState({ box: 'open', boxMsg: '' }); }) + '>Open a copied map</button></div></div>';
    }
    return '<div class="inpanel" data-key="' + h(o.one ? this.state.inSel[0] : o.many ? 'many' : 'map') + '">' + x + '</div>';
  }
  seesHtml(c) {
    var by = {}, out = []; this.inList().forEach(function (i) { by[i.id] = i; });
    [['front', 'Fronts'], ['back', 'Backs']].forEach(function (q) { var l = Object.keys(c[q[0]]).map(function (id) { return camSpan(by[id], c[q[0]][id]); }); if (l.length) out.push('<b>' + q[1] + ':</b> ' + h(l.join('; '))); });
    var n = Object.keys(c.doors).length, u = {}; if (n) out.push('<b>Doors:</b> ' + n);
    Object.keys(c.units).forEach(function (id) { var k = IN_KIND[by[id].k].label; u[k] = (u[k] || 0) + 1; }); Object.keys(u).forEach(function (k) { out.push('<b>' + h(k) + ':</b> ' + u[k]); });
    return out.length ? out.map(function (t) { return '<p class="sees">' + t + '</p>'; }).join('') : '<p class="muted">Nothing on the map yet. Aim it at a rack, a door or a unit.</p>';
  }
}
