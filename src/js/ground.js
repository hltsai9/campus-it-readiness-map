// ---- ground: which parts of the map are gravel, asphalt or grass. Always drawn under every object. ----
// base = the rest of the map ('' = the look's normal background). areas are drawn in order, so the last one shows on top.
var GROUND_DEF = {
  gravel: { label: 'Gravel', c: '#B3A996', edge: 'rgba(90,80,62,.45)' },
  asphalt: { label: 'Asphalt', c: '#868B92', edge: 'rgba(60,66,74,.5)' },
  grass: { label: 'Grass', c: '#8DB06A', edge: 'rgba(62,92,40,.45)' }
};
var GROUND_KINDS = ['gravel', 'asphalt', 'grass'];
function emptyGround() { return { base: '', areas: [] }; }
function normGround(g, num) {
  if (!g || typeof g !== 'object') return emptyGround();
  return {
    base: GROUND_DEF.hasOwnProperty(g.base) ? g.base : '',
    areas: (Array.isArray(g.areas) ? g.areas : []).filter(function (a) { return a && a.id; }).map(function (a) {
      return { id: String(a.id), surf: GROUND_DEF.hasOwnProperty(a.surf) ? a.surf : 'gravel', pts: normPkPts(a.pts, num) };
    }).filter(function (a) { return a.pts.length >= 3; })
  };
}
function gaInside(pts, x, y) {
  var c = false;
  for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    var a = pts[i], b = pts[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
function gaSize(pts) { // m²
  var a = 0;
  for (var i = 0; i < pts.length; i++) { var p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return Math.abs(a) / 2 / (U_PER_M * U_PER_M);
}
// the part of an area inside the map (the map can be made smaller after an area was drawn)
function gaClip(pts, W, D) {
  [[0, 1, 0], [0, -1, -W], [1, 1, 0], [1, -1, -D]].forEach(function (e) {
    var out = [], side = function (p) { return p[e[0]] * e[1] - e[2]; };
    pts.forEach(function (p, i) {
      var q = pts[(i + 1) % pts.length], a = side(p), b = side(q);
      if (a >= 0) out.push(p);
      if ((a >= 0) !== (b >= 0)) { var t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    pts = out;
  });
  return pts;
}
