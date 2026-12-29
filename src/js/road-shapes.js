// ---- Road shapes: how roads join, for drawing and for driving ----
// roadJoints decides, for every junction of a road network, how far before it each road stops being a plain strip:
//   e.da / e.db  where the strip ends and the junction's own shape begins (at the road's start / end)
//   e.ma / e.mb  where the lane lines end
//   e.ta / e.tb  where a car starts its turn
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
function roadJoints(net) {
  var set = function (a, d, m, t) { var s = a.end ? 'b' : 'a'; a.e['d' + s] = d; a.e['m' + s] = Math.max(m, d); a.e['t' + s] = t; };
  net.edges.forEach(function (e) { e.da = e.db = e.ma = e.mb = e.ta = e.tb = 0; });
  // how far back a bend of this many radians starts: a gentle bend is drawn out, a corner stays tight
  var bend = function (a, b, th) {
    var w = Math.max(a.e.w, b.e.w), room = Math.min(a.e.L, b.e.L) * 0.44;
    if (th < 0.004) return 0;
    return Math.min(room, th < 0.6 ? w * 5 : Math.max(w * 0.7, 1.7 * w * Math.tan(Math.min(th, 2.6) / 2)));
  };
  // how long a change of width or lane count takes
  var taper = function (a, b) { return Math.min(Math.min(a.e.L, b.e.L) * 0.44, 10 + 3 * Math.abs(a.e.w - b.e.w)); };
  net.nodes.forEach(function (N, n) {
    var arms = N.arms = netArms(net, N, n);
    N.kind = 'end'; N.slow = false; N.pair = N.taper = null;
    if (N.ring) {
      N.kind = 'ring'; N.slow = true;
      var g = N.ring, gap = g.ro - g.R;
      arms.forEach(function (a) { if (a.e.one) set(a, 0, 0, Math.min(16, a.e.L * 0.4)); else set(a, gap * 0.6, gap + 10, Math.min(gap + 14, a.e.L * 0.45)); });
      return;
    }
    if (arms.length === 1) { set(arms[0], 0, 0, N.gate ? 0 : Math.min(arms[0].e.w * 0.6, arms[0].e.L * 0.4)); N.slow = !N.gate; return; }
    var turn = function (a, b) { return Math.PI - Math.acos(clamp(a.hx * b.hx + a.hy * b.hy, -1, 1)); };
    if (arms.length === 2) {
      var th = turn(arms[0], arms[1]), T = bend(arms[0], arms[1], th), ok = sameLanes(arms[0], arms[1]) && arms[0].e.lvl === arms[1].e.lvl && th < 2.7;
      if (!ok) { T = Math.max(T, taper(arms[0], arms[1])); N.taper = [arms[0], arms[1]]; }
      N.kind = ok ? 'bend' : 'taper'; if (ok) N.pair = [arms[0], arms[1]];
      N.slow = th > 0.6;
      arms.forEach(function (a) { set(a, T, T, T); });
      return;
    }
    arms.sort(function (a, b) { return a.an - b.an; });
    // a slip road: one road runs straight on, the others leave or join it at a flat angle
    var best = null;
    arms.forEach(function (a, i) { arms.forEach(function (b, j) {
      if (j <= i || a.e.lvl !== b.e.lvl) return;
      var t = turn(a, b), same = sameLanes(a, b), sc = t + (same ? 0 : 0.2) - (a.e.lvl ? 1 : 0);
      if (t < 0.35 && (!best || sc < best.sc)) best = { a: a, b: b, t: t, sc: sc, same: same };
    }); });
    if (best && arms.every(function (c) { return c === best.a || c === best.b || Math.max(turn(c, best.a), turn(c, best.b)) > Math.PI - 0.6; })) {
      N.kind = 'merge'; N[best.same ? 'pair' : 'taper'] = [best.a, best.b];
      var T1 = Math.max(bend(best.a, best.b, best.t) * 0.5, best.same ? 0 : taper(best.a, best.b));
      arms.forEach(function (c) {
        if (c === best.a || c === best.b) { set(c, T1, T1, Math.max(T1, Math.min(c.e.w * 1.5, c.e.L * 0.3))); return; }
        var ph = Math.min(Math.PI - turn(c, best.a), Math.PI - turn(c, best.b)), m = clamp((c.e.w + best.a.e.w) / 2 / Math.sin(Math.max(ph, 0.08)), c.e.w, c.e.w * 6);
        set(c, Math.min(c.e.w * 0.6, c.e.L * 0.3), Math.min(m, c.e.L * 0.8), Math.min(m, c.e.L * 0.45));
      });
      return;
    }
    N.kind = 'cross'; N.slow = true;
    arms.forEach(function (a) { a.T = 2; });
    arms.forEach(function (a, i) {
      var b = arms[(i + 1) % arms.length], ph = b.an - a.an; if (ph <= 0) ph += Math.PI * 2;
      if (ph < 0.3 || ph > Math.PI - 0.05) return;
      var ha = a.e.w / 2, hb = b.e.w / 2, ex = cornerR(a, b) / Math.tan(ph / 2);
      a.T = Math.max(a.T, (hb + ha * Math.cos(ph)) / Math.sin(ph) + ex); b.T = Math.max(b.T, (ha + hb * Math.cos(ph)) / Math.sin(ph) + ex);
    });
    arms.forEach(function (a) { var w = Math.max.apply(null, arms.map(function (o) { return o.e.w; })), T2 = Math.min(a.T, w * 2.6, a.e.L * 0.7); set(a, T2, T2 + 3, T2); });
  });
  // a short road shares its length between its two junctions
  net.edges.forEach(function (e) {
    [['da', 'db', 0.98], ['ma', 'mb', 1], ['ta', 'tb', 0.94]].forEach(function (k) { var s = e[k[0]] + e[k[1]], max = e.L * k[2]; if (s > max) { e[k[0]] *= max / s; e[k[1]] *= max / s; } });
  });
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
  var out = [], seen = {};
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
    var first = cur, last = null, pts = [], ids = []; guard = 0;
    while (cur && !seen[cur.e.i] && guard++ < 2000) {
      var e = cur.e, fwd = !cur.end; seen[e.i] = 1; ids.push(e.id);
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
    var ln = first.e.ln, w = first.e.w, rev = !!first.end, lvl = first.e.lvl;
    var l = plOff(pts, -w / 2), r = plOff(pts, w / 2);
    out.push({ k: 'road', lvl: lvl, pts: r.concat(l.slice().reverse()), strip: [l, r], ids: ids });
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
  });
  (net.bits || []).forEach(function (b) { if (b.inside) return; var l = plOff(b.pts, -b.w / 2), r = plOff(b.pts, b.w / 2); out.push({ k: 'road', lvl: b.lvl, pts: r.concat(l.slice().reverse()), strip: [l, r], ids: [b.id] }); });
  (net.rings || []).forEach(function (g) { out.push({ k: 'disc', lvl: 0, x: g.cx, y: g.cy, ro: g.ro, ri: 2 * g.R - g.ro }); });
  // junctions
  net.nodes.forEach(function (N) {
    var lvl = N.arms.reduce(function (m, a) { return Math.max(m, a.e.lvl); }, 0), side = function (p, w) { return [p.x - p.hy * w / 2, p.y + p.hx * w / 2]; };
    if (N.taper) {
      var a = N.taper[0], b = N.taper[1], p = pose(a, trim(a)), q = pose(b, trim(b)), c = plSame([[p.x, p.y]].concat(bendPts({ x: p.x, y: p.y, hx: -p.hx, hy: -p.hy }, q), [[q.x, q.y]]));
      if (c.length < 2) return;
      var one = plOff(c, 1), L = c.map(function (pt, i) { var t = i / (c.length - 1), w = (a.e.w + (b.e.w - a.e.w) * t) / 2, dx = one[i][0] - pt[0], dy = one[i][1] - pt[1]; return [[pt[0] - dx * w, pt[1] - dy * w], [pt[0] + dx * w, pt[1] + dy * w]]; });
      var l = L.map(function (x) { return x[0]; }), r = L.map(function (x) { return x[1]; });
      out.push({ k: 'road', lvl: lvl, pts: r.concat(l.slice().reverse()), strip: [l, r], ids: [a.e.id, b.e.id] });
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
      out.push({ k: 'road', lvl: lvl, pts: plSame(pts), mid: [N.x, N.y], ids: N.arms.map(function (a) { return a.e.id; }) });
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
  });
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
  [0, 1].forEach(function (lvl) {
    var A = art.filter(function (a) { return a.lvl === lvl; }), all = '', kerb = '', arrows = '', lines = {};
    if (!A.length) return;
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
