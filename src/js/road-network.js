// ---- Road network: cars drive from road to road ----
// Straight roads, curved roads and roundabouts whose ends touch, cross or meet are joined into one
// network. Cars keep to the right (US traffic) and go counterclockwise around roundabouts.
// A road may carry `hA` / `hB`, the height of its two ends in metres (A = its west or north end while it isn't turned; on a curve
// the end where its angle starts), and it slopes evenly between them. Roads that cross with ROAD_GAP metres or more between them
// don't join. A road without heights lies on the ground, and where it meets a raised road it comes up to it (ROAD_RAMP).
// Older maps mark a bridge with `lvl` 1 alone: it lies BRIDGE_LOW above the ground all along.
//
// net.nodes: { x, y, edges, gate, ends: [arms] }
// net.edges: { t: 'line' | 'arc', a, b (nodes), L, w, ln (lanes), offF / offR (lane positions along / back), noF / noR
//   (no lanes that way), za / zb (height at its ends), hi (its highest place), deck (1 = an older bridge without heights),
//   lvl (what is drawn on top of what: 0 = on the ground), ta / tb (how far before each end a car starts its turn), oa / ob (roadShift), id (the road it came from) }
var ROAD_GAP = 2.5, ROAD_RAMP = 0.06, BRIDGE_LOW = 2.6 / 3.6;
function roadNet(roads, mapW, mapD) {
  var pieces = [], rings = [];
  (roads || []).forEach(function (r) {
    var sh = r.shape || 'road', x = Number(r.x) || 0, y = Number(r.y) || 0, up = r.hA != null || r.hB != null, h0 = up ? Number(r.hA) || 0 : 0, h1 = up ? Number(r.hB) || 0 : 0, deck = !up && Number(r.lvl) > 0 ? 1 : 0;
    if (sh === 'road') {
      var w = Math.max(1, Number(r.w) || 100), d = Math.max(1, Number(r.d) || 30);
      var a = (Number(r.ang) || 0) * Math.PI / 180, along = w >= d ? a : a + Math.PI / 2, L = Math.max(w, d), W = Math.min(w, d);
      var ux = Math.cos(along), uy = Math.sin(along);
      pieces.push({ t: 'line', id: r.id, deck: deck, up: up, h0: h0, h1: h1, x0: x - ux * L / 2, y0: y - uy * L / 2, x1: x + ux * L / 2, y1: y + uy * L / 2, w: W, ln: roadLanes(r) });
    } else if (sh === 'curve') {
      var cv = curveGeo(r), a0 = (Number(r.ang) || 0) * Math.PI / 180;
      pieces.push({ t: 'arc', id: r.id, deck: deck, up: up, h0: h0, h1: h1, cx: x, cy: y, R: cv.rad, a0: a0, a1: a0 + cv.sweep * Math.PI / 180, w: cv.cw, ln: roadLanes(r) });
    } else if (sh === 'round') {
      var ow = clamp(Number(r.w) || 30, 10, 4000), inn = rbInner(r);
      rings.push({ cx: x, cy: y, ro: ow / 2, R: (ow / 2 + inn / 2) / 2, w: (ow - inn) / 2, stops: [] });
    }
  });
  // cut straight roads where they run through a roundabout; the cut ends join the ring
  var lines = [];
  pieces.filter(function (p) { return p.t === 'line'; }).forEach(function (p) {
    var segs = [{ x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1, j0: null, j1: null }], pL = Math.hypot(p.x1 - p.x0, p.y1 - p.y0) || 1;
    var hAt = function (x, y) { return p.h0 + (p.h1 - p.h0) * Math.hypot(x - p.x0, y - p.y0) / pL; };
    rings.forEach(function (g, gi) {
      if (Math.min(p.h0, p.h1) >= ROAD_GAP) return; // up at both ends: it passes over the roundabout
      var out = [];
      segs.forEach(function (s) {
        var dx = s.x1 - s.x0, dy = s.y1 - s.y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
        var fx = s.x0 - g.cx, fy = s.y0 - g.cy, b = fx * ux + fy * uy, c = fx * fx + fy * fy - g.ro * g.ro, disc = b * b - c;
        if (disc <= 0) { out.push(s); return; }
        var q = Math.sqrt(disc), tA = -b - q, tB = -b + q;
        if (tB <= 0 || tA >= L) { out.push(s); return; }
        if (tA > 1) out.push({ x0: s.x0, y0: s.y0, x1: s.x0 + ux * tA, y1: s.y0 + uy * tA, j0: s.j0, j1: gi });
        if (tB < L - 1) out.push({ x0: s.x0 + ux * tB, y0: s.y0 + uy * tB, x1: s.x1, y1: s.y1, j0: gi, j1: s.j1 });
      });
      segs = out;
    });
    segs.forEach(function (s) { if (Math.hypot(s.x1 - s.x0, s.y1 - s.y0) > 2) lines.push({ t: 'line', id: p.id, deck: p.deck, up: p.up, h0: hAt(s.x0, s.y0), h1: hAt(s.x1, s.y1), x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1, w: p.w, ln: p.ln, j0: s.j0, j1: s.j1 }); });
  });
  var arcs = pieces.filter(function (p) { return p.t === 'arc'; });
  var all = lines.concat(arcs);
  all.forEach(function (p, i) {
    p.i = i;
    if (p.t === 'line') { p.L = Math.hypot(p.x1 - p.x0, p.y1 - p.y0); p.ux = (p.x1 - p.x0) / p.L; p.uy = (p.y1 - p.y0) / p.L; }
    else p.L = p.R * (p.a1 - p.a0);
    p.stops = []; p.under = []; p.over = []; p.lvl = p.deck;
    var m0 = p.w / 2 + 34; // its box, with room for the joining distances below
    p.bx = p.t === 'line' ? [Math.min(p.x0, p.x1) - m0, Math.min(p.y0, p.y1) - m0, Math.max(p.x0, p.x1) + m0, Math.max(p.y0, p.y1) + m0] : [p.cx - p.R - m0, p.cy - p.R - m0, p.cx + p.R + m0, p.cy + p.R + m0];
  });
  var apart = function (p, q) { return p.bx[2] < q.bx[0] || q.bx[2] < p.bx[0] || p.bx[3] < q.bx[1] || q.bx[3] < p.bx[1]; };
  var at = function (p, s) {
    if (p.t === 'line') return { x: p.x0 + p.ux * s, y: p.y0 + p.uy * s, hx: p.ux, hy: p.uy };
    var a = p.a0 + s / p.R; return { x: p.cx + p.R * Math.cos(a), y: p.cy + p.R * Math.sin(a), hx: -Math.sin(a), hy: Math.cos(a) };
  };
  // its height at s, and whether two pieces pass over each other there
  var zOf = function (p, s) { return p.up ? p.h0 + (p.h1 - p.h0) * clamp(s / p.L, 0, 1) : p.deck * BRIDGE_LOW; };
  var apart2 = function (p, sp, q, sq) { return Math.abs(zOf(p, sp) - zOf(q, sq)) >= (p.up || q.up ? ROAD_GAP : BRIDGE_LOW / 2); };
  // the closest point of a piece to a map point: how far along it is and how far off
  var near = function (p, q) {
    if (p.t === 'line') { var dx = q.x - p.x0, dy = q.y - p.y0; return { s: dx * p.ux + dy * p.uy, off: Math.abs(-dx * p.uy + dy * p.ux) }; }
    var rel = Math.atan2(q.y - p.cy, q.x - p.cx) - p.a0; while (rel < 0) rel += Math.PI * 2; while (rel >= Math.PI * 2) rel -= Math.PI * 2;
    return { s: rel * p.R, off: Math.abs(Math.hypot(q.x - p.cx, q.y - p.cy) - p.R) };
  };
  // Anchors joined by union-find become nodes. rank says whose position wins: a roundabout, then a curve or
  // road that runs on through the junction, then the end of a curve, then plain road ends.
  var anc = [], par = [];
  var mk = function (o) { anc.push(o); par.push(anc.length - 1); return anc.length - 1; };
  var find = function (k) { while (par[k] !== k) { par[k] = par[par[k]]; k = par[k]; } return k; };
  var join = function (a, b) { a = find(a); b = find(b); if (a !== b) par[a] = b; };
  var stop = function (p, s, end) { var q = at(p, s), k = mk({ x: q.x, y: q.y, rank: end ? (p.t === 'arc' ? 1 : 0) : p.t === 'arc' ? 3 : 2 }); p.stops.push({ s: s, k: k }); return k; };
  all.forEach(function (p) { p.e0 = stop(p, 0, true); p.e1 = stop(p, p.L, true); });
  // ends that meet a roundabout (cut ends, or a road or curve that ends at its edge)
  all.forEach(function (p) {
    [[p.e0, 0, p.j0], [p.e1, p.L, p.j1]].forEach(function (e) {
      var gi = e[2];
      if (gi == null) {
        var q = at(p, e[1]);
        rings.forEach(function (g, i) { if (gi == null && Math.hypot(q.x - g.cx, q.y - g.cy) <= g.ro + p.w / 2 + 6) gi = i; });
      }
      if (gi == null) return;
      var g = rings[gi], q2 = at(p, e[1]), th = Math.atan2(q2.y - g.cy, q2.x - g.cx);
      var k = mk({ x: g.cx + g.R * Math.cos(th), y: g.cy + g.R * Math.sin(th), rank: 4 });
      g.stops.push({ th: th, k: k }); join(e[0], k);
    });
  });
  // ends that touch other ends
  var ends = [];
  all.forEach(function (p) { ends.push({ p: p, k: p.e0, s: 0 }); ends.push({ p: p, k: p.e1, s: p.L }); });
  for (var i = 0; i < ends.length; i++) for (var j = i + 1; j < ends.length; j++) {
    var A = ends[i], B = ends[j]; if (A.p === B.p) continue;
    var ka = anc[A.k], kb = anc[B.k];
    if (Math.abs(ka.x - kb.x) + Math.abs(ka.y - kb.y) > A.p.w + B.p.w + 16) continue;
    var dx0 = kb.x - ka.x, dy0 = kb.y - ka.y, tol = (A.p.w + B.p.w) / 2, ha = at(A.p, A.s), hb = at(B.p, B.s);
    // roads that run on in line may overlap a little further than roads that meet at an angle
    var inLine = Math.abs(ha.hx * hb.hx + ha.hy * hb.hy) > 0.95 && Math.abs(dy0 * ha.hx - dx0 * ha.hy) < tol * 0.5 && Math.abs(dx0 * ha.hx + dy0 * ha.hy) <= tol + 6 && A.p.L > tol * 2 && B.p.L > tol * 2;
    if (inLine || Math.hypot(dx0, dy0) <= tol * 0.7 + 4) join(A.k, B.k);
  }
  // the stop of a piece at s: one of its ends when s is close to it
  var hit = function (p, s, tol) { return s <= tol ? p.e0 : s >= p.L - tol ? p.e1 : stop(p, s); };
  // Two pieces that cross at a point: joined on the same level, else the lower one runs under the other.
  // A road that ends at another one meets it whatever its level, such as a slip road that climbs to a bridge.
  // onEnd: is s at an end of p where nothing goes on from it?
  var onEnd = function (p, s, tol) {
    var k = s <= tol ? p.e0 : s >= p.L - tol ? p.e1 : null; if (k == null) return false;
    return !all.some(function (o) { return o !== p && ((find(o.e0) === find(k) && !apart2(p, k === p.e0 ? 0 : p.L, o, 0)) || (find(o.e1) === find(k) && !apart2(p, k === p.e0 ? 0 : p.L, o, o.L))); });
  };
  var tiers = [], tops = {}, cross = function (P, sp, Q, sq) {
    var hp = at(P, clamp(sp, 0, P.L)), hq = at(Q, clamp(sq, 0, Q.L)), sin = Math.abs(hp.hx * hq.hy - hp.hy * hq.hx);
    if (sin < 0.17) return; // about 10 degrees: nearly parallel roads don't cross here
    var tp = Q.w / 2 + 6, tq = P.w / 2 + 6;
    if (sp < -tp || sp > P.L + tp || sq < -tq || sq > Q.L + tq) return;
    if (apart2(P, sp, Q, sq) && !(!P.up && onEnd(P, sp, tp)) && !(!Q.up && onEnd(Q, sq, tq))) {
      var lo = zOf(P, sp) < zOf(Q, sq), L1 = lo ? P : Q, H1 = lo ? Q : P, s1 = lo ? sp : sq, s2 = lo ? sq : sp, half = H1.w / 2 / sin, gap = zOf(H1, s2) - zOf(L1, s1);
      L1.under.push([s1 - half, s1 + half, gap]);
      // the opening under the road on top: as wide as the road below, its walkways and some room beside them
      var hx = Math.abs(hp.hx * hq.hx + hp.hy * hq.hy), wide = (L1.w / 2 + 16 + hx * H1.w / 2) / sin; if (gap >= ROAD_GAP) H1.over.push([s2 - wide, s2 + wide]);
      tiers.push([H1, L1]); tops[H1.id] = true;
      return;
    }
    var kp = hit(P, sp, tp), kq = hit(Q, sq, tq);
    if (find(kp) !== find(kq)) join(kp, kq);
  };
  // straight roads that cross or meet (T, X or corner)
  for (i = 0; i < lines.length; i++) for (j = i + 1; j < lines.length; j++) {
    var P = lines[i], Q = lines[j], den = P.ux * Q.uy - P.uy * Q.ux;
    if (apart(P, Q)) continue;
    if (Math.abs(den) < 0.17) continue;
    var wx = Q.x0 - P.x0, wy = Q.y0 - P.y0;
    cross(P, (wx * Q.uy - wy * Q.ux) / den, Q, (wx * P.uy - wy * P.ux) / den);
  }
  // curves that cross a straight road or another curve
  var onArc = function (A, x, y) { var n = near(A, { x: x, y: y }); return n.s <= A.L + 1 ? n.s : n.s - Math.PI * 2 * A.R > -A.w ? n.s - Math.PI * 2 * A.R : null; };
  arcs.forEach(function (A, ai) {
    lines.forEach(function (P) {
      var fx = P.x0 - A.cx, fy = P.y0 - A.cy, b = fx * P.ux + fy * P.uy, disc = b * b - (fx * fx + fy * fy - A.R * A.R);
      if (disc <= 0) return;
      [-b - Math.sqrt(disc), -b + Math.sqrt(disc)].forEach(function (s) {
        if (s < -A.w || s > P.L + A.w) return;
        var sa = onArc(A, P.x0 + P.ux * s, P.y0 + P.uy * s);
        if (sa != null) cross(P, s, A, sa);
      });
    });
    for (var bi = ai + 1; bi < arcs.length; bi++) {
      var B2 = arcs[bi], dx = B2.cx - A.cx, dy = B2.cy - A.cy, D = Math.hypot(dx, dy);
      if (D < 1e-6 || D > A.R + B2.R || D < Math.abs(A.R - B2.R)) continue;
      var m = (D * D + A.R * A.R - B2.R * B2.R) / (2 * D), h = Math.sqrt(Math.max(0, A.R * A.R - m * m));
      [-1, 1].forEach(function (sg) {
        var x = A.cx + (dx * m - sg * dy * h) / D, y = A.cy + (dy * m + sg * dx * h) / D, s1 = onArc(A, x, y), s2 = onArc(B2, x, y);
        if (s1 != null && s2 != null) cross(A, s1, B2, s2);
      });
    }
  });
  // ends that land on the middle of a road or curve without crossing it (also at a flat angle, such as a slip road)
  all.forEach(function (p) {
    [p.e0, p.e1].forEach(function (k) {
      var q = anc[k];
      all.forEach(function (o) {
        if (o === p || q.x < o.bx[0] - p.w || q.x > o.bx[2] + p.w || q.y < o.bx[1] - p.w || q.y > o.bx[3] + p.w) return;
        var n = near(o, q), sk = k === p.e0 ? 0 : p.L;
        if (apart2(p, sk, o, n.s) && (p.up || !onEnd(p, sk, 0))) return;
        if (n.s <= o.w || n.s >= o.L - o.w || n.off > (p.w + o.w) / 2 * 0.7 + 4) return;
        // a slip road that runs beside this one: it joins where it reaches it, not where it is only close
        var h1 = at(p, k === p.e0 ? 0 : p.L), h2 = at(o, n.s), flat = Math.abs(h1.hx * h2.hy - h1.hy * h2.hx) < 0.25;
        if (!flat || n.off <= (p.w + o.w) / 2 * 0.35 + 2) {
          // already joined to this road close by: don't add a second junction
          if (o.stops.some(function (st) { return find(st.k) === find(k); })) return;
          join(k, stop(o, n.s));
        }
      });
    });
  });
  // junctions almost on top of each other on one road become one
  all.forEach(function (p) {
    p.stops.sort(function (a, b) { return a.s - b.s; });
    for (var m = 0; m + 1 < p.stops.length; m++) if (p.stops[m + 1].s - p.stops[m].s < Math.max(3, p.w * 0.3)) join(p.stops[m].k, p.stops[m + 1].k);
  });
  var nodeOf = {}, nodes = [];
  anc.forEach(function (o, k) {
    var r = find(k), n = nodeOf[r];
    if (n == null) { n = nodeOf[r] = nodes.length; nodes.push({ x: 0, y: 0, c: 0, rank: -1, edges: [] }); }
    var N = nodes[n];
    if (o.rank > N.rank) { N.rank = o.rank; N.x = N.y = N.c = 0; }
    if (o.rank === N.rank) { N.x += o.x; N.y += o.y; N.c++; }
  });
  nodes.forEach(function (N) { N.x /= N.c; N.y /= N.c; N.z = 0; N.up = false; delete N.c; delete N.rank; });
  var nk = function (k) { return nodeOf[find(k)]; };
  // heights: a junction is as high as the highest road there that has a height of its own; a roundabout stays on the ground
  all.forEach(function (p) { if (p.up) p.stops.forEach(function (st) { var N = nodes[nk(st.k)]; N.z = N.up ? Math.max(N.z, zOf(p, st.s)) : zOf(p, st.s); N.up = true; }); });
  rings.forEach(function (g) { g.stops.forEach(function (o) { var N = nodes[nk(o.k)]; N.z = 0; N.up = true; }); });
  // what lies on top of what
  for (var ti = 0; ti < 6; ti++) tiers.forEach(function (t) { t[0].lvl = Math.min(6, Math.max(t[0].lvl, t[1].lvl + 1)); });
  var edges = [];
  var addE = function (e) { if (e.a === e.b && !e.loop) return; e.i = edges.length; e.ta = e.tb = e.oa = e.ob = 0; edges.push(e); nodes[e.a].edges.push(e.i); if (e.b !== e.a) nodes[e.b].edges.push(e.i); };
  all.forEach(function (p) {
    var st = p.stops, lo = laneOffs(p.ln);
    for (var m = 0; m + 1 < st.length; m++) {
      var na = nk(st[m].k), nb = nk(st[m + 1].k), s0 = st[m].s, s1 = st[m + 1].s;
      if (na === nb || s1 - s0 < 0.5) continue;
      var e = { t: p.t, id: p.id, lvl: p.lvl, deck: p.deck, up: p.up, a: na, b: nb, L: s1 - s0, w: p.w, ln: p.ln, offF: lo.f, offR: lo.b, noF: !lo.f.length, noR: !lo.b.length };
      if (p.t === 'line') {
        e.L = Math.hypot(nodes[nb].x - nodes[na].x, nodes[nb].y - nodes[na].y);
        if (e.L < 0.5) continue;
      } else { e.cx = p.cx; e.cy = p.cy; e.R = p.R; e.t0 = p.a0 + s0 / p.R; e.t1 = p.a0 + s1 / p.R; }
      e.under = p.under.filter(function (u) { return u[1] > s0 && u[0] < s1; }).map(function (u) { return [u[0] - s0, u[1] - s0, u[2]]; });
      e.over = p.over.filter(function (u) { return u[1] > s0 && u[0] < s1; }).map(function (u) { return [u[0] - s0, u[1] - s0]; });
      addE(e);
    }
  });
  // roads so short that nothing drives along them: drawn as they are, or left to the bend or junction they lie in
  var driven = {}, bits = []; edges.forEach(function (e) { driven[e.id] = 1; });
  all.forEach(function (p) { if (!driven[p.id]) bits.push({ id: p.id, inside: nodes[nk(p.e0)].edges.length + nodes[nk(p.e1)].edges.length > 0, lvl: p.lvl, deck: p.deck, w: p.w, pts: [0, 0.25, 0.5, 0.75, 1].map(function (t) { var q = at(p, p.L * t); return [q.x, q.y]; }) }); });
  // roundabouts: one-way ring, counterclockwise on the map (the angle goes down)
  rings.forEach(function (g) {
    var st = g.stops.map(function (o) { return { th: o.th, n: nk(o.k) }; });
    var seen = {}; st = st.filter(function (o) { if (seen[o.n]) return false; seen[o.n] = 1; return true; });
    if (!st.length) return;
    st.sort(function (a, b) { return b.th - a.th; });
    for (var m = 0; m < st.length; m++) {
      var A1 = st[m], B1 = st[(m + 1) % st.length], t1 = B1.th;
      while (t1 >= A1.th) t1 -= Math.PI * 2;
      nodes[A1.n].ring = g;
      addE({ t: 'arc', a: A1.n, b: B1.n, cx: g.cx, cy: g.cy, R: g.R, t0: A1.th, t1: t1, L: g.R * (A1.th - t1), w: g.w, lvl: 0, deck: 0, up: true, ln: null, offF: [0], offR: [], noF: false, noR: true, one: true, under: [], over: [], loop: st.length === 1 });
    }
  });
  // roads without a height of their own go down from a raised junction, on to the next one if they need the way
  for (var zi = 0, more = true; more && zi < 200; zi++) {
    more = false;
    edges.forEach(function (e) {
      if (e.up) return;
      [[e.a, e.b], [e.b, e.a]].forEach(function (o) { var A = nodes[o[0]], B = nodes[o[1]], z = A.z - e.L / U_PER_M * ROAD_RAMP; if (!B.up && z > B.z + 0.01) { B.z = z; more = true; } });
    });
  }
  edges.forEach(function (e) { e.za = nodes[e.a].z; e.zb = nodes[e.b].z; e.hi = Math.max(e.za, e.zb); });
  // free ends at the edge of the map: cars leave there and come back in at another one
  var mw = Number(mapW) || 1400, md = Number(mapD) || 900;
  var net = { nodes: nodes, edges: edges, rings: rings, bits: bits, tops: tops }; // tops: the roads that pass over another one
  nodes.forEach(function (N) { N.gate = N.edges.length === 1 && (N.x < 30 || N.y < 30 || N.x > mw - 30 || N.y > md - 30); });
  roadJoints(net);
  // a slip road without a height of its own goes along with the road beside it while the two still touch (e.tie)
  nodes.forEach(function (N) {
    var S = N.slip, e = S && S.c.e; if (!S || e.up || e.deck || !S.near.e.hi) return;
    e.tie = e.tie || {}; e.tie[S.c.end ? 'b' : 'a'] = { arm: S.near, m: Math.min(S.c.end ? e.mb : e.ma, S.near.e.L, e.L * 0.45) };
    e.hi = Math.max(e.hi, S.near.e.hi, 0.01);
  });
  // roads that lead only to a dead end: cars seldom turn into them
  var deg = nodes.map(function (N) { return N.edges.length; }), q3 = [];
  nodes.forEach(function (N, n) { if (deg[n] === 1 && !N.gate) q3.push(n); });
  while (q3.length) {
    var n3 = q3.pop(); nodes[n3].blind = true;
    nodes[n3].edges.forEach(function (ei) { var e3 = edges[ei]; if (e3.blind) return; e3.blind = true; var o3 = e3.a === n3 ? e3.b : e3.a; if (--deg[o3] === 1 && !nodes[o3].gate) q3.push(o3); });
  }
  // where a car can come (back) onto the map: map edges first, else the free start of any road
  var starts = function (gate) {
    var out = [];
    nodes.forEach(function (N, n) { if (N.edges.length !== 1 || (gate && !N.gate)) return; var e = edges[N.edges[0]], dir = e.a === n ? 1 : -1; if (netOk(e, dir)) out.push({ n: n, e: e.i, dir: dir }); });
    return out;
  };
  net.entries = starts(true);
  if (!net.entries.length) net.entries = starts(false);
  return net;
}
// The point u along a road (from its start), and the way the road runs there
function netPt(net, e, u) {
  if (e.t === 'line') {
    var A = net.nodes[e.a], B = net.nodes[e.b], hx = (B.x - A.x) / e.L, hy = (B.y - A.y) / e.L;
    return roadShift(e, u, { x: A.x + hx * u, y: A.y + hy * u, hx: hx, hy: hy });
  }
  var t = e.t0 + (e.t1 - e.t0) * u / e.L, sg = e.t1 > e.t0 ? 1 : -1;
  return roadShift(e, u, { x: e.cx + e.R * Math.cos(t), y: e.cy + e.R * Math.sin(t), hx: -Math.sin(t) * sg, hy: Math.cos(t) * sg });
}
// A road is drawn and driven a little beside its centre line where that lets lanes run straight on into the next road:
// e.oa / e.ob = how far to its right at its start / end (lineUpLanes in road-shapes.js)
function roadShift(e, u, p) {
  if (!e.oa && !e.ob) return p;
  var o = e.oa + (e.ob - e.oa) * u / e.L, m = (e.ob - e.oa) / e.L, l = Math.sqrt(1 + m * m), hx = p.hx, hy = p.hy;
  p.x -= hy * o; p.y += hx * o; p.hx = (hx - hy * m) / l; p.hy = (hy + hx * m) / l;
  return p;
}
// The height of a road, in metres, at the point u of it. A bridge of an older map counts as 0 here (see deck).
function roadZ(e, u) {
  if (!e.hi) return 0;
  var a = 0, b = e.L, za = e.za, zb = e.zb, t = e.tie, by = function (o, d) { return roadZ(o.arm.e, o.arm.end ? o.arm.e.L - d : d); };
  if (t && t.a) { if (u <= t.a.m) return by(t.a, Math.max(0, u)); a = t.a.m; za = by(t.a, a); }
  if (t && t.b) { if (u >= e.L - t.b.m) return by(t.b, Math.max(0, e.L - u)); b = e.L - t.b.m; zb = by(t.b, t.b.m); }
  if (e.up || Math.abs(za - zb) > (b - a) / U_PER_M * ROAD_RAMP) return za + (zb - za) * clamp((u - a) / Math.max(b - a, 0.01), 0, 1);
  return Math.max(0, za - (u - a) / U_PER_M * ROAD_RAMP, zb - (b - u) / U_PER_M * ROAD_RAMP);
}
// A car's place in its lane: u = distance from the road's start, dir 1 = along it, -1 = back, ln = its lane number
function netAt(net, e, u, dir, ln) {
  var p = netPt(net, e, u), la = dir > 0 ? e.offF : e.offR, off = la.length ? la[(ln || 0) % la.length] : 0;
  if (dir < 0) { p.hx = -p.hx; p.hy = -p.hy; }
  // keep right: the right-hand side on a north-up map (y down) is (-hy, hx)
  p.x -= p.hy * off; p.y += p.hx * off;
  p.lvl = e.deck; p.z = roadZ(e, u); p.tip = e.hi ? Math.atan((roadZ(e, u + 2) - roadZ(e, u - 2)) * U_PER_M / (Math.min(e.L, u + 2) - Math.max(0, u - 2)) * dir) : 0; p.hid = p.low = false; // hid = under another road; low = and there is no room to see it there in 3D either
  e.under.forEach(function (s) { if (u > s[0] - 4 && u < s[1] + 4) { p.hid = true; if (s[2] < ROAD_GAP) p.low = true; } });
  return p;
}
// Where a car is right now, on a road or in the middle of a turn
function netPos(net, c) {
  if (!c.turn) return netAt(net, net.edges[c.e], c.u, c.dir, c.ln);
  var b = c.turn.b, n = c.turn.s.length - 1, k = 0;
  while (k < n - 1 && c.turn.s[k + 1] < c.tu) k++;
  var a = c.turn.s[k], z = c.turn.s[k + 1], t = (k + (z > a ? clamp((c.tu - a) / (z - a), 0, 1) : 0)) / n;
  var q = bezAt(b, t), e = net.edges[c.e]; q.lvl = e.deck; q.hid = q.low = false; q.z = c.turn.z[0] + (c.turn.z[1] - c.turn.z[0]) * t; q.tip = Math.atan((c.turn.z[1] - c.turn.z[0]) * U_PER_M / c.turn.L); return q;
}
function bezAt(b, t) {
  var m = 1 - t, a0 = m * m * m, a1 = 3 * m * m * t, a2 = 3 * m * t * t, a3 = t * t * t;
  var x = a0 * b[0] + a1 * b[2] + a2 * b[4] + a3 * b[6], y = a0 * b[1] + a1 * b[3] + a2 * b[5] + a3 * b[7];
  var hx = m * m * (b[2] - b[0]) + 2 * m * t * (b[4] - b[2]) + t * t * (b[6] - b[4]), hy = m * m * (b[3] - b[1]) + 2 * m * t * (b[5] - b[3]) + t * t * (b[7] - b[5]), L = Math.hypot(hx, hy) || 1;
  return { x: x, y: y, hx: hx / L, hy: hy / L };
}
// The smooth path from one lane into the next: starts and ends in the lanes' own directions
function netTurn(p, q) {
  var D = Math.hypot(q.x - p.x, q.y - p.y);
  if (D < 0.05) return null;
  var th = Math.acos(clamp(p.hx * q.hx + p.hy * q.hy, -1, 1)), k = th < 0.05 ? D / 3 : D * 2 / 3 * Math.tan(th / 4) / Math.sin(th / 2);
  var b = [p.x, p.y, p.x + p.hx * k, p.y + p.hy * k, q.x - q.hx * k, q.y - q.hy * k, q.x, q.y], s = [0], o = p, n = 12;
  for (var i = 1; i <= n; i++) { var c = bezAt(b, i / n); s.push(s[i - 1] + Math.hypot(c.x - o.x, c.y - o.y)); o = c; }
  return { b: b, s: s, L: s[n], sharp: th > 0.6, z: [p.z || 0, q.z || 0] };
}
// The lanes open to a car on this road going this way; lane 0 is the one next to the middle of the road
function laneCount(e, dir) { return Math.max(1, (dir > 0 ? e.offF : e.offR).length); }
// The lane a car takes on its next road. Straight on it stays in its lane, and only a car whose lane ends moves over.
// N.links says which lanes run on into each other: al 'in' = counted from the middle of the road, 'out' = from the outside.
function laneInto(net, n, e, dir, x, xdir, ln, rnd) {
  var N = net.nodes[n], c0 = laneCount(e, dir), c1 = laneCount(x, xdir), k = null;
  if (c1 === 1) return 0;
  (N.links || []).forEach(function (o) {
    var i = function (a, E, end) { return a.e === E && a.end === end; }, f = dir > 0 ? 1 : 0, t = xdir > 0 ? 0 : 1;
    if ((i(o.a, e, f) && i(o.b, x, t)) || (i(o.b, e, f) && i(o.a, x, t))) k = o.al;
  });
  if (k === 'in') return Math.min(ln, c1 - 1);
  if (k === 'out') return clamp(ln + c1 - c0, 0, c1 - 1);
  var p = netPt(net, e, dir > 0 ? e.L : 0), q = netPt(net, x, xdir > 0 ? 0 : x.L), s = dir * xdir, turn = Math.atan2((p.hx * q.hy - p.hy * q.hx) * s, (p.hx * q.hx + p.hy * q.hy) * s);
  if (N.ring) return Math.floor(rnd() * c1);
  return turn > 0.6 ? c1 - 1 : turn < -0.6 ? 0 : Math.min(ln, c1 - 1); // a right turn into the outside lane, a left turn into the inside one
}
// The roads inside a box on the map (its middle x / y and size w / d), for a car that stays in an area.
// of: road -> the parts of it that lie inside, as [from, to]; ent: where a car can start or come back in;
// len: how much road there is. A part that ends at the box stops a little before it, so a car can turn there.
function netArea(net, box) {
  var key = [box.x, box.y, box.w, box.d].join(','), all = net.areas || (net.areas = {});
  if (all[key]) return all[key];
  var l = box.x - box.w / 2, r = box.x + box.w / 2, t = box.y - box.d / 2, b = box.y + box.d / 2, A = { of: {}, ent: [], len: 0, ok: false };
  var isIn = function (e, u) { var p = netPt(net, e, u); return p.x >= l && p.x <= r && p.y >= t && p.y <= b; };
  net.edges.forEach(function (e) {
    var n = Math.max(2, Math.ceil(e.L / 10)), parts = [], from = isIn(e, 0) ? 0 : null, was = from === 0;
    for (var i = 1; i <= n; i++) {
      var u = e.L * i / n, now = isIn(e, u);
      if (now !== was) {
        var lo = e.L * (i - 1) / n, hi = u;
        for (var k = 0; k < 8; k++) { var m = (lo + hi) / 2; if (isIn(e, m) === was) lo = m; else hi = m; }
        if (now) from = hi; else { parts.push([from, lo]); from = null; }
      }
      was = now;
    }
    if (from != null) parts.push([from, e.L]);
    var pad = e.w / 2 + 6;
    parts = parts.map(function (q) { return [q[0] > 0 ? q[0] + pad : 0, q[1] < e.L ? q[1] - pad : e.L]; }).filter(function (q) {
      if (q[0] === 0 && q[1] === e.L) return true;
      return q[1] - q[0] >= 12 + (q[0] === 0 ? e.ta : 0) + (q[1] === e.L ? e.tb : 0);
    });
    if (!parts.length) return;
    A.of[e.i] = parts;
    parts.forEach(function (q) {
      A.len += q[1] - q[0];
      if (q[0] > 0 && netOk(e, 1)) A.ent.push({ e: e.i, u: q[0], dir: 1 });
      if (q[1] < e.L && netOk(e, -1)) A.ent.push({ e: e.i, u: q[1], dir: -1 });
    });
  });
  net.entries.forEach(function (o) { var e = net.edges[o.e]; if (A.of[o.e] && netPart(A, e, o.dir > 0 ? 0 : e.L)) A.ent.push({ n: o.n, e: o.e, u: o.dir > 0 ? 0 : e.L, dir: o.dir }); });
  A.ok = A.len >= 72; // 20 m
  return (all[key] = A);
}
// The part of road e, inside area A, that holds the point u of it
function netPart(A, e, u) { return (A.of[e.i] || []).filter(function (q) { return u >= q[0] - 0.5 && u <= q[1] + 0.5; })[0] || null; }
// How far a car can go on along its road; out = its area ends there, not the road
function netEnd(net, car) {
  var e = net.edges[car.e], u = car.dir > 0 ? e.L - e.tb : e.ta, q = car.area ? netPart(car.area, e, car.u) : null;
  if (!q || (car.dir > 0 ? q[1] >= e.L : q[0] <= 0)) return { u: u, out: false };
  return { u: car.dir > 0 ? q[1] : q[0], out: true };
}
// Pick the road a car takes at the end of its road: straight on is likelier, back the way it came only at a dead end.
// jump = it leaves the map here (or its one-way road ends) and comes back in somewhere else.
function netNext(net, car, rnd) {
  var e = net.edges[car.e], n = car.dir > 0 ? e.b : e.a, N = net.nodes[n];
  var here = netPt(net, e, car.dir > 0 ? e.L : 0), hx = here.hx * car.dir, hy = here.hy * car.dir;
  var A = car.area, enter = function () {
    var g = (A ? A.ent : net.entries).filter(function (o) { return o.n !== n; });
    if (!g.length) return null;
    var o = g[Math.floor(rnd() * g.length)]; return { e: o.e, dir: o.dir, u: o.u, jump: true };
  };
  if (N.gate && !(A && netOk(e, -car.dir))) { var g1 = enter(); if (g1) return g1; }
  var opts = [], sharp = null;
  N.edges.forEach(function (ei) {
    var x = net.edges[ei];
    [[x.a === n, 1], [x.b === n, -1]].forEach(function (o) {
      if (!o[0] || !netOk(x, o[1])) return;
      if (ei === car.e && o[1] === -car.dir) return;
      var part = A && netPart(A, x, o[1] > 0 ? 0 : x.L); // a car with an area stays on the roads in it, and rather on those that don't lead out
      if (A && !part) return;
      var h = netPt(net, x, o[1] > 0 ? 0 : x.L), dot = (h.hx * hx + h.hy * hy) * o[1];
      if (dot < -0.6) { if (!sharp || dot > sharp.dot) sharp = { e: ei, dir: o[1], dot: dot }; return; } // back nearly the way it came: only if nothing else goes on
      opts.push({ e: ei, dir: o[1], wt: (dot > 0.7 ? 3 : 1) * (x.blind && !e.blind ? 0.06 : 1) * (part && part[1] - part[0] < x.L ? 0.25 : 1) });
    });
  });
  // where a slip road leaves, only the lanes that lead to it go there, and a lane that ends there mostly does
  if (N.slip && opts.length > 1) {
    var S = N.slip, so = opts.filter(function (o) { return o.e === S.e.i; })[0], c0 = laneCount(e, car.dir), cl = clamp(car.ln || 0, 0, c0 - 1);
    if (so && e !== S.e) {
      var lead = S.al === 'in' ? cl < laneCount(S.e, so.dir) : cl >= c0 - laneCount(S.e, so.dir);
      if (!lead) opts = opts.filter(function (o) { return o !== so; });
      else opts.forEach(function (o) { if (o !== so && (S.al === 'in' ? c0 - 1 - cl : cl) >= laneCount(net.edges[o.e], o.dir)) o.wt *= 0.15; });
    }
  }
  if (!opts.length) {
    if (sharp) return sharp;
    if (netOk(e, -car.dir)) return { e: e.i, dir: -car.dir };
    // the end of a one-way road that leads nowhere: go on from another place, never stand still
    return enter() || { e: e.i, dir: car.dir, jump: true };
  }
  var sum = 0; opts.forEach(function (o) { sum += o.wt; });
  var r = rnd() * sum;
  for (var i = 0; i < opts.length; i++) { r -= opts[i].wt; if (r <= 0) return opts[i]; }
  return opts[0];
}
// Put a car on the road nearest its start point, facing its set direction. area = the netArea it stays in, if any
function netPlace(net, x, y, ang, rev, area) {
  var tx = Math.cos(ang * Math.PI / 180) * (rev ? -1 : 1), ty = Math.sin(ang * Math.PI / 180) * (rev ? -1 : 1);
  var best = null, bd = Infinity;
  net.edges.forEach(function (e) {
    var u;
    if (e.t === 'line') {
      var A = net.nodes[e.a], B = net.nodes[e.b];
      u = clamp(((x - A.x) * (B.x - A.x) + (y - A.y) * (B.y - A.y)) / e.L, 0, e.L);
    } else {
      var th = Math.atan2(y - e.cy, x - e.cx), lo = Math.min(e.t0, e.t1), hi = Math.max(e.t0, e.t1);
      while (th < lo) th += Math.PI * 2; while (th > lo + Math.PI * 2) th -= Math.PI * 2;
      if (th > hi) th = (th - hi < lo + Math.PI * 2 - th) ? hi : lo;
      u = (th - e.t0) / (e.t1 - e.t0) * e.L;
    }
    if (area) { // the nearest place inside the car's area
      var u0 = u, bu = null;
      (area.of[e.i] || []).forEach(function (q) { var c = clamp(u0, q[0], q[1]); if (bu == null || Math.abs(c - u0) < Math.abs(bu - u0)) bu = c; });
      if (bu == null) return; u = bu;
    }
    var p = netPt(net, e, u), dist = Math.hypot(p.x - x, p.y - y), cos = p.hx * tx + p.hy * ty;
    if (!area && dist > e.w / 2 + 40) return;
    var want = cos >= 0 ? 1 : -1;
    if (!netOk(e, want)) want = -want; // a one-way road: the car goes the way the road allows
    // where roads cross, take the one that runs the car's way
    var score = dist + (1 - Math.abs(cos)) * e.w / 2 + (want * cos < -0.3 ? e.w / 2 : 0);
    if (score >= bd) return;
    bd = score; best = { e: e.i, u: clamp(u, Math.min(e.ta, e.L / 2), Math.max(e.L - e.tb, e.L / 2)), dir: want };
  });
  return best;
}
// Move a car d map units along the network. It never stops: every road end leads on, turns back or leaves the map.
// car.area (netArea) keeps it on the roads inside a box.
function netStep(net, car, d, rnd) {
  for (var guard = 0; d > 0 && guard < 60; guard++) {
    if (car.turn) {
      if (car.tu + d < car.turn.L) { car.tu += d; return; }
      d -= car.turn.L - car.tu; car.turn = null;
    }
    var e = net.edges[car.e], end = netEnd(net, car), left = (end.u - car.u) * car.dir;
    if (d < left) { car.u += car.dir * d; return; }
    d -= Math.max(0, left);
    car.ln = (car.ln || 0) % laneCount(e, car.dir);
    if (end.out) { // the edge of its area: it turns round there, or on a one-way road comes in again at another side
      if (netOk(e, -car.dir)) {
        var here = netAt(net, e, end.u, car.dir, car.ln);
        car.u = end.u; car.dir = -car.dir; car.ln = 0; car.turn = netTurn(here, netAt(net, e, end.u, car.dir, 0)); car.tu = 0;
        continue;
      }
      var ins = car.area.ent.filter(function (o) { return o.e !== car.e; }), again = car.area.ent.filter(function (o) { return o.e === car.e; });
      var q = netPart(car.area, e, car.u), o = again.length && (rnd() < 0.5 || !ins.length) ? again[Math.floor(rnd() * again.length)] : ins.length ? ins[Math.floor(rnd() * ins.length)] : { e: car.e, dir: car.dir, u: car.dir > 0 ? q[0] : q[1] };
      car.e = o.e; car.dir = o.dir; car.u = o.u; car.ln = Math.floor(rnd() * laneCount(net.edges[o.e], o.dir));
      continue;
    }
    var from = netAt(net, e, car.dir > 0 ? e.L - e.tb : e.ta, car.dir, car.ln), nx = netNext(net, car, rnd), x = net.edges[nx.e];
    car.ln = nx.jump ? Math.floor(rnd() * laneCount(x, nx.dir)) : x === e ? 0 : laneInto(net, car.dir > 0 ? e.b : e.a, e, car.dir, x, nx.dir, car.ln, rnd);
    car.e = nx.e; car.dir = nx.dir;
    if (nx.jump) { car.u = nx.u != null ? nx.u : nx.dir > 0 ? 0 : x.L; continue; }
    car.u = nx.dir > 0 ? x.ta : x.L - x.tb;
    car.turn = netTurn(from, netAt(net, x, car.u, car.dir, car.ln)); car.tu = 0;
  }
}
// How fast a car goes just now: slower into and through a sharp turn
function netPace(net, car) {
  if (car.turn) return car.turn.sharp ? 0.55 : 1;
  var e = net.edges[car.e], end = netEnd(net, car), left = (end.u - car.u) * car.dir, N = net.nodes[car.dir > 0 ? e.b : e.a];
  if (end.out) return left < 40 && netOk(e, -car.dir) ? 0.6 + 0.4 * Math.max(0, left) / 40 : 1;
  return N.slow && !N.gate && left < 40 ? 0.6 + 0.4 * Math.max(0, left) / 40 : 1;
}
// May a car drive along this road (dir 1) or back along it (dir -1)?
function netOk(e, dir) { return dir > 0 ? !e.noF : !(e.one || e.noR); }
