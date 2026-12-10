// Minimal runtime for the design template: {{ path }} bindings, <sc-if>, <sc-for>.
var DCLogic = preact.Component;

function dcGet(scope, p) {
  var parts = p.split('.'), v = scope;
  for (var i = 0; i < parts.length; i++) {
    if (v == null) return undefined;
    v = v[parts[i]];
  }
  return v;
}
var DC_WHOLE = /^\{\{\s*([^}]+?)\s*\}\}$/;
var DC_PART = /\{\{\s*([^}]+?)\s*\}\}/g;
function dcVal(str, scope) {
  var m = DC_WHOLE.exec(str);
  if (m) return dcGet(scope, m[1]);
  if (str.indexOf('{{') < 0) return str;
  return str.replace(DC_PART, function (_, p) { var v = dcGet(scope, p); return v == null || v === false ? '' : String(v); });
}
function dcChildren(list, scope, out) {
  for (var i = 0; i < list.length; i++) {
    var n = list[i];
    if (typeof n === 'string') { var t = dcVal(n, scope); if (t != null && t !== false && t !== '') out.push(String(t)); continue; }
    var tag = n[0], attrs = n[1], kids = n[2];
    if (tag === 'sc-if') {
      if (dcVal(attrs.value, scope)) dcChildren(kids, scope, out);
      continue;
    }
    if (tag === 'sc-for') {
      var arr = dcVal(attrs.list, scope) || [];
      for (var j = 0; j < arr.length; j++) {
        var sub = Object.create(scope);
        sub[attrs.as] = arr[j];
        dcChildren(kids, sub, out);
      }
      continue;
    }
    var props = {};
    for (var k in attrs) {
      if (k.indexOf('hint-') === 0) continue;
      var v = dcVal(attrs[k], scope);
      var name = k;
      if (k === 'onChange') name = 'onInput';
      if (name.slice(0, 2) === 'on' && typeof v !== 'function') continue;
      props[name] = v;
    }
    var c = [];
    dcChildren(kids, scope, c);
    out.push(preact.h.apply(null, [tag, props].concat(c)));
  }
  return out;
}
function dcMount(Comp) {
  Comp.prototype.render = function () {
    var vals = this.renderVals();
    var out = dcChildren(DC_TEMPLATE, vals, []);
    return preact.h(preact.Fragment, null, out);
  };
  dcLoadDemo(function () {
    preact.render(preact.h(DcShell, { comp: Comp }), document.getElementById('app'));
  });
}

// A demomap file may hold a single map (what "Download this map" saves): an object
// with "buildings" and no "maps". It is wrapped so normalize() treats it as one tab.
function dcWrapSingleMap(j, file) {
  if (!j || typeof j !== 'object' || Array.isArray(j)) return j;
  if (Array.isArray(j.maps) || !Array.isArray(j.buildings)) return j;
  var m = Object.assign({}, j);
  delete m.templates; delete m.kind;
  if (!m.id) m.id = 'map-' + String(file).replace(/\.json$/i, '').replace(/[^A-Za-z0-9_-]/g, '-');
  if (!m.name) m.name = String(file).replace(/\.json$/i, '');
  return { sample: false, updatedAt: j.updatedAt, templates: Array.isArray(j.templates) ? j.templates : [], activeMapId: m.id, maps: [m] };
}
// Buildings carry their own steps; templates are only named references. Fill in any
// referenced template that no loaded file provides from the built-in defaults.
function dcFillTemplates(merged) {
  try {
    var have = {}, need = {};
    merged.templates.forEach(function (t) { have[t.id] = true; });
    merged.maps.forEach(function (m) { (m.buildings || []).forEach(function (b) { if (b.templateId && !have[b.templateId]) need[b.templateId] = true; }); });
    var base = pack(sampleData()).templates || [];
    var missing = Object.keys(need).length > 0;
    base.forEach(function (t) { if (!have[t.id] && (need[t.id] || !merged.templates.length)) { merged.templates.push(t); have[t.id] = true; } });
    if (!missing && !merged.templates.length) merged.templates = base;
  } catch (e) {}
}

// Standalone-only: start from the map data in the demomap/ folder instead of the
// built-in sample. Files use the same JSON as Export/Import.
//  - demomap/index.json lists the files to load, e.g. ["map.json", "north.json"];
//    every map in every listed file becomes a tab.
//  - Without index.json, demomap/map.json alone is loaded.
//  - ?map=<name> loads only demomap/<name>.json.
// Edits saved in this browser take priority; maps from newly listed files are added as new tabs.
function dcLoadDemo(done) {
  var single = null;
  try { single = new URLSearchParams(location.search).get('map'); } catch (e) {}
  if (single != null) single = String(single).replace(/[^A-Za-z0-9_-]/g, '') || 'map';
  var finished = false;
  var finish = function () { if (!finished) { finished = true; done(); } };
  if (typeof fetch !== 'function' || location.protocol === 'file:' || typeof normalize !== 'function') { finish(); return; }
  setTimeout(finish, 6000);
  var getJson = function (url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  };
  var listP = single ? Promise.resolve([single + '.json']) : getJson('demomap/index.json').then(function (list) {
    if (list && !Array.isArray(list) && Array.isArray(list.files)) list = list.files;
    return Array.isArray(list) && list.length ? list : ['map.json'];
  });
  listP.then(function (files) {
    files = files.map(function (f) { return String(f).replace(/^\.?\/?(demomap\/)?/, ''); })
      .filter(function (f) { return /^[A-Za-z0-9_\-. ]+\.json$/.test(f) && f !== 'index.json'; });
    return Promise.all(files.map(function (f) {
      return getJson('demomap/' + encodeURIComponent(f)).then(function (j) {
        j = dcWrapSingleMap(j, f);
        var d = j ? normalize(j) : null;
        if (j && !d) console.warn('demomap/' + f + ' is not map data exported from this page; skipped.');
        return d ? pack(d) : null;
      });
    }));
  }).then(function (packs) {
    var merged = dcMergePacks(packs.filter(Boolean));
    if (!merged) return;
    dcFillTemplates(merged);
    var text = JSON.stringify(merged);
    sampleData = function () { var d = normalize(JSON.parse(text)); d.sample = false; return d; };
    if (single && single !== 'map' && typeof LS_KEY === 'string') LS_KEY = LS_KEY + ':' + single;
    dcAddNewDemoMaps(merged);
  }).catch(function (e) { console.warn('Could not load demomap files', e); }).then(finish);
}
function dcMergePacks(packs) {
  if (!packs.length) return null;
  var out = { sample: false, updatedAt: packs[0].updatedAt, templates: [], activeMapId: null, maps: [] };
  var tplById = {}, mapIds = {}, n = 0;
  var fresh = function (prefix, used) { var id; do { id = prefix + '-d' + (++n); } while (used[id]); return id; };
  packs.forEach(function (p) {
    var remap = {};
    (p.templates || []).forEach(function (t) {
      var have = tplById[t.id];
      if (!have) { tplById[t.id] = t; out.templates.push(t); return; }
      if (JSON.stringify(have) === JSON.stringify(t)) return;
      var nid = fresh(t.id, tplById);
      remap[t.id] = nid;
      var nt = Object.assign({}, t, { id: nid });
      tplById[nid] = nt; out.templates.push(nt);
    });
    if (p.updatedAt && (!out.updatedAt || p.updatedAt > out.updatedAt)) out.updatedAt = p.updatedAt;
    var first = null;
    (p.maps || []).forEach(function (m) {
      var mm = Object.assign({}, m);
      if (mapIds[mm.id]) mm.id = fresh(mm.id, mapIds);
      mapIds[mm.id] = true;
      mm.buildings = (mm.buildings || []).map(function (b) { return remap[b.templateId] ? Object.assign({}, b, { templateId: remap[b.templateId] }) : b; });
      if (m.id === p.activeMapId) first = mm.id;
      out.maps.push(mm);
    });
    if (!out.activeMapId) out.activeMapId = first || (out.maps[0] && out.maps[0].id);
  });
  return out.maps.length ? out : null;
}
function dcAddNewDemoMaps(merged) {
  try {
    var raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return;
    var saved = JSON.parse(raw);
    if (!saved || !Array.isArray(saved.maps)) return;
    var seenKey = LS_KEY + ':demo-seen', seen = {};
    try { (JSON.parse(window.localStorage.getItem(seenKey)) || []).forEach(function (id) { seen[id] = true; }); } catch (e) {}
    var have = {}, tpls = {};
    saved.maps.forEach(function (m) { have[m.id] = true; });
    (saved.templates || []).forEach(function (t) { tpls[t.id] = true; });
    var added = merged.maps.filter(function (m) { return !have[m.id] && !seen[m.id]; });
    if (added.length) {
      saved.maps = saved.maps.concat(added);
      saved.templates = (saved.templates || []).concat(merged.templates.filter(function (t) { return !tpls[t.id]; }));
      window.localStorage.setItem(LS_KEY, JSON.stringify(saved));
    }
    window.localStorage.setItem(seenKey, JSON.stringify(merged.maps.map(function (m) { return m.id; }).concat(Object.keys(seen))));
  } catch (e) {}
}

// Standalone-only: the design's tweak controls (typeface, label size, show names),
// shown in a "Display" panel and remembered in this browser.
var DC_TWEAK_KEY = 'campus-it-readiness:tweaks';
var DC_TWEAK_LABELS = { typeface: 'Typeface', labelScale: 'Label size', showNames: 'Show building names' };
function dcTweakLabel(k) { return DC_TWEAK_LABELS[k] || k.replace(/([A-Z])/g, ' $1').replace(/^./, function (c) { return c.toUpperCase(); }); }
function dcLoadTweaks() {
  var out = Object.assign({}, DC_PROPS), saved = null;
  try { saved = JSON.parse(window.localStorage.getItem(DC_TWEAK_KEY)); } catch (e) {}
  if (saved && typeof saved === 'object') {
    Object.keys(saved).forEach(function (k) {
      var sp = (typeof DC_PROP_SPEC === 'object' && DC_PROP_SPEC[k]) || null;
      if (!sp) return;
      var v = saved[k];
      if (sp.editor === 'enum' && (sp.options || []).indexOf(v) < 0) return;
      if (sp.editor === 'range') { v = Number(v); if (!isFinite(v)) return; v = Math.min(sp.max, Math.max(sp.min, v)); }
      if (sp.editor === 'boolean') v = !!v;
      out[k] = v;
    });
  }
  return out;
}
var DC_TW_CSS = '.dctw{position:fixed;top:74px;right:16px;z-index:40;font-family:"Hanken Grotesk",system-ui,"Segoe UI",sans-serif;color:#0E1726}' +
  '.dctw-btn{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;background:rgba(255,255,255,.07);color:#E6EBF2;border:1px solid rgba(255,255,255,.18);font:inherit;font-size:13px;font-weight:600;cursor:pointer}' +
  '.dctw-btn:hover,.dctw-btn.on{background:#FFFFFF;color:#0F1E33}' +
  '.dctw-pop{position:absolute;right:0;top:40px;width:280px;background:#FFFFFF;border:1px solid #D5DAE1;box-shadow:0 18px 48px rgba(14,23,38,.18);padding:16px;display:flex;flex-direction:column;gap:14px}' +
  '.dctw-sec{font-size:11.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#667085;margin:0}' +
  '.dctw-row{display:flex;flex-direction:column;gap:6px;font-size:13px}' +
  '.dctw-row.cb{flex-direction:row;align-items:center;gap:8px;cursor:pointer}' +
  '.dctw-row select{height:34px;border:1px solid #C9D0D9;background:#FFFFFF;padding:0 8px;font:inherit;font-size:13px}' +
  '.dctw-row input[type=range]{width:100%;accent-color:#1B2E4B}' +
  '.dctw-row input[type=checkbox]{width:16px;height:16px;accent-color:#1B2E4B}' +
  '.dctw-val{float:right;color:#475467;font-variant-numeric:tabular-nums}' +
  '.dctw-reset{align-self:flex-start;background:none;border:0;padding:0;color:#285A99;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}' +
  '.dctw-dl{border-top:1px solid #E4E7EC;padding-top:14px;display:flex;flex-direction:column;gap:8px}' +
  '.dctw-dlbtn{height:34px;border:1px solid #C9D0D9;background:#FFFFFF;font:inherit;font-size:13px;font-weight:600;color:#0F1E33;cursor:pointer}' +
  '.dctw-dlbtn:hover{background:#F2F4F7}' +
  '.dctw-note{margin:0;font-size:12px;line-height:1.45;color:#667085}' +
  '@media (max-width:900px){.dctw{position:absolute}}';
class DcShell extends preact.Component {
  constructor(p) { super(p); this.state = { tw: dcLoadTweaks(), open: false }; this.onDoc = this.onDoc.bind(this); }
  componentDidMount() { document.addEventListener('pointerdown', this.onDoc); }
  componentWillUnmount() { document.removeEventListener('pointerdown', this.onDoc); }
  onDoc(e) { if (this.state.open && this._root && !this._root.contains(e.target)) this.setState({ open: false }); }
  setTw(k, v) {
    var tw = Object.assign({}, this.state.tw); tw[k] = v;
    this.setState({ tw: tw });
    try { window.localStorage.setItem(DC_TWEAK_KEY, JSON.stringify(tw)); } catch (e) {}
  }
  downloadMap() {
    var inst = this._inst;
    if (!inst || !inst.state || !inst.state.data) return;
    var p = pack(inst.state.data), m = null;
    p.maps.forEach(function (x) { if (x.id === p.activeMapId) m = x; });
    if (!m) m = p.maps[0];
    if (!m) return;
    var used = {};
    (m.buildings || []).forEach(function (b) { if (b.templateId) used[b.templateId] = true; });
    var out = Object.assign({}, m, { updatedAt: p.updatedAt, templates: (p.templates || []).filter(function (t) { return used[t.id]; }) });
    var name = String(m.name || 'map').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'map';
    var blob = new Blob([JSON.stringify(out, null, 2) + '\n'], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  reset() { this.setState({ tw: Object.assign({}, DC_PROPS) }); try { window.localStorage.removeItem(DC_TWEAK_KEY); } catch (e) {} }
  render() {
    var self = this, h = preact.h, spec = (typeof DC_PROP_SPEC === 'object' && DC_PROP_SPEC) || {};
    var keys = Object.keys(spec).filter(function (k) { return k[0] !== '$' && spec[k] && spec[k].editor; });
    var rows = [], lastSec = null;
    keys.forEach(function (k) {
      var sp = spec[k], v = self.state.tw[k];
      if (sp.section && sp.section !== lastSec) { lastSec = sp.section; rows.push(h('p', { class: 'dctw-sec' }, sp.section)); }
      if (sp.editor === 'enum') {
        rows.push(h('label', { class: 'dctw-row' }, dcTweakLabel(k),
          h('select', { value: v, onChange: function (e) { self.setTw(k, e.target.value); } },
            (sp.options || []).map(function (o) { return h('option', { value: o }, o); }))));
      } else if (sp.editor === 'range') {
        rows.push(h('label', { class: 'dctw-row' }, h('span', null, dcTweakLabel(k), h('span', { class: 'dctw-val' }, Number(v).toFixed(2) + '×')),
          h('input', { type: 'range', min: sp.min, max: sp.max, step: sp.step || 0.01, value: v, onInput: function (e) { self.setTw(k, Number(e.target.value)); } })));
      } else if (sp.editor === 'boolean') {
        rows.push(h('label', { class: 'dctw-row cb' },
          h('input', { type: 'checkbox', checked: !!v, onChange: function (e) { self.setTw(k, !!e.target.checked); } }), dcTweakLabel(k)));
      }
    });
    var panel = keys.length ? h('div', { class: 'dctw', ref: function (el) { self._root = el; } },
      h('button', { type: 'button', class: 'dctw-btn' + (this.state.open ? ' on' : ''), 'aria-expanded': this.state.open ? 'true' : 'false', 'aria-haspopup': 'true', onClick: function () { self.setState({ open: !self.state.open }); } },
        h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'aria-hidden': 'true' },
          h('path', { d: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0' }), h('circle', { cx: 16, cy: 6, r: 2 }), h('circle', { cx: 10, cy: 12, r: 2 }), h('circle', { cx: 18, cy: 18, r: 2 })),
        'Display'),
      this.state.open ? h('div', { class: 'dctw-pop', role: 'dialog', 'aria-label': 'Display settings' }, rows,
        h('button', { type: 'button', class: 'dctw-reset', onClick: function () { self.reset(); } }, 'Reset to defaults'),
        h('div', { class: 'dctw-dl' },
          h('p', { class: 'dctw-sec' }, 'Map file'),
          h('button', { type: 'button', class: 'dctw-dlbtn', onClick: function () { self.downloadMap(); } }, 'Download this map (.json)'),
          h('p', { class: 'dctw-note' }, 'Saves only the map in the current tab, with the SOP templates it uses. Put the file in the demomap folder and add its name to demomap/index.json.'))) : null) : null;
    return h(preact.Fragment, null, h('style', null, DC_TW_CSS), h(this.props.comp, Object.assign({ ref: function (c) { self._inst = c; } }, this.state.tw)), panel);
  }
}
