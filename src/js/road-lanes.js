// ---- Road lanes: each side of a straight road can have its own number of lanes, and a median can run between them ----
// Side A is left of the road's long axis (north on an east–west road), side B is right of it (south).
// Cars keep right, so side B lanes run along the axis (eastbound) and side A lanes run the other way.
// Lanes share the width left over after the median. lanesA / lanesB missing = 1 each (the old two-lane road).
// A curved road uses the same fields: side A is the outside of the bend, side B the inside (cars on side B drive
// the way the bend runs, from its start angle towards its end).
function roadLanes(r) {
  var w = Math.max(1, Number(r.w) || 100), d = Math.max(1, Number(r.d) || 30), W = r.shape === 'curve' ? curveGeo(r).cw : Math.min(w, d);
  var nA = r.lanesA == null ? 1 : clamp(Math.round(Number(r.lanesA)) || 0, 0, 6), nB = r.lanesB == null ? 1 : clamp(Math.round(Number(r.lanesB)) || 0, 0, 6);
  if (nA + nB === 0) nB = 1;
  var med = r.median ? clamp(Number(r.medianW) || 12, 2, Math.max(2, W - 4 * (nA + nB))) : 0;
  return { W: W, nA: nA, nB: nB, med: med, walk: med > 0 && !!r.medianWalk, ww: walkWidth(med, r.walkW), wo: walkOff(med, walkWidth(med, r.walkW), r.walkPos), lw: (W - med) / (nA + nB), plain: nA === 1 && nB === 1 && !med };
}
// Compass names for the two sides of a straight road and the way each side's traffic goes
// Direction arrows on each lane of the selected road (Edit mode), blue for side A and orange for side B, as in the Lanes box.
var LANE_COL = { a: '#2563EB', b: '#EA7A1E' };
function laneArrows(ln, cv, w, d) {
  var out = [], k, j;
  var arrow = function (x, y, ang, len, wid, col, s) { // an arrow centred at x,y pointing at ang (radians), sizes in svg units
    var c = Math.cos(ang), sn = Math.sin(ang), P = function (u, v) { return (x + u * c - v * sn).toFixed(2) + ' ' + (y + u * sn + v * c).toFixed(2); };
    var h = len / 2, hw = wid / 2, sh = wid * 0.22, hd = len * 0.42;
    out.push({ d: 'M ' + P(h, 0) + ' L ' + P(h - hd, hw) + ' L ' + P(h - hd, sh) + ' L ' + P(-h, sh) + ' L ' + P(-h, -sh) + ' L ' + P(h - hd, -sh) + ' L ' + P(h - hd, -hw) + ' Z', c: col, sw: (s * 0.9).toFixed(2) });
  };
  var lanes = [];
  for (k = 0; k < ln.nA; k++) lanes.push({ c: (k + 0.5) * ln.lw, fwd: false, col: LANE_COL.a });
  for (k = 0; k < ln.nB; k++) lanes.push({ c: ln.nA * ln.lw + ln.med + (k + 0.5) * ln.lw, fwd: true, col: LANE_COL.b });
  var len = clamp(ln.lw * 1.5, 6, 22), wid = clamp(ln.lw * 0.75, 3, 11);
  if (cv) {
    var sc = 100 / cv.box, swp = cv.sweep * Math.PI / 180, R0 = cv.rad + cv.cw / 2, n = Math.round(clamp(cv.rad * swp / 70, 2, 10));
    lanes.forEach(function (l) { var R = R0 - l.c; for (j = 0; j < n; j++) { var t = swp * (j + 0.5) / n; arrow(50 + R * Math.cos(t) * sc, 50 + R * Math.sin(t) * sc, t + (l.fwd ? 1 : -1) * Math.PI / 2, len * sc, wid * sc, l.col, sc); } });
  } else {
    var hz = w >= d, L = Math.max(w, d), W = ln.W, m = Math.round(clamp(L / 70, 2, 10));
    lanes.forEach(function (l) { for (j = 0; j < m; j++) { var u = L * (j + 0.5) / m; if (hz) arrow(u, l.c, l.fwd ? 0 : Math.PI, len, wid, l.col, 1); else arrow(W - l.c, u, l.fwd ? Math.PI / 2 : -Math.PI / 2, len, wid, l.col, 1); } });
  }
  return out;
}
function roadSides(r) {
  if (r.shape === 'curve') {
    // name the sides of a bend by outside / inside, and the way each side drives by its heading at the middle of the bend
    var tm = ((Number(r.ang) || 0) + curveGeo(r).sweep / 2) * Math.PI / 180, hx = -Math.sin(tm), hy = Math.cos(tm);
    var cq = function (x, y) { return Math.abs(y) >= Math.abs(x) - 1e-9 ? (y < 0 ? 'North' : 'South') : (x > 0 ? 'East' : 'West'); };
    return { a: 'Outer', b: 'Inner', dirA: cq(-hx, -hy), dirB: cq(hx, hy) };
  }
  var w = Number(r.w) || 100, d = Number(r.d) || 30, a = ((Number(r.ang) || 0) + (w >= d ? 0 : 90)) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a);
  var cp = function (x, y) { return Math.abs(y) >= Math.abs(x) - 1e-9 ? (y < 0 ? 'North' : 'South') : (x > 0 ? 'East' : 'West'); };
  return { a: cp(uy, -ux), b: cp(-uy, ux), dirA: cp(-ux, -uy), dirB: cp(ux, uy) };
}
// The two ends of a road by their place on the map: a = where hA counts, b = hB
function roadEnds(r) {
  var x, y, cp = function (x, y) { return Math.abs(y) >= Math.abs(x) - 1e-9 ? (y < 0 ? 'North' : 'South') : (x > 0 ? 'East' : 'West'); };
  if (r.shape === 'curve') { var a0 = (Number(r.ang) || 0) * Math.PI / 180, a1 = a0 + curveGeo(r).sweep * Math.PI / 180; x = Math.cos(a1) - Math.cos(a0); y = Math.sin(a1) - Math.sin(a0); }
  else { var a = ((Number(r.ang) || 0) + ((Number(r.w) || 100) >= (Number(r.d) || 30) ? 0 : 90)) * Math.PI / 180; x = Math.cos(a); y = Math.sin(a); }
  return { a: cp(-x, -y), b: cp(x, y) };
}
// How far each lane's centre sits right of the road's centre line, for cars going along the axis (f) and back (b)
function laneOffs(ln) {
  if (!ln) return null;
  var f = [], b = [], k;
  for (k = 0; k < ln.nB; k++) f.push(ln.nA * ln.lw + ln.med + (k + 0.5) * ln.lw - ln.W / 2);
  for (k = 0; k < ln.nA; k++) b.push(ln.W / 2 - ln.nA * ln.lw + (k + 0.5) * ln.lw);
  return { f: f, b: b };
}
// Width of the island in a roundabout
function rbInner(r) { var w = clamp(Number(r.w) || 30, 10, 4000), n = Number(r.inner); return n > 0 ? clamp(n, Math.min(10, w - 20), Math.max(10, w - 20)) : Math.round(w * 0.36); }
