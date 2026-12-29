// ---- camera: zoom, orbit and pan around a chosen point ----
// Points are {x, y, h}: map units from the middle of the map, and height. Screen points are pixels from the middle of the map area.
// deep = depth is scaled by zoom (Realistic 3D and maps over 3600 units); only then the view carries panZ, a push toward the viewer.
function camSee(v, deep, p) {
  var P = 2200, r = v.rot * Math.PI / 180, t = v.tilt * Math.PI / 180, h = p.h || 0;
  var xr = p.x * Math.cos(r) - p.y * Math.sin(r), yr = p.x * Math.sin(r) + p.y * Math.cos(r);
  var o = { xr: xr, yt: yr * Math.cos(t) - h * Math.sin(t), zt: yr * Math.sin(t) + h * Math.cos(t) };
  o.k = P / Math.max(P - (deep ? (v.panZ || 0) + o.zt * v.zoom : o.zt), 50);
  o.x = (v.panX + xr * v.zoom) * o.k; o.y = (v.panY + o.yt * v.zoom) * o.k;
  return o;
}
// The point at height h under a screen point. Null at or above the horizon.
function camAt(v, deep, sx, sy, h) {
  var P = 2200, r = v.rot * Math.PI / 180, t = v.tilt * Math.PI / 180, z = v.zoom, ds = deep ? z : 1, Q = P - (deep ? v.panZ || 0 : 0);
  h = h || 0;
  var den = P * z * Math.cos(t) + sy * ds * Math.sin(t);
  if (!(den > P * z * 0.02)) return null;
  var yr = (sy * (Q - ds * h * Math.cos(t)) - P * v.panY + P * z * h * Math.sin(t)) / den;
  var xr = (sx * (Q - ds * (yr * Math.sin(t) + h * Math.cos(t))) / P - v.panX) / z;
  return { x: xr * Math.cos(r) + yr * Math.sin(r), y: -xr * Math.sin(r) + yr * Math.cos(r), h: h };
}
// The view with a new zoom / rot / tilt that shows point p at screen point (sx, sy), at the distance it has now.
function camHold(v, deep, p, sx, sy, patch) {
  var P = 2200, k = camSee(v, deep, p).k, n = Object.assign({}, v, patch), c;
  n.panX = n.panY = n.panZ = 0;
  c = camSee(n, deep, p);
  if (deep) n.panZ = P - P / k - c.zt * n.zoom; else k = c.k;
  n.panX = sx / k - c.xr * n.zoom; n.panY = sy / k - c.yt * n.zoom;
  return n;
}
// Between two views, e from 0 to 1. Point p goes straight from where it is on the screen to where it will be, while the zoom grows
// evenly. (With zoom and pan each going their own way, a clicked building swept past the middle to the far side, and then came back.)
function camFly(a, b, deep, p, dRot, e) {
  var P = 2200, s = camSee(a, deep, p), t = camSee(b, deep, p), mix = function (x, y) { return x + (y - x) * e; };
  var n = { rot: a.rot + dRot * e, tilt: mix(a.tilt, b.tilt), zoom: a.zoom * Math.pow(b.zoom / a.zoom, e), panX: 0, panY: 0, panZ: 0 };
  if (s.k > 20 || t.k > 20) { n.panX = mix(a.panX, b.panX); n.panY = mix(a.panY, b.panY); n.panZ = mix(a.panZ || 0, b.panZ || 0); return n; } // p is behind the viewer
  var c = camSee(n, deep, p), k = deep ? s.k * Math.pow(t.k / s.k, e) : c.k;
  if (deep) n.panZ = P - P / k - c.zt * n.zoom;
  n.panX = mix(s.x, t.x) / k - c.xr * n.zoom; n.panY = mix(s.y, t.y) / k - c.yt * n.zoom;
  return n;
}
// Same picture, with zoom restated as the real scale at point p (moving closer and scaling up look the same).
function camNorm(v, deep, p) {
  if (!deep) return v;
  var k = camSee(v, deep, p).k;
  return Object.assign({}, v, { zoom: v.zoom * k, panX: v.panX * k, panY: v.panY * k, panZ: 2200 - (2200 - (v.panZ || 0)) * k });
}

