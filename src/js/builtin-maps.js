function builtinMaps() {
  return BUILTIN_MAPS.map(function (m) { return normMap(JSON.parse(JSON.stringify(m)), null); }).filter(Boolean);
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
    if (!add.length && !Object.keys(drop).length) return d;
    var p0 = pack(d), act = drop[p0.activeMapId] || p0.activeMapId;
    p0.maps = p0.maps.filter(function (m) { return !drop[m.id]; }).concat(add);
    p0.activeMapId = act;
    var out = Object.keys(drop).length ? unpack(p0) : Object.assign({}, d, { maps: d.maps.concat(add) });
    try { window.localStorage.setItem(LS_KEY, JSON.stringify(pack(out))); } catch (e) {}
    return out;
  } catch (e) { return d; }
}
