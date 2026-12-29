function builtinMaps() {
  return BUILTIN_MAPS.map(function (m) { return normMap(JSON.parse(JSON.stringify(m)), null); }).filter(Boolean);
}
// When a built-in map gets better roads, saved copies get them too, without losing anyone's edits: "was" in BUILTIN_MAPS
// holds the marks (roadKey) of each road as it used to be, one for each earlier version. A saved road that still has such
// a mark was never edited, so it is replaced or taken away. Edited, added and deleted roads stay as they are.
// "also" lists new roads that come in together with a replaced one: { "r136": ["r577"] }.
function roadKey(r) { return hashN(['x', 'y', 'w', 'd', 'ang', 'shape', 'inner', 'sweep', 'lanesA', 'lanesB', 'median', 'lock'].map(function (k) { return r[k] == null ? '' : r[k]; }).concat(r.hA == null ? [] : [r.hA, r.hB]).join(',')); }
function freshRoads(m) {
  var bm = BUILTIN_MAPS.filter(function (x) { return x.id === m.id && x.was; })[0], nw = {}, hit = false;
  if (!bm) return m;
  builtinMaps().forEach(function (x) { if (x.id === m.id) { x.roads.forEach(function (r) { nw[r.id] = r; }); bm = Object.assign({ cars: x.movers }, bm); } });
  var roads = [], have = {};
  m.roads.forEach(function (r) { have[r.id] = true; });
  m.roads.forEach(function (r) {
    if ([].concat(bm.was[r.id] || []).indexOf(roadKey(r)) < 0) { roads.push(r); return; }
    hit = true;
    [r.id].concat((bm.also || {})[r.id] || []).forEach(function (id) { if (nw[id] && (id === r.id || !have[id])) roads.push(nw[id]); });
  });
  if (!hit) return m;
  return Object.assign({}, m, { roads: roads, movers: (m.movers || []).length ? m.movers : bm.cars });
}
// Adds any built-in map that saved data doesn't have yet and that hasn't been added before.
function addBuiltinMaps(d) {
  try {
    var seen = {}, have = {}, add = [];
    try { (JSON.parse(window.localStorage.getItem(BUILTIN_SEEN_KEY)) || []).forEach(function (id) { seen[id] = true; }); } catch (e) {}
    d.maps.forEach(function (m) { have[m.id] = true; });
    var drop = {};
    builtinMaps().forEach(function (m) { if (!have[m.id] && !seen[m.id]) add.push(m); });
    // a built-in map can replace an older built-in version of itself (BUILTIN_MAPS entry field "replaces")
    BUILTIN_MAPS.forEach(function (bm) { if (have[bm.id] || add.some(function (m) { return m.id === bm.id; })) (bm.replaces || []).forEach(function (id) { if (have[id]) drop[id] = bm.id; }); });
    var ids = BUILTIN_MAPS.map(function (m) { return m.id; }).concat(Object.keys(seen));
    window.localStorage.setItem(BUILTIN_SEEN_KEY, JSON.stringify(ids.filter(function (x, i) { return ids.indexOf(x) === i; })));
    var p0 = pack(d), act = drop[p0.activeMapId] || p0.activeMapId, better = false;
    p0.maps = p0.maps.filter(function (m) { return !drop[m.id]; }).map(function (m) { var n = freshRoads(m); if (n !== m) better = true; return n; }).concat(add);
    p0.activeMapId = act;
    if (!add.length && !better && !Object.keys(drop).length) return d;
    var out = better || Object.keys(drop).length ? unpack(p0) : Object.assign({}, d, { maps: d.maps.concat(add) });
    try { window.localStorage.setItem(LS_KEY, JSON.stringify(pack(out))); } catch (e) {}
    return out;
  } catch (e) { return d; }
}
