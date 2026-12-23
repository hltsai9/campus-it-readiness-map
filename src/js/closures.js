// ---- closures: traffic cones and barricades at true size ----
// A closure is either a cone line (cones every `sp` metres along drawn points) or a lane closure
// (one lane of a straight road closed for `len` metres: a cone taper, cones along the lane and a barricade facing the traffic).
// Like routes, a closure can be used only at some times of day (periods; none = all day).
function normTrClosures(a, num) {
  return (Array.isArray(a) ? a : []).filter(function (c) { return c && c.id; }).map(function (c) {
    var o = { id: String(c.id), name: String(c.name || 'Closure').slice(0, 80), kind: c.kind === 'lane' ? 'lane' : 'line',
      periods: Array.isArray(c.periods) ? c.periods.map(String).filter(Boolean) : [], sp: clamp(num(c.sp, c.kind === 'lane' ? 6 : 3), 1, 30) };
    if (o.kind === 'lane') { o.road = String(c.road || ''); o.side = c.side === 'A' ? 'A' : 'B'; o.lane = clamp(Math.round(num(c.lane, 0)), 0, 5); o.cx = num(c.cx, 0); o.cy = num(c.cy, 0); o.len = clamp(num(c.len, 40), 5, 500); }
    else o.pts = (Array.isArray(c.pts) ? c.pts : []).filter(function (q) { return Array.isArray(q) && q.length >= 2; }).map(function (q) { return [num(q[0], 0), num(q[1], 0)]; });
    return o;
  }).filter(function (c) { return c.kind === 'lane' ? !!c.road : c.pts.length >= 2; });
}
var CONE_M = [0.45, 0.75], BARR_M = [2.4, 1.2];
var CONE_SRC = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='45' height='75' viewBox='0 0 45 75'><rect x='1' y='67' width='43' height='8' rx='1.5' fill='#2B2F36'/><path d='M17 2h11l13 65H4z' fill='#F26B1D'/><path d='M13.6 22h17.8l2.6 13H11z' fill='#FFFFFF'/><path d='M9.4 43h26.2l2.2 11H7.2z' fill='#FFFFFF'/></svg>");
var BARR_SRC = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='240' height='120' viewBox='0 0 240 120'><defs><pattern id='s' width='28' height='28' patternUnits='userSpaceOnUse' patternTransform='rotate(45)'><rect width='14' height='28' fill='#F26B1D'/><rect x='14' width='14' height='28' fill='#FFFFFF'/></pattern></defs><rect x='22' y='20' width='8' height='100' fill='#9AA1AA'/><rect x='210' y='20' width='8' height='100' fill='#9AA1AA'/><rect x='2' y='8' width='236' height='26' fill='url(#s)' stroke='#7A3A10' stroke-width='2'/><rect x='2' y='48' width='236' height='26' fill='url(#s)' stroke='#7A3A10' stroke-width='2'/><rect x='14' y='112' width='24' height='8' fill='#2B2F36'/><rect x='202' y='112' width='24' height='8' fill='#2B2F36'/></svg>");
// A straight road's frame: centre, long axis (ux, uy), length L and width W (map units)
function roadFrame(r) {
  var w = Number(r.w) || 100, dd = Number(r.d) || 30, a = ((Number(r.ang) || 0) + (w >= dd ? 0 : 90)) * Math.PI / 180;
  return { cx: Number(r.x) || 0, cy: Number(r.y) || 0, ux: Math.cos(a), uy: Math.sin(a), L: Math.max(w, dd), W: Math.min(w, dd), deg: a * 180 / Math.PI };
}
function isStraightRoad(r) { return r && (!r.shape || r.shape === 'road'); }
// The straight road under a map point and the lane that point is in, or null
function laneAt(d, x, y) {
  var best = null;
  (d.roads || []).forEach(function (r) {
    if (!isStraightRoad(r)) return;
    var f = roadFrame(r), dx = x - f.cx, dy = y - f.cy, u = dx * f.ux + dy * f.uy, v = -dx * f.uy + dy * f.ux;
    if (Math.abs(u) > f.L / 2 || Math.abs(v) > f.W / 2 + 2) return;
    var sc = Math.abs(v) / f.W;
    if (!best || sc < best.sc) best = { r: r, f: f, u: u, v: v, sc: sc };
  });
  if (!best) return null;
  var ln = roadLanes(best.r), offs = laneOffs(ln), pick = null;
  offs.f.forEach(function (vc, k) { var dv = Math.abs(best.v - vc); if (!pick || dv < pick.dv) pick = { side: 'B', lane: k, dv: dv }; });
  offs.b.forEach(function (vc, k) { var dv = Math.abs(best.v + vc); if (!pick || dv < pick.dv) pick = { side: 'A', lane: k, dv: dv }; });
  return pick ? { road: best.r.id, side: pick.side, lane: pick.lane, u: best.u } : null;
}
// Cones, barricades and the closed area for a closure. Items: { k: 'cone'|'barricade', x, y, a (degrees) }.
function closureGeom(c, d) {
  var U = U_PER_M, items = [], sp = clamp(Number(c.sp) || 3, 1, 30) * U;
  if (c.kind !== 'lane') {
    var pts = c.pts || [], carry = 0;
    if (pts.length < 2) return null;
    items.push({ k: 'cone', x: pts[0][0], y: pts[0][1], a: 0 });
    for (var i = 1; i < pts.length; i++) {
      var ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0], by = pts[i][1], L = Math.hypot(bx - ax, by - ay), t = sp - carry;
      while (t <= L + 1e-6) { items.push({ k: 'cone', x: ax + (bx - ax) * t / L, y: ay + (by - ay) * t / L, a: 0 }); t += sp; }
      carry = L - (t - sp);
    }
    var last = pts[pts.length - 1], pl = items[items.length - 1];
    if (Math.hypot(pl.x - last[0], pl.y - last[1]) > sp * 0.4) items.push({ k: 'cone', x: last[0], y: last[1], a: 0 });
    return { items: items, line: pts, area: null, mid: pts[0] };
  }
  var r = null;
  (d.roads || []).forEach(function (x) { if (x.id === c.road && isStraightRoad(x)) r = x; });
  if (!r) return null;
  var f = roadFrame(r), ln = roadLanes(r), offs = laneOffs(ln);
  var side = c.side, list = side === 'A' ? offs.b : offs.f;
  if (!list.length) { side = side === 'A' ? 'B' : 'A'; list = side === 'A' ? offs.b : offs.f; }
  if (!list.length) return null;
  var k = clamp(c.lane || 0, 0, list.length - 1), vc = side === 'B' ? list[k] : -list[k], lw = ln.lw, dir = side === 'B' ? 1 : -1;
  var P = function (u, v) { return [r1(f.cx + u * f.ux - v * f.uy), r1(f.cy + u * f.uy + v * f.ux)]; };
  var uC = clamp((c.cx - f.cx) * f.ux + (c.cy - f.cy) * f.uy, -f.L / 2, f.L / 2), half = clamp(Number(c.len) || 40, 5, 500) * U / 2;
  var lo = -f.L / 2 + 1, hi = f.L / 2 - 1, u0 = clamp(uC - half, lo, hi), u1 = clamp(uC + half, lo, hi);
  var uUp = dir > 0 ? u0 : u1, uDn = dir > 0 ? u1 : u0;
  var sg = vc >= 0 ? 1 : -1, vOut = vc + sg * lw / 2 * 0.8, vIn = vc - sg * lw / 2 * 0.9;
  var room = dir > 0 ? uUp - lo : hi - uUp, T = Math.min(30 * U, Math.max(0, room));
  var uT = uUp - dir * T;
  // taper: from the lane's outer edge upstream to its inner edge where the closure starts
  var nT = Math.max(1, Math.round(T / (3 * U)));
  for (var j = 0; j < nT; j++) { var q = P(uT + (uUp - uT) * j / nT, vOut + (vIn - vOut) * j / nT); items.push({ k: 'cone', x: q[0], y: q[1], a: 0 }); }
  // cones along the open side of the closed lane
  var span = Math.abs(uDn - uUp), nS = Math.max(1, Math.round(span / sp));
  for (var m = 0; m <= nS; m++) { var q2 = P(uUp + (uDn - uUp) * m / nS, vIn); items.push({ k: 'cone', x: q2[0], y: q2[1], a: 0 }); }
  // barricade across the lane, facing the traffic, just inside the closure
  var qb = P(uUp + dir * Math.min(3 * U, span / 2), vc);
  items.push({ k: 'barricade', x: qb[0], y: qb[1], a: f.deg + 90 });
  var area = [P(uT, vOut), P(uUp, vIn), P(uDn, vIn), P(uDn, vOut)];
  return { items: items, line: null, area: area, mid: P(uC, vc), side: side, lane: k, nLanes: list.length, sides: roadSides(r) };
}
