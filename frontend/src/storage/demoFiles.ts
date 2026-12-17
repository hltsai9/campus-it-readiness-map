// @ts-nocheck
// Loads the demo folders (demomap/ and demosop/) as the starting data.
// Ported from the standalone page's tools/runtime.js. Same rules as before:
//  - demomap/index.json lists the map files; every map in every listed file becomes a tab.
//  - demosop/index.json lists the SOP template files; they win over same-id copies in map files.
//  - ?map=<name> loads only demomap/<name>.json, with its own browser-storage key.
//  - Edits saved in this browser take priority; maps from newly listed files are added as new tabs.
import { LS_KEY, lsKey, setLsKey } from '../domain/constants';
import { builtinSampleData, setSampleData } from '../domain/sampleData';
import { normalize, pack } from '../domain/normalize';

// A demomap file may hold a single map (what "Download this map" saves): an object
// with "buildings" and no "maps". It is wrapped so normalize() treats it as one tab.
export function dcWrapSingleMap(j, file) {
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
export function dcFillTemplates(merged) {
  try {
    var have = {}, need = {};
    merged.templates.forEach(function (t) { have[t.id] = true; });
    merged.maps.forEach(function (m) { (m.buildings || []).forEach(function (b) { if (b.templateId && !have[b.templateId]) need[b.templateId] = true; }); });
    var base = pack(builtinSampleData()).templates || [];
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
export function dcLoadDemo(done) {
  var single = null;
  try { single = new URLSearchParams(location.search).get('map'); } catch (e) {}
  if (single != null) single = String(single).replace(/[^A-Za-z0-9_-]/g, '') || 'map';
  var finished = false;
  var finish = function () { if (!finished) { finished = true; done(); } };
  if (typeof fetch !== 'function' || location.protocol === 'file:') { finish(); return; }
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
    if (!packs.length) packs = [pack(builtinSampleData())];
    var merged = dcMergePacks(packs, sops);
    if (!merged) return;
    dcFillTemplates(merged);
    var text = JSON.stringify(merged);
    setSampleData(function () { var d = normalize(JSON.parse(text)); d.sample = false; return d; });
    if (single && single !== 'map') setLsKey(LS_KEY + ':' + single);
    dcAddNewDemoMaps(merged, sops);
  }).catch(function (e) { console.warn('Could not load demo files', e); }).then(finish);
}
// A demosop file holds one SOP template ({ id, name, stages, steps }); a list of
// templates or { templates: [...] } also works. A missing id comes from the file name.
export function dcNormTemplates(j, file) {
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
export function dcMergePacks(packs, sops) {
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
export function dcAddNewDemoMaps(merged, sops) {
  try {
    var raw = window.localStorage.getItem(lsKey());
    if (!raw) return;
    var saved = JSON.parse(raw);
    if (!saved || !Array.isArray(saved.maps)) return;
    var seenKey = lsKey() + ':demo-seen', seen = {};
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
    if (changed) window.localStorage.setItem(lsKey(), JSON.stringify(saved));
    var ids = merged.maps.map(function (m) { return m.id; }).concat((sops || []).map(function (t) { return 'tpl:' + t.id; }));
    window.localStorage.setItem(seenKey, JSON.stringify(ids.concat(Object.keys(seen))));
  } catch (e) {}
}
