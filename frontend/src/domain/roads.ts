// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.
import { clamp, r1 } from './format';
import { GREEN_DEF } from './greens';

export var YARD_COLS = ['#B0482F', '#2F6E8E', '#D7D2C4', '#8A7B5E', '#5D6B55', '#C08A2E', '#6E737A'];
export function yardItems(r) {
  var w = Number(r.w) || 100, d = Number(r.d) || 100, h = 0, sid = String(r.id);
  for (var i = 0; i < sid.length; i++) h = (h * 31 + sid.charCodeAt(i)) | 0;
  var st = (Math.abs(h) % 2147483646) + 1, rn = function () { st = (st * 16807) % 2147483647; return (st - 1) / 2147483646; };
  var n = Math.round(clamp(w * d / 9000, 2, 18)), out = [];
  for (var k = 0; k < n; k++) {
    var big = rn() < 0.5, iw = big ? 24 : 10 + rn() * 10, id = big ? 9 : 8 + rn() * 8;
    if (iw > w - 12 || id > d - 12) continue;
    var rot = rn() < 0.5;
    var ew = rot ? id : iw, ed = rot ? iw : id;
    out.push({ x: r1((rn() - 0.5) * (w - ew - 10)), y: r1((rn() - 0.5) * (d - ed - 10)), w: r1(ew), d: r1(ed), h: big ? 9 : r1(2 + rn() * 4), c: YARD_COLS[Math.floor(rn() * YARD_COLS.length)] });
  }
  return out;
}
export function curveGeo(r) {
  // a curved road: w = size across the outside of the curve, d = road width, sweep = how far it bends (degrees)
  var box = clamp(Number(r.w) || 260, 40, 4000), cw = clamp(Number(r.d) || 28, 6, box / 2 - 6);
  var rad = box / 2 - cw / 2, sweep = clamp(Number(r.sweep) || 90, 15, 270);
  var k = 100 / box, R = rad * k, a = sweep * Math.PI / 180;
  var x1 = 50 + R * Math.cos(a), y1 = 50 + R * Math.sin(a);
  var path = 'M ' + (50 + R).toFixed(2) + ' 50 A ' + R.toFixed(2) + ' ' + R.toFixed(2) + ' 0 ' + (sweep > 180 ? 1 : 0) + ' 1 ' + x1.toFixed(2) + ' ' + y1.toFixed(2);
  return { box: box, cw: cw, rad: rad, sweep: sweep, path: path, sw: +(cw * k).toFixed(2) };
}
export function rbInner(r) { var w = clamp(Number(r.w) || 30, 10, 4000), n = Number(r.inner); return n > 0 ? clamp(n, Math.min(10, w - 20), Math.max(10, w - 20)) : Math.round(w * 0.36); }
// ---- Road network: cars drive from road to road ----
// Straight roads, curved roads and roundabouts whose ends touch, cross or meet are joined into one
// network. Cars keep to the right (US traffic) and go counterclockwise around roundabouts.
export function roadNet(roads, mapW, mapD) {
  var pieces = [], rings = [];
  (roads || []).forEach(function (r) {
    var sh = r.shape || 'road', x = Number(r.x) || 0, y = Number(r.y) || 0;
    if (sh === 'road') {
      var w = Math.max(1, Number(r.w) || 100), d = Math.max(1, Number(r.d) || 30);
      var a = (Number(r.ang) || 0) * Math.PI / 180, along = w >= d ? a : a + Math.PI / 2, L = Math.max(w, d), W = Math.min(w, d);
      var ux = Math.cos(along), uy = Math.sin(along);
      pieces.push({ t: 'line', x0: x - ux * L / 2, y0: y - uy * L / 2, x1: x + ux * L / 2, y1: y + uy * L / 2, w: W });
    } else if (sh === 'curve') {
      var cv = curveGeo(r), a0 = (Number(r.ang) || 0) * Math.PI / 180;
      pieces.push({ t: 'arc', cx: x, cy: y, R: cv.rad, a0: a0, a1: a0 + cv.sweep * Math.PI / 180, w: cv.cw });
    } else if (sh === 'round') {
      var ow = clamp(Number(r.w) || 30, 10, 4000), inn = rbInner(r);
      rings.push({ cx: x, cy: y, ro: ow / 2, R: (ow / 2 + inn / 2) / 2, w: (ow - inn) / 2, stops: [] });
    }
  });
  // cut straight roads where they run through a roundabout; the cut ends join the ring
  var lines = [];
  pieces.filter(function (p) { return p.t === 'line'; }).forEach(function (p) {
    var segs = [{ x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1, j0: null, j1: null }];
    rings.forEach(function (g, gi) {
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
    segs.forEach(function (s) { if (Math.hypot(s.x1 - s.x0, s.y1 - s.y0) > 2) lines.push({ t: 'line', x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1, w: p.w, j0: s.j0, j1: s.j1 }); });
  });
  var arcs = pieces.filter(function (p) { return p.t === 'arc'; });
  var all = lines.concat(arcs);
  all.forEach(function (p, i) {
    p.i = i;
    if (p.t === 'line') { p.L = Math.hypot(p.x1 - p.x0, p.y1 - p.y0); p.ux = (p.x1 - p.x0) / p.L; p.uy = (p.y1 - p.y0) / p.L; }
    else p.L = p.R * (p.a1 - p.a0);
    p.stops = [];
  });
  var at = function (p, s) {
    if (p.t === 'line') return { x: p.x0 + p.ux * s, y: p.y0 + p.uy * s };
    var a = p.a0 + s / p.R; return { x: p.cx + p.R * Math.cos(a), y: p.cy + p.R * Math.sin(a) };
  };
  // anchors joined by union-find become nodes
  var anc = [], par = [];
  var mk = function (o) { anc.push(o); par.push(anc.length - 1); return anc.length - 1; };
  var find = function (k) { while (par[k] !== k) { par[k] = par[par[k]]; k = par[k]; } return k; };
  var join = function (a, b) { a = find(a); b = find(b); if (a !== b) par[a] = b; };
  var stop = function (p, s, fixed) { var q = at(p, s), k = mk({ x: q.x, y: q.y, fixed: fixed || p.t === 'arc' }); p.stops.push({ s: s, k: k }); return k; };
  // every piece's two ends
  all.forEach(function (p) { p.e0 = stop(p, 0); p.e1 = stop(p, p.L); });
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
      var k = mk({ x: g.cx + g.R * Math.cos(th), y: g.cy + g.R * Math.sin(th), fixed: true, ring: true });
      g.stops.push({ th: th, k: k }); join(e[0], k);
    });
  });
  // ends that touch other ends
  var ends = [];
  all.forEach(function (p) { ends.push({ p: p, k: p.e0, s: 0 }); ends.push({ p: p, k: p.e1, s: p.L }); });
  for (var i = 0; i < ends.length; i++) for (var j = i + 1; j < ends.length; j++) {
    var A = ends[i], B = ends[j]; if (A.p === B.p) continue;
    var ka = anc[A.k], kb = anc[B.k];
    if (Math.hypot(ka.x - kb.x, ka.y - kb.y) <= (A.p.w + B.p.w) / 2 * 0.7 + 4) join(A.k, B.k);
  }
  // straight roads that cross or meet (T, X or corner)
  for (i = 0; i < lines.length; i++) for (j = i + 1; j < lines.length; j++) {
    var P = lines[i], Q = lines[j];
    var den = P.ux * Q.uy - P.uy * Q.ux;
    if (Math.abs(den) < 0.17) continue; // about 10 degrees: nearly parallel roads don't cross here
    var wx = Q.x0 - P.x0, wy = Q.y0 - P.y0;
    var sp = (wx * Q.uy - wy * Q.ux) / den, sq = (wx * P.uy - wy * P.ux) / den;
    var tp = Q.w / 2 + 6, tq = P.w / 2 + 6;
    if (sp < -tp || sp > P.L + tp || sq < -tq || sq > Q.L + tq) continue;
    var hit = function (p, s, tol) {
      if (s <= tol) return p.e0;
      if (s >= p.L - tol) return p.e1;
      return stop(p, s);
    };
    var kp = hit(P, sp, tp), kq = hit(Q, sq, tq);
    if (find(kp) === find(kq)) continue;
    join(kp, kq);
  }
  // curve ends that land on the middle of a straight road, and straight ends on the middle of a curve
  arcs.forEach(function (A) {
    [[A.e0, 0], [A.e1, A.L]].forEach(function (e) {
      var q = anc[e[0]];
      lines.forEach(function (P) {
        var s = (q.x - P.x0) * P.ux + (q.y - P.y0) * P.uy, off = Math.abs(-(q.x - P.x0) * P.uy + (q.y - P.y0) * P.ux);
        if (s > P.w && s < P.L - P.w && off <= (P.w + A.w) / 2 * 0.7 + 4) join(e[0], stop(P, s));
      });
    });
  });
  lines.forEach(function (P) {
    [[P.e0, 0], [P.e1, P.L]].forEach(function (e) {
      var q = anc[e[0]];
      lines.forEach(function (Q) {
        if (Q === P) return;
        var s = (q.x - Q.x0) * Q.ux + (q.y - Q.y0) * Q.uy, off = Math.abs(-(q.x - Q.x0) * Q.uy + (q.y - Q.y0) * Q.ux);
        if (s > Q.w && s < Q.L - Q.w && off <= (P.w + Q.w) / 2 * 0.7 + 4) join(e[0], stop(Q, s));
      });
      arcs.forEach(function (A) {
        var dd = Math.hypot(q.x - A.cx, q.y - A.cy), th = Math.atan2(q.y - A.cy, q.x - A.cx);
        if (Math.abs(dd - A.R) > (P.w + A.w) / 2 * 0.7 + 4) return;
        var rel = th - A.a0; while (rel < 0) rel += Math.PI * 2; while (rel >= Math.PI * 2) rel -= Math.PI * 2;
        var s = rel * A.R;
        if (s > A.w && s < A.L - A.w) join(e[0], stop(A, s));
      });
    });
  });
  // nodes: a fixed point (on a curve or a ring) wins, otherwise the average
  var nodeOf = {}, nodes = [];
  anc.forEach(function (o, k) {
    var r = find(k), n = nodeOf[r];
    if (n == null) { n = nodeOf[r] = nodes.length; nodes.push({ x: 0, y: 0, c: 0, fx: null, edges: [] }); }
    var N = nodes[n];
    if (o.fixed) { if (!N.fx || o.ring) N.fx = o; }
    N.x += o.x; N.y += o.y; N.c++;
  });
  nodes.forEach(function (N) { if (N.fx) { N.x = N.fx.x; N.y = N.fx.y; } else { N.x /= N.c; N.y /= N.c; } delete N.fx; delete N.c; });
  var nk = function (k) { return nodeOf[find(k)]; };
  var edges = [];
  var addE = function (e) { if (e.a === e.b && !e.loop) return; e.i = edges.length; edges.push(e); nodes[e.a].edges.push(e.i); if (e.b !== e.a) nodes[e.b].edges.push(e.i); };
  all.forEach(function (p) {
    var st = p.stops.slice().sort(function (a, b) { return a.s - b.s; });
    for (var m = 0; m + 1 < st.length; m++) {
      var na = nk(st[m].k), nb = nk(st[m + 1].k);
      if (na === nb || st[m + 1].s - st[m].s < 0.5) continue;
      if (p.t === 'line') {
        var A0 = nodes[na], B0 = nodes[nb], L0 = Math.hypot(B0.x - A0.x, B0.y - A0.y);
        if (L0 < 0.5) continue;
        addE({ t: 'line', a: na, b: nb, L: L0, w: p.w, lane: p.w / 4 });
      } else {
        addE({ t: 'arc', a: na, b: nb, cx: p.cx, cy: p.cy, R: p.R, t0: p.a0 + st[m].s / p.R, t1: p.a0 + st[m + 1].s / p.R, L: st[m + 1].s - st[m].s, w: p.w, lane: p.w / 4 });
      }
    }
  });
  // roundabouts: one-way ring, counterclockwise on the map (the angle goes down)
  rings.forEach(function (g) {
    var st = g.stops.map(function (o) { return { th: o.th, n: nk(o.k) }; });
    var seen = {}; st = st.filter(function (o) { if (seen[o.n]) return false; seen[o.n] = 1; return true; });
    if (!st.length) return;
    st.sort(function (a, b) { return b.th - a.th; });
    for (var m = 0; m < st.length; m++) {
      var A1 = st[m], B1 = st[(m + 1) % st.length], t1 = B1.th;
      while (t1 >= A1.th) t1 -= Math.PI * 2;
      addE({ t: 'arc', a: A1.n, b: B1.n, cx: g.cx, cy: g.cy, R: g.R, t0: A1.th, t1: t1, L: g.R * (A1.th - t1), w: g.w, lane: 0, one: true, loop: st.length === 1 });
    }
  });
  // free ends at the edge of the map: cars leave there and come back in at another one
  var mw = Number(mapW) || 1400, md = Number(mapD) || 900;
  nodes.forEach(function (N) { N.gate = N.edges.length === 1 && (N.x < 30 || N.y < 30 || N.x > mw - 30 || N.y > md - 30); });
  return { nodes: nodes, edges: edges };
}
// Where a car is: u = distance from the edge's start node, dir 1 = from a to b, -1 = from b to a
export function netAt(net, e, u, dir) {
  var x, y, hx, hy;
  if (e.t === 'line') {
    var A = net.nodes[e.a], B = net.nodes[e.b], k = u / e.L;
    x = A.x + (B.x - A.x) * k; y = A.y + (B.y - A.y) * k; hx = (B.x - A.x) / e.L; hy = (B.y - A.y) / e.L;
  } else {
    var t = e.t0 + (e.t1 - e.t0) * u / e.L, sg = e.t1 > e.t0 ? 1 : -1;
    x = e.cx + e.R * Math.cos(t); y = e.cy + e.R * Math.sin(t); hx = -Math.sin(t) * sg; hy = Math.cos(t) * sg;
  }
  if (dir < 0) { hx = -hx; hy = -hy; }
  // keep right: the right-hand side on a north-up map (y down) is (-hy, hx)
  return { x: x - hy * e.lane, y: y + hx * e.lane, hx: hx, hy: hy };
}
// Pick the road a car takes at a node: no U-turns unless it is a dead end, straight on is likelier
export function netNext(net, car, rnd) {
  var e = net.edges[car.e], n = car.dir > 0 ? e.b : e.a, N = net.nodes[n];
  var here = netAt(net, e, car.dir > 0 ? e.L : 0, car.dir);
  if (N.gate) {
    var gates = net.nodes.map(function (g, i) { return i; }).filter(function (i) { return i !== n && net.nodes[i].gate; });
    if (gates.length) {
      var gn = gates[Math.floor(rnd() * gates.length)], ge = net.edges[net.nodes[gn].edges[0]];
      if (!(ge.one && ge.b === gn)) return { e: ge.i, dir: ge.a === gn ? 1 : -1, u: 0, jump: true };
    }
  }
  var opts = [];
  N.edges.forEach(function (ei) {
    var x = net.edges[ei];
    [[x.a === n, 1], [x.b === n, -1]].forEach(function (o) {
      if (!o[0] || (x.one && o[1] < 0)) return;
      if (ei === car.e && o[1] === -car.dir) return;
      var h = netAt(net, x, o[1] > 0 ? 0 : x.L, o[1]), dot = h.hx * here.hx + h.hy * here.hy;
      if (dot < -0.85) return; // too sharp: a U-turn by another road
      opts.push({ e: ei, dir: o[1], wt: dot > 0.7 ? 3 : 1 });
    });
  });
  if (!opts.length) return e.one ? null : { e: e.i, dir: -car.dir, u: 0 };
  var sum = 0; opts.forEach(function (o) { sum += o.wt; });
  var r = rnd() * sum;
  for (var i = 0; i < opts.length; i++) { r -= opts[i].wt; if (r <= 0) return { e: opts[i].e, dir: opts[i].dir, u: 0 }; }
  return { e: opts[0].e, dir: opts[0].dir, u: 0 };
}
// Put a car on the road nearest its start point, facing its set direction
export function netPlace(net, x, y, ang, rev) {
  var tx = Math.cos(ang * Math.PI / 180) * (rev ? -1 : 1), ty = Math.sin(ang * Math.PI / 180) * (rev ? -1 : 1);
  var best = null, bd = Infinity;
  net.edges.forEach(function (e) {
    var u, dist, hx, hy;
    if (e.t === 'line') {
      var A = net.nodes[e.a], B = net.nodes[e.b], ux = (B.x - A.x) / e.L, uy = (B.y - A.y) / e.L;
      u = clamp((x - A.x) * ux + (y - A.y) * uy, 0, e.L);
      dist = Math.hypot(A.x + ux * u - x, A.y + uy * u - y); hx = ux; hy = uy;
    } else {
      var th = Math.atan2(y - e.cy, x - e.cx), lo = Math.min(e.t0, e.t1), hi = Math.max(e.t0, e.t1);
      while (th < lo) th += Math.PI * 2; while (th > lo + Math.PI * 2) th -= Math.PI * 2;
      if (th > hi) th = (th - hi < lo + Math.PI * 2 - th) ? hi : lo;
      u = (th - e.t0) / (e.t1 - e.t0) * e.L;
      var px = e.cx + e.R * Math.cos(th), py = e.cy + e.R * Math.sin(th);
      dist = Math.hypot(px - x, py - y); var sg = e.t1 > e.t0 ? 1 : -1; hx = -Math.sin(th) * sg; hy = Math.cos(th) * sg;
    }
    if (dist > e.w / 2 + 40 || dist >= bd) return;
    bd = dist; best = { e: e.i, u: u, dir: e.one || hx * tx + hy * ty >= 0 ? 1 : -1 };
  });
  return best;
}
// Move a car d pixels along the network
export function netStep(net, car, d, rnd) {
  var guard = 0;
  while (d > 0 && guard++ < 50) {
    var e = net.edges[car.e], left = car.dir > 0 ? e.L - car.u : car.u;
    if (d < left) { car.u += car.dir * d; return; }
    d -= left;
    var nx = netNext(net, car, rnd);
    if (!nx) { car.u = car.dir > 0 ? e.L : 0; return; }
    car.e = nx.e; car.dir = nx.dir; car.u = nx.dir > 0 ? 0 : net.edges[nx.e].L;
    if (nx.jump) { car.jump = true; }
  }
}
export function footBox(x, y, hw, hd, ang) {
  var a = (Number(ang) || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return { x: Number(x) || 0, y: Number(y) || 0, hw: hw, hd: hd, c: c, s: s, bx: Math.abs(c) * hw + Math.abs(s) * hd, by: Math.abs(s) * hw + Math.abs(c) * hd };
}
// True when two footprints overlap (separating axis test on the two boxes' edges).
export function footHit(A, B) {
  if (Math.abs(A.x - B.x) >= A.bx + B.bx || Math.abs(A.y - B.y) >= A.by + B.by) return false;
  var dx = B.x - A.x, dy = B.y - A.y, axes = [[A.c, A.s], [-A.s, A.c], [B.c, B.s], [-B.s, B.c]];
  for (var i = 0; i < 4; i++) {
    var ux = axes[i][0], uy = axes[i][1];
    var ra = A.hw * Math.abs(A.c * ux + A.s * uy) + A.hd * Math.abs(-A.s * ux + A.c * uy);
    var rb = B.hw * Math.abs(B.c * ux + B.s * uy) + B.hd * Math.abs(-B.s * ux + B.c * uy);
    if (Math.abs(dx * ux + dy * uy) >= ra + rb) return false;
  }
  return true;
}
// Half the ground width a plant or tree takes up.
export function greenHalf(kind, s) {
  var def = GREEN_DEF[kind], w = def && def.w ? def.w : kind === 'tree' ? 30 : 22;
  return Math.max(6, w * clamp(Number(s) || 1, 0.5, 2) * 0.4);
}
// Where a sky bridge runs between buildings A and B. Buildings side by side get a straight bridge across their shared span;
// off shifts it along that span (map px from the middle), kept inside the walls. Returns null when they touch or overlap.
