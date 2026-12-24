// ---- the inside of a building: rooms, racks, power, cooling and so on, floor by floor ----
// Kept on the building as "inside": one flat list of items. Positions are metres from the building's top-left (north-west) corner.
//   every item: id, f (floor, 1 = ground), k (kind), x, y (its middle), name, note, lock
//   most kinds: w (across), d (deep), ang (degrees clockwise). A room or an aisle is never turned.
//   racks: n racks of rw × rd, the first number, rev (count from the other end). ang says where the fronts face: 0 north, 90 east, 180 south, 270 west
//   tray: pts, the corners of a cable tray, and w, its width
// The building's own walls and number of floors stay on the campus map, so an admin changes those.
var IN_MAX = 1500; // items in one building
// kind: name, usual width, depth and height, fill, line, 3D colour. shape: rect, row (racks), line (walls and doors: only the length changes), path (trays) or text
var IN_KIND = {
  room: { label: 'Room', w: 6, d: 5, shape: 'rect', layer: 0 },
  hot: { label: 'Hot aisle', w: 6, d: 1.2, shape: 'rect', layer: 1, fill: '#F9E0DA', line: '#9C3B22', c3: 0xeec2b4 },
  cold: { label: 'Cold aisle', w: 6, d: 1.8, shape: 'rect', layer: 1, fill: '#D3E6F7', line: '#1F4E85', c3: 0xb5d3ec },
  wall: { label: 'Wall', w: 4, d: 0.15, h: 1.25, shape: 'line', layer: 2, fill: '#475467', line: '#475467', c3: 0xf4f5f6 },
  stairs: { label: 'Stairs', w: 2.4, d: 5, h: 1.4, layer: 3, fill: '#F8F9FB', line: '#667085', c3: 0xcfd5dc },
  lift: { label: 'Lift', w: 2.4, d: 2.4, h: 1.9, layer: 3, fill: '#EEF0F3', line: '#667085', c3: 0x9aa5b3 },
  column: { label: 'Column', w: 0.6, d: 0.6, h: 1.25, layer: 3, fill: '#98A2B3', line: '#667085', c3: 0xc4cad2 },
  cabinet: { label: 'Network cabinet', w: 0.8, d: 1, h: 2.1, layer: 3, fill: '#3E8C69', line: '#1E5B42', c3: 0x3e8c69 },
  ups: { label: 'UPS', w: 1.6, d: 1, h: 1.8, layer: 3, fill: '#F0C878', line: '#8A5A12', c3: 0xd9a441 },
  battery: { label: 'Batteries', w: 4, d: 0.8, h: 1.3, layer: 3, fill: '#F7DEAC', line: '#8A5A12', c3: 0xe3bd6e },
  panel: { label: 'Power panel', w: 1.2, d: 0.6, h: 2, layer: 3, fill: '#F6D08A', line: '#8A5A12', c3: 0xd9b25a },
  switchgear: { label: 'Switchgear', w: 4, d: 1.2, h: 2.2, layer: 3, fill: '#EBC67E', line: '#8A5A12', c3: 0xc9a14c },
  generator: { label: 'Generator', w: 6, d: 2.2, h: 2.4, layer: 3, fill: '#E7D3AE', line: '#8A5A12', c3: 0xb99a5e },
  cooling: { label: 'Cooling unit', w: 2.6, d: 1, h: 1.95, layer: 3, fill: '#BBD9EE', line: '#2F6F9F', c3: 0x7fb0d4 },
  chiller: { label: 'Chiller', w: 5, d: 2.2, h: 2.2, layer: 3, fill: '#A9CDE6', line: '#2F6F9F', c3: 0x6aa1c8 },
  pump: { label: 'Pump', w: 1.6, d: 0.9, h: 1, layer: 3, fill: '#C9E0EF', line: '#2F6F9F', c3: 0x5f93b8 },
  tank: { label: 'Tank', w: 2.6, d: 2.6, h: 2.6, layer: 3, fill: '#DCE8F0', line: '#2F6F9F', c3: 0xd5dee6 },
  desk: { label: 'Desk', w: 1.6, d: 0.8, h: 0.75, layer: 3, fill: '#FFFFFF', line: '#5B4B8A', c3: 0xc9a97c },
  table: { label: 'Meeting table', w: 3, d: 1.2, h: 0.75, layer: 3, fill: '#FFFFFF', line: '#5B4B8A', c3: 0xb89468 },
  shelf: { label: 'Shelves', w: 6, d: 1, h: 2.4, layer: 3, fill: '#E3D9CC', line: '#7A5B36', c3: 0xb0855a },
  tool: { label: 'Tool', w: 3, d: 2, h: 2, layer: 3, fill: '#E4DFF2', line: '#5B4B8A', c3: 0xe6e8ee },
  dock: { label: 'Loading dock', w: 3.6, d: 2.4, h: 0.3, layer: 3, fill: '#E4E7EC', line: '#475467', c3: 0x8d97a5 },
  racks: { label: 'Rack row', w: 6, d: 1.2, h: 2.1, shape: 'row', layer: 4, fill: '#33475F', line: '#FFFFFF', c3: 0x2b3440 },
  door: { label: 'Door', w: 1.2, d: 0.34, shape: 'line', layer: 5, fill: '#FFFFFF', line: '#475467' },
  tray: { label: 'Cable tray', w: 0.3, d: 0.3, shape: 'path', layer: 6, fill: 'none', line: '#B45309', c3: 0xc98a3a },
  wifi: { label: 'Wi-Fi point', w: 0.7, d: 0.7, h: 2.4, layer: 7, fill: '#E6F4EC', line: '#1E6B4E', c3: 0xffffff },
  label: { label: 'Label', w: 3, d: 0.8, shape: 'text', layer: 8 }
};
// What a room is for: name, fill, text and line, 3D floor
var IN_USE = {
  it: ['Data hall', '#EAF1F8', '#285A99', 0xd9dee4], net: ['Network room', '#E9F4EE', '#1E6B4E', 0xcfe3d8], power: ['Power room', '#FBF1DF', '#8A5A12', 0xe9dcc0],
  clean: ['Cleanroom', '#FFF9DB', '#7A6200', 0xf1ecc8], tool: ['Tool area', '#F1EDFB', '#5B4B8A', 0xdcd5ec], work: ['Office', '#F3F1F8', '#5B4B8A', 0xddd8e8],
  store: ['Storage', '#F1F2F4', '#475467', 0xd8dade], hall: ['Corridor', '#FFFFFF', '#667085', 0xeceef0], other: ['Room', '#F7F8FA', '#344054', 0xe2e5e9]
};
// The tools while drawing. An entry is a kind, or "room:" with what the room is for. A group with one entry starts at once.
var IN_ADD = [
  { key: 'rooms', label: 'Rooms', icon: 'M4 4h16v16H4zM12 4v9M4 13h16', items: ['room:other', 'room:it', 'room:net', 'room:power', 'room:clean', 'room:tool', 'room:work', 'room:store', 'room:hall', 'wall'] },
  { key: 'doors', label: 'Doors', icon: 'M6 21V4h10v17M3 21h18M13 12h.01', items: ['door', 'stairs', 'lift', 'dock'] },
  { key: 'racks', label: 'Racks', icon: 'M6 3h12v18H6zM6 9h12M6 15h12M9 6h3M9 12h3M9 18h3', items: ['racks', 'cabinet', 'hot', 'cold'] },
  { key: 'power', label: 'Power', icon: 'M13 3L5 14h6l-1 7 8-11h-6z', items: ['ups', 'battery', 'panel', 'switchgear', 'generator'] },
  { key: 'cooling', label: 'Cooling', icon: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9', items: ['cooling', 'chiller', 'pump', 'tank'] },
  { key: 'cables', label: 'Cables', icon: 'M3 8h18M3 13h18M7 8v5M12 8v5M17 8v5', items: ['tray', 'wifi'] },
  { key: 'furniture', label: 'Furniture', icon: 'M4 10h16M6 10v9M18 10v9M9 10V6h6v4', items: ['desk', 'table', 'shelf'] },
  { key: 'equipment', label: 'Tools', icon: 'M4 20V8l8-4 8 4v12M8 20v-6h8v6', items: ['tool', 'column'] },
  { key: 'labels', label: 'Labels', icon: 'M5 6h14M12 6v13', items: ['label'] }
];
function r2(v) { return Math.round(v * 100) / 100; }
function inAng(a) { a = Math.round(Number(a) || 0) % 360; return a < 0 ? a + 360 : a; }
function inKindName(it) { return it.k === 'room' ? IN_USE[it.use][0] : IN_KIND[it.k].label; }
function inName(it) { return it.k === 'racks' ? (it.name ? 'Row ' + it.name : 'Rack row') : it.name || inKindName(it); }
// How a tool is called, and the item it makes: "room:it" is a room for IT
function inToolName(t) { var p = t.split(':'); return p[1] ? (p[1] === 'other' ? 'Room' : IN_USE[p[1]][0]) : IN_KIND[t].label; }
function normInsideItem(i) {
  if (!i || !i.id || !IN_KIND.hasOwnProperty(i.k)) return null;
  var num = function (v, def, lo, hi) { v = Number(v); return r2(clamp(v == null || !isFinite(v) ? def : v, lo, hi)); }, K = IN_KIND[i.k], k = i.k;
  var o = { id: String(i.id), f: Math.round(num(i.f, 1, 1, 60)), k: k, x: num(i.x, 0, -5000, 5000), y: num(i.y, 0, -5000, 5000) };
  if (k === 'racks') {
    o.n = Math.round(num(i.n, 10, 1, 200)); o.first = Math.round(num(i.first, 1, 0, 9999)); o.rw = num(i.rw, 0.6, 0.3, 2); o.rd = num(i.rd, 1.2, 0.3, 2);
    if (i.rev) o.rev = true;
  } else if (k === 'tray') {
    o.pts = (Array.isArray(i.pts) ? i.pts : []).filter(function (p) { return Array.isArray(p); }).slice(0, 60).map(function (p) { return [num(p[0], 0, -5000, 5000), num(p[1], 0, -5000, 5000)]; });
    if (o.pts.length < 2) return null;
    o.w = num(i.w, K.w, 0.05, 3);
    var c = inPtsBox(o.pts); o.x = r2((c.l + c.r) / 2); o.y = r2((c.t + c.b) / 2);
  } else if (k !== 'label') { o.w = num(i.w, K.w, 0.1, 5000); o.d = num(i.d, K.d, 0.05, 5000); }
  if (k !== 'tray' && k !== 'room' && k !== 'hot' && k !== 'cold' && k !== 'label') o.ang = inAng(i.ang);
  if (k === 'room') o.use = IN_USE.hasOwnProperty(i.use) ? i.use : 'other';
  o.name = String(i.name || '').slice(0, 120);
  if (i.note) o.note = String(i.note).slice(0, 1000);
  if (i.lock) o.lock = true;
  return o;
}
// Undefined when there is nothing, so buildings without a drawing stay as they were
function normInside(list) {
  var seen = {}, out = (Array.isArray(list) ? list : []).map(normInsideItem).filter(function (i) { if (!i || seen[i.id]) return false; seen[i.id] = true; return true; }).slice(0, IN_MAX);
  return out.length ? out : undefined;
}
function inPtsBox(pts) {
  var b = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
  pts.forEach(function (p) { b.l = Math.min(b.l, p[0]); b.r = Math.max(b.r, p[0]); b.t = Math.min(b.t, p[1]); b.b = Math.max(b.b, p[1]); });
  return b;
}
function inSize(it) { return it.k === 'racks' ? [r2(it.n * it.rw), it.rd] : it.k === 'label' ? [Math.max(1, (it.name || 'Label').length * 0.4), 0.8] : [it.w, it.d]; }
// An item's own point (along, across) on the floor
function inAt(it, a, c) { var r = (it.ang || 0) * Math.PI / 180, s = Math.sin(r), k = Math.cos(r); return [it.x + a * k - c * s, it.y + a * s + c * k]; }
function inBox(it) {
  if (it.k === 'tray') return inPtsBox(it.pts);
  var s = inSize(it), w = s[0] / 2, d = s[1] / 2;
  return inPtsBox([inAt(it, -w, -d), inAt(it, w, -d), inAt(it, w, d), inAt(it, -w, d)]);
}
// The building's size inside, in metres
function inWalls(b) { return [toM2(clamp(Number(b.w) || 100, 20, 1200)), toM2(clamp(Number(b.d) || 80, 20, 1200))]; }
function toM2(u) { return r2(u / U_PER_M); }
function inFloors(b) { return clamp(Math.round(Number(b.floors) || 1), 1, 40); }
// Is it (partly) outside the building's walls? A door sits in the wall, so it may stick out a little.
function inIsOut(it, W, D) { var b = inBox(it), t = it.k === 'door' || it.k === 'dock' || it.k === 'wall' ? 0.6 : 0.06; return b.l < -t || b.t < -t || b.r > W + t || b.b > D + t; }
// Racks are numbered from the west or the north end, or from the other end with rev. Gives the number of the rack at place i along the row.
function inRackNo(it, i) {
  var r = (it.ang || 0) * Math.PI / 180, fwd = Math.abs(Math.cos(r)) > 0.01 ? Math.cos(r) > 0 : Math.sin(r) > 0;
  return it.first + (fwd === !it.rev ? i : it.n - 1 - i);
}
function inRackTag(it, no) { var s = String(no); if (s.length < 2) s = '0' + s; return (it.name ? it.name + '-' : '') + s; }
// The same drawing after the building is turned a quarter to the right (its old size is W × D) or mirrored
function insideTurn(list, W, D) {
  return (list || []).map(function (it) {
    var n = Object.assign({}, it, { x: r2(D - it.y), y: it.x });
    if (it.k === 'tray') n.pts = it.pts.map(function (p) { return [r2(D - p[1]), p[0]]; });
    else if (it.k === 'room' || it.k === 'hot' || it.k === 'cold') { n.w = it.d; n.d = it.w; }
    else if (it.k !== 'label') n.ang = inAng((it.ang || 0) + 90);
    // rows keep their first rack where it was
    if (it.k === 'racks') n.rev = inRackNo(Object.assign({}, n, { rev: false }), 0) === inRackNo(it, 0) ? undefined : true;
    return n;
  });
}
function insideFlip(list, W, D, axis) {
  return (list || []).map(function (it) {
    var n = Object.assign({}, it, axis === 'x' ? { x: r2(W - it.x) } : { y: r2(D - it.y) });
    if (it.k === 'tray') n.pts = it.pts.map(function (p) { return axis === 'x' ? [r2(W - p[0]), p[1]] : [p[0], r2(D - p[1])]; });
    if (it.ang !== undefined) n.ang = inAng(axis === 'x' ? -it.ang : 180 - it.ang);
    if (it.k === 'racks') { // the first rack is at the mirrored end
      var w = it.n * it.rw / 2, end = function (q) { return inRackNo(q, 0) === q.first ? inAt(q, -w, 0) : inAt(q, w, 0); }, e = end(it), want = axis === 'x' ? [W - e[0], e[1]] : [e[0], D - e[1]], got = end(Object.assign({}, n, { rev: false }));
      n.rev = Math.hypot(got[0] - want[0], got[1] - want[1]) < 0.05 + it.rw / 2 ? undefined : true;
    }
    return n;
  });
}
// Lines that things line up with on a floor: the outside walls, and the edges and middles of what is there
function inLines(list, skip, W, D) {
  var xs = [0, W / 2, W], ys = [0, D / 2, D];
  list.forEach(function (it) { if (skip[it.id] || it.k === 'label') return; var b = inBox(it); xs.push(b.l, b.r); ys.push(b.t, b.b); if (it.k !== 'room') { xs.push((b.l + b.r) / 2); ys.push((b.t + b.b) / 2); } });
  return { xs: xs, ys: ys };
}
// The closest of those lines to any of our own (within "near" metres), as { d: how far to move, at: the line }
function inBest(mine, lines, near) {
  var hit = null;
  mine.forEach(function (m) { lines.forEach(function (c) { var d = c - m; if (Math.abs(d) <= near && (!hit || Math.abs(d) < Math.abs(hit.d) - 1e-6)) hit = { d: d, at: c }; }); });
  return hit;
}
// A door goes into the nearest wall: of the building, a room or a drawn wall. Null when there is none close by.
function inDoorSpot(list, W, D, x, y, near) {
  var segs = [[0, 0, W, 0], [0, D, W, D], [0, 0, 0, D], [W, 0, W, D]], best = null;
  list.forEach(function (it) {
    if (it.k === 'room') { var b = inBox(it); segs.push([b.l, b.t, b.r, b.t], [b.l, b.b, b.r, b.b], [b.l, b.t, b.l, b.b], [b.r, b.t, b.r, b.b]); }
    if (it.k === 'wall') { var p = inAt(it, -it.w / 2, 0), q = inAt(it, it.w / 2, 0); segs.push([p[0], p[1], q[0], q[1]]); }
  });
  segs.forEach(function (s) {
    var dx = s[2] - s[0], dy = s[3] - s[1], L = Math.hypot(dx, dy); if (L < 0.5) return;
    var t = clamp(((x - s[0]) * dx + (y - s[1]) * dy) / (L * L), 0, 1), px = s[0] + dx * t, py = s[1] + dy * t, d = Math.hypot(x - px, y - py);
    if (d <= near && (!best || d < best.dist - 1e-6)) best = { dist: d, x: r2(px), y: r2(py), ang: inAng(Math.atan2(dy, dx) * 180 / Math.PI) % 180 };
  });
  return best;
}
// What the lists and the panel say about a floor
function inCounts(list) {
  var c = { rooms: 0, rows: 0, racks: 0, power: 0, cooling: 0, other: 0 };
  list.forEach(function (i) {
    if (i.k === 'room') c.rooms++;
    else if (i.k === 'racks') { c.rows++; c.racks += i.n; }
    else if (['ups', 'battery', 'panel', 'switchgear', 'generator'].indexOf(i.k) >= 0) c.power++;
    else if (['cooling', 'chiller', 'pump', 'tank'].indexOf(i.k) >= 0) c.cooling++;
    else if (['wall', 'door', 'label', 'hot', 'cold', 'column'].indexOf(i.k) < 0) c.other++;
  });
  return c;
}
// ---- the flat plan: each item as paths around its own middle, in metres ----
function inRect(x, y, w, d) { return 'M' + r2(x) + ' ' + r2(y) + 'h' + r2(w) + 'v' + r2(d) + 'h' + r2(-w) + 'z'; }
function inParts(it, on, bad) {
  var K = IN_KIND[it.k], s = inSize(it), w = s[0], d = s[1], x = -w / 2, y = -d / 2, thin = 'stroke-width:1px;vector-effect:non-scaling-stroke;', out = [], i, g = '';
  var add = function (p, st) { out.push({ d: p, st: st }); };
  if (it.k === 'room') { var u = IN_USE[it.use]; add(inRect(x, y, w, d), 'fill:' + u[1] + ';stroke:' + (bad ? '#D92D20' : '#475467') + ';stroke-width:.16'); return out; }
  if (it.k === 'label') { add(inRect(x, y, w, d), 'fill:transparent'); return out; }
  if (it.k === 'tray') {
    var p = 'M' + it.pts.map(function (q) { return r2(q[0] - it.x) + ' ' + r2(q[1] - it.y); }).join('L');
    add(p, 'fill:none;stroke:transparent;stroke-width:' + Math.max(0.6, it.w)); add(p, 'fill:none;stroke-linejoin:round;stroke:' + (on ? '#1D4ED8' : bad ? '#D92D20' : K.line) + ';stroke-width:' + Math.min(it.w, 0.18) + ';stroke-dasharray:.5 .3');
    return out;
  }
  if (it.k === 'racks') {
    add(inRect(x, y, w, d), 'fill:' + (on ? '#1D4ED8' : bad ? '#B42318' : K.fill));
    for (i = 1; i < it.n; i++) g += 'M' + r2(x + i * it.rw) + ' ' + r2(y) + 'v' + r2(d);
    if (g) add(g, 'fill:none;stroke:#FFFFFF;stroke-width:.05');
    add(inRect(x, y, w, Math.min(0.14, d / 4)), 'fill:' + (on ? '#93B4FF' : '#8FB4DA')); // the fronts
    return out;
  }
  var line = 'stroke:' + (on ? '#1D4ED8' : bad ? '#D92D20' : K.line) + ';';
  if (it.k === 'tank') add('M' + r2(-w / 2) + ' 0a' + r2(w / 2) + ' ' + r2(d / 2) + ' 0 1 0 ' + r2(w) + ' 0a' + r2(w / 2) + ' ' + r2(d / 2) + ' 0 1 0 ' + r2(-w) + ' 0z', 'fill:' + K.fill + ';' + line + thin);
  else add(inRect(x, y, w, d), 'fill:' + K.fill + ';' + line + thin + (it.k === 'dock' ? 'stroke-dasharray:5 3;' : ''));
  var m = Math.min(w, d);
  if (it.k === 'stairs') { var along = d >= w; for (i = 0.3; i < (along ? d : w) - 0.05; i += 0.3) g += along ? 'M' + r2(x) + ' ' + r2(y + i) + 'h' + r2(w) : 'M' + r2(x + i) + ' ' + r2(y) + 'v' + r2(d); }
  if (it.k === 'lift') g = 'M' + r2(x) + ' ' + r2(y) + 'L' + r2(-x) + ' ' + r2(-y) + 'M' + r2(-x) + ' ' + r2(y) + 'L' + r2(x) + ' ' + r2(-y);
  if (it.k === 'battery' || it.k === 'shelf' || it.k === 'switchgear') for (i = 1; i < Math.round(w / (it.k === 'shelf' ? 1.5 : 0.8)); i++) g += 'M' + r2(x + i * w / Math.round(w / (it.k === 'shelf' ? 1.5 : 0.8))) + ' ' + r2(y) + 'v' + r2(d);
  if (it.k === 'cooling' || it.k === 'chiller') { var q = m * 0.3, nf = Math.max(1, Math.round(w / d / 1.3)); for (i = 0; i < nf; i++) { var fx = x + w * (i + 0.5) / nf; g += 'M' + r2(fx - q) + ' 0a' + r2(q) + ' ' + r2(q) + ' 0 1 0 ' + r2(2 * q) + ' 0a' + r2(q) + ' ' + r2(q) + ' 0 1 0 ' + r2(-2 * q) + ' 0'; } }
  if (it.k === 'ups' || it.k === 'panel' || it.k === 'generator') g = 'M' + r2(m * 0.08) + ' ' + r2(-m * 0.32) + 'L' + r2(-m * 0.16) + ' ' + r2(m * 0.05) + 'h' + r2(m * 0.3) + 'L' + r2(-m * 0.06) + ' ' + r2(m * 0.34);
  if (it.k === 'pump') g = 'M' + r2(-m * 0.3) + ' 0a' + r2(m * 0.3) + ' ' + r2(m * 0.3) + ' 0 1 0 ' + r2(m * 0.6) + ' 0a' + r2(m * 0.3) + ' ' + r2(m * 0.3) + ' 0 1 0 ' + r2(-m * 0.6) + ' 0M' + r2(m * 0.3) + ' 0H' + r2(-x);
  if (it.k === 'wifi') g = 'M' + r2(-m * 0.3) + ' ' + r2(-m * 0.02) + 'a' + r2(m * 0.42) + ' ' + r2(m * 0.42) + ' 0 0 1 ' + r2(m * 0.6) + ' 0M' + r2(-m * 0.15) + ' ' + r2(m * 0.12) + 'a' + r2(m * 0.21) + ' ' + r2(m * 0.21) + ' 0 0 1 ' + r2(m * 0.3) + ' 0M0 ' + r2(m * 0.28) + 'v.01';
  if (it.k === 'cabinet') g = 'M' + r2(x) + ' ' + r2(y + 0.14) + 'h' + r2(w);
  if (g) add(g, 'fill:none;stroke-linecap:round;' + (it.k === 'cabinet' ? 'stroke:#CDE7DA;' : line) + thin);
  return out;
}
// The operation team's part of a building, for the admin's list of changes
function inChange(a, b) {
  if (!a) return b.k === 'racks' ? b.n + (b.n === 1 ? ' rack' : ' racks') : b.k === 'tray' || b.k === 'label' ? '' : b.w + ' × ' + b.d + ' m';
  var out = [], m = function (v) { return v + ' m'; }, sa = inSize(a), sb = inSize(b);
  if (a.name !== b.name) out.push('name ' + (a.name || 'none') + ' → ' + (b.name || 'none'));
  if (a.use !== b.use) out.push('use ' + IN_USE[a.use][0] + ' → ' + IN_USE[b.use][0]);
  if (a.n !== b.n) out.push('racks ' + a.n + ' → ' + b.n);
  if (a.first !== b.first || !a.rev !== !b.rev) out.push('other rack numbers');
  if (a.f !== b.f) out.push('floor ' + a.f + ' → ' + b.f);
  if (a.x !== b.x || a.y !== b.y || JSON.stringify(a.pts) !== JSON.stringify(b.pts)) { var far = r2(Math.hypot(a.x - b.x, a.y - b.y)); out.push(far >= 0.05 ? 'moved ' + m(far) : 'a little moved'); }
  if (a.k !== 'racks' && a.k !== 'label' && a.k !== 'tray' && (sa[0] !== sb[0] || sa[1] !== sb[1])) out.push('size ' + sa.join(' × ') + ' → ' + sb.join(' × ') + ' m');
  if (a.rw !== b.rw || a.rd !== b.rd || (a.k === 'tray' && a.w !== b.w)) out.push('another size');
  if (a.ang !== b.ang) out.push('turned');
  if ((a.note || '') !== (b.note || '')) out.push(b.note ? 'note: ' + (b.note.length > 80 ? b.note.slice(0, 79) + '…' : b.note) : 'note removed');
  if (!a.lock !== !b.lock) out.push(b.lock ? 'locked' : 'unlocked');
  return out.join(', ');
}
