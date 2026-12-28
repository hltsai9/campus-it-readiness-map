// ---- handles on the map: resize and turn the picked object by dragging ----
// Each handle has a place on the object (map units from its middle, before turning) and a name:
//   c:sx:sy = a corner, e:-1 / e:1 = an end of a road, walkway, fence or path, r = the edge of a round shape, t = turn
var LINE_SHAPES = { road: 1, walk: 1, fence: 1, median: 1 };
function objBox(t, it) {
  if (t === 'm') return { x: Number(it.x), y: Number(it.y), w: Number(it.len) || 100, d: 6, ang: Number(it.ang) || 0, h: 0, kind: 'line' };
  if (t !== 'b' && t !== 'r') return null;
  var sh = t === 'b' ? 'b' : (it.shape || 'road'), w = Number(it.w) || 100, d = Number(it.d) || 30, ang = t === 'b' || sh === 'round' ? 0 : Number(it.ang) || 0;
  if (LINE_SHAPES[sh] && d > w) { var s = w; w = d; d = s; ang += 90; } // measured along its long side
  return { x: Number(it.x), y: Number(it.y), w: w, d: sh === 'round' || sh === 'curve' ? w : d, ang: ang,
    h: t === 'b' ? clamp(Math.round(Number(it.floors) || 1), 1, 40) * FLOOR_H : 0, kind: LINE_SHAPES[sh] ? 'line' : sh === 'round' ? 'round' : sh === 'curve' ? 'curve' : 'box', sweep: Number(it.sweep) || 90, road: sh === 'road' };
}
function boxPt(b, lx, ly) { var a = b.ang * Math.PI / 180; return [b.x + lx * Math.cos(a) - ly * Math.sin(a), b.y + lx * Math.sin(a) + ly * Math.cos(a)]; }
// gap = how far outside the object the turn handle sits
function handlesFor(t, it, gap) {
  var b = objBox(t, it), out = [];
  if (!b) return out;
  var put = function (k, lx, ly) { var p = boxPt(b, lx, ly); out.push({ k: k, x: p[0], y: p[1], h: b.h }); };
  if (b.kind === 'line') { put('e:-1', -b.w / 2, 0); put('e:1', b.w / 2, 0); }
  else if (b.kind === 'round') put('r', b.w / 2, 0);
  else if (b.kind === 'curve') { var m = b.sweep / 2 * Math.PI / 180; put('r', Math.cos(m) * b.w / 2, Math.sin(m) * b.w / 2); put('t', Math.cos(m) * (b.w / 2 + gap), Math.sin(m) * (b.w / 2 + gap)); }
  else {
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { put('c:' + c[0] + ':' + c[1], c[0] * b.w / 2, c[1] * b.d / 2); });
    if (t !== 'b') put('t', b.w / 2 + gap, 0);
  }
  return out;
}
// The new size, place and angle when handle k is dragged to map point (px, py). grid = snap step, 0 = off.
function handleDrag(t, it, k, px, py, grid) {
  var b = objBox(t, it), a = k.split(':'), rad = 180 / Math.PI;
  if (!b) return null;
  var na = function (v) { v = ((Math.round(v * 10) / 10) % 360 + 540) % 360 - 180; return v === -180 ? 180 : v; };
  var snap = function (v) { return grid > 0 ? Math.round(v / grid) * grid : v; };
  var lo = t === 'b' ? 20 : it.shape === 'fence' || it.shape === 'median' ? 2 : 10, hi = t === 'b' ? 1200 : 4000;
  if (a[0] === 't') {
    var g = Math.atan2(py - b.y, px - b.x) * rad - (b.kind === 'curve' ? b.sweep / 2 : 0), near = Math.round(g / 15) * 15;
    return { ang: na(Math.abs(g - near) < 3 ? near : Math.round(g)) };
  }
  if (a[0] === 'r') {
    var w = clamp(2 * Math.hypot(px - b.x, py - b.y), 40, 4000);
    if (grid > 0) w = Math.max(40, Math.round(w / grid) * grid);
    w = r1(w);
    if (b.kind === 'curve') return { w: Math.max(w, 2 * (Number(it.d) || 28) + 12) };
    w = clamp(w, 40, 600);
    return Number(it.inner) > 0 ? { w: w, d: w, inner: Math.min(Number(it.inner), w - 20) } : { w: w, d: w };
  }
  if (a[0] === 'e') {
    // the other end stays where it is; the dragged end follows the pointer, so the road turns with it
    var s = Number(a[1]), o = boxPt(b, -s * b.w / 2, 0), qx = snap(px), qy = snap(py), dx = (qx - o[0]) * s, dy = (qy - o[1]) * s, L = Math.hypot(dx, dy), g2 = L > 1 ? Math.atan2(dy, dx) * rad : b.ang;
    var n15 = Math.round(g2 / 15) * 15; if (Math.abs(g2 - n15) < 2) g2 = n15;
    L = clamp(L, Math.max(t === 'm' ? 20 : 10, t === 'm' ? 0 : b.d + 1), 4000);
    var r = g2 / rad, p = { x: r1(o[0] + s * L / 2 * Math.cos(r)), y: r1(o[1] + s * L / 2 * Math.sin(r)), ang: na(g2) };
    if (t === 'm') { p.len = Math.round(L); return p; }
    p.w = r1(L); p.d = b.d; return p;
  }
  // a corner: the opposite corner stays where it is
  var sx = Number(a[1]), sy = Number(a[2]), op = boxPt(b, -sx * b.w / 2, -sy * b.d / 2), th = b.ang / rad;
  if (Math.abs(b.ang % 90) < 0.01) { px = snap(px); py = snap(py); }
  var vx = px - op[0], vy = py - op[1], u = (vx * Math.cos(th) + vy * Math.sin(th)) * sx, v = (-vx * Math.sin(th) + vy * Math.cos(th)) * sy;
  var W = r1(clamp(u, lo, hi)), D = r1(clamp(v, lo, hi)), c = { x: op[0], y: op[1], ang: b.ang }, m2 = boxPt(c, sx * W / 2, sy * D / 2);
  return { w: W, d: D, x: r1(m2[0]), y: r1(m2[1]) };
}
// Lining up while something is dragged. box and others are { l, r, t, b }; an "only: 'mid'" box lines up by its middle alone.
// Only what is close by counts (within "reach"), and of that the three closest, so a busy map doesn't pull from all sides.
// What the box sits inside (a room, a yard) counts as well. Edges go with edges and middles with middles.
// Returns { x, y }, each { d: how far to move, at: the line } or null when nothing is within "near".
function lineUp(box, others, reach, near) {
  var around = [], close = [], hit = { x: null, y: null };
  others.forEach(function (o) {
    if (o.l <= box.l && o.r >= box.r && o.t <= box.t && o.b >= box.b) { around.push(o); return; }
    var g = Math.hypot(Math.max(0, o.l - box.r, box.l - o.r), Math.max(0, o.t - box.b, box.t - o.b));
    if (g <= reach) close.push({ g: g, o: o });
  });
  close.sort(function (a, b) { return a.g - b.g; });
  var pull = function (k, mine, line) { var d = line - mine; if (Math.abs(d) <= near && (!hit[k] || Math.abs(d) < Math.abs(hit[k].d) - 1e-6)) hit[k] = { d: d, at: line }; };
  around.concat(close.slice(0, 3).map(function (c) { return c.o; })).forEach(function (o) {
    [['x', 'l', 'r'], ['y', 't', 'b']].forEach(function (a) {
      var k = a[0], p = a[1], q = a[2];
      if (o.only !== 'edge') pull(k, (box[p] + box[q]) / 2, (o[p] + o[q]) / 2);
      if (o.only !== 'mid' && box.only !== 'mid') { pull(k, box[p], o[p]); pull(k, box[p], o[q]); pull(k, box[q], o[p]); pull(k, box[q], o[q]); }
    });
  });
  return hit;
}
