// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.
import { lsKey } from '../domain/constants';
import { normMap, pack } from '../domain/normalize';

// The same data is in demomap/satellite-campus.json. A built-in map is added once; deleting its tab keeps it deleted.
export var BUILTIN_SEEN_KEY = 'campus-it-readiness:builtin-maps-seen';
import satellite from '../../../demomap/satellite-campus.json';
// The satellite map is read from demomap/satellite-campus.json instead of being pasted into the code.
export var BUILTIN_MAPS = [satellite];
export function builtinMaps() {
  return BUILTIN_MAPS.map(function (m) { return normMap(JSON.parse(JSON.stringify(m)), null); }).filter(Boolean);
}
// Adds any built-in map that saved data doesn't have yet and that hasn't been added before.
export function addBuiltinMaps(d) {
  try {
    var seen = {}, have = {}, add = [];
    try { (JSON.parse(window.localStorage.getItem(BUILTIN_SEEN_KEY)) || []).forEach(function (id) { seen[id] = true; }); } catch (e) {}
    d.maps.forEach(function (m) { have[m.id] = true; });
    builtinMaps().forEach(function (m) { if (!have[m.id] && !seen[m.id]) add.push(m); });
    var ids = BUILTIN_MAPS.map(function (m) { return m.id; }).concat(Object.keys(seen));
    window.localStorage.setItem(BUILTIN_SEEN_KEY, JSON.stringify(ids.filter(function (x, i) { return ids.indexOf(x) === i; })));
    if (!add.length) return d;
    var out = Object.assign({}, d, { maps: d.maps.concat(add) });
    try { window.localStorage.setItem(lsKey(), JSON.stringify(pack(out))); } catch (e) {}
    return out;
  } catch (e) { return d; }
}
