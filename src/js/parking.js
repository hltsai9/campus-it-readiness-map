// ---- parking layer: who parks where, the way there, and no-parking zones ----
var PK_COLORS = ['#2563EB', '#15803D', '#C2410C', '#7C3AED', '#0E7490', '#BE185D', '#A16207'];
var PK_TOOLS = { pzone: 1, nzone: 1, proute: 1 };
function emptyParking() { return { groups: [], zones: [], routes: [] }; }
function normPkPts(a, num) { return (Array.isArray(a) ? a : []).filter(function (q) { return Array.isArray(q) && q.length >= 2; }).map(function (q) { return [num(q[0], 0), num(q[1], 0)]; }); }
function normParking(p, num) {
  if (!p || typeof p !== 'object') return emptyParking();
  var hex = function (c, i) { return /^#[0-9a-f]{6}$/i.test(String(c || '')) ? c : PK_COLORS[i % PK_COLORS.length]; };
  return {
    groups: (Array.isArray(p.groups) ? p.groups : []).filter(function (g) { return g && g.id; }).map(function (g, i) { return { id: String(g.id), name: String(g.name || 'Group').slice(0, 60), color: hex(g.color, i) }; }),
    zones: (Array.isArray(p.zones) ? p.zones : []).filter(function (z) { return z && z.id; }).map(function (z) {
      return { id: String(z.id), kind: z.kind === 'none' ? 'none' : 'park', group: z.kind === 'none' ? '' : String(z.group || ''), name: String(z.name || '').slice(0, 80), note: String(z.note || '').slice(0, 120), pts: normPkPts(z.pts, num) };
    }).filter(function (z) { return z.pts.length >= 3; }),
    routes: (Array.isArray(p.routes) ? p.routes : []).filter(function (r) { return r && r.id; }).map(function (r) {
      return { id: String(r.id), group: String(r.group || ''), name: String(r.name || '').slice(0, 80), pts: normPkPts(r.pts, num) };
    }).filter(function (r) { return r.pts.length >= 2; })
  };
}
// the middle of a zone, for its label
function pkCentroid(pts) {
  var a = 0, cx = 0, cy = 0, n = pts.length;
  for (var i = 0; i < n; i++) { var p = pts[i], q = pts[(i + 1) % n], c = p[0] * q[1] - q[0] * p[1]; a += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; }
  if (Math.abs(a) < 1e-6) { cx = 0; cy = 0; pts.forEach(function (p) { cx += p[0]; cy += p[1]; }); return [cx / n, cy / n]; }
  return [cx / (3 * a), cy / (3 * a)];
}
