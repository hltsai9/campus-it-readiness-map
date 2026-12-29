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
// A box you type in keeps showing what you typed until you leave it, whatever the page makes of it. A number outside its
// range (such as the 2 of 25, where 11 is the least) waits until you leave the box or press Enter; then the page may round it.
class DcTyped extends preact.Component {
  render(p, s) {
    var self = this, give = p.onInput, num = p.type === 'number', q = Object.assign({}, p);
    var fits = function (el) { var n = parseFloat(el.value), lo = parseFloat(el.min), hi = parseFloat(el.max); return isFinite(n) && !(n < lo) && !(n > hi); };
    var end = function (e) { var w = self.wait; self.wait = null; if (w) w({ target: { value: e.target.value } }); self.setState({ txt: null }); };
    if (s.txt != null) q.value = s.txt;
    q.onInput = function (e) {
      var typed = !e.inputType || /^(insert|delete)/.test(e.inputType);
      if (num && !fits(e.target)) { self.wait = give; self.setState({ txt: e.target.value }); return; }
      self.wait = null; self.setState({ txt: num && !e.inputType ? null : typed ? e.target.value : null }); // the box's own arrows show the real value
      give(e);
    };
    q.onBlur = function (e) { end(e); if (p.onBlur) p.onBlur(e); };
    q.onKeyDown = function (e) { if (e.key === 'Enter') end(e); if (p.onKeyDown) p.onKeyDown(e); };
    return preact.h('input', q);
  }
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
      if (k === 'onChange' && !(tag === 'input' && attrs.type === 'file')) name = 'onInput'; // file pickers keep the native change event (Safari)
      if (name.slice(0, 2) === 'on' && typeof v !== 'function') continue;
      props[name] = v;
    }
    var c = [];
    dcChildren(kids, scope, c);
    if (tag === 'input' && props.onInput && !props.onBlur && (attrs.type === 'number' || attrs['data-keep'])) tag = DcTyped;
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
  dcLoadConfig(function () {
    dcLoadDemo(function () {
      preact.render(preact.h(DcShell, { comp: Comp }), document.getElementById('app'));
    });
  });
}

// Standalone-only: default view settings from config.json, next to index.html.
// Settings someone changes in their browser win over the file; a setting they never
// touched follows the file, also after the file changes. See README.md for the keys.
var DC_CONFIG_SEEDED = 'campus-it-readiness:config-seeded';
function dcLoadConfig(done) {
  var finished = false;
  var finish = function () { if (!finished) { finished = true; done(); } };
  if (typeof fetch !== 'function' || location.protocol === 'file:') { finish(); return; }
  setTimeout(finish, 3000);
  fetch('config.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (cfg) { try { if (cfg && typeof cfg === 'object' && !Array.isArray(cfg)) dcApplyConfig(cfg); } catch (e) { console.warn('config.json:', e); } })
    .catch(function () { console.warn('config.json could not be read; using built-in defaults.'); })
    .then(finish);
}
function dcApplyConfig(cfg) {
  // 1. Display panel settings (typeface, label size, building names, animation, left cards).
  var spec = (typeof DC_PROP_SPEC === 'object' && DC_PROP_SPEC) || {};
  Object.keys(spec).forEach(function (k) {
    var sp = spec[k];
    if (k[0] === '$' || !sp || !sp.editor || !(k in cfg)) return;
    var v = cfg[k];
    if (sp.editor === 'enum') { if ((sp.options || []).indexOf(v) < 0) { console.warn('config.json: ' + k + ' must be one of ' + sp.options.join(', ')); return; } }
    else if (sp.editor === 'range') { v = Number(v); if (!isFinite(v)) return; v = Math.min(sp.max, Math.max(sp.min, v)); }
    else if (sp.editor === 'boolean') { if (typeof v !== 'boolean') { console.warn('config.json: ' + k + ' must be true or false'); return; } }
    DC_PROPS[k] = v;
  });
  // 2. Map buttons the page remembers in this browser: labels, look, light, presentation view.
  var want = {};
  var pick = function (v, map, name) {
    if (v == null) return null;
    var key = String(v).toLowerCase();
    if (!(key in map)) { console.warn('config.json: ' + name + ' must be one of ' + Object.keys(map).join(', ')); return null; }
    return map[key];
  };
  var labels = pick(cfg.labels, { cards: 'cards', names: 'names' }, 'labels');
  if (labels) want['campus-it-readiness:labels'] = labels;
  var look = pick(cfg.look, { current: 'current', realistic: 'real', 'realistic 3d': 'real', real: 'real' }, 'look');
  var light = pick(cfg.light, { day: 'day', daylight: 'day', dusk: 'dusk' }, 'light');
  if (look || light) want[LOOK_KEY] = JSON.stringify({ look: look || 'current', light: light || 'day' });
  var pv = pick(cfg.presentationView, { overview: 'overview', construction: 'sop', 'construction progress': 'sop', budget: 'budget' }, 'presentationView');
  if (pv) want['campus-it-readiness:viewP'] = pv;
  // Who a new visitor is. A role picked on the page, or one in the link (?role=security), wins.
  var role = pick(cfg.role, { viewer: 'view', view: 'view', security: 'security', 'security team': 'security', budget: 'budget', 'budget team': 'budget', construction: 'construction', 'construction team': 'construction', operation: 'operation', 'operation team': 'operation', admin: 'admin' }, 'role');
  if (role) want[ROLE_KEY] = role;
  var ls = window.localStorage, seeded = {};
  try { seeded = JSON.parse(ls.getItem(DC_CONFIG_SEEDED)) || {}; } catch (e) { seeded = {}; }
  Object.keys(want).forEach(function (k) {
    var cur = null;
    try { cur = ls.getItem(k); } catch (e) { return; }
    if (cur == null || cur === seeded[k]) {
      try { ls.setItem(k, want[k]); seeded[k] = want[k]; } catch (e) {}
    }
  });
  try { ls.setItem(DC_CONFIG_SEEDED, JSON.stringify(seeded)); } catch (e) {}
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
  var cleanList = function (list, folder) {
    if (list && !Array.isArray(list) && Array.isArray(list.files)) list = list.files;
    if (!Array.isArray(list)) return [];
    var re = new RegExp('^\\.?/?(' + folder + '/)?');
    return list.map(function (f) { return String(f).replace(re, ''); })
      .filter(function (f) { return /^[A-Za-z0-9_\-. ]+\.json$/.test(f) && f !== 'index.json'; });
  };
  var mapsP = (single ? Promise.resolve([single + '.json']) : getJson('demomap/index.json').then(function (list) {
    var files = cleanList(list, 'demomap');
    return files.length ? files : ['map.json'];
  })).then(function (files) {
    return Promise.all(files.map(function (f) {
      return getJson('demomap/' + encodeURIComponent(f)).then(function (j) {
        j = dcWrapSingleMap(j, f);
        var d = j ? normalize(j) : null;
        if (j && !d) console.warn('demomap/' + f + ' is not map data exported from this page; skipped.');
        return d ? pack(d) : null;
      });
    }));
  });
  var sopP = getJson('demosop/index.json').then(function (list) {
    return Promise.all(cleanList(list, 'demosop').map(function (f) {
      return getJson('demosop/' + encodeURIComponent(f)).then(function (j) {
        var t = dcNormTemplates(j, f);
        if (j && !t.length) console.warn('demosop/' + f + ' is not an SOP template; skipped.');
        return t;
      });
    }));
  }).then(function (lists) { return [].concat.apply([], lists); });
  Promise.all([mapsP, sopP]).then(function (res) {
    var packs = res[0].filter(Boolean), sops = res[1];
    if (!packs.length && !sops.length) return;
    if (!packs.length) packs = [pack(sampleData())];
    var merged = dcMergePacks(packs, sops);
    if (!merged) return;
    dcFillTemplates(merged);
    var text = JSON.stringify(merged);
    sampleData = function () { var d = normalize(JSON.parse(text)); d.sample = false; return d; };
    if (single && single !== 'map' && typeof LS_KEY === 'string') LS_KEY = LS_KEY + ':' + single;
    dcAddNewDemoMaps(merged, sops);
  }).catch(function (e) { console.warn('Could not load demo files', e); }).then(finish);
}
// A demosop file holds one SOP template ({ id, name, stages, steps }); a list of
// templates or { templates: [...] } also works. A missing id comes from the file name.
function dcNormTemplates(j, file) {
  if (!j || typeof j !== 'object') return [];
  var list = Array.isArray(j) ? j : Array.isArray(j.templates) ? j.templates : [j];
  var base = String(file).replace(/\.json$/i, '').replace(/[^A-Za-z0-9_-]/g, '-');
  list = list.filter(function (t) { return t && typeof t === 'object' && Array.isArray(t.steps); }).map(function (t, i) {
    return Object.assign({}, t, { id: t.id ? String(t.id) : (list.length > 1 ? base + '-' + (i + 1) : base), name: t.name || base });
  });
  if (!list.length) return [];
  var d = normalize({ templates: list, maps: [{ id: 'x', buildings: [] }] });
  return d ? d.templates : [];
}
// Templates from demosop/ are authoritative: they replace any same-id copy carried in map files.
function dcMergePacks(packs, sops) {
  sops = sops || [];
  if (!packs.length) return null;
  var out = { sample: false, updatedAt: packs[0].updatedAt, templates: [], activeMapId: null, maps: [] };
  var tplById = {}, fixed = {}, mapIds = {}, n = 0;
  var fresh = function (prefix, used) { var id; do { id = prefix + '-d' + (++n); } while (used[id]); return id; };
  sops.forEach(function (t) { if (!fixed[t.id]) { fixed[t.id] = true; tplById[t.id] = t; out.templates.push(t); } });
  packs.forEach(function (p) {
    var remap = {};
    (p.templates || []).forEach(function (t) {
      if (fixed[t.id]) return;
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
function dcAddNewDemoMaps(merged, sops) {
  try {
    var raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return;
    var saved = JSON.parse(raw);
    if (!saved || !Array.isArray(saved.maps)) return;
    var seenKey = LS_KEY + ':demo-seen', seen = {};
    try { (JSON.parse(window.localStorage.getItem(seenKey)) || []).forEach(function (id) { seen[id] = true; }); } catch (e) {}
    var have = {}, tpls = {}, changed = false;
    saved.maps.forEach(function (m) { have[m.id] = true; });
    saved.templates = saved.templates || [];
    saved.templates.forEach(function (t) { tpls[t.id] = true; });
    var added = merged.maps.filter(function (m) { return !have[m.id] && !seen[m.id]; });
    if (added.length) {
      saved.maps = saved.maps.concat(added);
      merged.templates.forEach(function (t) { if (!tpls[t.id]) { saved.templates.push(t); tpls[t.id] = true; } });
      changed = true;
    }
    (sops || []).forEach(function (t) {
      if (!tpls[t.id] && !seen['tpl:' + t.id]) { saved.templates.push(t); tpls[t.id] = true; changed = true; }
    });
    if (changed) window.localStorage.setItem(LS_KEY, JSON.stringify(saved));
    var ids = merged.maps.map(function (m) { return m.id; }).concat((sops || []).map(function (t) { return 'tpl:' + t.id; }));
    window.localStorage.setItem(seenKey, JSON.stringify(ids.concat(Object.keys(seen))));
  } catch (e) {}
}

// Standalone-only: the design's tweak controls (typeface, label size, show names),
// shown in a "Display" panel and remembered in this browser.
var DC_TWEAK_KEY = 'campus-it-readiness:tweaks';
var DC_TWEAK_LABELS = { typeface: 'Typeface', labelScale: 'Label size', showNames: 'Show building names', animation: 'Animation (cars, people, cranes, camera)', leftCards: 'Show the cards on the left' };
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
  '.dctw-btn{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;background:#263650;box-shadow:0 0 0 4px #16273F;color:#E6EBF2;border:1px solid rgba(255,255,255,.18);font:inherit;font-size:13px;font-weight:600;cursor:pointer}' +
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
  constructor(p) { super(p); this.state = { tw: dcLoadTweaks(), open: false }; this.onDoc = this.onDoc.bind(this); this.place = this.place.bind(this); }
  componentDidMount() {
    document.addEventListener('pointerdown', this.onDoc);
    window.addEventListener('resize', this.place);
    var hd = document.querySelector('.app > header');
    if (hd && window.ResizeObserver) { this._ro = new ResizeObserver(this.place); this._ro.observe(hd); }
    this.place();
  }
  componentWillUnmount() { document.removeEventListener('pointerdown', this.onDoc); window.removeEventListener('resize', this.place); if (this._ro) this._ro.disconnect(); }
  // Keep the button at the end of the row of map tabs, however tall the header is.
  place() {
    var row = document.querySelector('.maptabs');
    if (!row || !this._root) return;
    var r = row.getBoundingClientRect();
    if (r.height) this._root.style.top = Math.round(r.top + (window.scrollY || 0) + (r.height - 32) / 2) + 'px';
  }
  onDoc(e) { if (this.state.open && this._root && !this._root.contains(e.target)) this.setState({ open: false }); }
  setTw(k, v) {
    var tw = Object.assign({}, this.state.tw); tw[k] = v;
    this.setState({ tw: tw });
    // Save only what differs from the defaults, so the rest keeps following config.json.
    var changed = {};
    Object.keys(tw).forEach(function (x) { if (tw[x] !== DC_PROPS[x]) changed[x] = tw[x]; });
    try { window.localStorage.setItem(DC_TWEAK_KEY, JSON.stringify(changed)); } catch (e) {}
  }
  templateList() {
    var inst = this._inst;
    return (inst && inst.state && inst.state.data && inst.state.data.templates) || [];
  }
  downloadTemplate() {
    var list = this.templateList(), id = this.state.tplPick || (list[0] && list[0].id), t = null;
    list.forEach(function (x) { if (x.id === id) t = x; });
    if (!t) return;
    var name = String(t.name || 'sop').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'sop';
    dcSaveJson(name + '.json', { id: t.id, name: t.name, stages: t.stages, steps: t.steps });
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
    dcSaveJson(name + '.json', out);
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
          h('p', { class: 'dctw-note' }, 'Saves only the map in the current tab, with the SOP templates it uses. Put the file in the demomap folder and add its name to demomap/index.json.')),
        h('div', { class: 'dctw-dl' },
          h('p', { class: 'dctw-sec' }, 'SOP template file'),
          h('label', { class: 'dctw-row' }, 'Template',
            h('select', { value: this.state.tplPick || '', onChange: function (e) { self.setState({ tplPick: e.target.value }); } },
              this.templateList().map(function (t) { return h('option', { value: t.id }, t.name); }))),
          h('button', { type: 'button', class: 'dctw-dlbtn', onClick: function () { self.downloadTemplate(); } }, 'Download this template (.json)'),
          h('p', { class: 'dctw-note' }, 'Put the file in the demosop folder and add its name to demosop/index.json.'))) : null) : null;
    return h(preact.Fragment, null, h('style', null, DC_TW_CSS), h(this.props.comp, Object.assign({ ref: function (c) { self._inst = c; } }, this.state.tw)), panel);
  }
}

function dcSaveJson(fileName, obj) {
  var blob = new Blob([JSON.stringify(obj, null, 2) + '\n'], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = fileName;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
}
