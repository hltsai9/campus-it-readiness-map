// The picture of each camera, drawn from the map: the walls, doors, racks and units that really stand in front of it, in a lit room.
var SC_CEIL = 3.3, SC_EYE = 2.7; // metres: the ceiling, and where the camera hangs
var SC_FLOOR = { it: '#ccd5df', net: '#c6dbd0', power: '#e2d7bd', cool: '#c5d8e6', work: '#d3cce0', store: '#d3d5d9', hall: '#d5dae1', other: '#d0d5dc' };
// kind: front and back, sides, top, height
var SC_BOX = {
  racks: ['#f6f8fa', '#e6ebf0', '#ffffff', 2.1], cabinet: ['#4f8f72', '#6fa88e', '#93c2ab', 2.1], ups: ['#efe6cd', '#d9cda9', '#f7f1df', 1.8], battery: ['#8fa0b3', '#a5b3c3', '#c0cbd7', 1.3],
  panel: ['#efe6cd', '#d9cda9', '#f7f1df', 2], switchgear: ['#efe6cd', '#d9cda9', '#f7f1df', 2.2], generator: ['#d8c79c', '#c4b283', '#e6d9b6', 2.2], cooling: ['#e6eef5', '#cbd9e5', '#f3f7fa', 1.95], chiller: ['#d6e4ef', '#bcd0e0', '#e9f1f7', 2.2],
  pump: ['#7fa8c6', '#6b96b5', '#a3c3da', 1], tank: ['#dfe8ee', '#dfe8ee', '#f1f5f8', 2.4], desk: ['#d3b98f', '#c2a67a', '#e8d5b3', 0.75], table: ['#d3b98f', '#c2a67a', '#e8d5b3', 0.75], shelf: ['#c49a6c', '#b0855a', '#d8b88f', 2.4],
  tool: ['#d9d3ea', '#c6bfdc', '#ebe7f5', 2], dock: ['#a5aebb', '#949eac', '#bfc6d0', 0.3], stairs: ['#c3cad3', '#b1bac5', '#d9dee4', 1.4], lift: ['#a9b4c2', '#97a3b2', '#c0c9d4', SC_CEIL], column: ['#d5dae1', '#c5ccd5', '#d5dae1', SC_CEIL]
};
function scN(v) { return Math.round(v * 10) / 10; }
// The parts of a floor a picture is made of. Made once for all its cameras.
function scParts(list, W, D) {
  var P = { walls: [], boxes: [], doors: [], trays: [], floor: [], segs: null, W: W, D: D }, seen = {};
  var wall = function (x0, y0, x1, y1) { var k = [x0, y0, x1, y1].map(r2).join(); if (seen[k] || Math.hypot(x1 - x0, y1 - y0) < 0.05) return; seen[k] = 1; P.walls.push({ wall: 1, tall: 1, pts: [[x0, y0], [x1, y1]] }); };
  [[0, 0, W, 0], [0, D, W, D], [0, 0, 0, D], [W, 0, W, D]].forEach(function (s) { wall(s[0], s[1], s[2], s[3]); });
  list.forEach(function (it) {
    var z = inSize(it), w = z[0] / 2, d = z[1] / 2, b, i;
    if (it.k === 'room') { b = inBox(it); wall(b.l, b.t, b.r, b.t); wall(b.l, b.b, b.r, b.b); wall(b.l, b.t, b.l, b.b); wall(b.r, b.t, b.r, b.b); }
    else if (it.k === 'wall') { b = inAt(it, -w, 0); i = inAt(it, w, 0); wall(b[0], b[1], i[0], i[1]); }
    else if (it.k === 'door') P.doors.push(it);
    else if (it.k === 'tray') P.trays.push(it);
    else if (it.k === 'hot' || it.k === 'cold') P.floor.push({ c: it.k === 'hot' ? '#f3cfc4' : '#c3dcf2', pts: [inAt(it, -w, -d), inAt(it, w, -d), inAt(it, w, d), inAt(it, -w, d)] });
    else if (SC_BOX[it.k]) {
      b = []; if (it.k === 'tank') for (i = 0; i < 12; i++) b.push(inAt(it, w * Math.cos(i * Math.PI / 6), d * Math.sin(i * Math.PI / 6))); else b = [inAt(it, -w, -d), inAt(it, w, -d), inAt(it, w, d), inAt(it, -w, d)];
      P.boxes.push({ it: it, c: SC_BOX[it.k], h: SC_BOX[it.k][3], tall: SC_BOX[it.k][3] >= SC_CEIL, pts: b });
    }
  });
  return P;
}
// One picture, pw by ph, looking along ang and fov degrees wide
function scPane(P, c, ang, fov, pw, ph, room, open) {
  var f = camDir(ang), r = [-f[1], f[0]], F = pw / 2 / Math.tan(fov * Math.PI / 360), NEAR = 0.04, out = '', i, j;
  var cs = function (p) { var x = p[0] - c.x, y = p[1] - c.y; return [x * r[0] + y * r[1], x * f[0] + y * f[1]]; }; // right, ahead
  // What each upright strip of the picture meets, nearest first
  var things = P.walls.concat(P.boxes), n = 64, cols = [], clear = [];
  things.forEach(function (t, k) { t.k = k; t.q = t.pts.map(cs); });
  for (i = 0; i <= n; i++) {
    var sx = (i / n - 0.5) * pw * 0.998 / F, hits = []; // the line x = sx * z
    things.forEach(function (t) {
      var q = t.q, m = q.length, best = 1e9, a, b; for (var e = 0; e < (m === 2 ? 1 : m); e++) {
        a = q[e]; b = q[(e + 1) % m]; var ga = a[0] - sx * a[1], gb = b[0] - sx * b[1]; if ((ga > 1e-9 && gb > 1e-9) || (ga < -1e-9 && gb < -1e-9) || ga === gb) continue;
        var z = a[1] + (b[1] - a[1]) * ga / (ga - gb); if (z > 0.05 && z < best) best = z;
      } if (best < 1e9) hits.push([best, t]);
    });
    hits.sort(function (a, b) { return a[0] - b[0]; }); cols.push(hits); clear.push(hits.length ? hits[0][0] : 20);
  }
  // Seen things: up to the first one that reaches the ceiling. Then the order to draw them in, the far ones first.
  var see = {}, before = {}, last = [];
  cols.forEach(function (h) { for (var a = 0; a < h.length; a++) { var t = h[a][1]; see[t.k] = Math.min(see[t.k] || 1e9, h[a][0]); if (t.tall) { last.push(h[a][0]); break; } } });
  cols.forEach(function (h) { var p = null; h.forEach(function (x) { if (!see[x[1].k]) return; if (p && x[0] - p[0] > 0.02 && p[1] !== x[1]) (before[p[1].k] = before[p[1].k] || {})[x[1].k] = 1; p = x; }); });
  var order = [], mark = {}, visit = function (k) { if (mark[k]) return; mark[k] = 1; Object.keys(before[k] || {}).forEach(visit); order.push(things[k]); };
  Object.keys(see).sort(function (a, b) { return see[b] - see[a]; }).forEach(visit);
  // The camera tilts down more when a wall is close, so that its foot and the floor stay in the picture
  var mid = clear.slice(n * 0.3 | 0, n * 0.7 | 0).sort(function (a, b) { return b - a; })[2] || 5, hy = clamp(ph * 0.84 - F * SC_EYE / mid, -F * 2.2, ph * 0.27);
  var at = function (q, h) { return [pw / 2 + F * q[0] / q[1], hy + F * (SC_EYE - h) / q[1]]; };
  var cut = function (pts) { var o = [], m = pts.length; pts.forEach(function (a, e) { var b = pts[(e + 1) % m]; if (a[1] >= NEAR) o.push(a); if ((a[1] >= NEAR) !== (b[1] >= NEAR)) { var s = (NEAR - a[1]) / (b[1] - a[1]); o.push([a[0] + (b[0] - a[0]) * s, NEAR]); } }); return o; };
  // Only what falls in the picture, cut off a little outside its edges, so that lines close to the camera keep their direction
  var M = 6, edges = [[1, 0, M], [-1, 0, pw + M], [0, 1, M], [0, -1, ph + M]];
  var shape = function (o) {
    edges.forEach(function (g) { var now = []; o.forEach(function (a, e) { var b = o[(e + 1) % o.length], u = a[0] * g[0] + a[1] * g[1] + g[2], v = b[0] * g[0] + b[1] * g[1] + g[2]; if (u >= 0) now.push(a); if ((u >= 0) !== (v >= 0)) now.push([a[0] + (b[0] - a[0]) * u / (u - v), a[1] + (b[1] - a[1]) * u / (u - v)]); }); o = now; });
    return o.length < 3 ? '' : 'M' + o.map(function (p) { return scN(p[0]) + ' ' + scN(p[1]); }).join('L') + 'z';
  };
  var ahead = function (a, b) { var s; if (a[1] < NEAR && b[1] < NEAR) return null; if (a[1] < NEAR) { s = (NEAR - a[1]) / (b[1] - a[1]); a = [a[0] + (b[0] - a[0]) * s, NEAR]; } else if (b[1] < NEAR) { s = (NEAR - b[1]) / (a[1] - b[1]); b = [b[0] + (a[0] - b[0]) * s, NEAR]; } return [a, b]; };
  var d = function (pts, h) { return shape(cut(pts).map(function (q) { return at(q, h); })); }; // lying flat at a height
  var up = function (a, b, h0, h1) { var q = ahead(a, b); return q ? shape([at(q[0], h0), at(q[1], h0), at(q[1], h1), at(q[0], h1)]) : ''; }; // standing on the line from a to b
  var line2 = function (a, b, h0, h1) { // a line from a at one height to b at another
    var q = ahead(a, b), p, t0 = 0, t1 = 1; if (!q) return ''; p = [at(q[0], h0), at(q[1], h1)];
    edges.forEach(function (g) { var u = p[0][0] * g[0] + p[0][1] * g[1] + g[2], v = p[1][0] * g[0] + p[1][1] * g[1] + g[2]; if (u < 0 && v < 0) t1 = -1; else if (u < 0) t0 = Math.max(t0, u / (u - v)); else if (v < 0) t1 = Math.min(t1, u / (u - v)); });
    if (t0 >= t1) return ''; p = [t0, t1].map(function (t) { return scN(p[0][0] + (p[1][0] - p[0][0]) * t) + ' ' + scN(p[0][1] + (p[1][1] - p[0][1]) * t); }); return 'M' + p[0] + 'L' + p[1];
  };
  var path = function (d, fill, x) { if (d) out += '<path d="' + d + '" fill="' + fill + '"' + (x || '') + '/>'; };
  var on = function (a, b, s) { return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]; };
  // floor and ceiling
  var use = room ? room.use : 'other', B = room ? inBox(room) : { l: 0, t: 0, r: P.W, b: P.D }, tiles = '', x, y, step = use === 'hall' || use === 'work' ? 1.8 : 1.2;
  out += '<path d="M0 0h' + pw + 'v' + ph + 'H0z" fill="' + (SC_FLOOR[use] || SC_FLOOR.other) + '"/>'; if (hy > 0) out += '<path d="M0 0h' + pw + 'v' + scN(hy) + 'H0z" fill="#f7f9fb"/>';
  P.floor.forEach(function (o) { path(d(o.pts.map(cs), 0), o.c); });
  var near = function (x, y, l) { var q = cs([x, y]); return q[1] > -1 && q[1] < l && Math.abs(q[0]) < q[1] * pw / 2 / F + 2.5; };
  for (x = Math.ceil(B.l / step) * step; x < B.r; x += step) for (y = Math.ceil(B.t / step) * step; y < B.b; y += step) if (near(x, y, 9)) { tiles += line2(cs([x, y]), cs([Math.min(B.r, x + step), y]), 0, 0) + line2(cs([x, y]), cs([x, Math.min(B.b, y + step)]), 0, 0); }
  if (tiles) out += '<path d="' + tiles + '" fill="none" stroke="#a9b4c2" stroke-width=".35"/>';
  // walls with their doors, and everything that stands in the room
  order.forEach(function (t) {
    var q = t.q, m = q.length, e, a, b, s, w, k, x;
    if (t.wall) {
      a = q[0]; b = q[1]; var L = Math.hypot(t.pts[1][0] - t.pts[0][0], t.pts[1][1] - t.pts[0][1]), ux = (t.pts[1][0] - t.pts[0][0]) / L, uy = (t.pts[1][1] - t.pts[0][1]) / L, seam = '';
      path(up(a, b, 0, SC_CEIL), Math.abs(ux * f[0] + uy * f[1]) > 0.7 ? '#d3dce5' : '#e5ebf1', ' stroke="#9aa7b8" stroke-width=".4"');
      for (s = 1.2; s < L; s += 1.2) { x = on(a, b, s / L); if (x[1] > NEAR && x[1] < 14) seam += line2(x, x, 0.1, SC_CEIL); }
      if (seam) out += '<path d="' + seam + '" fill="none" stroke="#bcc7d4" stroke-width=".35"/>';
      path(up(a, b, 0, 0.12), '#8a97a9');
      P.doors.forEach(function (o) {
        var rx = o.x - t.pts[0][0], ry = o.y - t.pts[0][1], s = rx * ux + ry * uy, turn = Math.abs(Math.sin((o.ang || 0) * Math.PI / 180 - Math.atan2(uy, ux))); if (Math.abs(rx * uy - ry * ux) > 0.35 || turn > 0.3 || s < 0 || s > L) return;
        var p = on(a, b, (s - o.w / 2) / L), g = on(a, b, (s + o.w / 2) / L), z = function (k) { return on(p, g, k); };
        path(up(z(-0.06), z(1.06), 0, 2.2), '#7d8a9c');
        if (open === o.id) { path(up(p, g, 0, 2.1), '#39445a'); path(up(p, g, 0, 0.02), '#ffc861'); var hinge = p[0] < g[0] ? p : g, away = [hinge[0] - 0.25 * o.w * (hinge[0] > 0 ? -1 : 1), hinge[1] - 0.8 * o.w]; if (away[1] > NEAR) path(up(hinge, away, 0, 2.1), '#8fb3e8', ' stroke="#3f5f96" stroke-width=".5"'); }
        else { path(up(p, g, 0.02, 2.1), '#7fa3d8', ' stroke="#4a6796" stroke-width=".5"'); path(up(z(0.62), z(0.84), 1.2, 1.8), '#dcecfb'); path(up(z(0.08), z(0.14), 0.95, 1.12), '#33415a'); }
        path(up(z(1.14), z(1.26), 1.05, 1.3), open === o.id ? '#ff9d2e' : '#2fae78'); // the badge reader
      });
      return;
    }
    if (t.h < SC_EYE) path(d(q, t.h), t.c[2], ' stroke="#6b7a8f" stroke-width=".35"');
    var turn = 0; for (e = 0; e < m; e++) { a = q[e]; b = q[(e + 1) % m]; turn += a[0] * b[1] - b[0] * a[1]; }
    for (e = 0; e < m; e++) {
      a = q[e]; b = q[(e + 1) % m]; if ((a[0] * b[1] - b[0] * a[1]) * turn >= 0) continue; // faces away
      w = Math.hypot(b[0] - a[0], b[1] - a[1]); var main = m > 4 || e % 2 === 0, it = t.it;
      path(up(a, b, 0, t.h), m > 4 ? t.c[e % 2] : main ? t.c[0] : t.c[1], m > 4 ? '' : ' stroke="#55647a" stroke-width=".4"');
      if (!main || m > 4) continue;
      var far = Math.min(a[1], b[1]) > 16, rk = it.k === 'racks' ? it.n : it.k === 'cabinet' ? 1 : 0, line = '', led = '', led2 = '', dark = '', c0;
      if (rk) for (k = 0; k < rk; k++) {
        c0 = on(a, b, (k + 0.5) / rk); if (c0[1] < 0.4 || c0[1] > 22 || Math.abs(c0[0]) > c0[1] * pw / 2 / F + 1) continue;
        var g0 = on(a, b, (k + 0.1) / rk), g1 = on(a, b, (k + 0.9) / rk), nr = c0[1] < 9;
        line += line2(on(a, b, k / rk), on(a, b, k / rk), 0, t.h);
        if (e === 0) { // the front: equipment behind the door, with lights
          for (j = 0; j < (nr ? 5 : 2); j++) { var h0 = nr ? 0.18 + j * 0.37 : 0.18 + j * 0.92; dark += up(g0, g1, h0, h0 + (nr ? 0.26 : 0.75)); }
          for (j = 0; j < (nr ? 5 : 3); j++) { var l0 = on(a, b, (k + 0.68) / rk), l1 = on(a, b, (k + 0.84) / rk), hh = (nr ? 0.29 : 0.4) + j * (nr ? 0.37 : 0.6); if ((k * 7 + j * 3) % 5 === 4) led2 += up(l0, l1, hh, hh + 0.07); else led += up(l0, l1, hh, hh + 0.07); }
        } else { dark += up(g0, g1, 0.12, 1.98); if (nr) led2 += up(on(a, b, (k + 0.2) / rk), on(a, b, (k + 0.27) / rk), 0.2, 1.9); } // the back: the exhaust door and cables
      }
      else if (it.k === 'ups' || it.k === 'panel' || it.k === 'switchgear' || it.k === 'generator' || it.k === 'cooling' || it.k === 'chiller' || it.k === 'battery') {
        var nn = Math.max(1, Math.round(w / (it.k === 'battery' ? 0.5 : it.k === 'cooling' || it.k === 'chiller' ? 1.3 : 0.8)));
        for (k = 0; k < nn && !far; k++) {
          var q0 = on(a, b, (k + 0.18) / nn), q1 = on(a, b, (k + 0.82) / nn); if (q0[1] < 0.3 || q1[1] < 0.3) continue; line += line2(on(a, b, k / nn), on(a, b, k / nn), 0, t.h);
          if (it.k === 'battery') { for (j = 0; j < 3; j++) { dark += up(q0, q1, 0.12 + j * 0.4, 0.38 + j * 0.4); led2 += up(on(q0, q1, 0.1), on(q0, q1, 0.3), 0.38 + j * 0.4, 0.43 + j * 0.4); } }
          else if (it.k === 'cooling' || it.k === 'chiller') { for (j = 0; j < 5; j++) dark += up(q0, q1, 0.3 + j * 0.16, 0.38 + j * 0.16); led += up(on(q0, q1, 0.35), on(q0, q1, 0.65), t.h - 0.4, t.h - 0.25); }
          else { dark += up(q0, q1, t.h - 0.6, t.h - 0.3); led += up(on(q0, q1, 0.35), on(q0, q1, 0.6), t.h - 0.85, t.h - 0.75); for (j = 0; j < 3; j++) line += line2(q0, q1, 0.25 + j * 0.13, 0.25 + j * 0.13); }
        }
      } else if (it.k === 'shelf') for (j = 1; j < 4; j++) { line += line2(a, b, j * 0.6, j * 0.6); for (k = 0; k < Math.floor(w / 0.9); k++) if ((k + j) % 3) led2 += up(on(a, b, (k * 0.9 + 0.1) / w), on(a, b, (k * 0.9 + 0.7) / w), j * 0.6 - 0.55, j * 0.6 - 0.15); }
      path(dark, rk ? (e === 0 ? '#66758b' : '#c9d2dc') : it.k === 'cooling' || it.k === 'chiller' ? '#93a9bd' : '#4b5b70');
      if (line) out += '<path d="' + line + '" fill="none" stroke="' + (rk ? '#a9b5c5' : '#8a97a9') + '" stroke-width=".3"/>';
      path(led, '#58e0a0'); path(led2, it.k === 'shelf' ? '#e3c79d' : it.k === 'battery' ? '#d0574f' : e === 0 ? '#6cc6ff' : '#e58a3c');
    }
  });
  // cable trays hang above everything, so only walls hide them
  var S = P.wsegs = P.wsegs || P.walls.map(function (t) { return [t.pts[0][0], t.pts[0][1], t.pts[1][0], t.pts[1][1]]; }), tray = '';
  P.trays.forEach(function (o) { for (var v = 1; v < o.pts.length; v++) { var a = o.pts[v - 1], b = o.pts[v], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(L / 0.6)), from = -1, nx = L ? (b[1] - a[1]) / L * 0.15 : 0, ny = L ? -(b[0] - a[0]) / L * 0.15 : 0;
    for (var s = 0; s <= m; s++) { var ok = false; if (s < m) { var p = on(a, b, (s + 0.5) / m), q = cs(p), l = Math.hypot(q[0], q[1]); ok = q[1] > 0.6 && q[1] < 22 && Math.abs(q[0]) < q[1] * pw / 2 / F + 1 && camHit(S, c.x, c.y, (p[0] - c.x) / l, (p[1] - c.y) / l, l) >= l - 0.01; }
      if (ok && from < 0) from = s; if (!ok && from >= 0) { var g = on(a, b, from / m), k = on(a, b, s / m); tray += d([[g[0] + nx, g[1] + ny], [k[0] + nx, k[1] + ny], [k[0] - nx, k[1] - ny], [g[0] - nx, g[1] - ny]].map(cs), 2.95); from = -1; } } } });
  path(tray, '#e2ad3f', ' stroke="#a87414" stroke-width=".3"');
  // where a person can stand with nothing in front of them
  var bi = n / 2; for (i = n * 0.2 | 0; i <= n * 0.8; i++) if (Math.min(clear[i - 2], clear[i], clear[i + 2]) > Math.min(clear[bi - 2], clear[bi], clear[bi + 2]) + 0.5) bi = i;
  var room0 = Math.min(clear[bi - 2], clear[bi], clear[bi + 2]), dz = clamp(room0 - 0.5, 0.8, Math.max(3, F * 2.7 / (ph * 0.93 - hy))), foot = at([(bi / n - 0.5) * pw / F * dz, dz], 0);
  return { svg: out, man: room0 < 1.3 ? null : { x: scN(foot[0]), y: scN(foot[1]), s: scN(F * 1.75 / dz), room: room0 }, close: clear[n / 2] < 0.5 && cols[n / 2].length > 0 && !!cols[n / 2][0][1].wall };
}
// The whole picture, 160 by 90. A camera wider than 100 degrees shows two or four views side by side, as such cameras do.
function camScene(P, o, open) {
  var c = o.it, n = c.fov > 200 ? 4 : c.fov > 100 ? 2 : 1, w = n > 1 ? 80 : 160, h = n > 2 ? 45 : 90, s = '', man = null;
  for (var i = 0; i < n; i++) {
    var p = scPane(P, c, (c.ang || 0) + (i - (n - 1) / 2) * c.fov / n, Math.max(20, c.fov / n), w, h, o.room, open), x = i % 2 * 80, y = i > 1 ? 45 : 0;
    if (n > 1) s += '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + p.svg + '</svg>'; else s = p.svg;
    if (p.man && (!man || p.man.room > man.room)) man = { x: p.man.x + x, y: p.man.y + y, s: p.man.s, room: p.man.room };
  }
  if (n === 1 && p.close) s += '<text x="80" y="42" font-size="8" text-anchor="middle" fill="#33415a">A wall is right in front</text>';
  if (n > 1) s += '<path d="M80 0v90' + (n > 2 ? 'M0 45h160' : '') + '" stroke="#1b2536" stroke-width="1"/>';
  return { svg: s, man: man };
}
