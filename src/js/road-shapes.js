// ---- Road shapes: how roads join, for drawing and for driving ----
// roadJoints decides, for every junction of a road network, how far before it each road stops being a plain strip:
//   e.da / e.db  where the strip ends and the junction's own shape begins (at the road's start / end)
//   e.ma / e.mb  where the lane lines end
//   e.ta / e.tb  where a car starts its turn
// Where a road has more or fewer lanes than the next one, the lanes that go on run straight through, and only the outside
// ones end or begin (lineUpLanes, laneWidths, laneChange).
// roadArt turns the network into shapes: strips that run through every bend in one piece, junctions with rounded
// corners, and lane lines. The Current look (SVG), the flat canvas for phones and Realistic 3D all draw these same shapes.
function netArms(net, N, n) {
  var out = [];
  N.edges.forEach(function (ei) {
    var e = net.edges[ei];
    [[e.a === n, 0], [e.b === n, 1]].forEach(function (o) {
      if (!o[0]) return;
      var p = netPt(net, e, o[1] ? e.L : 0), sg = o[1] ? -1 : 1; // hx, hy point away from the junction
      out.push({ e: e, end: o[1], hx: p.hx * sg, hy: p.hy * sg, an: Math.atan2(p.hy * sg, p.hx * sg) });
    });
  });
  return out;
}
// Lanes seen by someone driving away from the junction along this road: r = on their right, l = towards them
function armLanes(a) { var ln = a.e.ln; return ln ? { r: a.end ? ln.nA : ln.nB, l: a.end ? ln.nB : ln.nA, med: ln.med } : { r: 1, l: 0, med: 0 }; }
function sameLanes(a, b) {
  var p = armLanes(a), q = armLanes(b);
  return p.r === q.l && p.l === q.r && Math.abs(p.med - q.med) < 0.5 && Math.abs(a.e.w - b.e.w) < 1.5 && !a.e.one && !b.e.one;
}
// One side of a lane change: the arms a and b seen while driving from a into b, and what lines up between them.
//   R / L = [lanes on a, lanes on b] right / left of the line both roads share;  ca / cb = that line's place, right of each centre
//   edge: a one-way road whose lanes end on the inside, so that the outside edge is the shared line
function laneMatch(a, b, edge) {
  var p = armLanes(a), q = armLanes(b), la = a.e.ln ? a.e.ln.lw : a.e.w, lb = b.e.ln ? b.e.ln.lw : b.e.w, m = { a: a, b: b, la: la, lb: lb, ma: p.med, mb: q.med, R: [p.l, q.r], L: [p.r, q.l], al: 'in' };
  m.ca = p.r * la + p.med / 2 - a.e.w / 2; m.cb = q.l * lb + q.med / 2 - b.e.w / 2;
  if (edge) { m.al = 'out'; var t = m.R; m.R = m.L; m.L = t; var g = m.L[0] ? 1 : -1; m.ca = g * a.e.w / 2; m.cb = g * b.e.w / 2; }
  return m;
}
// Move roads a little sideways (e.oa, e.ob) so that lanes which go on line up where two roads meet. The step is spread
// over the whole length of the roads, so they still look straight, and it fades out along long roads.
function lineUpLanes(net) {
  var at = {}, G = [], key = function (a) { return a.e.i * 2 + a.end; };
  // s = the shift to the right of the driving direction from a into b; an arm's own shift is to the right of its road
  var put = function (g, a, toward, k) { if (at[key(a)]) return; var sg = (toward ? a.end : !a.end) ? 1 : -1, o = { g: g, a: a, sg: sg, k: k * sg }; at[key(a)] = o; g.on.push(o); };
  net.nodes.forEach(function (N) {
    if (N.ring) { N.arms.forEach(function (a) { put({ v: 0, on: [], fix: 1 }, a, true, 0); }); return; }
    N.match.forEach(function (m) {
      var ga = at[key(m.a)], gb = at[key(m.b)], g, z, ca = m.ca, cb = N.kind === 'split' ? m.cb * 0.5 : m.cb; // the two halves of a road that splits bend apart a little as well
      if (ga && gb) return;
      if (gb) { put(gb.g, m.a, true, gb.k * (gb.a.end ? -1 : 1) + cb - ca); return; }
      if (!ga) { g = { v: 0, on: [] }; G.push(g); put(g, m.a, true, 0); ga = at[key(m.a)]; z = 0; } else { g = ga.g; z = ga.k * (ga.a.end ? 1 : -1); if (ga.sg !== (m.a.end ? 1 : -1)) return; }
      put(g, m.b, false, z + ca - cb);
    });
    if (N.slip) {
      var S = N.slip, o = at[key(S.by)], tow = S.by === N.match[0].a; if (o) put(o.g, S.c, S.near === N.match[0].a, o.k * o.sg + S.side * Math.max(0, S.by.e.w - S.c.e.w) / 2);
    }
    N.arms.forEach(function (a) { if (!at[key(a)]) { var g2 = { v: 0, on: [] }; G.push(g2); put(g2, a, true, 0); } });
  });
  var val = function (o) { return o.g.v * o.sg + o.k; }, EPS = 3e-6;
  if (G.every(function (g) { return g.on.every(function (o) { return !o.k; }); })) return;
  for (var it = 0; it < 1500; it++) {
    var big = 0;
    G.forEach(function (g) {
      var up = 0, dn = 0;
      g.on.forEach(function (o) {
        var e = o.a.e, t = at[e.i * 2 + (o.a.end ? 0 : 1)]; if (!t || t.g === g || e.one) return;
        var w = 1 / Math.max(e.L, 1), z = EPS * Math.max(e.L, 300); up += o.sg * (w * val(t) - (w + z) * o.k); dn += w + z;
      });
      if (!dn) return;
      var v = up / dn; big = Math.max(big, Math.abs(v - g.v)); g.v = v;
    });
    if (big < 0.004) break;
  }
  Object.keys(at).forEach(function (k) { var o = at[k], v = val(o); if (Math.abs(v) < 0.02 || o.a.e.one) v = 0; o.a.e[o.a.end ? 'ob' : 'oa'] = v; });
}
function roadJoints(net) {
  var set = function (a, d, m, t) { var s = a.end ? 'b' : 'a'; a.e['d' + s] = d; a.e['m' + s] = Math.max(m, d); a.e['t' + s] = t; };
  net.edges.forEach(function (e) { e.da = e.db = e.ma = e.mb = e.ta = e.tb = 0; });
  // how far back a bend of this many radians starts: a gentle bend is drawn out, a corner stays tight
  var bend = function (a, b, th) {
    var w = Math.max(a.e.w, b.e.w), room = Math.min(a.e.L, b.e.L) * 0.44;
    if (th < 0.004) return 0;
    return Math.min(room, th < 0.6 ? w * 5 : Math.max(w * 0.7, 1.7 * w * Math.tan(Math.min(th, 2.6) / 2)));
  };
  // how long a change of lanes takes: about 50 m for each lane that ends or begins, where the roads leave room for it
  var taper = function (m) {
    var n = Math.max(Math.abs(m.R[0] - m.R[1]), Math.abs(m.L[0] - m.L[1])), w = Math.max(m.la, m.lb);
    return n ? Math.min(n * w * 15, 560) : 16 + 5 * Math.max(Math.abs(m.a.e.w - m.b.e.w), 2 * Math.abs(m.la - m.lb));
  };
  var turn = function (a, b) { return Math.PI - Math.acos(clamp(a.hx * b.hx + a.hy * b.hy, -1, 1)); };
  var oneWay = function (a) { var p = armLanes(a); return !p.r || !p.l; };
  // later: lane changes that wait until every other junction has taken its part of the roads
  var later = [], link = function (N, m) { N.match.push(m); N.links.push({ a: m.a, b: m.b, al: m.al }); };
  net.nodes.forEach(function (N, n) {
    var arms = N.arms = netArms(net, N, n);
    N.kind = 'end'; N.slow = false; N.pair = N.slip = null; N.taper = []; N.match = []; N.links = [];
    if (N.ring) {
      N.kind = 'ring'; N.slow = true;
      var g = N.ring, gap = g.ro - g.R;
      arms.forEach(function (a) { if (a.e.one) set(a, 0, 0, Math.min(16, a.e.L * 0.4)); else set(a, gap * 0.6, gap + 10, Math.min(gap + 14, a.e.L * 0.45)); });
      return;
    }
    if (arms.length === 1) { set(arms[0], 0, 0, N.gate ? 0 : Math.min(arms[0].e.w * 0.6, arms[0].e.L * 0.4)); N.slow = !N.gate; return; }
    if (arms.length === 2) {
      var th = turn(arms[0], arms[1]), T = bend(arms[0], arms[1], th), ok = sameLanes(arms[0], arms[1]) && arms[0].e.deck === arms[1].e.deck && th < 2.7;
      var mt = laneMatch(arms[0], arms[1]); link(N, mt);
      if (!ok) { N.taper = [mt]; later.push({ N: N, m: mt, min: T, on: arms }); }
      N.kind = ok ? 'bend' : 'taper'; if (ok) N.pair = [arms[0], arms[1]];
      N.slow = th > 0.6;
      arms.forEach(function (a) { set(a, T, T, T); });
      return;
    }
    arms.sort(function (a, b) { return a.an - b.an; });
    // a road that splits into two one-way roads, one each way: each half of it runs on into its own road
    if (arms.length === 3) {
      var stem = arms.filter(function (a) { return !oneWay(a) && !a.e.one; }), go = arms.filter(function (a) { return !armLanes(a).l; })[0], come = arms.filter(function (a) { return !armLanes(a).r; })[0];
      if (stem.length === 1 && go && come && turn(stem[0], go) < 0.5 && turn(stem[0], come) < 0.5 && come.hx * go.hy - come.hy * go.hx > 0 && arms[0].e.deck === arms[1].e.deck && arms[1].e.deck === arms[2].e.deck) {
        N.kind = 'split';
        [go, come].forEach(function (b) {
          var m = laneMatch(stem[0], b); if (b === go) m.L = [0, 0]; else m.R = [0, 0];
          link(N, m); N.taper.push(m); set(b, 4, 4, 4); later.push({ N: N, m: m, min: 4, on: [b] });
        });
        set(stem[0], 4, 4, 4);
        return;
      }
    }
    // a slip road: one road runs straight on, the others leave or join it at a flat angle
    var best = null;
    arms.forEach(function (a, i) { arms.forEach(function (b, j) {
      if (j <= i || a.e.deck !== b.e.deck) return;
      var t = turn(a, b), same = sameLanes(a, b), sc = t + (same ? 0 : 0.2) - (a.e.deck || a.e.up ? 1 : 0);
      if (t < 0.35 && (!best || sc < best.sc)) best = { a: a, b: b, t: t, sc: sc, same: same };
    }); });
    if (best && arms.every(function (c) { return c === best.a || c === best.b || Math.max(turn(c, best.a), turn(c, best.b)) > Math.PI - 0.6; })) {
      N.kind = 'merge'; if (best.same) N.pair = [best.a, best.b];
      var T1 = bend(best.a, best.b, best.t) * 0.5, sl = arms.length === 3 ? arms.filter(function (c) { return c !== best.a && c !== best.b; })[0] : null, near = null, wide = null, side = 0, inner = false;
      if (sl) {
        near = turn(sl, best.a) > turn(sl, best.b) ? best.a : best.b;
        side = sl.hx * best.a.hy - sl.hy * best.a.hx > 0 ? 1 : -1; // 1 = right of the way from a into b
        // lanes end where the slip road is: on the inside only where it leaves a one-way road on that side
        var pa = armLanes(best.a), pb = armLanes(best.b), rt = !pa.r && !pb.l, lt = !pa.l && !pb.r;
        inner = (rt && side < 0) || (lt && side > 0);
        N.slip = { c: sl, e: sl.e, near: near, by: near === best.a ? best.b : best.a, side: side, al: inner ? 'in' : 'out' };
        arms.forEach(function (o) { if (o !== sl) N.links.push({ a: sl, b: o, al: N.slip.al }); });
      }
      var mm = laneMatch(best.a, best.b, inner); link(N, mm);
      if (!best.same) {
        N.taper = [mm];
        // the lane runs on at full width as far as the slip road, and ends beside it
        if (sl && near.e.w < N.slip.by.e.w) { wide = N.slip.by; T1 = 3; }
        later.push({ N: N, m: mm, min: T1, on: wide ? [near] : [best.a, best.b] });
      }
      arms.forEach(function (c) {
        if (c === best.a || c === best.b) { set(c, T1, T1, Math.max(T1, Math.min(c.e.w * 1.5, c.e.L * 0.3))); return; }
        var ph = Math.min(Math.PI - turn(c, best.a), Math.PI - turn(c, best.b)), m = clamp((c.e.w + best.a.e.w) / 2 / Math.sin(Math.max(ph, 0.08)), c.e.w, c.e.w * 6);
        set(c, wide ? 1 : Math.min(c.e.w * 0.6, c.e.L * 0.3), Math.min(m, c.e.L * 0.8), Math.min(m, c.e.L * 0.45));
      });
      return;
    }
    N.kind = 'cross'; N.slow = true;
    // lanes run straight across too
    var free = arms.slice(), op;
    while ((op = (function () { var o = null; free.forEach(function (a, i) { free.forEach(function (b, j) { var t = turn(a, b); if (j > i && t < 0.35 && (!o || t < o.t)) o = { a: a, b: b, t: t }; }); }); return o; })())) {
      link(N, laneMatch(op.a, op.b)); free = free.filter(function (a) { return a !== op.a && a !== op.b; });
    }
    arms.forEach(function (a) { a.T = 2; });
    arms.forEach(function (a, i) {
      var b = arms[(i + 1) % arms.length], ph = b.an - a.an; if (ph <= 0) ph += Math.PI * 2;
      if (ph < 0.3 || ph > Math.PI - 0.05) return;
      var ha = a.e.w / 2, hb = b.e.w / 2, ex = cornerR(a, b) / Math.tan(ph / 2);
      a.T = Math.max(a.T, (hb + ha * Math.cos(ph)) / Math.sin(ph) + ex); b.T = Math.max(b.T, (ha + hb * Math.cos(ph)) / Math.sin(ph) + ex);
    });
    arms.forEach(function (a) { var w = Math.max.apply(null, arms.map(function (o) { return o.e.w; })), T2 = Math.min(a.T, w * 2.6, a.e.L * 0.7); set(a, T2, T2 + 3, T2); });
  });
  // lane changes take what the other junctions leave of each road; two lane changes on one road share it
  var isLate = {}; later.forEach(function (o) { o.on.forEach(function (a) { isLate[a.e.i * 2 + a.end] = 1; }); });
  var rooms = later.map(function (o) {
    var r = o.on.map(function (a) { var e = a.e, oth = isLate[e.i * 2 + (a.end ? 0 : 1)]; return Math.max(e.L * 0.3, oth ? e.L * 0.48 : e.L * 0.96 - (a.end ? e.ma : e.mb)); });
    var want = Math.max(taper(o.m), o.min * o.on.length), T = [Math.min(want / r.length, r[0])];
    if (r.length > 1) { T[1] = Math.min(want - T[0], r[1]); T[0] = Math.min(want - T[1], r[0]); }
    return T.map(function (t) { return Math.max(t, o.min); });
  });
  later.forEach(function (o, i) { o.on.forEach(function (a, j) { set(a, rooms[i][j], rooms[i][j], rooms[i][j]); }); });
  lineUpLanes(net);
  // a short road shares its length between its two junctions
  net.edges.forEach(function (e) {
    [['da', 'db', 0.98], ['ma', 'mb', 1], ['ta', 'tb', 0.94]].forEach(function (k) { var s = e[k[0]] + e[k[1]], max = e.L * k[2]; if (s > max) { e[k[0]] *= max / s; e[k[1]] *= max / s; } });
  });
}
// How wide each lane beside the shared line is, t = 0 at the start of a lane change and 1 at its end.
// Lanes that go on keep their width. Of the others the outermost ends first, one after the other.
function laneWidths(n, la, lb, t) {
  var k = Math.abs(n[0] - n[1]), m = Math.min(n[0], n[1]), out = [], p = n[0] > n[1] ? t : 1 - t;
  for (var i = 0; i < Math.max(n[0], n[1]); i++) out.push(i < m ? la + (lb - la) * t : (n[0] > n[1] ? la : lb) * (1 - clamp(p * k - (k - 1 - (i - m)), 0, 1)));
  return out;
}
// The shapes of a lane change: one strip of asphalt and the lines on it
function laneChange(m, p, q, lvl) {
  var P = { x: p.x + p.hy * m.ca, y: p.y - p.hx * m.ca, hx: -p.hx, hy: -p.hy }, Q = { x: q.x - q.hy * m.cb, y: q.y + q.hx * m.cb, hx: q.hx, hy: q.hy };
  var c = plSame([[P.x, P.y]].concat(bendPts(P, Q), [[Q.x, Q.y]])); if (c.length < 2) return [];
  var len = plLen(c), n = Math.max(6, Math.min(60, Math.ceil(len / 9))), pts = [[P.x, P.y]], i;
  for (i = 1; i < n; i++) { var cut = plCut(c, 0, len * i / n); pts.push(cut[cut.length - 1]); } pts.push([Q.x, Q.y]);
  var one = plOff(pts, 1), at = function (i, o) { return [pts[i][0] + (one[i][0] - pts[i][0]) * o, pts[i][1] + (one[i][1] - pts[i][1]) * o]; }, out = [], edge = {}, sum = { R: [], L: [] };
  // the places of the lane edges on each side, from the shared line outwards
  ['R', 'L'].forEach(function (s) {
    for (i = 0; i <= n; i++) { var t = i / n, x = m.al === 'in' ? (m.ma + (m.mb - m.ma) * t) / 2 : 0, w = laneWidths(m[s], m.la, m.lb, t); if (!w.length) x = 0; sum[s].push([x].concat(w.map(function (v) { return x += v; }))); }
    edge[s] = sum[s].map(function (a, j) { return at(j, (s === 'R' ? 1 : -1) * a[a.length - 1]); });
  });
  out.push({ k: 'road', lvl: lvl, pts: edge.R.concat(edge.L.slice().reverse()), strip: [edge.L, edge.R], ids: [m.a.e.id, m.b.e.id] });
  var line = function (w, col, dash, f) { // f = place at each step, or null where there is no such line
    var run = []; for (var j = 0; j <= n + 1; j++) { var o = j <= n ? f(j) : null; if (o != null) run.push(at(j, o)); else { if (plLen(run) > 6) out.push({ k: 'line', lvl: lvl, pts: run, w: w, c: col, dash: dash }); run = []; } }
  };
  ['R', 'L'].forEach(function (s) {
    for (var k = 1; k < Math.max(m[s][0], m[s][1]); k++) (function (k) { line(1.4, 'white', [10, 10], function (j) { var a = sum[s][j]; return a[k + 1] - a[k] > 1.2 ? (s === 'R' ? 1 : -1) * a[k] : null; }); })(k);
  });
  // the middle of a two-way road
  var both = function (j) { var a = sum.R[j], b = sum.L[j]; return a.length > 1 && b.length > 1 && a[a.length - 1] > 1.2 && b[b.length - 1] > 1.2; }, pl = function (a) { return a.e.ln && a.e.ln.plain; };
  if ((pl(m.a) || pl(m.b)) && !m.ma && !m.mb) line(Math.min(m.a.e.w, m.b.e.w) >= 18 ? 1.8 : 1.3, 'white', [14, 14], function (j) { return both(j) ? 0 : null; });
  else if (m.ma > 0 && m.mb > 0) out.push({ k: 'med', lvl: lvl, pts: pts, w: Math.min(m.ma, m.mb), id: m.a.e.id, walk: null });
  else if (m.al === 'in') [-1.1, 1.1].forEach(function (o) { line(0.9, 'yellow', null, function (j) { return both(j) ? o : null; }); });
  return out;
}
function cornerR(a, b) { return clamp(Math.min(a.e.w, b.e.w) * 0.65, 5, 26); }
// ---- polylines ----
function plLen(p) { var L = 0; for (var i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
// the part of a line between two distances along it
function plCut(p, s0, s1) {
  var out = [], L = 0;
  for (var i = 1; i < p.length; i++) {
    var a = p[i - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d < 1e-9) continue;
    var pt = function (s) { var t = (s - L) / d; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    if (!out.length && s0 <= L + d) out.push(pt(Math.max(s0, L)));
    if (out.length) { if (s1 <= L + d) { out.push(pt(s1)); return out; } out.push(b); }
    L += d;
  }
  return out;
}
// a line moved sideways (to its right on the map for a positive distance)
function plOff(p, o) {
  if (!o) return p;
  return p.map(function (q, i) {
    var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], h1x = q[0] - a[0], h1y = q[1] - a[1], h2x = b[0] - q[0], h2y = b[1] - q[1];
    var l1 = Math.hypot(h1x, h1y), l2 = Math.hypot(h2x, h2y);
    if (l1 < 1e-9) { h1x = h2x; h1y = h2y; l1 = l2; } if (l2 < 1e-9) { h2x = h1x; h2y = h1y; l2 = l1; }
    var hx = h1x / l1 + h2x / l2, hy = h1y / l1 + h2y / l2, l = Math.hypot(hx, hy) || 1, k = o / Math.max(0.5, l / 2);
    return [q[0] - hy / l * k, q[1] + hx / l * k];
  });
}
function plSame(p) { return p.filter(function (q, i) { return !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 0.05; }); }
// the centre line of an edge between two distances from its start
function edgePts(net, e, u0, u1) {
  var n = e.t === 'line' ? 1 : Math.max(2, Math.ceil(Math.abs((e.t1 - e.t0) * (u1 - u0) / e.L) / 0.07)), out = [];
  for (var i = 0; i <= n; i++) { var p = netPt(net, e, u0 + (u1 - u0) * i / n); out.push([p.x, p.y]); }
  return out;
}
function bendPts(p, q) {
  var t = netTurn(p, q); if (!t) return [];
  var n = Math.max(8, Math.ceil(Math.acos(clamp(p.hx * q.hx + p.hy * q.hy, -1, 1)) / 0.09)), out = [];
  for (var i = 1; i < n; i++) { var c = bezAt(t.b, i / n); out.push([c.x, c.y]); }
  return out;
}
function quadPts(a, c, b) { var out = []; for (var i = 0; i <= 6; i++) { var t = i / 6, m = 1 - t; out.push([m * m * a[0] + 2 * m * t * c[0] + t * t * b[0], m * m * a[1] + 2 * m * t * c[1] + t * t * b[1]]); } return out; }
// Shapes to draw, in order. Each: { k, lvl, pts, ... } with k =
//   'road'  a filled outline (asphalt);  strip = [left side, right side] when it is a strip, mid = a point inside when it is a junction
//   'line'  a painted line: w wide, c = 'white' | 'yellow', dash = [on, off] or null
//   'med'   a raised median: w wide, id = its road, walk = the path on it { w, off } or null
//   'arrow' a painted arrow showing which way a one-way lane goes
//   'disc'  a roundabout's asphalt: x, y, ro (outside radius), ri (island)
function roadArt(net) {
  var out = [], seen = {}, from = 0;
  // which roads the shapes made since the last call belong to, and whether they lie on an older bridge
  var own = function (es) { var dk = es.some(function (e) { return e.deck; }) ? 1 : 0; for (; from < out.length; from++) { out[from].es = es; out[from].deck = dk; } };
  var pose = function (a, d) { var p = netPt(net, a.e, a.end ? a.e.L - d : d); return { x: p.x, y: p.y, hx: a.end ? -p.hx : p.hx, hy: a.end ? -p.hy : p.hy }; };
  var trim = function (a) { return a.end ? a.e.db : a.e.da; };
  var other = function (n, e, end) { var N = net.nodes[n]; if (!N.pair) return null; for (var i = 0; i < 2; i++) if (N.pair[i].e === e && N.pair[i].end === end) return N.pair[1 - i]; return null; };
  // strips: follow each road through its bends
  net.edges.forEach(function (e0) {
    if (seen[e0.i] || e0.one) return;
    // back to where this road starts
    var cur = { e: e0, end: 0 }, guard = 0;
    while (guard++ < 2000) {
      var pv = other(cur.end ? cur.e.b : cur.e.a, cur.e, cur.end);
      if (!pv || pv.e === e0) break;
      cur = { e: pv.e, end: pv.end ? 0 : 1 };
    }
    var first = cur, last = null, pts = [], ids = [], es = []; guard = 0;
    while (cur && !seen[cur.e.i] && guard++ < 2000) {
      var e = cur.e, fwd = !cur.end; seen[e.i] = 1; ids.push(e.id); es.push(e);
      var j0 = cur === first ? Math.max(0, (cur.end ? e.db : e.da) - 0.8) : cur.end ? e.db : e.da, oEnd = fwd ? 1 : 0, nx = other(fwd ? e.b : e.a, e, oEnd);
      if (nx && seen[nx.e.i]) nx = null;
      var d1 = fwd ? e.db : e.da, j1 = nx ? d1 : Math.max(0, d1 - 0.8);
      pts = pts.concat(fwd ? edgePts(net, e, j0, e.L - j1) : edgePts(net, e, e.L - j0, j1));
      if (nx) { var p = pose({ e: e, end: oEnd }, d1), q = pose(nx, trim(nx)); pts = pts.concat(bendPts({ x: p.x, y: p.y, hx: -p.hx, hy: -p.hy }, q)); }
      last = { e: e, end: oEnd };
      cur = nx ? { e: nx.e, end: nx.end } : null;
    }
    pts = plSame(pts);
    if (pts.length < 2) return;
    var ln = first.e.ln, w = first.e.w, rev = !!first.end, lvl = Math.max.apply(null, es.map(function (e) { return e.lvl; }));
    var l = plOff(pts, -w / 2), r = plOff(pts, w / 2);
    out.push({ k: 'road', lvl: lvl, pts: r.concat(l.slice().reverse()), strip: [l, r], ids: ids });
    own(es);
    var m0 = Math.max(0, (first.end ? first.e.mb : first.e.ma) - (first.end ? first.e.db : first.e.da)), m1 = Math.max(0, (last.end ? last.e.mb : last.e.ma) - (last.end ? last.e.db : last.e.da)), L = plLen(pts);
    if (L - m0 - m1 < 4) return;
    var mid = plCut(pts, m0, L - m1);
    var nL = rev ? ln.nB : ln.nA, nR = rev ? ln.nA : ln.nB, lw = ln.lw, k;
    var line = function (c, lwid, col, dash) { out.push({ k: 'line', lvl: lvl, pts: plOff(mid, c - w / 2), w: lwid, c: col, dash: dash }); }; // c = distance in from the left side
    if (ln.plain) line(w / 2, w >= 18 ? 1.8 : 1.3, 'white', [14, 14]);
    else {
      for (k = 1; k < nL; k++) line(k * lw, 1.4, 'white', [10, 10]);
      for (k = 1; k < nR; k++) line(nL * lw + ln.med + k * lw, 1.4, 'white', [10, 10]);
      if (ln.med > 0) out.push({ k: 'med', lvl: lvl, pts: plOff(mid, nL * lw + ln.med / 2 - w / 2), w: ln.med, id: first.e.id, walk: ln.walk ? { w: ln.ww, off: rev ? -ln.wo : ln.wo } : null });
      else if (nL && nR) { line(nL * lw - 1.1, 0.9, 'yellow', null); line(nL * lw + 1.1, 0.9, 'yellow', null); }
      else {
        // arrows on a one-way road, about every 60 m
        var M = L - m0 - m1, na = M < 60 ? 0 : Math.max(1, Math.round(M / 220));
        for (k = 0; k < nL + nR; k++) for (var q2 = 0; q2 < na; q2++) {
          var s = M * (q2 + 0.5) / na, seg = plCut(plOff(mid, (k + 0.5) * lw - w / 2), s - 5, s + 5);
          if (seg.length > 1) out.push({ k: 'arrow', lvl: lvl, pts: laneArrow(nR ? seg : seg.slice().reverse(), Math.min(lw * 0.5, 5)) });
        }
      }
    }
    own(es);
  });
  (net.bits || []).forEach(function (b) { if (b.inside) return; var l = plOff(b.pts, -b.w / 2), r = plOff(b.pts, b.w / 2); out.push({ k: 'road', lvl: b.lvl, pts: r.concat(l.slice().reverse()), strip: [l, r], ids: [b.id], es: [], deck: b.deck }); });
  (net.rings || []).forEach(function (g) { out.push({ k: 'disc', lvl: 0, x: g.cx, y: g.cy, ro: g.ro, ri: 2 * g.R - g.ro, es: [], deck: 0 }); });
  from = out.length;
  // junctions
  net.nodes.forEach(function (N) {
    var lvl = N.arms.reduce(function (m, a) { return Math.max(m, a.e.lvl); }, 0), side = function (p, w) { return [p.x - p.hy * w / 2, p.y + p.hx * w / 2]; };
    var all = N.arms.map(function (a) { return a.e; });
    if (N.taper.length) {
      N.taper.forEach(function (m) { laneChange(m, pose(m.a, trim(m.a)), pose(m.b, trim(m.b)), lvl).forEach(function (s) { out.push(s); }); own([m.a.e, m.b.e]); });
    }
    // a slip road on the ground that joins a bridge: no edge between the two while they run side by side
    if (N.slip && N.slip.e.lvl < lvl) {
      var sc = N.slip.c, sm = Math.min(sc.end ? sc.e.mb : sc.e.ma, sc.e.L), sp = []; for (var si = 0; si <= 8; si++) sp.push(pose(sc, sm * si / 8));
      var sw = sc.e.w - 0.5, sl = sp.map(function (z) { return side(z, -sw); }), sr = sp.map(function (z) { return side(z, sw); });
      out.push({ k: 'road', lvl: lvl, open: true, pts: sr.concat(sl.slice().reverse()), strip: [sl, sr], ids: [sc.e.id] });
      own([sc.e, N.slip.near.e, N.slip.by.e]);
    }
    if (N.taper.length) {
    } else if (N.kind === 'cross') {
      var pts = [], n = N.arms.length;
      N.arms.forEach(function (a, i) {
        var b = N.arms[(i + 1) % n], ph = b.an - a.an; if (ph <= 0) ph += Math.PI * 2;
        var p = pose(a, trim(a)), q = pose(b, trim(b)), P = side(p, a.e.w), Q = side(q, -b.e.w);
        pts.push(side(p, -a.e.w), P);
        var den = p.hx * q.hy - p.hy * q.hx;
        if (Math.abs(den) < 0.08 || ph < 0.3) { return; }
        // where the two kerb lines meet, and a rounded corner there
        var t = ((Q[0] - P[0]) * q.hy - (Q[1] - P[1]) * q.hx) / den, C = [P[0] + p.hx * t, P[1] + p.hy * t], dp = Math.hypot(P[0] - C[0], P[1] - C[1]), dq = Math.hypot(Q[0] - C[0], Q[1] - C[1]);
        if (Math.max(dp, dq) > 6 * Math.max(a.e.w, b.e.w)) return;
        var ex = Math.min(dp, dq, ph < Math.PI ? Math.max(cornerR(a, b) / Math.tan(ph / 2), 1) : 1e9);
        if (dp < 0.1 || dq < 0.1) { pts.push(C); return; }
        pts = pts.concat(quadPts([C[0] + (P[0] - C[0]) * ex / dp, C[1] + (P[1] - C[1]) * ex / dp], C, [C[0] + (Q[0] - C[0]) * ex / dq, C[1] + (Q[1] - C[1]) * ex / dq]));
      });
      out.push({ k: 'road', lvl: lvl, pts: plSame(pts), mid: N.arms.reduce(function (c, a) { var z = pose(a, 0); return [c[0] + z.x / n, c[1] + z.y / n]; }, [0, 0]), ids: N.arms.map(function (a) { return a.e.id; }) });
      // where a road on the ground runs up to a bridge: no kerb across it
      N.arms.forEach(function (a) {
        if (a.e.lvl === lvl) return;
        var t = trim(a), p = pose(a, Math.max(0, t - 4)), q = pose(a, Math.min(t + 4, a.e.L)), w = a.e.w - 0.5;
        out.push({ k: 'road', lvl: lvl, open: true, pts: [side(p, -w), side(p, w), side(q, w), side(q, -w)], strip: [[side(p, -w), side(q, -w)], [side(p, w), side(q, w)]], ids: [a.e.id] });
      });
    } else if (N.kind === 'ring') {
      // the way into a roundabout opens out where it meets the ring
      var g = N.ring;
      N.arms.forEach(function (a) {
        if (a.e.one) return;
        var gap = g.ro - g.R, p = pose(a, Math.min(gap + 16, a.e.L * 0.6)), c = pose(a, gap), th = Math.atan2(N.y - g.cy, N.x - g.cx), be = Math.asin(Math.min(0.9, (a.e.w / 2 + 11) / g.ro)), rp = function (t) { return [g.cx + (g.ro - 1) * Math.cos(t), g.cy + (g.ro - 1) * Math.sin(t)]; };
        out.push({ k: 'road', lvl: 0, pts: quadPts(side(p, -a.e.w), side(c, -a.e.w), rp(th - be)).concat([[N.x, N.y]], quadPts(rp(th + be), side(c, a.e.w), side(p, a.e.w))), mid: [(c.x + p.x) / 2, (c.y + p.y) / 2], ids: [a.e.id] });
      });
    }
    own(all);
  });
  out.forEach(function (a) { artZ(net, a); });
  return out;
}
// Heights of a shape: a.z(x, y) = metres above the ground at a place on it (the height of its nearest road there), and
// a.open3(x, y) = is there an opening under it. Shapes that lie on the ground have neither.
function artZ(net, a) {
  if (!a.es || !a.es.some(function (e) { return e.hi > 0.02; })) return;
  var hit = function (x, y) {
    var be = null, bu = 0, bd = Infinity;
    a.es.forEach(function (e) {
      var u, A = net.nodes[e.a], B = net.nodes[e.b];
      if (e.t === 'line') u = clamp(((x - A.x) * (B.x - A.x) + (y - A.y) * (B.y - A.y)) / e.L, 0, e.L);
      else { var th = Math.atan2(y - e.cy, x - e.cx), mid = (e.t0 + e.t1) / 2; while (th < mid - Math.PI) th += Math.PI * 2; while (th > mid + Math.PI) th -= Math.PI * 2; u = clamp((th - e.t0) / (e.t1 - e.t0), 0, 1) * e.L; }
      var p = netPt(net, e, u), d = Math.hypot(p.x - x, p.y - y); if (d < bd - 0.01) { bd = d; be = e; bu = u; }
    });
    return [be, bu];
  };
  a.z = function (x, y) { var h = hit(x, y); return roadZ(h[0], h[1]); };
  a.open3 = function (x, y) { var h = hit(x, y); return h[0].over.some(function (s) { return h[1] > s[0] && h[1] < s[1]; }); };
}
// The same line or outline with points close enough together to follow a slope
function finePts(p, step) {
  var out = [];
  p.forEach(function (q, i) { if (i) { var b = p[i - 1], n = Math.max(1, Math.ceil(Math.hypot(q[0] - b[0], q[1] - b[1]) / step)); for (var k = 1; k < n; k++) out.push([b[0] + (q[0] - b[0]) * k / n, b[1] + (q[1] - b[1]) * k / n]); } out.push(q); });
  return out;
}
// a small arrow along a short line, hw = half its head's width
function laneArrow(seg, hw) {
  var a = seg[0], b = seg[seg.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, h = Math.max(4, hw * 1.7), P = function (u, v) { return [x + ux * u - uy * v, y + uy * u + ux * v]; };
  return [P(h, 0), P(h * 0.15, hw * 0.8), P(h * 0.15, hw * 0.2), P(-h, hw * 0.2), P(-h, -hw * 0.2), P(h * 0.15, -hw * 0.2), P(h * 0.15, -hw * 0.8)];
}

// The same shapes as path strings, bottom to top, for the Current look (one SVG for the whole map) and the flat canvas:
// { d, fill, stroke, w, dash }. Shapes that touch share one path, so no kerb or seam shows where roads join.
function roadPaint(art) {
  var out = [], f = function (n) { return Math.round(n * 10) / 10; };
  var poly = function (p, shut) { var s = 'M' + f(p[0][0]) + ' ' + f(p[0][1]); for (var i = 1; i < p.length; i++) s += 'L' + f(p[i][0]) + ' ' + f(p[i][1]); return s + (shut ? 'Z' : ''); };
  // every outline runs the same way round, so that overlapping shapes add up instead of cutting holes in each other
  var turned = function (p) { var a = 0; for (var i = 0; i < p.length; i++) { var q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a < 0 ? p.slice().reverse() : p; };
  var lvls = []; art.forEach(function (a) { if (lvls.indexOf(a.lvl) < 0) lvls.push(a.lvl); });
  lvls.sort().forEach(function (lvl) {
    var A = art.filter(function (a) { return a.lvl === lvl; }), all = '', kerb = '', arrows = '', lines = {}, shade = '';
    if (!A.length) return;
    A.forEach(function (a) { if (a.k === 'road' && a.z) raisedParts(a).forEach(function (p) { shade += poly(turned(p), true); }); });
    if (shade) out.push({ d: shade, fill: 'rgba(14,23,38,.26)' });
    A.forEach(function (a) {
      if (a.k === 'road') { var s = poly(turned(a.pts), true); all += s; if (!a.open) kerb += s; }
      else if (a.k === 'disc') { var c = 'M' + f(a.x - a.ro) + ' ' + f(a.y) + 'a' + f(a.ro) + ' ' + f(a.ro) + ' 0 1 1 ' + f(2 * a.ro) + ' 0a' + f(a.ro) + ' ' + f(a.ro) + ' 0 1 1 ' + f(-2 * a.ro) + ' 0Z'; all += c; kerb += c; }
      else if (a.k === 'arrow') arrows += poly(a.pts, true);
      else if (a.k === 'line') { var k = a.c + '|' + a.w + '|' + (a.dash ? a.dash.join(' ') : ''); lines[k] = (lines[k] || '') + poly(a.pts); }
    });
    if (lvl) { out.push({ d: kerb, stroke: 'rgba(14,23,38,.2)', w: 9 }); out.push({ d: kerb, stroke: '#C9CED6', w: 4.4 }); }
    else out.push({ d: kerb, stroke: '#7E8794', w: 2.6 });
    out.push({ d: all, fill: '#5B6370' });
    A.forEach(function (a) {
      if (a.k !== 'med') return;
      var d = poly(a.pts);
      out.push({ d: d, stroke: '#D8D4CA', w: f(a.w) }); out.push({ d: d, stroke: '#7FA65A', w: f(Math.max(0.5, a.w - 2)) });
      if (a.walk) { var wd = poly(plOff(a.pts, a.walk.off)); out.push({ d: wd, stroke: '#D9D3C5', w: f(a.walk.w) }); out.push({ d: wd, stroke: 'rgba(110,98,78,.3)', w: f(a.walk.w), dash: '1 6' }); }
    });
    Object.keys(lines).forEach(function (k) { var q = k.split('|'); out.push({ d: lines[k], stroke: q[0] === 'white' ? 'rgba(255,255,255,.8)' : '#E9B949', w: Number(q[1]), dash: q[2] || '' }); });
    if (arrows) out.push({ d: arrows, fill: 'rgba(255,255,255,.85)' });
  });
  return out.map(function (o) { return { d: o.d, fill: o.fill || 'none', stroke: o.stroke || 'none', w: o.w || 0, dash: o.dash || 'none' }; });
}
// The shadow a raised road throws on the flat drawing: the higher, the further beside it. In strips from a metre up, so it grows along a slope.
function raisedParts(a) {
  var K = 0.42 * U_PER_M, drop = function (q) { var h = a.z(q[0], q[1]) * K; return [q[0] + h * 0.75, q[1] + h]; }, out = [], run = null;
  if (!a.strip) { return a.pts.some(function (q) { return a.z(q[0], q[1]) > 1; }) ? [a.pts.map(drop)] : []; }
  var n = Math.min(a.strip[0].length, a.strip[1].length), L = [], R = [];
  for (var i = 0; i < n; i++) {
    var l1 = a.strip[0][i], r1a = a.strip[1][i], l0 = a.strip[0][i - 1], r0 = a.strip[1][i - 1], m = i ? Math.max(1, Math.ceil(Math.hypot(l1[0] - l0[0], l1[1] - l0[1]) / 60)) : 1;
    for (var k = i ? 1 : m; k <= m; k++) { var t = k / m, mix = function (p, q) { return p ? [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] : q; }; L.push(mix(l0, l1)); R.push(mix(r0, r1a)); }
  }
  L.forEach(function (q, i) {
    if (a.z(q[0], q[1]) > 0.6) { if (!run) out.push(run = [[], []]); run[0].push(drop(q)); run[1].push(drop(R[i])); } else run = null;
  });
  return out.filter(function (r) { return r[0].length > 1; }).map(function (r) { return r[0].concat(r[1].reverse()); });
}
// The dashes of a painted line as short pieces, for Realistic 3D
function dashPieces(pts, on, off) {
  var out = [], cur = null, ph = 0;
  for (var i = 1; i < pts.length; i++) {
    var a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = 0;
    while (u < L - 1e-6) {
      var is = ph < on, st = Math.min(L - u, (is ? on : on + off) - ph), p = function (s) { return [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L]; };
      if (is) { if (!cur) { cur = [p(u)]; out.push(cur); } cur.push(p(u + st)); } else cur = null;
      u += st; ph += st; if (ph >= on + off - 1e-6) ph = 0; if (ph >= on - 1e-6) cur = null;
    }
  }
  return out;
}
