// ---- trading traffic and parking work between two browsers ----
// The admin's map file holds the whole map. The security team's file holds only the traffic and parking layers, plus "base":
// those layers as they were when security opened the admin's map. Comparing base, theirs and ours item by item shows
// what each side changed, so one side's work never wipes out the other's.
var BASE_KEY = 'campus-it-readiness:layer-base';
var LAYER_FILE = 'campus-layers', MAP_FILE = 'campus-map';
var LAYER_PARTS = [
  ['traffic', 'periods', 'Time of day'], ['traffic', 'routes', 'Route'], ['traffic', 'closures', 'Closure'], ['traffic', 'marks', 'Sign'],
  ['parking', 'groups', 'Parking group'], ['parking', 'zones', 'Parking zone'], ['parking', 'routes', 'Parking route']
];
function layerNum(v, def) { var n = Number(v); return isFinite(n) ? n : def; }
// Both layers, cleaned up the same way every time, without the saved versions
function layersOf(x) {
  var t = normTraffic(x && x.traffic, layerNum), p = normParking(x && x.parking, layerNum);
  return { traffic: { routes: t.routes, marks: t.marks, periods: t.periods, closures: t.closures }, parking: { groups: p.groups, zones: p.zones, routes: p.routes } };
}
function layerItemName(part, it) {
  if (part[1] === 'marks') return trSignName(it.kind) + (it.note ? ' (' + it.note + ')' : '');
  if (part[1] === 'zones') return it.name || (it.kind === 'none' ? 'No-parking zone' : 'Parking zone');
  return it.name || part[2];
}
// What applying "theirs" to "ours" would change. st: add / chg / del. clash: our side changed the same item since base.
// Without a base nothing is known about who changed what, so items missing from theirs are left alone.
function layerChanges(base, theirs, ours) {
  var B = base ? layersOf(base) : null, T = layersOf(theirs), O = layersOf(ours), out = [], js = JSON.stringify;
  LAYER_PARTS.forEach(function (part) {
    var by = function (L) { var m = {}; if (L) L[part[0]][part[1]].forEach(function (i) { m[i.id] = i; }); return m; };
    var b = by(B), t = by(T), o = by(O);
    var put = function (st, id, clash) { out.push({ key: part[0] + '.' + part[1] + ':' + id, part: part, id: id, st: st, clash: !!clash, kind: part[2], name: layerItemName(part, t[id] || o[id]), theirs: t[id] || null, ours: o[id] || null }); };
    T[part[0]][part[1]].forEach(function (it) {
      var id = it.id, ti = js(it), oi = o[id] ? js(o[id]) : '', bi = b[id] ? js(b[id]) : '';
      if (ti === oi) return;
      if (!oi) { if (!bi) put('add', id); else if (bi !== ti) put('add', id, true); return; } // our side deleted it: only a question if they changed it
      if (B && ti === bi) return; // only our side changed it
      put('chg', id, B ? oi !== bi : false);
    });
    if (B) O[part[0]][part[1]].forEach(function (it) {
      if (t[it.id] || !b[it.id]) return;
      put('del', it.id, js(it) !== js(b[it.id]));
    });
  });
  return out;
}
// Our layers with the picked changes put in. take(change) says whether to use their side.
function layerApply(data, changes, take) {
  var L = { traffic: Object.assign({}, data.traffic || emptyTraffic()), parking: Object.assign({}, data.parking || emptyParking()) };
  changes.forEach(function (c) {
    if (!take(c)) return;
    var hold = L[c.part[0]], key = c.part[1], list = (hold[key] || []).slice(), at = -1;
    list.forEach(function (i, k) { if (i.id === c.id) at = k; });
    if (c.st === 'del') { if (at >= 0) list.splice(at, 1); } else if (at >= 0) list[at] = c.theirs; else list.push(c.theirs);
    hold[key] = list;
  });
  return L;
}
// Saved versions of both sides, oldest first
function layerVersions(a, b) {
  var seen = {}, out = [];
  (a || []).concat(b || []).forEach(function (v) { if (!seen[v.id]) { seen[v.id] = true; out.push(v); } });
  return out.sort(function (x, y) { return x.at < y.at ? -1 : x.at > y.at ? 1 : 0; }).slice(-80);
}
function fileDate() { var t = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()); }
function fileSlug(name) { return String(name || 'map').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'map'; }
function saveTextFile(name, text) {
  var a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
}
