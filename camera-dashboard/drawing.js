// The drawing tool. The rooms, racks, power and cooling part is copied from the inside view of the campus map
// (files inside.js, inside-demo.js and app/inside.js). New here: cameras (kind "camera": ang = where it looks, 0 north and
// clockwise, fov = degrees wide, reach = metres), a building size kept in metres, and no campus around it.
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
// The floors a map has, lowest first. A number stands for all floors up to it, a list for just those: [3] is floor 3 alone.
function mapFloors(b) {
  var l = Array.isArray(b.floors) ? b.floors : [], n, i; if (!l.length) for (n = clamp(Math.round(Number(b.floors) || 1), 1, 60), i = 1; i <= n; i++) l.push(i);
  l = l.map(function (f) { return Math.round(Number(f)); }).filter(function (f, i, a) { return f >= 1 && f <= 60 && a.indexOf(f) === i; }).sort(function (p, q) { return p - q; }); return l.length ? l : [1];
}
function floorList(l) { l = mapFloors({ floors: l }); return l[l.length - 1] === l.length ? l.length : l; } // as it is kept: 2 for floors 1 and 2, else the list
function r1(v) { return Math.round(v * 10) / 10; }
var uidN = 0;
function uid(p) { return p + Date.now().toString(36) + (++uidN).toString(36) + Math.random().toString(36).slice(2, 5); }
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
  camera: { label: 'Camera', w: 0.8, d: 0.8, h: 2.7, shape: 'cam', layer: 9, fill: '#1D4ED8', line: '#FFFFFF', c3: 0x1d4ed8 },
  label: { label: 'Label', w: 3, d: 0.8, shape: 'text', layer: 8 }
};
// What a room is for: name, fill, text and line, 3D floor
var IN_USE = {
  it: ['Data hall', '#EAF1F8', '#285A99', 0xd9dee4], net: ['Network room', '#E9F4EE', '#1E6B4E', 0xcfe3d8], power: ['Power room', '#FBF1DF', '#8A5A12', 0xe9dcc0],
  cool: ['Cooling room', '#E3F0F8', '#2F6F9F', 0xcfe2ee], work: ['Office', '#F3F1F8', '#5B4B8A', 0xddd8e8],
  store: ['Storage', '#F1F2F4', '#475467', 0xd8dade], hall: ['Corridor', '#FFFFFF', '#667085', 0xeceef0], other: ['Room', '#F7F8FA', '#344054', 0xe2e5e9]
};
// The tools while drawing. An entry is a kind, or "room:" with what the room is for. A group with one entry starts at once.
var IN_ADD = [
  { key: 'rooms', label: 'Rooms', icon: 'M4 4h16v16H4zM12 4v9M4 13h16', items: ['room:other', 'room:it', 'room:net', 'room:power', 'room:cool', 'room:work', 'room:store', 'room:hall', 'wall', 'column'] },
  { key: 'doors', label: 'Doors', icon: 'M6 21V4h10v17M3 21h18M13 12h.01', items: ['door', 'stairs', 'lift', 'dock'] },
  { key: 'racks', label: 'Racks', icon: 'M6 3h12v18H6zM6 9h12M6 15h12M9 6h3M9 12h3M9 18h3', items: ['racks', 'cabinet', 'hot', 'cold'] },
  { key: 'cameras', label: 'Cameras', icon: 'M3 7h12v7H3zM15 9.5l6-2.5v7l-6-2.5M8 14v5M5 19h6', items: ['camera'] },
  { key: 'power', label: 'Power', icon: 'M13 3L5 14h6l-1 7 8-11h-6z', items: ['ups', 'battery', 'panel', 'switchgear', 'generator'] },
  { key: 'cooling', label: 'Cooling', icon: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9', items: ['cooling', 'chiller', 'pump', 'tank'] },
  { key: 'cables', label: 'Cables', icon: 'M3 8h18M3 13h18M7 8v5M12 8v5M17 8v5', items: ['tray', 'wifi'] },
  { key: 'furniture', label: 'Furniture', icon: 'M4 10h16M6 10v9M18 10v9M9 10V6h6v4', items: ['desk', 'table', 'shelf'] },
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
  if (k === 'door' && i.into) o.into = String(i.into);
  if (k === 'camera') { o.w = o.d = IN_KIND.camera.w; o.fov = Math.round(num(i.fov, 90, 10, 360)); o.reach = num(i.reach, 15, 1, 80); }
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
function inWalls(b) { return [r2(clamp(Number(b.w) || 40, 5, 400)), r2(clamp(Number(b.d) || 30, 5, 400))]; }
function inFloors(b) { return clamp(Math.round(Number(b.floors) || 1), 1, 40); }
// Is it (partly) outside the building's walls? A door sits in the wall, so it may stick out a little.
function inIsOut(it, W, D) { var b = inBox(it), t = it.k === 'door' || it.k === 'dock' || it.k === 'wall' || it.k === 'camera' ? 0.6 : 0.06; return b.l < -t || b.t < -t || b.r > W + t || b.b > D + t; }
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
  var c = { rooms: 0, rows: 0, racks: 0, power: 0, cooling: 0, cams: 0, other: 0 };
  list.forEach(function (i) {
    if (i.k === 'room') c.rooms++;
    else if (i.k === 'racks') { c.rows++; c.racks += i.n; }
    else if (['ups', 'battery', 'panel', 'switchgear', 'generator'].indexOf(i.k) >= 0) c.power++;
    else if (['cooling', 'chiller', 'pump', 'tank'].indexOf(i.k) >= 0) c.cooling++;
    else if (i.k === 'camera') c.cams++;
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
  if (it.k === 'camera') { // the lens looks to the item's north
    add('M-.4 -.02a.4 .4 0 1 0 .8 0a.4 .4 0 1 0 -.8 0z', 'fill:' + (on ? '#1D4ED8' : bad ? '#B42318' : '#0F1E33') + ';stroke:#FFFFFF;stroke-width:1.5px;vector-effect:non-scaling-stroke');
    add('M0 -.29L.21 .17H-.21z', 'fill:#FFFFFF'); return out;
  }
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
// ---- the sample floor plans, from the campus map's demo data center. Nothing here is a real layout. ----
function demoInsides() {
  var n = 0, f = 1, list = [];
  var put = function (k, x, y, more) { list.push(Object.assign({ id: 'in' + (++n), f: f, k: k, x: r2(x), y: r2(y) }, more)); };
  // a room from its corner, and things from their middle
  var room = function (use, name, x, y, w, d) { put('room', x + w / 2, y + d / 2, { use: use, name: name, w: w, d: d }); };
  var area = function (k, x, y, w, d) { put(k, x + w / 2, y + d / 2, { w: w, d: d }); };
  var row = function (name, x, y, c, south, note) { put('racks', x + c * 0.3, y + 0.6, Object.assign({ name: name, n: c, ang: south ? 180 : 0 }, note ? { note: note } : {})); };
  var grid = function (k, xs, ys, more) { ys.forEach(function (y) { xs.forEach(function (x) { put(k, x, y, more); }); }); };
  var door = function (x, y, up, w) { put('door', x, y, { w: w || 1.4, ang: up ? 90 : 0 }); };
  var done = function () { var l = normInside(list); list = []; f = 1; return l; }, out = {};
  // Data Center, 41.67 × 33.33 m
  room('power', 'UPS room', 0, 0, 10, 9); room('power', 'Battery room', 10, 0, 8, 9); room('net', 'Network room', 18, 0, 9.5, 9); room('store', 'Staging', 27.5, 0, 7, 9); room('store', 'Loading', 34.5, 0, 7.17, 9);
  room('hall', 'Corridor', 0, 9, 41.67, 2.6); room('it', 'Data hall 1', 0, 11.6, 32, 21.73); room('work', 'Operations room', 32, 11.6, 9.67, 8); room('store', 'Storage', 32, 19.6, 9.67, 5.7); room('hall', '', 32, 25.3, 9.67, 8.03);
  [0, 1, 2].forEach(function (i) {
    var y = 14.6 + i * 5.6, c = i < 2 ? 20 : 12, L = 'ABCDEFGHIJKL';
    area('hot', 3.4, y + 1.2, 12, 1.2); area('hot', 17.2, y + 1.2, c * 0.6, 1.2);
    if (i < 2) { area('cold', 3.4, y + 3.6, 12, 2); area('cold', 17.2, y + 3.6, 12, 2); }
    row(L[i * 2], 3.4, y, 20, false, i === 1 ? 'Compute racks, delivered in two lots' : ''); row(L[i * 2 + 1], 3.4, y + 2.4, 20, true);
    row(L[i * 2 + 6], 17.2, y, c, false); row(L[i * 2 + 7], 17.2, y + 2.4, c, true);
    put('tray', 0, 0, { pts: [[3.4, y - 0.45], [30.6, y - 0.45]] });
  });
  put('tray', 0, 0, { pts: [[30.6, 25.35], [30.6, 10.3], [24, 10.3], [24, 7.2]], name: 'Main tray to the network room' });
  row('N', 19.6, 2.2, 10, true); row('M', 19.6, 5.4, 10, true);
  grid('ups', [1.8, 4, 6.2, 8.4], [1.9]); grid('ups', [1.8, 4, 6.2], [5.9]); grid('battery', [14], [1.6, 4, 6.4], { w: 6 });
  grid('cooling', [0.9], [14.5, 18.7, 22.9, 27.1], { ang: 90 }); grid('cooling', [6.3, 11.3, 20.3, 25.3], [32.4]);
  grid('desk', [34.6, 38.8], [13.5, 16.9], { w: 2.4 }); put('stairs', 34.2, 29.8, { w: 2.6, d: 5 }); put('lift', 39.1, 29.6, { w: 3, d: 3 });
  [4.8, 13.8, 22.8, 30.8, 37.8].forEach(function (x) { door(x, 9); }); [16.2, 36.8].forEach(function (x) { door(x, 11.6); }); door(32, 22.4, true); door(34, 25.3); door(41.67, 10.3, true); door(38, 0, false, 3);
  f = 2;
  room('it', 'Data hall 2', 0, 0, 26, 33.33); room('work', 'Offices', 26, 0, 15.67, 14); room('work', 'Meeting room', 26, 14, 15.67, 7); room('hall', '', 26, 21, 15.67, 12.33);
  row('P', 5, 6, 24, false); row('Q', 5, 8.4, 24, true); area('hot', 5, 7.2, 14.4, 1.2); grid('cooling', [0.9], [6, 12, 20], { ang: 90 }); put('label', 12, 20, { name: 'Space for later rows' });
  grid('desk', [29, 32, 35, 38], [3, 6, 9]); put('table', 33.8, 17.5, { w: 5 }); grid('wifi', [34, 13], [11.5]); put('stairs', 34.2, 29.8, { w: 2.6, d: 5 }); put('lift', 39.1, 29.6, { w: 3, d: 3 });
  door(26, 26, true); door(30, 14); door(30, 21);
  out.b4 = done();
  return out;
}

// ---- what the tool needs around it: state, undo and saving ----
class Host {
  constructor() { this.state = { mode: 'inside', inB: 'dc', inF: 1, inSel: [], inFly: '', inCopy: '', data: null, showCones: true }; this._undo = []; this._redo = []; this.drag = null; }
  setState(p, cb) { var n = typeof p === 'function' ? p(this.state) : p; if (n) { this.state = Object.assign({}, this.state, n); this.queueDraw(); } if (cb) cb(); }
  can() { return true; }
  findObj(o) { return this.state.data.buildings.filter(function (b) { return b.id === o.id; })[0] || null; }
  setData(fn) {
    var prev = this.state.data, nd = fn(prev);
    if (!nd || nd === prev) return;
    this.histNote(prev); this.setState({ data: nd }); this.queueSave();
  }
  // One drag, one text box being typed in, or several changes made by one click count as one step
  histNote(prev) {
    var ae = document.activeElement, typing = ae && (ae.tagName === 'TEXTAREA' || (ae.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|file)$/i.test(ae.type || ''))) ? ae : null;
    var tok = this.drag && this.drag.moved ? this.drag : typing, self = this;
    if (this._hTick || (tok && tok === this._hTok)) { this._hTok = tok; return; }
    this._hTick = true; setTimeout(function () { self._hTick = false; }, 0);
    this._hTok = tok; this._undo.push(prev); if (this._undo.length > 100) this._undo.shift(); this._redo = [];
  }
  histStep(back) {
    var from = back ? this._undo : this._redo, to = back ? this._redo : this._undo; if (!from.length) return;
    var cur = this.state.data, nd = from.pop(), by = function (l) { var o = {}; (l || []).forEach(function (i) { o[i.id] = i; }); return o; }, p = by(nd.buildings[0].inside), q = by(cur.buildings[0].inside), fl = [];
    Object.keys(p).concat(Object.keys(q)).forEach(function (id) { if (p[id] !== q[id]) fl.push((p[id] || q[id]).f); });
    to.push(cur); this._hTok = null;
    this.setState(Object.assign({ data: nd, inDraft: null }, fl.length && fl.indexOf(this.state.inF) < 0 ? { inF: fl[0], inSel: [] } : null)); this.queueSave();
  }
}
class Drawer extends Host {
  // ---- inside a building: one floor at a time, as a flat plan to draw on or in 3D (see js/inside.js and js/inside-3d.js) ----
  // state: inB (building), inF (floor), inSel (picked items), inV (the plan's view: z = pixels per metre, cx / cy = the metres in the middle;
  // null = the whole floor), in3 (3D on), inCam (its camera, null = the whole floor), inPlace (what is being added), inDraft, inFly, inHand
  inB() { var s = this.state; return s.mode === 'inside' && s.inB ? this.findObj({ t: 'b', id: s.inB }) : null; }
  inList(floor) { var b = this.inB(), f = floor || this.state.inF; return ((b && b.inside) || []).filter(function (i) { return i.f === f; }); }
  inPicked() { var on = {}; (this.state.inSel || []).forEach(function (id) { on[id] = true; }); return this.inList().filter(function (i) { return on[i.id]; }); }
  openInside(id, floor) {
    var b = this.findObj({ t: 'b', id: id }), s = this.state;
    if (!b) return;
    var drawn = (b.inside || []).map(function (i) { return i.f; }).sort(function (p, q) { return p - q; });
    if (!(s.mode === 'inside' && s.inB)) this._inBack = { mode: s.mode, sel: s.sel, editTab: s.editTab, map: s.data.activeMapId };
    cancelAnimationFrame(this._anim); this.drag = null; this._hTok = null;
    var self = this;
    this.setState({ mode: 'inside', inB: id, inF: floor || drawn[0] || 1, inSel: [], inV: null, inCam: null, inPlace: null, inDraft: null, inFly: '', inCopy: '', inAsk: false, viewOpen: false, placing: null, fly: '', dd: null, modal: null, guides: null }, function () {
      if (self._real) { self._real.dispose(); self._real = null; } // the campus isn't drawn now, so give its memory back
      try { var el = document.querySelector('[data-inview]'); if (el) el.focus({ preventScroll: true }); } catch (e) {}
    });
  }
  leaveInside() {
    var k = this._inBack || { mode: 'inside', sel: null }, ok = k.map === this.state.data.activeMapId && (k.mode !== 'edit' || this.can(k.editTab === 'traffic' || k.editTab === 'parking' ? 'layers' : 'map') || k.editTab === 'suggest');
    this._inBack = null; this.drag = null;
    this.setState({ mode: ok ? k.mode : 'inside', inB: null, sel: ok && k.sel && this.findObj(k.sel) ? k.sel : null, extra: [], editTab: k.editTab || this.state.editTab, inPlace: null, inDraft: null, inSel: [] });
  }
  inFloor(f) { this.setState({ inF: f, inSel: [], inDraft: null, inAsk: false, inCopy: '' }); }
  // Every change to the drawing goes through here, and so through setData
  inPatch(fn) {
    var id = this.state.inB;
    if (!this.can('inside') || !id) return;
    this.setData(function (d) {
      var hit = false, out = d.buildings.map(function (b) {
        if (b.id !== id) return b;
        var was = b.inside || [], now = fn(was);
        if (!now || now === was) return b;
        hit = true; return Object.assign({}, b, { inside: now.length ? now.slice(0, IN_MAX) : undefined });
      });
      return hit ? Object.assign({}, d, { buildings: out }) : d;
    });
  }
  // up: { id: changes }
  inUpdate(up) { this.inPatch(function (l) { return l.map(function (i) { return up[i.id] ? normInsideItem(Object.assign({}, i, up[i.id])) || i : i; }); }); }
  inAddItems(items) {
    var b = this.inB(), room = IN_MAX - ((b && b.inside) || []).length;
    items = items.map(normInsideItem).filter(Boolean);
    if (items.length > room) { this.setState({ toast: 'One building holds up to ' + IN_MAX + ' objects, so this doesn’t fit.' }); return; }
    this.inPatch(function (l) { return l.concat(items); });
    this.setState({ inSel: items.map(function (i) { return i.id; }) });
  }
  inDelete() { var on = {}; this.inPicked().forEach(function (i) { if (!i.lock) on[i.id] = true; }); this.inPatch(function (l) { return l.filter(function (i) { return !on[i.id]; }); }); this.setState({ inSel: [] }); }
  inCopies(items, dx, dy, floor) {
    return items.map(function (i) { var n = Object.assign({}, i, { id: uid('i'), f: floor, x: i.x + dx, y: i.y + dy, lock: undefined }); if (i.pts) n.pts = i.pts.map(function (p) { return [p[0] + dx, p[1] + dy]; }); return n; });
  }
  // The next free row name: A to Z, then AA and so on
  inRowName(extra) {
    var b = this.inB(), used = {}, i, name = function (n) { return (n >= 26 ? String.fromCharCode(64 + Math.floor(n / 26)) : '') + String.fromCharCode(65 + n % 26); };
    ((b && b.inside) || []).concat(extra || []).forEach(function (r) { if (r.k === 'racks') used[r.name] = true; });
    for (i = 0; i < 700; i++) if (!used[name(i)]) return name(i);
    return '';
  }
  inDuplicate() {
    var l = this.inPicked(); if (!l.length) return;
    var b = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity }, self = this, made = [];
    l.forEach(function (i) { var q = inBox(i); b.l = Math.min(b.l, q.l); b.r = Math.max(b.r, q.r); b.t = Math.min(b.t, q.t); b.b = Math.max(b.b, q.b); });
    var wide = b.r - b.l > b.b - b.t, gap = l.some(function (i) { return i.k === 'racks'; }) ? 1.2 : 0.2; // beside its longer side, an aisle away for racks
    this.inCopies(l, wide ? 0 : r2(b.r - b.l + gap), wide ? r2(b.b - b.t + gap) : 0, this.state.inF).forEach(function (i) { if (i.k === 'racks') i.name = self.inRowName(made); made.push(i); });
    this.inAddItems(made);
  }
  inPaste() {
    var c = this._inClip; if (!c) return;
    var same = c.b === this.state.inB && c.f === this.state.inF, d = same ? 0.6 * ++c.n : 0;
    this.inAddItems(this.inCopies(c.items, d, d, this.state.inF));
  }
  inTurn() {
    var up = {}, l = this.inPicked().filter(function (i) { return !i.lock; });
    if (!l.length) return;
    var b = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
    l.forEach(function (i) { var q = inBox(i); b.l = Math.min(b.l, q.l); b.r = Math.max(b.r, q.r); b.t = Math.min(b.t, q.t); b.b = Math.max(b.b, q.b); });
    var cx = (b.l + b.r) / 2, cy = (b.t + b.b) / 2, one = l.length === 1 && l[0].k !== 'tray';
    l.forEach(function (i) {
      var t = insideTurn([i], 0, 0)[0], x = one ? i.x : r2(cx - (i.y - cy)), y = one ? i.y : r2(cy + (i.x - cx));
      if (i.pts) t.pts = i.pts.map(function (p) { return [r2(cx - (p[1] - cy)), r2(cy + (p[0] - cx))]; });
      up[i.id] = Object.assign(t, { x: x, y: y, rev: t.rev });
    });
    this.inUpdate(up);
  }
  inLock() { var l = this.inPicked(), on = !l.every(function (i) { return i.lock; }), up = {}; l.forEach(function (i) { up[i.id] = { lock: on || undefined }; }); this.inUpdate(up); }
  inNudge(dx, dy) { var up = {}; this.inPicked().forEach(function (i) { if (!i.lock) up[i.id] = i.pts ? { pts: i.pts.map(function (p) { return [p[0] + dx, p[1] + dy]; }) } : { x: i.x + dx, y: i.y + dy }; }); this.inUpdate(up); }
  // More or fewer racks: the end where the counting starts stays where it is. end: 1 or -1 keeps that end instead.
  inRow(it, n, rw, end) {
    n = clamp(Math.round(n), 1, 200);
    var keep = end || (inRackNo(it, 0) === it.first ? -1 : 1), p = inAt(it, keep * it.n * it.rw / 2, 0), c = inAt(Object.assign({}, it, { x: p[0], y: p[1] }), -keep * n * rw / 2, 0);
    return { n: n, rw: rw, x: c[0], y: c[1] };
  }
  inCopyFloor() {
    var s = this.state, to = Number(s.inCopy), items = this.inList(), self = this;
    if (!to || !items.length) return;
    if (this.inList(to).length && !s.inAsk) { this.setState({ inAsk: true }); return; }
    var made = this.inCopies(items, 0, 0, to).map(normInsideItem);
    this.inPatch(function (l) { return l.filter(function (i) { return i.f !== to; }).concat(made); });
    this.setState({ toast: 'Copied to floor ' + to + '. Undo takes it back.' }); self.inFloor(to);
  }
  // ---- the view ----
  inWH() { var z = this.state.inSz; return z || [1000, 700]; }
  inFit() {
    var b = this.inB(), q = inWalls(b), s = this.inWH(), ph = s[0] < 620, ed = this.can('inside'), pad = ph ? [ed ? 76 : 12, ed ? 158 : 112, 12, 76] : [ed ? 160 : 80, 72, 24, 76];
    var aw = Math.max(80, s[0] - pad[0] - pad[2]), ah = Math.max(80, s[1] - pad[1] - pad[3]), z = Math.min(aw / q[0], ah / q[1], 60);
    return { z: z, cx: q[0] / 2 - (pad[0] + aw / 2 - s[0] / 2) / z, cy: q[1] / 2 - (pad[1] + ah / 2 - s[1] / 2) / z };
  }
  inView() { return this.state.inV || this.inFit(); }
  inCam3() { var s = this.inWH(), b = this.inB(), q = inWalls(b); return this.state.inCam || (this._in3d ? this._in3d.fit(-28, 48, q[0], q[1], s[0], s[1]) : { rot: -28, tilt: 48, dist: 70, tx: 0, tz: 0 }); }
  inPx(e) { var el = this._inEl; if (!el) return [0, 0]; var r = el.getBoundingClientRect(), f = r.width > 0 ? el.offsetWidth / r.width : 1; return [(e.clientX - r.left) * f, (e.clientY - r.top) * f]; }
  inPt(e) { var p = this.inPx(e), v = this.inView(), s = this.inWH(); return [v.cx + (p[0] - s[0] / 2) / v.z, v.cy + (p[1] - s[1] / 2) / v.z]; }
  inZoom(f, px) {
    var s = this.inWH();
    if (this.state.in3) { var c = this.inCam3(); this.setState({ inCam: Object.assign({}, c, { dist: clamp(c.dist / f, 3, 1500) }) }); return; }
    var v = this.inView(), z = clamp(v.z * f, 0.8, 160), p = px || [s[0] / 2, s[1] / 2], mx = v.cx + (p[0] - s[0] / 2) / v.z, my = v.cy + (p[1] - s[1] / 2) / v.z;
    this.setState({ inV: { z: z, cx: mx - (p[0] - s[0] / 2) / z, cy: my - (p[1] - s[1] / 2) / z } });
  }
  inShow3(on) { this.setState({ in3: on, inPlace: null, inDraft: null, inFly: '' }); try { window.localStorage.setItem('campus-it-readiness:inside3d', on ? '1' : ''); } catch (e) {} }
  // ---- adding ----
  inTool(t) { this.setState({ inPlace: t, inDraft: null, inSel: [], inFly: '' }); try { this._inEl.focus({ preventScroll: true }); } catch (e) {} }
  // The new item from a click (q null) or a drag from p to q
  inMake(tool, p, q) {
    var a = tool.split(':'), k = a[0], K = IN_KIND[k], s = this.state, b = this.inB(), W = inWalls(b), o = { id: s.inNewId || 'draft', f: s.inF, k: k, use: a[1], x: p[0], y: p[1], w: K.w, d: K.d, ang: 0 };
    var dx = q ? q[0] - p[0] : 0, dy = q ? q[1] - p[1] : 0, far = Math.max(Math.abs(dx), Math.abs(dy)) > 0.4, flat = Math.abs(dx) >= Math.abs(dy);
    if (k === 'racks') { o.n = 10; o.name = this.inRowName(); if (far) { var L = flat ? Math.abs(dx) : Math.abs(dy); o.n = Math.max(1, Math.round(L / 0.6)); o.ang = flat ? 0 : 90; var half = o.n * 0.3; if (flat) o.x = p[0] + (dx > 0 ? half : -half); else o.y = p[1] + (dy > 0 ? half : -half); } }
    else if (k === 'wall') { if (far) { if (flat) { o.w = Math.abs(dx); o.x = p[0] + dx / 2; } else { o.w = Math.abs(dy); o.y = p[1] + dy / 2; o.ang = 90; } } }
    else if (k === 'door') { var at = inDoorSpot(this.inList(), W[0], W[1], q ? q[0] : p[0], q ? q[1] : p[1], 1.5); if (at) { o.x = at.x; o.y = at.y; o.ang = at.ang; } else if (q) { o.x = q[0]; o.y = q[1]; } }
    else if (k === 'camera') { // drag to aim it; a click aims at the middle of its room
      var rm = q ? null : camRoom(this.inList(), { x: p[0], y: p[1], ang: 0 }), to = q && Math.hypot(dx, dy) > 0.4 ? q : rm ? [rm.x, rm.y] : [W[0] / 2, W[1] / 2];
      o.ang = Math.atan2(to[0] - p[0], p[1] - to[1]) * 180 / Math.PI; if (Math.abs(o.ang - Math.round(o.ang / 90) * 90) < 6) o.ang = Math.round(o.ang / 90) * 90;
      o.x = clamp(p[0], 0, W[0]); o.y = clamp(p[1], 0, W[1]); o.fov = 90; o.reach = 15;
    }
    else if (k === 'label') { o.name = 'Label'; if (q) { o.x = q[0]; o.y = q[1]; } }
    else if (k !== 'wifi' && k !== 'column' && Math.abs(dx) > 0.4 && Math.abs(dy) > 0.4) { o.w = Math.abs(dx); o.d = Math.abs(dy); o.x = p[0] + dx / 2; o.y = p[1] + dy / 2; }
    else { // a click: keep all of it inside the walls when it fits
      if (q) { o.x = q[0]; o.y = q[1]; }
      if (o.w <= W[0]) o.x = clamp(o.x, o.w / 2, W[0] - o.w / 2);
      if (o.d <= W[1]) o.y = clamp(o.y, o.d / 2, W[1] - o.d / 2);
    }
    return normInsideItem(o);
  }
  inSnap(p, free, skip) { // a point: to the lines on the floor, else to every 10 cm
    if (free) return [r2(p[0]), r2(p[1])];
    var b = this.inB(), q = inWalls(b), L = inLines(this.inList(), skip || {}, q[0], q[1]), near = 8 / this.inView().z, hx = inBest([p[0]], L.xs, near), hy = inBest([p[1]], L.ys, near);
    return [hx ? r2(hx.at) : Math.round(p[0] * 10) / 10, hy ? r2(hy.at) : Math.round(p[1] * 10) / 10, hx ? hx.at : null, hy ? hy.at : null];
  }
  inTrayEnd() {
    var d = this.state.inDraft, pts = d && d.pts || [], out = [];
    pts.forEach(function (p) { var l = out[out.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 0.05) out.push(p); });
    if (out.length > 1) this.inAddItems([{ id: uid('i'), f: this.state.inF, k: 'tray', pts: out }]);
    this.setState({ inDraft: null, inPlace: null });
  }
  // ---- pointer ----
  inDown(e) {
    var s = this.state, hit = function (q) { return e.target && e.target.closest ? e.target.closest(q) : null; }, px = this.inPx(e), ed = this.can('inside');
    this._hTok = null;
    if (e.button === 1 || e.button === 2) e.preventDefault();
    try { e.currentTarget.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId); } catch (x) {}
    var P = this._inPts = this._inPts || {};
    if (e.pointerType !== 'touch') P = this._inPts = {}; // only fingers come in pairs
    P[e.pointerId] = px;
    var ids = Object.keys(P);
    if (ids.length === 2) { // two fingers: zoom and slide
      var a = P[ids[0]], b = P[ids[1]];
      if (this.drag && this.drag.moved && this.drag.kind !== 'inpan' && this.drag.kind !== 'in3') return;
      this.drag = { kind: 'inpinch', moved: true, d0: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), m0: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v0: this.inView(), c0: s.in3 ? this.inCam3() : null };
      this.setState({ inDraft: s.inDraft && s.inDraft.pts ? s.inDraft : null });
      return;
    }
    var dr = { kind: 'inpan', x0: e.clientX, y0: e.clientY, p0: px, moved: false, v0: this.inView(), touch: e.pointerType === 'touch' };
    if (s.in3) { dr.kind = 'in3'; dr.c0 = this.inCam3(); dr.slide = e.button !== 0 || e.shiftKey || s.inHand || s.spaceHand; this.drag = dr; return; }
    var at = dr.at = this.inPt(e), id = hit('[data-ini]'), h = hit('[data-inh]');
    id = id ? id.getAttribute('data-ini') : '';
    if (e.button !== 0 || s.inHand || s.spaceHand) { this.drag = dr; return; }
    if (ed && s.inPlace === 'tray') {
      var q = this.inSnap(at, e.altKey), pts = (s.inDraft && s.inDraft.pts) || [], l = pts[pts.length - 1];
      if (l && !e.altKey) { if (Math.abs(q[0] - l[0]) < Math.abs(q[1] - l[1]) * 0.12) q[0] = l[0]; if (Math.abs(q[1] - l[1]) < Math.abs(q[0] - l[0]) * 0.12) q[1] = l[1]; }
      this.setState({ inDraft: { pts: pts.concat([[q[0], q[1]]]) } }); this.drag = null; return;
    }
    if (ed && s.inPlace) { dr.kind = 'inplace'; dr.a = this.inSnap(at, e.altKey); this.drag = dr; this.setState({ inDraft: { it: this.inMake(s.inPlace, dr.a, null) } }); return; }
    var multi = e.shiftKey || e.metaKey || e.ctrlKey, on = (s.inSel || []).indexOf(id) >= 0, it = id ? this.inList().filter(function (i) { return i.id === id; })[0] : null;
    if (ed && h) { var o = this.inPicked()[0]; if (o && !o.lock) { dr.kind = 'inhandle'; dr.h = h.getAttribute('data-inh'); dr.it0 = o; this.drag = dr; return; } }
    dr.id = id;
    if (!ed) { this.drag = dr; return; }
    if (it && multi) { this.setState({ inSel: on ? s.inSel.filter(function (x) { return x !== id; }) : (s.inSel || []).concat([id]) }); this.drag = null; return; }
    // A room covers the floor, so dragging one that isn't picked draws a box around things instead
    if (it && (on || (it.k !== 'room' && !dr.touch) || (dr.touch && on))) {
      if (!on) this.setState({ inSel: [id] });
      var list = (on ? this.inPicked() : [it]).filter(function (i) { return !i.lock; });
      dr.click = id; if (!list.length) { this.drag = dr; return; }
      var bx = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity }, skip = {}, w = inWalls(this.inB());
      list.forEach(function (i) { var k = inBox(i); skip[i.id] = true; bx.l = Math.min(bx.l, k.l); bx.r = Math.max(bx.r, k.r); bx.t = Math.min(bx.t, k.t); bx.b = Math.max(bx.b, k.b); });
      dr.kind = 'inmove'; dr.list = list; dr.box = bx; dr.lines = inLines(this.inList(), skip, w[0], w[1]);
    } else if (!dr.touch) { dr.kind = 'inbox'; dr.add = multi; dr.base = multi ? s.inSel || [] : []; }
    this.drag = dr;
  }
  inMove(e) {
    var P = this._inPts || {}, dr = this.drag, s = this.state, z, up = {}, p, self = this;
    if (P[e.pointerId]) P[e.pointerId] = this.inPx(e);
    if (!dr) { if (s.inPlace === 'tray' && s.inDraft && s.inDraft.pts) { p = this.inSnap(this.inPt(e), e.altKey); this.setState({ inDraft: { pts: s.inDraft.pts, to: [p[0], p[1]] } }); } return; }
    if (dr.kind === 'inpinch') {
      var ids = Object.keys(P); if (ids.length < 2) return;
      var a = P[ids[0]], b = P[ids[1]], f = Math.hypot(a[0] - b[0], a[1] - b[1]) / dr.d0, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], sz = this.inWH();
      if (dr.c0) { this.setState({ inCam: this.inSlide(Object.assign({}, dr.c0, { dist: clamp(dr.c0.dist / f, 3, 1500) }), m[0] - dr.m0[0], m[1] - dr.m0[1]) }); return; }
      z = clamp(dr.v0.z * f, 0.8, 160);
      var gx = dr.v0.cx + (dr.m0[0] - sz[0] / 2) / dr.v0.z, gy = dr.v0.cy + (dr.m0[1] - sz[1] / 2) / dr.v0.z;
      this.setState({ inV: { z: z, cx: gx - (m[0] - sz[0] / 2) / z, cy: gy - (m[1] - sz[1] / 2) / z } }); return;
    }
    var dx = e.clientX - dr.x0, dy = e.clientY - dr.y0;
    if (!dr.moved && Math.abs(dx) + Math.abs(dy) < (dr.touch ? 8 : 4)) return;
    dr.moved = true;
    if (dr.kind === 'in3') { this.setState({ inCam: dr.slide ? this.inSlide(dr.c0, dx, dy) : Object.assign({}, dr.c0, { rot: dr.c0.rot - dx * 0.35, tilt: clamp(dr.c0.tilt + dy * 0.3, 8, 90) }) }); return; }
    if (dr.kind === 'inpan') { this.setState({ inV: { z: dr.v0.z, cx: dr.v0.cx - dx / dr.v0.z, cy: dr.v0.cy - dy / dr.v0.z } }); return; }
    p = this.inPt(e);
    if (dr.kind === 'inplace') { var q = this.inSnap(p, e.altKey); this.setState({ inDraft: { it: this.inMake(s.inPlace, dr.a, q) } }); return; }
    if (dr.kind === 'inbox') { this.setState({ inMarq: { l: Math.min(dr.at[0], p[0]), r: Math.max(dr.at[0], p[0]), t: Math.min(dr.at[1], p[1]), b: Math.max(dr.at[1], p[1]), cross: p[0] < dr.at[0] } }); return; }
    if (dr.kind === 'inmove') {
      var mx = p[0] - dr.at[0], my = p[1] - dr.at[1], k = dr.box, near = 8 / this.inView().z, gd = {}, one = dr.list[0], w = inWalls(this.inB());
      if (dr.list.length === 1 && one.k === 'door' && !e.altKey) { var sp = inDoorSpot(this.inList(), w[0], w[1], one.x + mx, one.y + my, Math.max(0.8, near * 2)); if (sp) { up[one.id] = { x: sp.x, y: sp.y, ang: sp.ang }; this.inUpdate(up); this.setState({ inGuide: null }); return; } }
      if (!e.altKey) {
        var hx = inBest([k.l + mx, (k.l + k.r) / 2 + mx, k.r + mx], dr.lines.xs, near), hy = inBest([k.t + my, (k.t + k.b) / 2 + my, k.b + my], dr.lines.ys, near);
        if (hx) { mx += hx.d; gd.x = hx.at; } else mx = Math.round((k.l + mx) * 10) / 10 - k.l;
        if (hy) { my += hy.d; gd.y = hy.at; } else my = Math.round((k.t + my) * 10) / 10 - k.t;
      }
      dr.list.forEach(function (i) { up[i.id] = i.pts ? { pts: i.pts.map(function (c) { return [c[0] + mx, c[1] + my]; }) } : { x: i.x + mx, y: i.y + my }; });
      this.inUpdate(up); this.setState({ inGuide: gd }); return;
    }
    if (dr.kind === 'inhandle') {
      var it = dr.it0, h = dr.h.split(':'), skip = {}; skip[it.id] = true;
      if (it.k === 'camera') { // a: aim and reach, f: how wide it sees
        var to = Math.atan2(p[0] - it.x, it.y - p[1]) * 180 / Math.PI, far = Math.hypot(p[0] - it.x, p[1] - it.y);
        if (h[0] === 'a') { if (!e.altKey) to = Math.round(to / 5) * 5; up[it.id] = { ang: to, reach: Math.max(1, Math.round(far * 2) / 2) }; }
        else { var off = Math.abs(((to - it.ang) % 360 + 540) % 360 - 180); up[it.id] = { fov: clamp(Math.round(off * 2 / 5) * 5, 10, 360) }; }
        this.inUpdate(up); return;
      }
      // from where the handle's own point is, not from where it was grabbed
      var S0 = inSize(it), a0 = h[0] === 'e' ? inAt(it, Number(h[1]) * S0[0] / 2, 0) : h[0] === 'c' ? inAt(it, Number(h[1]) * S0[0] / 2, Number(h[2]) * S0[1] / 2) : null;
      if (a0) p = [p[0] - dr.at[0] + a0[0], p[1] - dr.at[1] + a0[1]];
      var c = this.inSnap(p, e.altKey || (it.ang || 0) % 90 !== 0, skip), S = inSize(it), sx = Number(h[1]), r = (it.ang || 0) * Math.PI / 180;
      var guide = { x: c[2] == null ? undefined : c[2], y: c[3] == null ? undefined : c[3] };
      if (h[0] === 'p' || h[0] === 'm') {
        var pts = it.pts.map(function (t) { return t.slice(); });
        if (h[0] === 'm') pts.splice(sx + 1, 0, [c[0], c[1]]); else pts[sx] = [c[0], c[1]];
        up[it.id] = { pts: pts };
      } else if (h[0] === 'e') {
        var fix = inAt(it, -sx * S[0] / 2, 0), vx = c[0] - fix[0], vy = c[1] - fix[1], along = (vx * Math.cos(r) + vy * Math.sin(r)) * sx;
        if (it.k === 'racks') { up[it.id] = this.inRow(it, along / it.rw, it.rw, -sx); guide = null; }
        else {
          var ang = it.ang || 0;
          if (it.k === 'wall') { ang = Math.atan2(vy * sx, vx * sx) * 180 / Math.PI; var sq = Math.round(ang / 90) * 90; if (!e.altKey && Math.abs(ang - sq) < 5) ang = sq; r = ang * Math.PI / 180; along = Math.hypot(vx, vy) * Math.max(0.05, Math.cos(Math.atan2(vy * sx, vx * sx) - r)); }
          var wl = Math.max(0.3, r2(along)); up[it.id] = { w: wl, ang: inAng(ang), x: fix[0] + Math.cos(r) * sx * wl / 2, y: fix[1] + Math.sin(r) * sx * wl / 2 };
        }
      } else {
        var sy = Number(h[2]), F = inAt(it, -sx * S[0] / 2, -sy * S[1] / 2), ux = c[0] - F[0], uy = c[1] - F[1];
        var nw = Math.max(0.3, r2((ux * Math.cos(r) + uy * Math.sin(r)) * sx)), nd = Math.max(0.2, r2((-ux * Math.sin(r) + uy * Math.cos(r)) * sy)), C = inAt(Object.assign({}, it, { x: F[0], y: F[1] }), sx * nw / 2, sy * nd / 2);
        up[it.id] = { w: nw, d: nd, x: C[0], y: C[1] };
      }
      self.inUpdate(up); this.setState({ inGuide: guide });
    }
  }
  // Slide along the floor in 3D
  inSlide(c, dx, dy) {
    var k = 2 * Math.tan(14 * Math.PI / 180) * c.dist / this.inWH()[1], r = c.rot * Math.PI / 180, a = -dx * k, b = -dy * k / Math.max(0.3, Math.sin(c.tilt * Math.PI / 180));
    return Object.assign({}, c, { tx: c.tx + a * Math.cos(r) + b * Math.sin(r), tz: c.tz - a * Math.sin(r) + b * Math.cos(r) });
  }
  inUp(e) {
    var dr = this.drag, s = this.state, P = this._inPts || {};
    delete P[e.pointerId];
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (x) {}
    if (!dr) return;
    if (dr.kind === 'inpinch') { if (!Object.keys(P).length) this.drag = null; return; }
    this.drag = null;
    if (s.inGuide) this.setState({ inGuide: null });
    if (e.type === 'pointercancel') { this.setState({ inDraft: null, inMarq: null }); return; }
    if (dr.kind === 'in3') {
      if (dr.moved || !this._in3d) return;
      var z = this.inWH(), id3 = this._in3d.pick(dr.p0[0], dr.p0[1], z[0], z[1]); this.setState({ inSel: id3 ? [id3] : [] }); return;
    }
    if (dr.kind === 'inplace') {
      var it = this.inMake(s.inPlace, dr.a, dr.moved ? this.inSnap(this.inPt(e), e.altKey) : null);
      if (it) { it.id = uid('i'); this._hTick = false; this.inAddItems([it]); }
      this.setState({ inDraft: null, inPlace: e.shiftKey ? s.inPlace : null }); return;
    }
    if (dr.kind === 'inbox') {
      var m = s.inMarq; this.setState({ inMarq: null });
      if (dr.moved && m) {
        var hits = dr.base.slice();
        this.inList().forEach(function (i) { var b = inBox(i), touch = b.l < m.r && b.r > m.l && b.t < m.b && b.b > m.t, all = b.l >= m.l && b.r <= m.r && b.t >= m.t && b.b <= m.b; if ((m.cross && i.k !== 'room' ? touch : all) && hits.indexOf(i.id) < 0) hits.push(i.id); });
        this.setState({ inSel: hits }); return;
      }
    }
    if (!dr.moved && dr.kind !== 'inhandle') this.setState({ inSel: dr.id && (dr.kind !== 'inpan' || !s.inHand) ? [dr.id] : dr.kind === 'inmove' ? s.inSel : [] });
  }
  inWheel(e) {
    if (e.target && e.target.closest && e.target.closest('[data-ov]')) return;
    e.preventDefault(); this.inZoom(Math.exp(-e.deltaY * 0.0015), this.inPx(e));
  }
  inKey(e) {
    var s = this.state, t = e.target, tag = t && t.tagName, k = e.key, lk = String(k).toLowerCase(), mod = e.metaKey || e.ctrlKey, ed = this.can('inside');
    if (s.mode !== 'inside' || !s.inB || s.modal || tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !/^(checkbox|radio|button)$/i.test(t.type || ''))) return;
    if (tag === 'BUTTON' && (k === ' ' || k === 'Enter')) return;
    if (k === 'Escape') { if (s.inDraft || s.inPlace || s.inFly) this.setState({ inDraft: null, inPlace: null, inFly: '' }); else if ((s.inSel || []).length) this.setState({ inSel: [] }); else this.leaveInside(); return; }
    if (k === ' ') { e.preventDefault(); if (!s.spaceHand) this.setState({ spaceHand: true }); return; }
    if (!mod && !e.altKey && (lk === 'v' || lk === 'h')) { this.setState({ inHand: lk === 'h' }); return; }
    if (!ed) return;
    if (k === 'Enter' && s.inPlace === 'tray') { e.preventDefault(); this.inTrayEnd(); return; }
    if (mod && lk === 'v' && this._inClip) { e.preventDefault(); this.inPaste(); return; }
    if (mod && lk === 'a' && !s.in3) { e.preventDefault(); this.setState({ inSel: this.inList().map(function (i) { return i.id; }) }); return; }
    var l = this.inPicked(); if (!l.length) return;
    if (mod && lk === 'c') { e.preventDefault(); this._inClip = { items: l, b: s.inB, f: s.inF, n: 0 }; this.setState({ toast: l.length + (l.length === 1 ? ' object' : ' objects') + ' copied. Paste (Ctrl/Cmd+V) works on any floor.' }); return; }
    if (mod && lk === 'd') { e.preventDefault(); this.inDuplicate(); return; }
    if (mod) return;
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); this.inDelete(); return; }
    var st = e.shiftKey ? 1 : 0.1, mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[k];
    if (mv) { e.preventDefault(); this.inNudge(mv[0], mv[1]); }
  }
  // ---- after every drawing: size, mouse wheel, and the 3D picture ----
  syncInside() {
    var el = null, self = this, s = this.state;
    if (s.mode === 'inside' && s.inB) try { el = document.querySelector('[data-inview]'); } catch (e) { el = null; }
    if (el !== this._inEl) {
      if (this._inEl) this._inEl.removeEventListener('wheel', this._inWh);
      if (this._inRo) this._inRo.disconnect();
      this._inEl = el; this._inPts = {};
      if (el) {
        this._inWh = this._inWh || function (e) { self.inWheel(e); };
        el.addEventListener('wheel', this._inWh, { passive: false });
        var size = function () { var z = self.state.inSz || [0, 0]; if (el.isConnected && el.clientWidth && (z[0] !== el.clientWidth || z[1] !== el.clientHeight)) self.setState({ inSz: [el.clientWidth, el.clientHeight] }); };
        if (window.ResizeObserver) { this._inRo = new ResizeObserver(size); this._inRo.observe(el); }
        size();
      }
    }
    var cv = el && s.in3 ? el.querySelector('canvas') : null, b = this.inB();
    if (!cv || !b) { if (this._in3d) { this._in3d.dispose(); this._in3d = null; } return; }
    if (this._in3d && this._in3d.canvas !== cv) { this._in3d.dispose(); this._in3d = null; }
    try {
      if (!this._in3d) { this._in3d = makeInside3d(window.THREE, cv); this._in3k = null; }
      var W = inWalls(b), z = this.inWH(), on = {}; (s.inSel || []).forEach(function (id) { on[id] = true; });
      var key = [b.inside, s.inF, W[0], W[1], (s.inSel || []).join()], was = this._in3k, same = was && key.every(function (v, i) { return v === was[i]; });
      if (!same) { this._in3d.sync(this.inList(), W[0], W[1], on); this._in3k = key; }
      var c = this.inCam3(), ck = JSON.stringify([c, z]);
      if (same && ck === this._in3c) return;
      this._in3c = ck; this._in3d.draw(c, z[0], z[1]);
      // names stand above their rooms and rows. One that would cover an earlier one is left out.
      var took = [], by = {}; this.inList().forEach(function (i) { by[i.id] = i; });
      Array.prototype.forEach.call(el.querySelectorAll('[data-i3l]'), function (t) {
        var i = by[t.getAttribute('data-i3l')], p = i && self._in3d.at(i.x, i.y, i.k === 'room' ? 1.4 : (IN_KIND[i.k].h || 1) + 0.5, z[0], z[1]), w = t.offsetWidth / 2 + 3, h = t.offsetHeight / 2 + 2;
        var hide = !p || p[0] < 0 || p[1] < 0 || p[0] > z[0] || p[1] > z[1] || took.some(function (q) { return Math.abs(q[0] - p[0]) < q[2] + w && Math.abs(q[1] - p[1]) < q[3] + h; });
        t.style.visibility = hide ? 'hidden' : 'visible';
        if (hide) return;
        took.push([p[0], p[1], w, h]); t.style.transform = 'translate(-50%,-50%) translate(' + Math.round(p[0]) + 'px,' + Math.round(p[1]) + 'px)';
      });
    } catch (err) {
      try { if (this._in3d) this._in3d.dispose(); } catch (e2) {}
      this._in3d = null; this.setState({ in3: false, toast: '3D doesn’t work in this browser, so the flat plan is shown.' });
    }
  }
  // ---- what the html files show, as nt ----
  inVals() {
    var self = this, s = this.state, d = s.data, b = this.inB(), ed = this.can('inside'), on = s.mode === 'inside', o = { on: on, view: !!b, out: !b, list: on && !b, can: ed, nav: ed, seg: 'seg' + (on ? ' on' : ''), go: function () { self.setMode('inside'); }, notCan: !ed };
    var drawn = function (x) { var f = {}, n = (x.inside || []).length; (x.inside || []).forEach(function (i) { f[i.f] = true; }); var c = Object.keys(f).length; return { n: n, c: c, text: !n ? 'Nothing drawn yet' : c + ' of ' + Math.max(inFloors(x), c) + (Math.max(inFloors(x), c) === 1 ? ' floor' : ' floors') + ' drawn' }; };
    var pick = on ? null : s.sel && s.sel.t === 'b' ? this.findObj(s.sel) : null; // the button on a building's panel
    o.has = !!pick; o.hint = pick ? drawn(pick).text : ''; o.open = function () { if (pick) self.openInside(pick.id); };
    if (o.list) {
      var q = String(s.inFind || '').trim().toLowerCase(), rows = d.buildings.map(function (x) { var w = drawn(x); return { id: x.id, code: x.code, name: x.name, sub: x.type + ' · ' + w.text, n: w.n, pick: function () { self.openInside(x.id); } }; });
      rows = rows.filter(function (r) { return !q || (r.code + ' ' + r.name).toLowerCase().indexOf(q) >= 0; }).sort(function (x, y) { return (y.n > 0) - (x.n > 0); });
      Object.assign(o, { rows: rows, none: !rows.length, find: s.inFind || '', setFind: function (e) { self.setState({ inFind: e.target.value }); }, listHint: ed ? 'Pick a building here or on the map to draw what is inside.' : 'Pick a building here or on the map to look inside.' });
    }
    if (!b) return o;
    var W = inWalls(b), items = this.inList(), f = s.inF, FL = mapFloors(b), nf = FL.length, sz = this.inWH(), v = this.inView(), z = v.z, sel = this.inPicked(), one = sel.length === 1 ? sel[0] : null, picked = {}, ph = sz[0] < 620;
    sel.forEach(function (i) { picked[i.id] = true; });
    o.plan = !s.in3; o.is3 = !!s.in3; o.segPlan = s.in3 ? '' : 'on'; o.seg3 = s.in3 ? 'on' : ''; o.show2 = function () { self.inShow3(false); }; o.show3 = function () { self.inShow3(true); };
    o.name = b.name || b.code || 'Building'; o.sub = nf + (nf === 1 ? ' floor · ' : ' floors · ') + W[0] + ' × ' + W[1] + ' m'; o.floorText = 'Floor ' + f; 
    o.back = function () { self.leaveInside(); }; o.all = function () { self._inBack = null; self.setState({ inB: null, inSel: [], inPlace: null, inDraft: null }); };
    o.cls = 'inview' + (s.inPlace ? ' placing' : s.inHand || s.spaceHand || !ed || s.in3 ? ' hand' : '') + (ed && !s.in3 ? ' ed' : '');
    o.down = function (e) { self.inDown(e); }; o.move = function (e) { self.inMove(e); }; o.up = function (e) { self.inUp(e); }; o.dbl = function () { if (s.inPlace === 'tray') self.inTrayEnd(); };
    // floors, the highest first; one that has a drawing but isn't in the building any more stays reachable
    var fl = [], extra = {}, i; fl = FL.slice().reverse();
    (b.inside || []).forEach(function (x) { if (FL.indexOf(x.f) < 0) extra[x.f] = true; });
    var ex = Object.keys(extra).map(Number).sort(function (p, q) { return q - p; }); fl = ex.concat(fl);
    if (fl.indexOf(f) < 0) fl.unshift(f);
    o.floors = (ph ? fl.slice().reverse() : fl).map(function (n) { return { n: n, on: n === f, cls: (n === f ? 'on' : '') + (FL.indexOf(n) < 0 ? ' lost' : ''), title: 'Floor ' + n, pick: function () { self.inFloor(n); } }; });
    o.fewFloors = fl.length <= (ph ? 3 : 7); o.manyFloors = !o.fewFloors; o.floor = String(f); o.setFloor = function (e) { self.inFloor(Number(e.target.value)); };
    o.zin = function () { self.inZoom(1.3); }; o.zout = function () { self.inZoom(1 / 1.3); }; o.zfit = function () { self.setState({ inV: null, inCam: null }); };
    o.handCls = s.inHand ? 'on' : ''; o.arrowCls = s.inHand ? '' : 'on'; o.setHand = function () { self.setState({ inHand: true, inPlace: null, inDraft: null }); }; o.setArrow = function () { self.setState({ inHand: false }); };
    o.empty = !items.length && !s.inDraft; o.emptyText = ed ? 'Nothing is drawn on floor ' + f + ' yet. Start with the rooms on the left.' : 'Nothing is drawn on floor ' + f + ' yet.';
    if (o.plan) {
      var X = function (x) { return r1(sz[0] / 2 + (x - v.cx) * z); }, Y = function (y) { return r1(sz[1] / 2 + (y - v.cy) * z); };
      o.w = sz[0]; o.h = sz[1]; o.tf = 'translate(' + X(0) + ' ' + Y(0) + ') scale(' + Math.round(z * 1000) / 1000 + ')';
      o.wall = inRect(-0.17, -0.17, W[0] + 0.34, W[1] + 0.34); o.floorRect = inRect(0, 0, W[0], W[1]);
      var gs = z > 9 ? 1 : z > 2.2 ? 5 : 20, g = '', k; if (ed) { for (k = gs; k < W[0]; k += gs) g += 'M' + k + ' 0V' + W[1]; for (k = gs; k < W[1]; k += gs) g += 'M0 ' + k + 'H' + W[0]; } o.grid = g;
      var memo = this._inMemo = this._inMemo || new WeakMap(), all = s.inDraft && s.inDraft.it ? items.concat([s.inDraft.it]) : items, texts = [], names = [];
      if (s.inDraft && s.inDraft.pts) { var dp = s.inDraft.pts.concat(s.inDraft.to ? [s.inDraft.to] : []); if (dp.length > 1) { var dt = normInsideItem({ id: 'draft', f: f, k: 'tray', pts: dp }); if (dt) all = items.concat([dt]); } o.dots = s.inDraft.pts.map(function (p) { return { x: p[0], y: p[1], r: 5 / z }; }); }
      var order = all.map(function (it, n) { return [IN_KIND[it.k].layer, n, it]; }).sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
      var text = function (x, y, t, px, col, more) { texts.push({ x: r2(x), y: r2(y), t: t, st: 'font-size:' + Math.round(px / z * 1000) / 1000 + 'px;fill:' + col + ';' + (more || '') }); };
      o.lost = 0;
      o.items = order.map(function (r) {
        var it = r[2], p = !!picked[it.id], bad = inIsOut(it, W[0], W[1]), key = (p ? 1 : 0) + (bad ? 2 : 0), m = memo.get(it); if (bad && it.id !== 'draft') o.lost++;
        if (!m) memo.set(it, m = {});
        if (!m[key]) m[key] = inParts(it, p, bad);
        var S = inSize(it), q = inBox(it), nm = it.k === 'room' ? it.name || (it.use === 'other' ? '' : IN_USE[it.use][0]) : it.name || '', wide = (q.r - q.l) * z, tall = (q.b - q.t) * z;
        if (it.k === 'room' && nm) { var px = Math.min(ph ? 11 : 13, wide / nm.length / 0.58); if (px >= 8.5 && tall > px * 1.5) text(it.x, q.t + (px * 1.15 + 4) / z, nm, px, IN_USE[it.use][2], 'font-weight:600;paint-order:stroke;stroke-width:' + r2(3 / z) + 'px;stroke:' + IN_USE[it.use][1]); }
        else if (it.k === 'racks') {
          var a = inRackNo(it, 0) === it.first ? -1 : 1, e = inAt(it, a * (S[0] / 2 + 10 / z), 0);
          if (nm && it.rd * z > 9.5) text(e[0], e[1] + 4 / z, nm, clamp(it.rd * z * 0.7, 9, 14), p ? '#1D4ED8' : '#0E1726', 'font-weight:700;' + (Math.abs(Math.sin((it.ang || 0) * Math.PI / 180)) > 0.5 ? '' : e[0] < it.x ? 'text-anchor:end' : 'text-anchor:start'));
          if (it.rw * z > 19) for (var j = 0; j < it.n; j++) { var c = inAt(it, -S[0] / 2 + (j + 0.5) * it.rw, 0); if (X(c[0]) > -20 && X(c[0]) < sz[0] + 20 && Y(c[1]) > -20 && Y(c[1]) < sz[1] + 20) text(c[0], c[1] + 3.5 / z, String(inRackNo(it, j)), Math.min(11, it.rw * z * 0.45), '#FFFFFF'); }
        } else if (it.k === 'label') text(it.x, it.y + 4.5 / z, nm || 'Label', 13, p ? '#1D4ED8' : bad ? '#B42318' : '#344054', 'font-weight:600');
        else if ((it.k === 'hot' || it.k === 'cold') && wide > 90 && tall > 13) text(it.x, it.y + 4 / z, nm || IN_KIND[it.k].label, 11, IN_KIND[it.k].line);
        else if (nm && it.k !== 'tray' && wide > nm.length * 6 && tall > 13) text(it.x, it.y + 4 / z, nm, 11, '#344054');
        return { id: it.id, cls: 'ini' + (p ? ' sel' : '') + (it.k === 'room' ? ' rm' : '') + (it.lock ? ' lk' : '') + (it.id === 'draft' ? ' draft' : ''), tf: 'translate(' + it.x + ' ' + it.y + ')' + (it.ang ? ' rotate(' + it.ang + ')' : ''), parts: m[key] };
      });
      o.texts = texts;
      // frames around what is picked, and handles on a single one
      o.frames = sel.map(function (it) { if (it.k === 'tray') return { d: '', tf: '' }; var S = inSize(it); return { d: inRect(-S[0] / 2 - 2 / z, -S[1] / 2 - 2 / z, S[0] + 4 / z, S[1] + 4 / z), tf: 'translate(' + it.x + ' ' + it.y + ')' + (it.ang ? ' rotate(' + it.ang + ')' : '') }; });
      o.hnd = [];
      if (ed && one && !one.lock && !s.inPlace) {
        var sh = IN_KIND[one.k].shape, S1 = inSize(one), put = function (key, p, cls, title) { o.hnd.push({ k: key, st: 'left:' + X(p[0]) + 'px;top:' + Y(p[1]) + 'px', cls: 'inh ' + cls, title: title }); };
        if (sh === 'cam') { var A = one.ang * Math.PI / 180, H = one.fov * Math.PI / 360, pt = function (a, l) { return [one.x + Math.sin(a) * l, one.y - Math.cos(a) * l]; }; put('a', pt(A, one.reach), 'round', 'Drag to aim it and set how far it sees'); if (one.fov < 350) { put('f:-1', pt(A - H, Math.min(one.reach * 0.55, 6)), 'mid turn', 'Drag to change how wide it sees'); put('f:1', pt(A + H, Math.min(one.reach * 0.55, 6)), 'mid turn', 'Drag to change how wide it sees'); } }
        else if (sh === 'path') { one.pts.forEach(function (p, n) { put('p:' + n, p, 'round', 'Drag to move this corner'); if (n) put('m:' + (n - 1), [(p[0] + one.pts[n - 1][0]) / 2, (p[1] + one.pts[n - 1][1]) / 2], 'mid', 'Drag to add a corner'); }); }
        else if (sh === 'row' || sh === 'line') [-1, 1].forEach(function (n) { put('e:' + n, inAt(one, n * (S1[0] / 2 + 3 / z), 0), 'round', sh === 'row' ? 'Drag to add or remove racks' : 'Drag to change the length'); });
        else if (sh !== 'text') [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (n) { put('c:' + n[0] + ':' + n[1], inAt(one, n[0] * S1[0] / 2, n[1] * S1[1] / 2), 'sq', 'Drag to resize'); });
      }
      if (s.inMarq) { var M = s.inMarq; o.hasMarq = true; o.marqCls = 'marquee' + (M.cross ? ' cross' : ''); o.marq = 'left:' + X(M.l) + 'px;top:' + Y(M.t) + 'px;width:' + r1((M.r - M.l) * z) + 'px;height:' + r1((M.b - M.t) * z) + 'px'; }
      var gd = s.inGuide || {}; o.gx = gd.x === undefined ? '' : 'M' + r2(gd.x) + ' -2V' + (W[1] + 2); o.gy = gd.y === undefined ? '' : 'M-2 ' + r2(gd.y) + 'H' + (W[0] + 2);
      // size of what is picked or being drawn, and its toolbar
      var big = s.inDraft && s.inDraft.it || one, moving = this.drag && this.drag.moved && this.drag.kind !== 'inpan';
      if (ed && big && big.k !== 'label' && big.k !== 'tray' && big.k !== 'camera') { var bb = inBox(big), sz1 = inSize(big); o.size = (big.k === 'racks' ? big.n + (big.n === 1 ? ' rack · ' : ' racks · ') : '') + (Math.round(sz1[0] * 10) / 10) + ' × ' + (Math.round(sz1[1] * 10) / 10) + ' m'; o.sizeSt = 'left:' + X((bb.l + bb.r) / 2) + 'px;top:' + clamp(Y(bb.b) + 8, 60, sz[1] - 80) + 'px'; }
      o.hasSize = !!o.size;
      if (ed && sel.length && !s.inPlace && !moving) {
        var sb = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity }; sel.forEach(function (it) { var q = inBox(it); sb.l = Math.min(sb.l, q.l); sb.r = Math.max(sb.r, q.r); sb.t = Math.min(sb.t, q.t); sb.b = Math.max(sb.b, q.b); });
        var half = ph ? 92 : 180, below = Y(sb.b) + 34, lk = sel.every(function (i) { return i.lock; });
        o.hasBar = true; o.barSt = 'left:' + clamp(X((sb.l + sb.r) / 2), half + (ph ? 72 : 98), Math.max(half + (ph ? 72 : 98), sz[0] - half - 8)) + 'px;top:' + (below + 46 < sz[1] - 10 ? Math.max(ph ? 112 : 64, below) : Math.max(ph ? 112 : 64, Math.min(sz[1] - 120, Y(sb.t) - 52))) + 'px';
        o.dup = function () { self.inDuplicate(); }; o.turn = function () { self.inTurn(); }; o.lock = function () { self.inLock(); }; o.lockLabel = lk ? 'Unlock' : 'Lock'; o.del = function () { self.inDelete(); }; o.unlocked = !lk; o.canTurn = !lk && !(one && (one.k === 'label' || one.k === 'door'));
      }
      var nice = [0.5, 1, 2, 5, 10, 20, 50, 100, 200], L = nice[0]; nice.forEach(function (n) { if (n * z <= 130) L = n; }); o.sbPx = Math.round(L * z); o.sbLabel = L + ' m';
      if (ed) {
        o.rail = [{ label: 'Select', icon: 'M5 3l6.5 16 2.2-6.3L20 10.5z', cls: !s.inPlace && !s.inFly ? 'on' : '', on: !s.inPlace && !s.inFly, pick: function () { self.setState({ inPlace: null, inDraft: null, inFly: '', inHand: false }); } }].concat(IN_ADD.map(function (g) {
          var act = s.inFly === g.key || g.items.indexOf(s.inPlace) >= 0;
          return { label: g.label, icon: g.icon, cls: act ? 'on' : '', on: act, pick: function () { if (g.items.length === 1) { self.setState({ inFly: '' }); self.inTool(g.items[0]); } else self.setState({ inFly: s.inFly === g.key ? '' : g.key, inPlace: null, inDraft: null }); } };
        }));
        var G = IN_ADD.filter(function (g) { return g.key === s.inFly; })[0];
        o.fly = !!G; o.flyTitle = G ? G.label : ''; o.flyClose = function () { self.setState({ inFly: '' }); };
        o.flyItems = G ? G.items.map(function (t) { var a = t.split(':'), c = a[1] ? IN_USE[a[1]][1] : IN_KIND[a[0]].fill || '#FFFFFF'; return { label: inToolName(t), cls: 'btn' + (s.inPlace === t ? ' primary' : ''), sw: 'background:' + (c === 'none' ? '#F6E1CC' : c) + ';border:1px solid ' + (a[1] ? IN_USE[a[1]][2] : IN_KIND[a[0]].line === '#FFFFFF' ? '#33475F' : IN_KIND[a[0]].line || '#98A2B3'), pick: function () { self.inTool(t); } }; }) : [];
        var P = s.inPlace, tn = P ? inToolName(P).toLowerCase() : '';
        o.tip = P === 'tray' ? (s.inDraft ? 'Click the next corner. Finish, Enter or a double click ends the tray.' : 'Click where the cable tray starts.')
          : P === 'racks' ? 'Drag along the row to set its length, or click for 10 racks.' : P === 'door' ? 'Click on a wall. The door turns with it.' : P === 'camera' ? 'Click where the camera hangs, or press there and drag toward what it looks at. Hold Shift to add several.' : P === 'label' || P === 'wifi' || P === 'column' ? 'Click where the ' + (P === 'wifi' ? 'Wi-Fi point' : tn) + ' goes. Hold Shift to add several.'
          : P === 'wall' ? 'Drag from one end of the wall to the other.' : P ? 'Drag from corner to corner, or click for the usual size. Hold Shift to add several.'
          : one && one.lock ? 'This is locked. Unlock it to change it.' : one && one.k === 'camera' ? 'Drag the far dot to aim it. Drag a side dot to make its view wider or narrower.' : one && one.k === 'racks' ? 'Drag to move the row. Drag an end to add or remove racks.' : one ? 'Drag to move it, or drag a handle to change it.' : sel.length ? 'Drag to move them together.' : '';
        o.hasTip = !!o.tip; o.trayGo = P === 'tray' && !!s.inDraft; o.trayBad = !(s.inDraft && s.inDraft.pts && s.inDraft.pts.length > 1); o.trayEnd = function () { self.inTrayEnd(); };
        o.trayBack = function () { var p = (self.state.inDraft || {}).pts || []; self.setState({ inDraft: p.length > 1 ? { pts: p.slice(0, -1) } : null }); }; o.placeOn = !!P; o.cancel = function () { self.setState({ inPlace: null, inDraft: null }); };
      }
    } else {
      o.lost = items.filter(function (it) { return inIsOut(it, W[0], W[1]); }).length;
      o.tags = items.filter(function (it) { return it.k === 'label' || (it.k === 'room' && (it.name || it.use !== 'other')); }).concat(items.filter(function (it) { return it.name && it.k === 'racks'; })).map(function (it) { return { id: it.id, t: inName(it), cls: 'i3l' + (picked[it.id] ? ' sel' : '') + (it.k === 'racks' ? ' row' : '') }; });
    }
    // ---- the panel ----
    var inp = function (id, key, conv) { return function (e) { var val = e.target.value, n; if (conv) { n = parseFloat(val); if (!isFinite(n)) return; val = n; } var up = {}; up[id] = {}; up[id][key] = val; self.inUpdate(up); }; };
    o.one = !!one; o.many = sel.length > 1; o.noSel = !sel.length; o.ro = !ed || !!(one && one.lock); o.rw = !o.ro;
    o.done = function () { self.setState({ inSel: [] }); };
    o.manyText = sel.length + ' objects picked'; o.delAll = function () { self.inDelete(); }; o.dupAll = function () { self.inDuplicate(); };
    if (one) {
      var T = one.k, sh2 = IN_KIND[T].shape, home = T === 'room' ? null : items.filter(function (i) { if (i.k !== 'room') return false; var q = inBox(i); return one.x >= q.l && one.x <= q.r && one.y >= q.t && one.y <= q.b; }).pop();
      Object.assign(o, { title: inName(one), kind: inKindName(one) + (home && inName(home) ? ' in ' + inName(home) : ''), nm: one.name, setNm: inp(one.id, 'name'), nmLabel: T === 'racks' ? 'Row name' : T === 'label' ? 'Text' : 'Name', note: one.note || '', setNote: inp(one.id, 'note'), hasNote: ed || !!one.note, locked: !!one.lock, unlock: function () { self.inLock(); }, canUnlock: ed && !!one.lock,
        isRow: T === 'racks', isRoom: T === 'room', isCam: T === 'camera', isBox: sh2 !== 'cam' && sh2 !== 'row' && sh2 !== 'path' && sh2 !== 'text', isTray: T === 'tray',
        iw: one.w, idp: one.d, setW: inp(one.id, 'w', true), setD: inp(one.id, 'd', true), wLabel: sh2 === 'line' ? 'Length (m)' : 'Width (m)', dLabel: sh2 === 'line' ? 'Thickness (m)' : 'Depth (m)',
        px: one.x, py: one.y, setPx: inp(one.id, 'x', true), setPy: inp(one.id, 'y', true), hasPos: T !== 'tray', hasAng: sh2 !== 'row' && sh2 !== 'cam' && one.ang !== undefined, ang: one.ang || 0, setAng: inp(one.id, 'ang', true) });
      if (o.isRoom) { o.use = one.use; o.setUse = inp(one.id, 'use'); o.uses = Object.keys(IN_USE).map(function (k) { return { id: k, label: k === 'other' ? 'Something else' : IN_USE[k][0] }; }); var rb = inBox(one), inn = items.filter(function (i) { return i.id !== one.id && i.k !== 'room' && i.x >= rb.l && i.x <= rb.r && i.y >= rb.t && i.y <= rb.b; }); o.innText = !inn.length ? '' : inn.length === 1 ? 'Pick the room and the 1 object in it' : 'Pick the room and the ' + inn.length + ' objects in it'; o.hasInn = ed && inn.length > 0; o.pickInn = function () { self.setState({ inSel: [one.id].concat(inn.map(function (i) { return i.id; })) }); }; o.roomSum = this.inSum(inn, true); }
      if (o.isRow) {
        var ends = [one.first, one.first + one.n - 1];
        var face = { 0: 'n', 90: 'e', 180: 's', 270: 'w' }[one.ang];
        Object.assign(o, { n: one.n, first: one.first, rwm: Math.round(one.rw * 1000), rdm: Math.round(one.rd * 1000), firstTag: inRackTag(one, ends[0]), lastTag: inRackTag(one, ends[1]),
          setN: function (e) { var n = parseInt(e.target.value, 10); if (n > 0) { var up = {}; up[one.id] = self.inRow(one, n, one.rw); self.inUpdate(up); } }, setFirst: function (e) { var n = parseInt(e.target.value, 10); if (n >= 0) { var up = {}; up[one.id] = { first: n }; self.inUpdate(up); } },
          setRw: function (e) { var n = parseFloat(e.target.value) / 1000; if (n >= 0.3 && n <= 2) { var up = {}; up[one.id] = self.inRow(one, one.n, n); self.inUpdate(up); } }, setRd: function (e) { var n = parseFloat(e.target.value) / 1000; if (n >= 0.3 && n <= 2) { var up = {}; up[one.id] = { rd: n }; self.inUpdate(up); } },
          flip: function () { var up = {}; up[one.id] = { rev: one.rev ? undefined : true }; self.inUpdate(up); },
          faces: [['n', 'North', 0], ['e', 'East', 90], ['s', 'South', 180], ['w', 'West', 270]].map(function (q) { return { label: q[1], on: face === q[0], cls: 'btn' + (face === q[0] ? ' primary' : ''), pick: function () { var up = {}; up[one.id] = { ang: q[2] }; self.inUpdate(up); } }; }) });
      }
    } else if (!sel.length) {
      o.sum = this.inSum(items); o.hasSum = o.sum.length > 0;
      o.rooms = items.filter(function (i) { return i.k === 'room'; }).map(function (i) { var q = inBox(i), inn = items.filter(function (j) { return j.k !== 'room' && j.x >= q.l && j.x <= q.r && j.y >= q.t && j.y <= q.b; }), c = inCounts(inn), t = [c.racks ? c.racks + (c.racks === 1 ? ' rack' : ' racks') : '', c.cams ? c.cams + (c.cams === 1 ? ' camera' : ' cameras') : '', c.power ? c.power + ' power' : '', c.cooling ? c.cooling + ' cooling' : ''].filter(Boolean).slice(0, 2).join(', '); return { name: inName(i), t: t, sw: 'background:' + IN_USE[i.use][1] + ';border:1px solid ' + IN_USE[i.use][2], pick: function () { self.setState({ inSel: [i.id] }); } }; }); o.hasRooms = o.rooms.length > 0;
      o.copyOn = ed && items.length > 0 && fl.length > 1; o.copyTo = s.inCopy || ''; o.copyOpts = fl.filter(function (n) { return n !== f && FL.indexOf(n) >= 0; }).map(function (n) { return { id: String(n), label: 'Floor ' + n + (self.inList(n).length ? ' (has a drawing)' : '') }; }); o.setCopy = function (e) { self.setState({ inCopy: e.target.value, inAsk: false }); }; o.noCopy = !s.inCopy; o.doCopy = function () { self.inCopyFloor(); }; o.copyLabel = s.inAsk ? 'Replace floor ' + s.inCopy : 'Copy'; o.copyAsk = !!s.inAsk; o.copyAskText = 'Floor ' + s.inCopy + ' already has a drawing. Copying replaces it.'; o.copyCls = 'btn' + (s.inAsk ? ' danger' : '');
    }
    o.lostOn = o.lost > 0; o.lostText = o.lost + (o.lost === 1 ? ' object is' : ' objects are') + ' outside the building’s walls, shown in red. Move them in, or make the building larger.';
    o.tooHigh = false;
    o.hist = ed; 
    return o;
  }
  inSum(items, small) {
    var c = inCounts(items), out = [], add = function (l, n) { if (n) out.push({ l: l, n: n }); };
    if (!small) add('Rooms', c.rooms); add('Rack rows', c.rows); add('Racks', c.racks); add('Cameras', c.cams); add('Power units', c.power); add('Cooling units', c.cooling); add('Furniture and other', c.other);
    return out;
  }
}
