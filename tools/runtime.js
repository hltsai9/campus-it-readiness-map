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
    preact.render(preact.h(Comp, DC_PROPS), document.getElementById('app'));
  });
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
        var d = j ? normalize(j) : null;
        if (j && !d) console.warn('demomap/' + f + ' is not map data exported from this page; skipped.');
        return d ? pack(d) : null;
      });
    }));
  }).then(function (packs) {
    var merged = dcMergePacks(packs.filter(Boolean));
    if (!merged) return;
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
