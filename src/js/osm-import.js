// ---- OpenStreetMap import ----
// Buildings, roads, walkways and parking lots from OpenStreetMap (© OpenStreetMap contributors, ODbL),
// turned into map objects at true size (U_PER_M map units per metre).
var OSM_OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
var OSM_COPYRIGHT = 'https://www.openstreetmap.org/copyright';
var OSM_M_PER_DEG = 111320;
// Road widths in metres by OpenStreetMap highway type (used when the way has no width or lanes tag)
var OSM_ROAD_W = { motorway: 14, trunk: 13, primary: 12, secondary: 10, tertiary: 9, unclassified: 7, residential: 7, living_street: 6, road: 7, busway: 7, motorway_link: 6, trunk_link: 6, primary_link: 6, secondary_link: 6, tertiary_link: 6, service: 5 };
var OSM_WALK_W = { footway: 2.5, path: 2, pedestrian: 5, steps: 2, cycleway: 2.5, bridleway: 2.5, track: 3 };
var OSM_SKIP_HW = { construction: 1, proposed: 1, abandoned: 1, platform: 1, bus_stop: 1, elevator: 1, corridor: 1, raceway: 1, escape: 1, rest_area: 1, services: 1 };

// "33.42, -111.93", an openstreetmap.org link (#map=17/33.42/-111.93 or mlat/mlon) or a Google Maps link (@33.42,-111.93,17z)
function osmParseLoc(text) {
  var t = String(text || '').trim();
  if (!t) return null;
  var m, ok = function (a, o) { a = Number(a); o = Number(o); return isFinite(a) && isFinite(o) && Math.abs(a) <= 85 && Math.abs(o) <= 180 ? { lat: a, lon: o } : null; };
  var dec = function (s) { try { return decodeURIComponent(s); } catch (e) { return s; } };
  t = dec(t);
  if ((m = t.match(/mlat=(-?\d+(?:\.\d+)?).*?mlon=(-?\d+(?:\.\d+)?)/))) return ok(m[1], m[2]);
  if ((m = t.match(/#map=\d+(?:\.\d+)?\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/))) return ok(m[1], m[2]);
  if ((m = t.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/))) return ok(m[1], m[2]);
  if ((m = t.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/))) return ok(m[1], m[2]);
  if ((m = t.match(/[?&](?:q|query|ll|center|destination)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/))) return ok(m[1], m[2]);
  if ((m = t.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$/))) return ok(m[1], m[2]);
  // 33°25'12.3"N 111°56'01.2"W
  if ((m = t.match(/(\d+)°\s*(\d+)['′]\s*(\d+(?:\.\d+)?)["″]?\s*([NS])[,\s]+(\d+)°\s*(\d+)['′]\s*(\d+(?:\.\d+)?)["″]?\s*([EW])/i))) {
    var la = (+m[1] + m[2] / 60 + m[3] / 3600) * (/s/i.test(m[4]) ? -1 : 1), lo = (+m[5] + m[6] / 60 + m[7] / 3600) * (/w/i.test(m[8]) ? -1 : 1);
    return ok(la, lo);
  }
  return null;
}
function osmBBox(lat, lon, wM, dM) {
  var dLat = dM / 2 / OSM_M_PER_DEG, dLon = wM / 2 / (OSM_M_PER_DEG * Math.cos(lat * Math.PI / 180));
  return { s: lat - dLat, w: lon - dLon, n: lat + dLat, e: lon + dLon };
}
function osmQuery(bb) {
  var b = [bb.s, bb.w, bb.n, bb.e].map(function (v) { return v.toFixed(6); }).join(',');
  return '[out:json][timeout:90];(' +
    'way["building"](' + b + ');relation["building"]["type"="multipolygon"](' + b + ');' +
    'way["highway"](' + b + ');' +
    'way["amenity"="parking"](' + b + ');way["power"="substation"](' + b + ');relation["amenity"="parking"]["type"="multipolygon"](' + b + ');' +
    ');out body;>;out skel qt;';
}
// The main OpenStreetMap API serves at most about 0.25 square degrees and 50,000 points per call, so large areas
// are fetched in tiles of about 1 km (a tile that is too full is split in four).
function osmApiTiles(bb) {
  var ny = Math.max(1, Math.ceil((bb.n - bb.s) / 0.009)), nx = Math.max(1, Math.ceil((bb.e - bb.w) / 0.011)), out = [];
  for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) {
    out.push({ w: bb.w + (bb.e - bb.w) * i / nx, s: bb.s + (bb.n - bb.s) * j / ny, e: bb.w + (bb.e - bb.w) * (i + 1) / nx, n: bb.s + (bb.n - bb.s) * (j + 1) / ny });
  }
  return out;
}
function osmApiUrl(t) { return 'https://api.openstreetmap.org/api/0.6/map?bbox=' + [t.w, t.s, t.e, t.n].map(function (v) { return v.toFixed(6); }).join(','); }
function osmSplit(t) { var mx = (t.w + t.e) / 2, my = (t.s + t.n) / 2; return [{ w: t.w, s: t.s, e: mx, n: my }, { w: mx, s: t.s, e: t.e, n: my }, { w: t.w, s: my, e: mx, n: t.n }, { w: mx, s: my, e: t.e, n: t.n }]; }
function osmMerge(list) {
  var out = { nodes: {}, ways: [], rels: [], bounds: null }, sw = {}, sr = {};
  list.forEach(function (r) {
    Object.keys(r.nodes).forEach(function (k) { out.nodes[k] = r.nodes[k]; });
    r.ways.forEach(function (w) { if (!sw[w.id]) { sw[w.id] = 1; out.ways.push(w); } });
    r.rels.forEach(function (x) { if (!sr[x.id]) { sr[x.id] = 1; out.rels.push(x); } });
  });
  return out;
}
// Reads Overpass JSON or an .osm XML file (openstreetmap.org Export) into { nodes, ways, rels, bounds }
function osmParse(text) {
  text = String(text || '').replace(/^\uFEFF/, '').trim();
  var nodes = {}, ways = [], rels = [], bounds = null;
  if (text.charAt(0) === '{') {
    var j = JSON.parse(text);
    if (!j || !Array.isArray(j.elements)) throw new Error('This JSON is not OpenStreetMap data (no "elements" list).');
    j.elements.forEach(function (el) {
      if (el.type === 'node') nodes[el.id] = [Number(el.lon), Number(el.lat)];
      else if (el.type === 'way') ways.push({ id: el.id, nodes: el.nodes || [], tags: el.tags || {} });
      else if (el.type === 'relation') rels.push({ id: el.id, members: el.members || [], tags: el.tags || {} });
    });
    if (j.bounds) bounds = { s: +j.bounds.minlat, w: +j.bounds.minlon, n: +j.bounds.maxlat, e: +j.bounds.maxlon };
  } else if (text.charAt(0) === '<') {
    if (typeof DOMParser === 'undefined') throw new Error('XML files can only be read in a browser.');
    var doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length || !doc.getElementsByTagName('osm').length) throw new Error('This file is not OpenStreetMap XML.');
    var tagsOf = function (el) { var t = {}; Array.prototype.forEach.call(el.getElementsByTagName('tag'), function (g) { t[g.getAttribute('k')] = g.getAttribute('v'); }); return t; };
    Array.prototype.forEach.call(doc.getElementsByTagName('node'), function (el) { nodes[el.getAttribute('id')] = [Number(el.getAttribute('lon')), Number(el.getAttribute('lat'))]; });
    Array.prototype.forEach.call(doc.getElementsByTagName('way'), function (el) {
      ways.push({ id: el.getAttribute('id'), nodes: Array.prototype.map.call(el.getElementsByTagName('nd'), function (n) { return n.getAttribute('ref'); }), tags: tagsOf(el) });
    });
    Array.prototype.forEach.call(doc.getElementsByTagName('relation'), function (el) {
      rels.push({ id: el.getAttribute('id'), tags: tagsOf(el), members: Array.prototype.map.call(el.getElementsByTagName('member'), function (m) { return { type: m.getAttribute('type'), ref: m.getAttribute('ref'), role: m.getAttribute('role') }; }) });
    });
    var bd = doc.getElementsByTagName('bounds')[0];
    if (bd) bounds = { s: +bd.getAttribute('minlat'), w: +bd.getAttribute('minlon'), n: +bd.getAttribute('maxlat'), e: +bd.getAttribute('maxlon') };
  } else throw new Error('Use an .osm file from openstreetmap.org (Export) or Overpass JSON.');
  return { nodes: nodes, ways: ways, rels: rels, bounds: bounds && isFinite(bounds.s + bounds.w + bounds.n + bounds.e) ? bounds : null };
}
// The middle and size of the data when no place was given (file import)
function osmExtent(raw) {
  if (raw.bounds) {
    var b = raw.bounds, lat = (b.s + b.n) / 2;
    return { lat: lat, lon: (b.w + b.e) / 2, wM: (b.e - b.w) * OSM_M_PER_DEG * Math.cos(lat * Math.PI / 180), dM: (b.n - b.s) * OSM_M_PER_DEG };
  }
  var s = 90, n = -90, w = 180, e = -180, any = false;
  raw.ways.forEach(function (wy) { wy.nodes.forEach(function (id) { var p = raw.nodes[id]; if (!p) return; any = true; if (p[1] < s) s = p[1]; if (p[1] > n) n = p[1]; if (p[0] < w) w = p[0]; if (p[0] > e) e = p[0]; }); });
  if (!any) return null;
  return osmExtent({ bounds: { s: s, w: w, n: n, e: e } });
}
function osmPolyArea(p) { var a = 0; for (var i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return Math.abs(a / 2); }
function osmInPoly(x, y, p) {
  var c = false;
  for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  }
  return c;
}
function osmRot(p, a) { var c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; }
// Main direction of a shape's edges, folded into (-45°, 45°] (radians), weighted by edge length
function osmGridAngle(polys) {
  var sx = 0, sy = 0;
  polys.forEach(function (p) {
    for (var i = 0; i < p.length; i++) {
      var a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy);
      if (L < 1e-9) continue;
      var t = Math.atan2(dy, dx) * 4;
      sx += L * Math.cos(t); sy += L * Math.sin(t);
    }
  });
  return sx === 0 && sy === 0 ? 0 : Math.atan2(sy, sx) / 4;
}
// Rectangles that cover a shape: one box when it is nearly a box, else up to `max` blocks (L-, T- and U-shapes).
// p is in metres; the shape is first turned by -ang so its edges run along the axes. Returns [{ cx, cy, w, d, ang }].
function osmRects(p, ang, max) {
  var q = p.map(function (pt) { return osmRot(pt, -ang); });
  var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  q.forEach(function (pt) { x0 = Math.min(x0, pt[0]); y0 = Math.min(y0, pt[1]); x1 = Math.max(x1, pt[0]); y1 = Math.max(y1, pt[1]); });
  var W = x1 - x0, D = y1 - y0, area = osmPolyArea(q);
  var whole = function () { var c = osmRot([(x0 + x1) / 2, (y0 + y1) / 2], ang); return [{ cx: c[0], cy: c[1], w: W, d: D, ang: ang }]; };
  if (max <= 1 || W * D <= 0 || area / (W * D) >= 0.88 || area < 120) return whole();
  var cs = Math.max(0.5, Math.max(W, D) / 160), nx = Math.max(1, Math.round(W / cs)), ny = Math.max(1, Math.round(D / cs));
  var cw = W / nx, ch = D / ny, g = [], filled = 0, i, j;
  for (j = 0; j < ny; j++) { g.push([]); for (i = 0; i < nx; i++) { var on = osmInPoly(x0 + (i + 0.5) * cw, y0 + (j + 0.5) * ch, q) ? 1 : 0; g[j].push(on); filled += on; } }
  if (!filled) return whole();
  var out = [], left = filled;
  while (out.length < max && left > filled * 0.07) {
    // largest all-filled rectangle (histogram method)
    var hgt = new Array(nx).fill(0), best = null;
    for (j = 0; j < ny; j++) {
      for (i = 0; i < nx; i++) hgt[i] = g[j][i] ? hgt[i] + 1 : 0;
      var st = [];
      for (i = 0; i <= nx; i++) {
        var hh = i < nx ? hgt[i] : 0, s0 = i;
        while (st.length && st[st.length - 1][1] >= hh) {
          var top = st.pop(), ar = top[1] * (i - top[0]);
          if (!best || ar > best.a) best = { a: ar, i0: top[0], i1: i, j0: j - top[1] + 1, j1: j + 1 };
          s0 = top[0];
        }
        st.push([s0, hh]);
      }
    }
    if (!best || best.a <= 0) break;
    if (out.length && best.a < filled * 0.12) break;
    for (j = best.j0; j < best.j1; j++) for (i = best.i0; i < best.i1; i++) g[j][i] = 0;
    left -= best.a;
    var c = osmRot([x0 + (best.i0 + best.i1) / 2 * cw, y0 + (best.j0 + best.j1) / 2 * ch], ang);
    out.push({ cx: c[0], cy: c[1], w: (best.i1 - best.i0) * cw, d: (best.j1 - best.j0) * ch, ang: ang });
  }
  return out.length ? out : whole();
}
function osmNum(v) { var m = String(v == null ? '' : v).replace(',', '.').match(/-?\d+(?:\.\d+)?/); return m ? Number(m[0]) : NaN; }
function osmType(t) {
  var b = t.building || '';
  if (t.telecom === 'data_center' || b === 'data_center') return 'Data center';
  if (/^(warehouse|industrial|storage_tank|hangar|storage)$/.test(b)) return 'Warehouse';
  if (/^(factory|manufacture)$/.test(b) || t.industrial === 'semiconductor') return 'Fab';
  if (/^(laboratory|research)$/.test(b) || /^(research_institute|laboratory)$/.test(t.amenity || '')) return 'Lab / test';
  if (/^(transformer_tower|service|power|utility|pumping_station|water_tower)$/.test(b) || t.power) return 'Utility';
  if (/^(garage|garages|carport|shed|kiosk|hut|parking|guardhouse|gatehouse|security_booth|cabin|toilets|container|tent)$/.test(b) || t.amenity === 'security_booth') return 'Support';
  return 'Office';
}
// Which way traffic goes on an OSM road and how many lanes each way has: { one: 1 along the way, -1 back along it, 0 both; f, b: lanes }
function osmLanes(t) {
  var h = t.highway, ow = String(t.oneway || '').toLowerCase(), num = function (v) { v = Math.round(osmNum(v)); return isFinite(v) && v >= 1 && v <= 10 ? v : 0; };
  var one = ow === '-1' || ow === 'reverse' ? -1 : /^(yes|true|1)$/.test(ow) ? 1 : ow === 'no' ? 0 : h === 'motorway' || t.junction === 'roundabout' || t.junction === 'circular' ? 1 : 0;
  var all = num(t.lanes), f = num(t['lanes:forward']), b = num(t['lanes:backward']);
  if (one) return { one: one, f: clamp(all || (h === 'motorway' ? 2 : 1), 1, 6), b: 0 };
  if (!f && !b) { var mid = num(t['lanes:both_ways']); all = Math.max(2, all - mid); f = Math.ceil(all / 2); b = all - f; }
  else { f = f || Math.max(1, all - b); b = b || Math.max(1, all - f); }
  return { one: 0, f: clamp(f, 1, 6), b: clamp(b, 1, 6) };
}
var OSM_BRIDGE_UP = 7;
function osmBridge(t) { return !!t.bridge && t.bridge !== 'no' && !(osmNum(t.layer) < 1); }
// Builds map objects from parsed OSM data.
// o: { lat, lon, wM, dM (area in metres), want: { b, r, w, p }, align (turn so buildings are square to the map),
//      mapW, mapD (map size in units), cx, cy (map point for the area's middle) }
function osmBuild(raw, o) {
  var U = U_PER_M, lat0 = o.lat, lon0 = o.lon, kx = OSM_M_PER_DEG * Math.cos(lat0 * Math.PI / 180), ky = OSM_M_PER_DEG;
  var proj = function (id) { var p = raw.nodes[id]; return p ? [(p[0] - lon0) * kx, -(p[1] - lat0) * ky] : null; };
  var want = o.want || { b: true, r: true, w: true, p: true };
  var hw = o.wM / 2, hd = o.dM / 2;
  var inArea = function (pt) { return pt[0] >= -hw && pt[0] <= hw && pt[1] >= -hd && pt[1] <= hd; };
  var wayById = {};
  raw.ways.forEach(function (w) { wayById[w.id] = w; });
  var ring = function (w) {
    if (!w || w.nodes.length < 4 || String(w.nodes[0]) !== String(w.nodes[w.nodes.length - 1])) return null;
    var pts = w.nodes.slice(0, -1).map(proj);
    return pts.some(function (p) { return !p; }) ? null : pts;
  };
  // closed shapes: ways and the outer rings of multipolygon relations
  var shapes = [], usedAsMember = {};
  raw.rels.forEach(function (r) {
    if (r.tags.type !== 'multipolygon') return;
    r.members.forEach(function (m) {
      if (m.type !== 'way' || (m.role && m.role !== 'outer')) return;
      var w = wayById[m.ref], pts = ring(w);
      if (pts) { shapes.push({ tags: Object.assign({}, w.tags, r.tags), pts: pts, id: 'r' + r.id }); usedAsMember[m.ref] = true; }
    });
  });
  raw.ways.forEach(function (w) { if (!usedAsMember[w.id]) { var pts = ring(w); if (pts) shapes.push({ tags: w.tags, pts: pts, id: 'w' + w.id }); } });
  var bShapes = shapes.filter(function (s) { var b = s.tags.building; return b && ['no', 'bridge', 'roof', 'ruins', 'collapsed', 'demolished'].indexOf(b) < 0 && !s.tags['building:part'] && s.tags.location !== 'underground'; });
  var pShapes = shapes.filter(function (s) { return s.tags.amenity === 'parking' && !s.tags.building && ['underground', 'multi-storey', 'rooftop'].indexOf(s.tags.parking) < 0; });
  var cen = function (p) { var x = 0, y = 0; p.forEach(function (q) { x += q[0]; y += q[1]; }); return [x / p.length, y / p.length]; };
  bShapes = bShapes.filter(function (s) { return inArea(cen(s.pts)); });
  var yShapes = shapes.filter(function (s) { return s.tags.power === 'substation' && !s.tags.building && inArea(cen(s.pts)); });
  pShapes = pShapes.filter(function (s) { return inArea(cen(s.pts)); });
  // turn everything so most buildings are square to the map
  var grid = o.grid != null ? o.grid : o.align && bShapes.length ? osmGridAngle(bShapes.map(function (s) { return s.pts; })) : 0;
  if (Math.abs(grid) < 0.2 * Math.PI / 180) grid = 0;
  var turn = function (pt) { return osmRot(pt, -grid); };
  var toMap = function (pt) { return [r1(o.cx + pt[0] * U), r1(o.cy + pt[1] * U)]; };
  var mW = o.mapW, mD = o.mapD, inMap = function (x, y) { return x >= 0 && x <= mW && y >= 0 && y <= mD; };
  var now = new Date().toISOString(), stamp = Date.now().toString(36), seq = 0;
  var nid = function (p) { seq++; return p + 'osm' + stamp + '-' + seq; };
  var out = { buildings: [], roads: [], grid: grid, north: r1(-grid * 180 / Math.PI), counts: { b: 0, wings: 0, tilted: 0, r: 0, c: 0, w: 0, p: 0, y: 0 } };

  if (want.b) {
    var n = 0;
    bShapes.forEach(function (s) {
      var pts = s.pts.map(turn), t = s.tags, own = osmGridAngle([pts]);
      var tilted = Math.abs(own) > 8 * Math.PI / 180;
      var rects = tilted ? osmRects(pts, own, 1) : osmRects(pts, 0, 4);
      if (tilted) {
        // the map draws buildings square to it: keep the real size, along the nearer axis
        var rr = rects[0], sw = Math.abs(own) > Math.PI / 4;
        rects = [{ cx: rr.cx, cy: rr.cy, w: sw ? rr.d : rr.w, d: sw ? rr.w : rr.d }];
        out.counts.tilted++;
      }
      var type = osmType(t), building = t.building === 'construction' || t.construction ? 'construction' : 'built';
      var lv = osmNum(t['building:levels']), ht = osmNum(t.height);
      var floors = isFinite(lv) && lv > 0 ? Math.round(lv) : isFinite(ht) && ht > 0 ? Math.max(1, Math.round(ht / 4)) : (type === 'Support' ? 1 : 2);
      floors = clamp(floors, 1, 40);
      var addr = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
      rects = rects.filter(function (rc) { var c = toMap([rc.cx, rc.cy]); return inMap(c[0], c[1]); });
      if (!rects.length) return;
      n++;
      var name = String(t.name || t['name:en'] || t.official_name || addr || ('Building ' + n)).slice(0, 80);
      var code = String(t.ref || t['building:ref'] || ('OSM-' + n)).slice(0, 20);
      rects.forEach(function (rc, k) {
        var c = toMap([rc.cx, rc.cy]);
        if (k) out.counts.wings++;
        out.buildings.push({ id: nid('b'), code: k ? code + '-' + (k + 1) : code, name: k ? name + ' (wing ' + (k + 1) + ')' : name, type: type,
          x: c[0], y: c[1], w: r1(Math.max(2, rc.w) * U), d: r1(Math.max(2, rc.d) * U), floors: floors, bstate: building, budget: defaultBudget(), phaseId: '', templateId: '',
          stages: [], steps: [], parts: [{ id: 'p1', name: 'Whole building', done: [] }], milestones: [], target: '', owner: '', blocked: false, blockNote: '', updatedAt: now });
      });
    });
    out.counts.b = n;
  }

  if (want.p) {
    pShapes.forEach(function (s) {
      var pts = s.pts.map(turn), own = osmGridAngle([pts]);
      osmRects(pts, own, 3).forEach(function (rc) {
        var c = toMap([rc.cx, rc.cy]);
        if (!inMap(c[0], c[1]) || rc.w < 3 || rc.d < 3) return;
        out.roads.push({ id: nid('r'), x: c[0], y: c[1], w: r1(rc.w * U), d: r1(rc.d * U), ang: r1(rc.ang * 180 / Math.PI), shape: 'lot' });
        out.counts.p++;
      });
    });
  }

  // electrical substations: gravel yards (with Parking lots, as other paved and fenced ground)
  if (want.p) {
    yShapes.forEach(function (s) {
      var pts = s.pts.map(turn), own = osmGridAngle([pts]);
      osmRects(pts, own, 2).forEach(function (rc) {
        var c = toMap([rc.cx, rc.cy]);
        if (!inMap(c[0], c[1]) || rc.w < 3 || rc.d < 3) return;
        out.roads.push({ id: nid('r'), x: c[0], y: c[1], w: r1(rc.w * U), d: r1(rc.d * U), ang: r1(rc.ang * 180 / Math.PI), shape: 'yard', gravel: true });
        out.counts.y++;
      });
    });
  }

  if (want.r || want.w) {
    var deg = {}, aisles = [];
    var lines = raw.ways.filter(function (w) {
      var t = w.tags, h = t.highway;
      if (!h || OSM_SKIP_HW[h] || t.area === 'yes' || t.tunnel === 'yes' || t.tunnel === 'building_passage' || t.indoor === 'yes' || (t.level && osmNum(t.level) < 0)) return false;
      var isWalk = !!OSM_WALK_W[h] || h === 'footway' || t.footway === 'sidewalk';
      // parking aisles sit inside the parking lots, which are drawn as paved lots
      if (!isWalk && t.service === 'parking_aisle' && want.p) { if (want.r) aisles.push(w); return false; }
      // crosswalks are a few metres of path drawn over a road: left out of simple imports
      if (isWalk && t.footway === 'crossing' && o.simple !== false) return false;
      return isWalk ? want.w : (!!OSM_ROAD_W[h] && want.r);
    });
    // but an aisle that joins the end of a road to another road stays, so roads in a parking lot don't stop short
    if (aisles.length) {
      var uses = {}, tips = {};
      var drive = lines.filter(function (w) { return !OSM_WALK_W[w.tags.highway] && w.tags.highway !== 'footway' && w.tags.footway !== 'sidewalk'; });
      drive.forEach(function (w) { w.nodes.forEach(function (id) { uses[id] = (uses[id] || 0) + 1; }); });
      drive.forEach(function (w) { [w.nodes[0], w.nodes[w.nodes.length - 1]].forEach(function (id) { if (uses[id] === 1) tips[id] = true; }); });
      lines = lines.concat(aisles.filter(function (w) {
        var on = w.nodes.filter(function (id, i) { return uses[id] && w.nodes.indexOf(id) === i; });
        return on.length > 1 && on.some(function (id) { return tips[id]; });
      }));
    }
    // a road's own direction: ways drawn against their one-way traffic are turned round
    lines = lines.map(function (w) {
      var ln = osmLanes(w.tags), back = ln.one < 0;
      return { tags: w.tags, nodes: back ? w.nodes.slice().reverse() : w.nodes, one: !!ln.one, f: ln.f, b: ln.b, lvl: osmBridge(w.tags) ? clamp(Math.round(osmNum(w.tags.layer)) || 1, 1, 3) : 0 };
    });
    lines.forEach(function (w) { w.nodes.forEach(function (id, i) { deg[id] = (deg[id] || 0) + (i === 0 || i === w.nodes.length - 1 ? 1 : 2); }); });
    // One road is often split into several OSM ways. Join ways that simply continue each other (same kind, name and width,
    // meeting at a node no other way touches), so long roads and curves become fewer, longer pieces.
    if (o.simple !== false) {
      var sig = function (w) { var t = w.tags; return [t.highway, t.name || '', t.ref || '', t.width || '', t.lanes || '', t.service || '', t.footway || '', w.one ? 1 : 0, w.f, w.b, w.lvl].join('|'); };
      var ends = {};
      lines.forEach(function (w, i) { if (w.nodes[0] === w.nodes[w.nodes.length - 1]) return; [w.nodes[0], w.nodes[w.nodes.length - 1]].forEach(function (id) { (ends[id] = ends[id] || []).push(i); }); });
      var used = {}, joined = [];
      var extend = function (cur, s0, back) {
        for (var guard = 0; guard < 500; guard++) {
          var last = cur.nodes[cur.nodes.length - 1], cand = (ends[last] || []).filter(function (k) {
            if (used[k] || sig(lines[k]) !== s0) return false;
            // one-way roads, and roads with more lanes one way than the other, are joined only head to tail
            var x = lines[k]; return (!x.one && x.f === x.b) || (back ? x.nodes[x.nodes.length - 1] : x.nodes[0]) === last;
          });
          // through a junction too, when only one way of the same road goes on from it
          if (cand.length !== 1) return;
          var nw = lines[cand[0]]; used[cand[0]] = true;
          var ns = nw.nodes[0] === last ? nw.nodes : nw.nodes.slice().reverse();
          cur.nodes = cur.nodes.concat(ns.slice(1));
        }
      };
      lines.forEach(function (w, i) {
        if (used[i]) return; used[i] = true;
        var cur = Object.assign({}, w, { nodes: w.nodes.slice() }), s0 = sig(w);
        if (cur.nodes[0] !== cur.nodes[cur.nodes.length - 1]) { extend(cur, s0); cur.nodes.reverse(); extend(cur, s0, true); cur.nodes.reverse(); }
        joined.push(cur);
      });
      lines = joined;
    }
    // Liang–Barsky clip of a segment to the map area (metres, after the turn)
    var ax0 = -o.cx / U, ay0 = -o.cy / U, ax1 = (mW - o.cx) / U, ay1 = (mD - o.cy) / U;
    var clip = function (a, b) {
      var t0 = 0, t1 = 1, dx = b[0] - a[0], dy = b[1] - a[1];
      var P = [-dx, dx, -dy, dy], Q = [a[0] - ax0, ax1 - a[0], a[1] - ay0, ay1 - a[1]];
      for (var i = 0; i < 4; i++) {
        if (P[i] === 0) { if (Q[i] < 0) return null; continue; }
        var r = Q[i] / P[i];
        if (P[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
      }
      return [[a[0] + t0 * dx, a[1] + t0 * dy], [a[0] + t1 * dx, a[1] + t1 * dy], t0 > 0, t1 < 1];
    };
    // Douglas–Peucker, keeping junction nodes
    var simplify = function (pts, keep, tol) {
      if (pts.length < 3) return { pts: pts, idx: pts.map(function (_, i) { return i; }) };
      var mark = pts.map(function (_, i) { return i === 0 || i === pts.length - 1 || keep[i]; });
      var rec = function (i0, i1) {
        var a = pts[i0], b = pts[i1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy) || 1e-9, mx = -1, mi = -1;
        for (var i = i0 + 1; i < i1; i++) {
          var dd = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L;
          if (dd > mx) { mx = dd; mi = i; }
        }
        if (mx > tol) { mark[mi] = true; rec(i0, mi); rec(mi, i1); }
      };
      var idx = []; mark.forEach(function (m, i) { if (m) idx.push(i); });
      for (var k = 0; k + 1 < idx.length; k++) rec(idx[k], idx[k + 1]);
      var keepIdx = []; mark.forEach(function (m, i) { if (m) keepIdx.push(i); });
      return { pts: keepIdx.map(function (i) { return pts[i]; }), idx: keepIdx };
    };
    // a circle through points i..j of a line, when they all lie on it (curved roads). Null if they don't.
    var fitArc = function (P, i, j, tol, maxR, minR) {
      var m = (i + j) >> 1, a = P[i], b = P[m === i ? i + 1 : m], c = P[j];
      var d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
      if (Math.abs(d) < 1e-9) return null;
      var a2 = a[0] * a[0] + a[1] * a[1], b2 = b[0] * b[0] + b[1] * b[1], c2 = c[0] * c[0] + c[1] * c[1];
      var cx = (a2 * (b[1] - c[1]) + b2 * (c[1] - a[1]) + c2 * (a[1] - b[1])) / d, cy = (a2 * (c[0] - b[0]) + b2 * (a[0] - c[0]) + c2 * (b[0] - a[0])) / d;
      var R = Math.sqrt((a[0] - cx) * (a[0] - cx) + (a[1] - cy) * (a[1] - cy));
      if (R > maxR || R < minR) return null;
      var sw = 0, prev = Math.atan2(a[1] - cy, a[0] - cx), sign = 0;
      for (var k = i; k <= j; k++) {
        var q = P[k];
        if (Math.abs(Math.sqrt((q[0] - cx) * (q[0] - cx) + (q[1] - cy) * (q[1] - cy)) - R) > tol) return null;
        if (k > i) {
          var an = Math.atan2(q[1] - cy, q[0] - cx), dd = an - prev;
          while (dd > Math.PI) dd -= 2 * Math.PI;
          while (dd <= -Math.PI) dd += 2 * Math.PI;
          if (Math.abs(dd) > Math.PI / 3) return null;
          var sg = dd > 0 ? 1 : -1;
          if (sign && sg !== sign && Math.abs(dd) > 1e-3) return null;
          sign = sign || sg; sw += dd; prev = an;
          // the segment between two points must also stay near the circle
          var mx = (q[0] + P[k - 1][0]) / 2, my = (q[1] + P[k - 1][1]) / 2;
          if (Math.abs(Math.sqrt((mx - cx) * (mx - cx) + (my - cy) * (my - cy)) - R) > tol * 1.5) return null;
        }
      }
      if (Math.abs(sw) > 1.5 * Math.PI) return null;
      return { cx: cx, cy: cy, R: R, a0: Math.atan2(a[1] - cy, a[0] - cx), sw: sw };
    };
    var lineFits = function (P, i, j, tol) {
      var a = P[i], b = P[j], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy) || 1e-9;
      for (var k = i + 1; k < j; k++) if (Math.abs(dy * P[k][0] - dx * P[k][1] + b[0] * a[1] - b[1] * a[0]) / L > tol) return false;
      return true;
    };
    var inMapM = function (p) { var c = toMap(p); return inMap(c[0], c[1]); };
    var MAXLEN = 1000; // metres; one straight piece is at most this long
    // lanes of a road (rev = the piece is drawn against the road's direction): side B drives along the piece, side A back along it
    var lanesOf = function (w, rev) { var o = {}; if (w.f !== 1 || w.b !== 1) { o.lanesA = rev ? w.f : w.b; o.lanesB = rev ? w.b : w.f; } if (w.lvl) { o.lvl = 1; o.way = w; } return o; };
    var pushLine = function (a0, b0, extA, extB, width, isWalk, wy) {
      var c = clip(a0, b0);
      if (!c) return;
      var a = c[0], b = c[1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy);
      if (L < 0.5) return;
      var ux = dx / L, uy = dy / L, n = Math.max(1, Math.ceil(L / MAXLEN));
      for (var q = 0; q < n; q++) {
        var s0 = L * q / n, s1 = L * (q + 1) / n;
        // overlap the pieces at bends and junctions so they join without gaps
        var e0 = q === 0 ? (!c[2] && extA ? width / 2 : 0) : width / 2, e1 = q === n - 1 ? (!c[3] && extB ? width / 2 : 0) : 0;
        var mid = (s0 - e0 + s1 + e1) / 2, cm = toMap([a[0] + ux * mid, a[1] + uy * mid]);
        var len = r1((s1 - s0 + e0 + e1) * U), wd = r1(width * U);
        if (!isWalk) wd = Math.min(wd, r1(Math.max(1, len - 0.1))); // the long side is the way it runs
        out.roads.push(Object.assign({ id: nid('r'), x: cm[0], y: cm[1], w: len, d: wd, ang: r1(Math.atan2(dy, dx) * 180 / Math.PI), shape: isWalk ? 'walk' : 'road' }, isWalk ? {} : lanesOf(wy)));
        if (isWalk) out.counts.w++; else out.counts.r++;
      }
    };
    lines.forEach(function (w) {
      var t = w.tags, h = t.highway, isWalk = !!OSM_WALK_W[h] || t.footway === 'sidewalk';
      var width = osmNum(t.width), lanes = osmNum(t.lanes);
      if (!(isFinite(width) && width >= 1 && width <= 60)) width = isWalk ? (OSM_WALK_W[h] || 2.5) : isFinite(lanes) && lanes >= 1 && lanes <= 10 ? Math.max(lanes * 3.4, 5) : OSM_ROAD_W[h];
      if (!isWalk && t.service === 'driveway') width = Math.min(width, 4);
      if (!isWalk && t.service === 'parking_aisle') width = Math.min(width, 6);
      var raw2 = w.nodes.map(function (id) { var p = proj(id); return p ? turn(p) : null; });
      if (raw2.some(function (p) { return !p; })) return;
      // a whole roundabout becomes one roundabout, not a ring of curves
      if (!isWalk && w.one && /^(roundabout|circular)$/.test(t.junction || '') && w.nodes.length > 4 && w.nodes[0] === w.nodes[w.nodes.length - 1]) {
        var rp = raw2.slice(1), rc = cen(rp), rs = rp.map(function (q) { return Math.hypot(q[0] - rc[0], q[1] - rc[1]); }), rm = rs.reduce(function (x, y) { return x + y; }, 0) / rs.length;
        if (rs.every(function (x) { return Math.abs(x - rm) < rm * 0.2; }) && rm > 3 && inMapM(rc)) {
          var rk = toMap(rc), rw = Math.min(width, rm);
          out.roads.push({ id: nid('r'), x: rk[0], y: rk[1], w: r1((2 * rm + rw) * U), d: r1((2 * rm + rw) * U), ang: 0, shape: 'round', inner: r1((2 * rm - rw) * U) });
          out.counts.r++; return;
        }
      }
      var keep = w.nodes.map(function (id) { return deg[id] > 2; });
      var curvy = !isWalk && o.curves !== false, simple = o.simple !== false;
      var sp = simplify(raw2, keep, isWalk ? (simple ? 2 : 1) : curvy ? (simple ? Math.max(0.8, width * 0.12) : 0.3) : Math.max(1, width / 6)), pts = sp.pts, junc = sp.idx.map(function (k) { return keep[k]; });
      var joinStart = deg[w.nodes[0]] > 1, joinEnd = deg[w.nodes[w.nodes.length - 1]] > 1, n = pts.length;
      var tol = simple ? Math.max(1.5, width * 0.25) : Math.max(0.6, width * 0.1), maxR = (1100 - width) / 2, minR = Math.max(width * 0.75, 4);
      var i = 0;
      while (i < n - 1) {
        var best = null;
        if (curvy) {
          for (var j = i + 2; j < n; j++) {
            if (junc[j - 1]) break; // a curve doesn't run through a junction
            var arc = fitArc(pts, i, j, tol, maxR, minR);
            if (!arc) break;
            best = { j: j, arc: arc };
          }
        }
        if (best && Math.abs(best.arc.sw) >= 15 * Math.PI / 180 && inMapM(pts[i]) && inMapM(pts[best.j]) && inMapM(pts[(i + best.j) >> 1])) {
          var A = best.arc, cm = toMap([A.cx, A.cy]);
          // the app draws a curve clockwise on screen from its angle: start from the other end when it turns the other way
          var st = A.sw > 0 ? A.a0 : A.a0 + A.sw;
          out.roads.push(Object.assign({ id: nid('r'), x: cm[0], y: cm[1], w: r1((2 * A.R + width) * U), d: r1(width * U), ang: r1(st * 180 / Math.PI), sweep: r1(Math.abs(A.sw) * 180 / Math.PI), shape: 'curve' }, lanesOf(w, A.sw < 0)));
          out.counts.r++; out.counts.c++;
          i = best.j;
          continue;
        }
        // a straight piece: as long as the line stays straight
        var j2 = i + 1;
        var lt = simple ? Math.max(1.5, width * 0.25) : 0.6;
        while (j2 + 1 < n && (simple || !junc[j2]) && lineFits(pts, i, j2 + 1, curvy || simple ? lt : 1e9)) j2++;
        if (!curvy && !simple) j2 = i + 1;
        pushLine(pts[i], pts[j2], i > 0 || joinStart, j2 < n - 1 || joinEnd, width, isWalk, w);
        i = j2;
      }
    });
    // A bridge over another road of the map gets a height: the 16.5 ft (5 m) of room Arizona's highway bridges leave, and 2 m
    // of bridge (OSM_BRIDGE_UP), once more for each layer. The roads that join it come up to it. Other bridges, such as over a wash, stay low.
    var tops = roadNet(out.roads, o.mapW, o.mapD).tops, high = [];
    out.roads.forEach(function (r) { if (r.way && tops[r.id] && high.indexOf(r.way) < 0) high.push(r.way); });
    out.roads.forEach(function (r) { if (r.way && high.indexOf(r.way) >= 0) r.hA = r.hB = OSM_BRIDGE_UP * r.way.lvl; delete r.way; });
    // paved areas first, then roads, then walkways on top
    var ord = { yard: 0, lot: 0, road: 1, curve: 1, round: 1, walk: 2 };
    out.roads.sort(function (p, q) { return ord[p.shape] - ord[q.shape]; });
  }
  return out;
}

