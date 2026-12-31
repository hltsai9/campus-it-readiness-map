// ---- the camera route of a map: views that the camera flies through when the presentation opens ----
// A view is kept so that it looks the same in both looks and on every screen: the ground point it is about (x, y from the middle of the
// map), where that point is on the screen (sx, sy, as a part of the map area's shorter side), the angles, and span: how many map units
// fit in the shorter side there. map.intro = { views, secs }; secs = how long it takes, left out until somebody sets it.
var INTRO_MAX = 12, INTRO_SECS = [3, 60];
function normIntro(o) {
  var num = function (v, a, b) { v = Number(v); return isFinite(v) ? clamp(v, a, b) : null; }, views = [];
  (o && Array.isArray(o.views) ? o.views : []).slice(0, INTRO_MAX).forEach(function (v) {
    if (!v || typeof v !== 'object') return;
    var n = { x: num(v.x, -MAP_MAX, MAP_MAX), y: num(v.y, -MAP_MAX, MAP_MAX), rot: num(v.rot, -3600, 3600), tilt: num(v.tilt, 0, 78), span: num(v.span, 20, MAP_MAX * 40), sx: num(v.sx || 0, -5, 5), sy: num(v.sy || 0, -5, 5) };
    if (Object.keys(n).every(function (k) { return n[k] !== null; })) views.push(n);
  });
  var secs = o && o.secs != null ? num(o.secs, INTRO_SECS[0], INTRO_SECS[1]) : null;
  return views.length ? { views: views, secs: secs === null ? undefined : secs } : undefined;
}
function introSecs(o) { return o.secs || clamp(o.views.length * 3, 5, 30); }
// p = the ground point in the middle of view v (camMid)
function shotOf(v, deep, p, vw, vh) {
  var s = camSee(v, deep, p), q = Math.max(1, Math.min(vw, vh)), r = function (n, k) { return Math.round(n * k) / k; };
  return { x: r(p.x, 10), y: r(p.y, 10), rot: r(v.rot, 100), tilt: r(v.tilt, 100), span: r(q / (v.zoom * s.k), 100), sx: r(s.x / q, 1e4), sy: r(s.y / q, 1e4) };
}
function shotView(o, deep, vw, vh) {
  var P = 2200, q = Math.max(1, Math.min(vw, vh)), z = q / o.span, n = { rot: o.rot, tilt: o.tilt, zoom: 1, panX: 0, panY: 0, panZ: 0 }, c = camSee(n, deep, o), k = deep ? 1 : c.k;
  n.zoom = z / k;
  if (deep) n.panZ = P - P / k - c.zt * n.zoom;
  n.panX = o.sx * q / k - c.xr * n.zoom; n.panY = o.sy * q / k - c.yt * n.zoom;
  return n;
}
// The way through all shots as one smooth line, at an even pace for the eye: slow where the picture would rush by. at(k), k from 0 to 1.
// Between two shots every number stays between theirs (monotone cubic), so the camera never swings past a view and back.
function shotPath(shots) {
  var D = ['x', 'y', 'rot', 'tilt', 'zl', 'sx', 'sy'], n = shots.length, pts = shots.map(function (s) { return Object.assign({}, s, { zl: Math.log(s.span) }); });
  for (var i = 1; i < n; i++) { var turn = pts[i].rot - pts[i - 1].rot; pts[i].rot = pts[i - 1].rot + ((turn % 360) + 540) % 360 - 180; }
  var far = function (a, b) { var sp = Math.exp((a.zl + b.zl) / 2); return Math.hypot((b.x - a.x) / sp, (b.y - a.y) / sp, b.zl - a.zl, (b.rot - a.rot) / 60, (b.tilt - a.tilt) / 40, b.sx - a.sx, b.sy - a.sy); };
  var T = [0]; for (i = 1; i < n; i++) T.push(T[i - 1] + Math.max(0.05, far(pts[i - 1], pts[i])));
  var M = {};
  D.forEach(function (d) {
    var s = [], m = [];
    for (var j = 1; j < n; j++) s.push((pts[j][d] - pts[j - 1][d]) / (T[j] - T[j - 1]));
    for (j = 0; j < n; j++) {
      if (!j) m.push(s[0]); else if (j === n - 1) m.push(s[n - 2]);
      else if (s[j - 1] * s[j] <= 0) m.push(0);
      else { var h0 = T[j] - T[j - 1], h1 = T[j + 1] - T[j]; m.push(3 * (h0 + h1) / ((2 * h1 + h0) / s[j - 1] + (h1 + 2 * h0) / s[j])); }
    }
    M[d] = m;
  });
  var on = function (t) {
    var j = 1; while (j < n - 1 && t > T[j]) j++;
    var h = T[j] - T[j - 1], u = clamp((t - T[j - 1]) / h, 0, 1), o = {};
    D.forEach(function (d) { var a = pts[j - 1][d], b = pts[j][d]; o[d] = a * (2 * u * u * u - 3 * u * u + 1) + b * (3 * u * u - 2 * u * u * u) + h * (M[d][j - 1] * (u * u * u - 2 * u * u + u) + M[d][j] * (u * u * u - u * u)); });
    return o;
  };
  var N = 80 * (n - 1), sum = [0], end = T[n - 1], was = on(0);
  for (i = 1; i <= N; i++) { var now = on(end * i / N); sum.push(sum[i - 1] + far(was, now)); was = now; }
  // the pace: a gentle start, even in between, and a longer slowdown at the end
  var A = 0.2, B = 0.35, top = 1 / (1 - A / 2 - B / 2), ease = function (k) { return k < A ? top * k * k / (2 * A) : k > 1 - B ? 1 - top * (1 - k) * (1 - k) / (2 * B) : top * (k - A / 2); };
  return { long: sum[N], at: function (k) {
    var goal = ease(clamp(k, 0, 1)) * sum[N], lo = 0, hi = N;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (sum[m] <= goal) lo = m; else hi = m; }
    var f = sum[hi] > sum[lo] ? (goal - sum[lo]) / (sum[hi] - sum[lo]) : 0, o = on(end * (lo + clamp(f, 0, 1)) / N);
    o.span = Math.exp(o.zl);
    return o;
  } };
}
