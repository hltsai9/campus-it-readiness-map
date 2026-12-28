// What each camera on the map sees. Everything here is worked out from the drawing: which way the camera looks (ang), how wide (fov),
// how far (reach), and what stands in the way (walls, racks and tall units).
var CAM_BLOCK = { racks: 1, cabinet: 1, ups: 1, panel: 1, switchgear: 1, generator: 1, cooling: 1, chiller: 1, tank: 1, lift: 1, shelf: 1, column: 1 };
var CAM_UNIT = { ups: 'power', panel: 'power', switchgear: 'power', generator: 'power', battery: 'battery', cooling: 'cool', chiller: 'cool', pump: 'cool', tank: 'cool', cabinet: 'network', dock: 'load', shelf: 'load', desk: 'plain', table: 'plain' };
function camDir(a) { a = a * Math.PI / 180; return [Math.sin(a), -Math.cos(a)]; }
function inRoomAt(list, x, y) { // the smallest room at a point
  var best = null; list.forEach(function (r) { if (r.k !== 'room') return; if (x >= r.x - r.w / 2 - 0.01 && x <= r.x + r.w / 2 + 0.01 && y >= r.y - r.d / 2 - 0.01 && y <= r.y + r.d / 2 + 0.01 && (!best || r.w * r.d < best.w * best.d)) best = r; }); return best;
}
// A camera on a wall belongs to the room it looks into
function camRoom(list, c) { var d = camDir(c.ang || 0); return inRoomAt(list, c.x + d[0] * 0.4, c.y + d[1] * 0.4) || inRoomAt(list, c.x, c.y); }
function camSegs(list, W, D) {
  var s = [[0, 0, W, 0], [0, D, W, D], [0, 0, 0, D], [W, 0, W, D]];
  list.forEach(function (it) {
    if (it.k === 'room') { var b = inBox(it); s.push([b.l, b.t, b.r, b.t], [b.l, b.b, b.r, b.b], [b.l, b.t, b.l, b.b], [b.r, b.t, b.r, b.b]); }
    else if (it.k === 'wall') { var p = inAt(it, -it.w / 2, 0), q = inAt(it, it.w / 2, 0); s.push([p[0], p[1], q[0], q[1]]); }
    else if (CAM_BLOCK[it.k]) { var z = inSize(it), w = z[0] / 2, d = z[1] / 2, c = [inAt(it, -w, -d), inAt(it, w, -d), inAt(it, w, d), inAt(it, -w, d)]; c.forEach(function (p, i) { var q = c[(i + 1) % 4]; s.push([p[0], p[1], q[0], q[1]]); }); }
  });
  return s;
}
// How far along the line from (x, y) in direction (dx, dy) the first thing in the way is
function camHit(segs, x, y, dx, dy, far) {
  var best = far; for (var i = 0; i < segs.length; i++) {
    var s = segs[i], ex = s[2] - s[0], ey = s[3] - s[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
    var ox = s[0] - x, oy = s[1] - y, t = (ox * ey - oy * ex) / den, u = (ox * dy - oy * dx) / den; if (t > 0.05 && t < best && u >= -1e-6 && u <= 1 + 1e-6) best = t;
  } return best;
}
// The things worth seeing on a floor: every rack's front and back, doors, and power, cooling and other units
function camTargets(list) {
  var out = []; list.forEach(function (it) {
    var i, z = inSize(it);
    if (it.k === 'racks') for (i = 0; i < it.n; i++) [-1, 1].forEach(function (side) {
      var a = -z[0] / 2 + (i + 0.5) * it.rw, p = inAt(it, a, side * (it.rd / 2 + 0.03)), m = inAt(it, a, 0), l = Math.hypot(p[0] - m[0], p[1] - m[1]);
      out.push({ t: side < 0 ? 'front' : 'back', id: it.id, no: inRackNo(it, i), i: i, x: p[0], y: p[1], nx: (p[0] - m[0]) / l, ny: (p[1] - m[1]) / l, w: side < 0 ? 1 : 0.8 });
    });
    else if (it.k === 'door') [-1, 1].forEach(function (s) { var p = inAt(it, 0, s * 0.12); out.push({ t: 'door', id: it.id, x: p[0], y: p[1], w: 4 }); });
    else if (CAM_UNIT[it.k]) [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function (s) { var p = inAt(it, s[0] * (z[0] / 2 + 0.03), s[1] * (z[1] / 2 + 0.03)); out.push({ t: 'unit', kind: it.k, id: it.id, x: p[0], y: p[1], w: 1.5 }); });
  }); return out;
}
// How well a camera sees a point: null when it doesn't, else lower is better
function camSees(c, t, segs) {
  var dx = t.x - c.x, dy = t.y - c.y, d = Math.hypot(dx, dy); if (d > c.reach || d < 0.15) return null;
  var off = Math.abs(((Math.atan2(dx, -dy) * 180 / Math.PI - c.ang) % 360 + 540) % 360 - 180); if (off > c.fov / 2 + 0.5) return null;
  var face = t.nx === undefined ? 0.6 : -(t.nx * dx + t.ny * dy) / d; if (face < 0.02) return null;
  if (camHit(segs, c.x, c.y, dx / d, dy / d, d - 0.04) < d - 0.041) return null;
  return d * (1.5 - face * 0.6) + (off > c.fov / 2 - 6 ? 2 : 0);
}
function camShape(c, segs) { // what it covers on the floor
  var n = Math.max(6, Math.ceil(c.fov / 3)), p = c.fov >= 360 ? '' : 'M' + r2(c.x) + ' ' + r2(c.y), i;
  for (i = 0; i <= n; i++) { var d = camDir(c.ang - c.fov / 2 + c.fov * i / n), h = camHit(segs, c.x, c.y, d[0], d[1], c.reach); p += (p ? 'L' : 'M') + r2(c.x + d[0] * h) + ' ' + r2(c.y + d[1] * h); }
  return p + 'z';
}
// Everything about the cameras of one floor
function camFloor(list, W, D) {
  var segs = camSegs(list, W, D), T = camTargets(list), rows = {}, F = { cams: [], front: {}, back: {}, door: {}, unit: {}, racks: 0, segs: segs }, used = {};
  list.forEach(function (i) { rows[i.id] = i; if (i.k === 'racks') F.racks += i.n; });
  list.filter(function (i) { return i.k === 'camera'; }).forEach(function (c) {
    var o = { id: c.id, it: c, f: c.f, room: camRoom(list, c), front: {}, back: {}, doors: {}, units: {}, nf: 0, nb: 0 };
    T.forEach(function (t) {
      var s = camSees(c, t, segs); if (s === null) return;
      if (t.t === 'front' || t.t === 'back') { (o[t.t][t.id] = o[t.t][t.id] || []).push(t.no); if (t.t === 'front') o.nf++; else o.nb++; var k = t.id + ':' + t.no; (F[t.t][k] = F[t.t][k] || []).push({ c: c.id, s: s }); }
      else { var bag = t.t === 'door' ? o.doors : o.units, G = F[t.t]; if (bag[t.id] === undefined || s < bag[t.id]) bag[t.id] = s; G[t.id] = (G[t.id] || []).filter(function (q) { return q.c !== c.id; }).concat([{ c: c.id, s: bag[t.id] }]); }
    });
    // the drawn picture, and a name when the person gave none
    var use = o.room ? o.room.use : 'other', u = {}, k; Object.keys(o.units).forEach(function (id) { var w = CAM_UNIT[rows[id].k]; u[w] = (u[w] || 0) + 1; });
    var top = Object.keys(u).sort(function (p, q) { return u[q] - u[p]; })[0], racks = Math.max(o.nf, o.nb), dn = Object.keys(o.doors).length, near = Object.keys(o.doors).some(function (id) { return Math.hypot(rows[id].x - c.x, rows[id].y - c.y) < 7; });
    o.pic = racks >= 3 ? (use === 'net' ? 'network' : o.nf >= o.nb ? 'front' : 'back') : use === 'hall' ? (c.fov <= 60 || !near ? 'corr' : 'door') : top ? (top === 'load' && !u.load ? 'plain' : top) : dn ? 'door' : use === 'store' ? 'load' : 'plain';
    var side = o.nf >= o.nb ? 'front' : 'back', names = Object.keys(o[side]).sort(function (p, q) { return o[side][q].length - o[side][p].length; }).filter(function (id, n) { return n < 2 && o[side][id].length >= 2; }).map(function (id) { return rows[id].name || '?'; }).sort();
    k = racks >= 3 && names.length ? (names.length > 1 ? 'Rows ' : 'Row ') + names.join(', ') + ' ' + side : { door: 'Door', corr: 'Corridor', power: 'Power units', battery: 'Batteries', cool: 'Cooling units', network: 'Cabinets', load: 'Storage area', plain: 'Overview' }[o.pic] || 'Racks';
    var rk = (o.room ? o.room.id : '') + '|' + (c.name || k); used[rk] = (used[rk] || 0) + 1;
    o.auto = k; o.label = c.name || k + (used[rk] > 1 ? ' ' + used[rk] : '');
    F.cams.push(o);
  });
  Object.keys(F.front).concat(Object.keys(F.back)).forEach(function (k) { [F.front, F.back].forEach(function (g) { if (g[k]) g[k].sort(function (a, b) { return a.s - b.s; }); }); });
  [F.door, F.unit].forEach(function (g) { Object.keys(g).forEach(function (k) { g[k].sort(function (a, b) { return a.s - b.s; }); }); });
  F.nFront = Object.keys(F.front).length; F.nBack = Object.keys(F.back).length;
  F.shape = function (c) { return c._shape && c._shape[0] === segs ? c._shape[1] : camShape(c, segs); };
  return F;
}
// "C-01 to C-08, C-11": the racks of a row that are seen
function camSpan(it, nos) { var s = nos.slice().sort(function (a, b) { return a - b; }), out = [], i = 0; while (i < s.length) { var j = i; while (s[j + 1] === s[j] + 1) j++; out.push(i === j ? inRackTag(it, s[i]) : inRackTag(it, s[i]) + ' to ' + inRackTag(it, s[j])); i = j + 1; } return out.join(', '); }
// Places for cameras: at the ends of the aisles looking along them, and in the corners of the rooms. Takes the one that adds the most
// until little is left to add. Offices are left out, because people work there.
function camSuggest(list, W, D) {
  var segs = camSegs(list, W, D), made = [], T = camTargets(list), rooms = list.filter(function (i) { return i.k === 'room' && i.use !== 'work'; });
  var has = {}; list.forEach(function (i) { if (i.k === 'camera') { var r = camRoom(list, i); if (r) has[r.id] = true; T.forEach(function (t) { if (camSees(i, t, segs) !== null) t.got = true; }); } });
  var open = function (x, y) { return x > 0.1 && y > 0.1 && x < W - 0.1 && y < D - 0.1; };
  rooms.forEach(function (rm) {
    var mine = T.filter(function (t) { return !t.got && inRoomAt(list, t.x - (t.nx || 0) * 0.3, t.y - (t.ny || 0) * 0.3) === rm || (t.t === 'door' && !t.got && t.x > rm.x - rm.w / 2 - 0.2 && t.x < rm.x + rm.w / 2 + 0.2 && t.y > rm.y - rm.d / 2 - 0.2 && t.y < rm.y + rm.d / 2 + 0.2); });
    var c = [], b = inBox(rm), put = function (x, y, tx, ty, fov) { x = r2(x); y = r2(y); if (!open(x, y) || inRoomAt(list, x, y) !== rm) return; c.push({ x: x, y: y, ang: Math.round(Math.atan2(tx - x, y - ty) * 180 / Math.PI), fov: fov, reach: 15 }); };
    [[b.l, b.t], [b.r, b.t], [b.r, b.b], [b.l, b.b]].forEach(function (q) { put(q[0] + (q[0] === b.l ? 0.3 : -0.3), q[1] + (q[1] === b.t ? 0.3 : -0.3), rm.x, rm.y, 90); var ix = q[0] === b.l ? 1 : -1, iy = q[1] === b.t ? 1 : -1; if (rm.w > 6 && rm.d > 6) { put(q[0] + ix * 2.2, q[1] + iy * 0.3, q[0] + ix * 1.2, rm.y, 70); put(q[0] + ix * 0.3, q[1] + iy * 2.2, rm.x, q[1] + iy * 1.2, 70); } });
    if (Math.max(rm.w, rm.d) > 2.5 * Math.min(rm.w, rm.d)) { if (rm.w > rm.d) { put(b.l + 0.3, rm.y, b.r, rm.y, 60); put(b.r - 0.3, rm.y, b.l, rm.y, 60); put(rm.x, rm.y, b.r, rm.y, 60); put(rm.x, rm.y, b.l, rm.y, 60); } else { put(rm.x, b.t + 0.3, rm.x, b.b, 60); put(rm.x, b.b - 0.3, rm.x, b.t, 60); } }
    list.forEach(function (r) { if (r.k !== 'racks' || inRoomAt(list, r.x, r.y) !== rm) return; var L = r.n * r.rw / 2; [-1, 1].forEach(function (s) { [-1, 1].forEach(function (e) { [0.6, 1].forEach(function (o) { var p = inAt(r, e * (L + 0.8), s * (r.rd / 2 + o)), q = inAt(r, 0, s * (r.rd / 2 + o)); put(p[0], p[1], q[0], q[1], 70); }); }); }); });
    c = c.filter(function (x) { return !segs.some(function (s) { var ex = s[2] - s[0], ey = s[3] - s[1], l = ex * ex + ey * ey, u = l ? clamp(((x.x - s[0]) * ex + (x.y - s[1]) * ey) / l, 0, 1) : 0; return Math.hypot(x.x - s[0] - u * ex, x.y - s[1] - u * ey) < 0.12; }); });
    var see = c.map(function (x) { return mine.filter(function (t) { return camSees(x, t, segs) !== null; }); }), n = 0;
    while (n < 40) {
      var best = -1, gain = 0; see.forEach(function (l, i) { var g = l.reduce(function (s, t) { return s + (t.got ? 0 : t.w); }, 0) + l.length * 0.001; if (g > gain) { gain = g; best = i; } });
      if (best < 0 || gain < (n || has[rm.id] ? 4 : 0)) break;
      see[best].forEach(function (t) { T.forEach(function (q) { if (q === t || (t.t !== 'front' && t.t !== 'back' && q.id === t.id)) q.got = true; }); }); made.push(c[best]); n++;
    }
    if (!n && !has[rm.id] && c.length) made.push(c[0]);
  });
  return made;
}
// The room a door leads into: the one the person picked, else the one that isn't a corridor, else the smaller one
function doorRooms(list, d) {
  return list.filter(function (r) { if (r.k !== 'room') return false; var b = inBox(r), e = 0.35, x = d.x, y = d.y; return x > b.l - e && x < b.r + e && y > b.t - e && y < b.b + e && (Math.abs(x - b.l) < e || Math.abs(x - b.r) < e || Math.abs(y - b.t) < e || Math.abs(y - b.b) < e); })
    .sort(function (p, q) { return (p.use === 'hall') - (q.use === 'hall') || p.w * p.d - q.w * q.d; });
}
function doorInto(list, d) { var l = doorRooms(list, d); return l.filter(function (r) { return r.id === d.into; })[0] || l[0] || null; }
function doorLabel(list, d) { return d.name || 'Door ' + d.f + '-' + (list.filter(function (i) { return i.k === 'door'; }).map(function (i) { return i.id; }).indexOf(d.id) + 1); }
