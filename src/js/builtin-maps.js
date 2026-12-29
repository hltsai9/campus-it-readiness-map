function builtinMaps() {
  return BUILTIN_MAPS.map(function (m) { return normMap(JSON.parse(JSON.stringify(m)), null); }).filter(Boolean);
}
// When a built-in map gets better roads, saved copies get them too, without losing anyone's edits: "was" in BUILTIN_MAPS
// holds a mark (roadKey) of each road as it used to be. A saved road that still has that mark was never edited, so it is
// replaced or taken away. Edited, added and deleted roads stay as they are.
function roadKey(r) { return hashN(['x', 'y', 'w', 'd', 'ang', 'shape', 'inner', 'sweep', 'lanesA', 'lanesB', 'median', 'lock'].map(function (k) { return r[k] == null ? '' : r[k]; }).join(',')); }
function freshRoads(m) {
  var bm = BUILTIN_MAPS.filter(function (x) { return x.id === m.id && x.was; })[0], nw = {}, hit = false;
  if (!bm) return m;
  builtinMaps().forEach(function (x) { if (x.id === m.id) { x.roads.forEach(function (r) { nw[r.id] = r; }); bm = Object.assign({ cars: x.movers }, bm); } });
  var roads = m.roads.map(function (r) { if (bm.was[r.id] == null || bm.was[r.id] !== roadKey(r)) return r; hit = true; return nw[r.id] || null; }).filter(Boolean);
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
