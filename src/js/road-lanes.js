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
// How far each lane's centre sits right of the road's centre line, for cars going along the axis (f) and back (b)
function laneOffs(ln) {
  if (!ln) return null;
  var f = [], b = [], k;
  for (k = 0; k < ln.nB; k++) f.push(ln.nA * ln.lw + ln.med + (k + 0.5) * ln.lw - ln.W / 2);
  for (k = 0; k < ln.nA; k++) b.push(ln.W / 2 - ln.nA * ln.lw + (k + 0.5) * ln.lw);
  return { f: f, b: b };
}
// Lane lines, centre line and median drawn inside a straight road's box (current look)
function laneEls(ln, horiz) {
  var out = [], W = ln.W, k;
  var at = function (c, t, kind, inset, walk) {
    var p = r1(horiz ? c - t / 2 : W - c - t / 2), tt = r1(t);
    var hw = r1(ln.ww / 2);
    out.push({ cls: 'ln ' + kind + (horiz ? 'h' : 'v'), walk: !!walk, wcls: 'lnwk ' + (horiz ? 'h' : 'v'), wst: horiz ? 'top:calc(50% - ' + r1(hw - ln.wo) + 'px);bottom:auto;height:' + (2 * hw) + 'px' : 'left:calc(50% - ' + r1(hw + ln.wo) + 'px);right:auto;width:' + (2 * hw) + 'px',
      st: horiz ? 'left:' + inset + 'px;right:' + inset + 'px;top:' + p + 'px;height:' + tt + 'px' : 'top:' + inset + 'px;bottom:' + inset + 'px;left:' + p + 'px;width:' + tt + 'px' });
  };
  for (k = 1; k < ln.nA; k++) at(k * ln.lw, 1.4, 'd', 6);
  for (k = 1; k < ln.nB; k++) at(ln.nA * ln.lw + ln.med + k * ln.lw, 1.4, 'd', 6);
  if (ln.med > 0) at(ln.nA * ln.lw + ln.med / 2, ln.med, 'm', 0, ln.walk);
  else if (ln.nA > 0 && ln.nB > 0) at(ln.nA * ln.lw, 4.2, 'c', 4);
  return out;
}
function curveLaneEls(cv, ln) {
  var k = 100 / cv.box, sw = cv.sweep * Math.PI / 180, out = [];
  var arcD = function (R) { R = R * k; return 'M ' + (50 + R).toFixed(2) + ' 50 A ' + R.toFixed(2) + ' ' + R.toFixed(2) + ' 0 ' + (cv.sweep > 180 ? 1 : 0) + ' 1 ' + (50 + R * Math.cos(sw)).toFixed(2) + ' ' + (50 + R * Math.sin(sw)).toFixed(2); };
  var radAt = function (c) { return cv.rad + cv.cw / 2 - c; }; // c = distance in from the outside edge
  var add = function (c, w, col, dash) { out.push({ d: arcD(radAt(c)), w: +(w * k).toFixed(2), c: col, dash: dash ? (9 * k).toFixed(2) + ' ' + (9 * k).toFixed(2) : 'none' }); };
  var j;
  for (j = 1; j < ln.nA; j++) add(j * ln.lw, 1.4, 'rgba(255,255,255,.85)', true);
  for (j = 1; j < ln.nB; j++) add(ln.nA * ln.lw + ln.med + j * ln.lw, 1.4, 'rgba(255,255,255,.85)', true);
  if (ln.med > 0) {
    var mc = ln.nA * ln.lw + ln.med / 2;
    add(mc, ln.med, '#D8D4CA'); add(mc, Math.max(0.5, ln.med - 2), '#7FA65A');
    if (ln.walk) add(mc + ln.wo, ln.ww, '#D9D3C5');
  } else if (ln.nA > 0 && ln.nB > 0) { add(ln.nA * ln.lw - 1.1, 1.1, '#E9B949'); add(ln.nA * ln.lw + 1.1, 1.1, '#E9B949'); }
  return out;
}
function netOk(e, dir) { return dir > 0 ? !e.noF : !(e.one || e.noR); }
function rbInner(r) { var w = clamp(Number(r.w) || 30, 10, 4000), n = Number(r.inner); return n > 0 ? clamp(n, Math.min(10, w - 20), Math.max(10, w - 20)) : Math.round(w * 0.36); }
