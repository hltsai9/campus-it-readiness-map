// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.
import { r1 } from './format';

export var TR_COLORS = ['#2563EB', '#E4572E', '#15803D', '#7C3AED', '#C2410C', '#0E7490', '#BE185D'];
export function emptyTraffic() { return { routes: [], marks: [], versions: [] }; }
export function normTrRoutes(a, num) {
  return (Array.isArray(a) ? a : []).filter(function (r) { return r && r.id && Array.isArray(r.pts); }).map(function (r) {
    return { id: String(r.id), name: String(r.name || 'Route'), color: /^#[0-9a-f]{6}$/i.test(String(r.color || '')) ? r.color : TR_COLORS[0],
      pts: r.pts.filter(function (q) { return Array.isArray(q) && q.length >= 2; }).map(function (q) { return [num(q[0], 0), num(q[1], 0)]; }) };
  }).filter(function (r) { return r.pts.length >= 2; });
}
export function normTrMarks(a, num) {
  return (Array.isArray(a) ? a : []).filter(function (m) { return m && m.id; }).map(function (m) {
    return { id: String(m.id), kind: m.kind === 'detour' ? 'detour' : 'closed', x: num(m.x, 100), y: num(m.y, 100), note: String(m.note || '') };
  });
}
export function normTraffic(t, num) {
  if (!t || typeof t !== 'object') return emptyTraffic();
  return {
    routes: normTrRoutes(t.routes, num), marks: normTrMarks(t.marks, num),
    versions: (Array.isArray(t.versions) ? t.versions : []).filter(function (v) { return v && v.id; }).slice(-80).map(function (v) {
      return { id: String(v.id), at: String(v.at || ''), note: String(v.note || ''), routes: normTrRoutes(v.routes, num), marks: normTrMarks(v.marks, num) };
    })
  };
}
export function trClone(x) { return JSON.parse(JSON.stringify(x)); }
export function trPathD(pts) { return pts.map(function (q, i) { return (i ? 'L ' : 'M ') + r1(q[0]) + ' ' + r1(q[1]); }).join(' '); }
// small arrowheads along a route, pointing the way it runs, and a larger one at the end
export function trArrowD(pts, step, size) {
  var out = [], acc = step * 0.55;
  var tri = function (x, y, ux, uy, sz) {
    var nx = -uy, ny = ux, bx = x - ux * sz * 0.7, by = y - uy * sz * 0.7;
    out.push('M ' + r1(x + ux * sz * 0.6) + ' ' + r1(y + uy * sz * 0.6) + ' L ' + r1(bx + nx * sz * 0.75) + ' ' + r1(by + ny * sz * 0.75) + ' L ' + r1(bx - nx * sz * 0.75) + ' ' + r1(by - ny * sz * 0.75) + ' Z');
  };
  for (var i = 1; i < pts.length; i++) {
    var ax = pts[i - 1][0], ay = pts[i - 1][1], dx = pts[i][0] - ax, dy = pts[i][1] - ay, L = Math.hypot(dx, dy);
    if (L < 0.01) continue;
    var ux = dx / L, uy = dy / L;
    while (acc < L - size) { tri(ax + ux * acc, ay + uy * acc, ux, uy, size); acc += step; }
    acc = Math.max(0, acc - L);
  }
  var n = pts.length, ex = pts[n - 1][0] - pts[n - 2][0], ey = pts[n - 1][1] - pts[n - 2][1], el = Math.hypot(ex, ey) || 1;
  tri(pts[n - 1][0], pts[n - 1][1], ex / el, ey / el, size * 1.5);
  return out.join(' ');
}
export function trSignName(k) { return k === 'detour' ? 'Detour' : 'Road closed'; }
export function trWhen(iso) {
  var t = new Date(iso);
  if (!isFinite(t.getTime())) return 'Unknown date';
  try { return t.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch (e) { return t.toISOString().slice(0, 16).replace('T', ' '); }
}
// what changed going from version A to version B
export function trDiff(A, B) {
  var ra = {}, rb = {}, ma = {}, mb = {}, routes = [], marks = [], lines = [];
  A.routes.forEach(function (r) { ra[r.id] = r; }); B.routes.forEach(function (r) { rb[r.id] = r; });
  A.marks.forEach(function (m) { ma[m.id] = m; }); B.marks.forEach(function (m) { mb[m.id] = m; });
  B.routes.forEach(function (r) {
    var o = ra[r.id];
    if (!o) { routes.push({ st: 'add', b: r }); lines.push({ st: 'add', text: 'New route: ' + r.name }); return; }
    var what = [];
    if (JSON.stringify(o.pts) !== JSON.stringify(r.pts)) what.push('path changed');
    if (o.name !== r.name) what.push('renamed from ' + o.name);
    if (o.color !== r.color) what.push('new colour');
    if (what.length) { routes.push({ st: 'chg', a: o, b: r }); lines.push({ st: 'chg', text: 'Changed route: ' + r.name + ' (' + what.join(', ') + ')' }); }
    else routes.push({ st: 'same', b: r });
  });
  A.routes.forEach(function (r) { if (!rb[r.id]) { routes.push({ st: 'del', a: r }); lines.push({ st: 'del', text: 'Removed route: ' + r.name }); } });
  var nm = function (m) { return trSignName(m.kind) + (m.note ? ' (' + m.note + ')' : ''); };
  B.marks.forEach(function (m) {
    var o = ma[m.id];
    if (!o) { marks.push({ st: 'add', b: m }); lines.push({ st: 'add', text: 'New sign: ' + nm(m) }); return; }
    var what = [];
    if (Math.abs(o.x - m.x) > 0.5 || Math.abs(o.y - m.y) > 0.5) what.push('moved');
    if (o.note !== m.note) what.push('note changed');
    if (o.kind !== m.kind) what.push('type changed');
    if (what.length) { marks.push({ st: 'chg', a: o, b: m }); lines.push({ st: 'chg', text: 'Changed sign: ' + nm(m) + ' (' + what.join(', ') + ')' }); }
    else marks.push({ st: 'same', b: m });
  });
  A.marks.forEach(function (m) { if (!mb[m.id]) { marks.push({ st: 'del', a: m }); lines.push({ st: 'del', text: 'Removed sign: ' + nm(m) }); } });
  return { routes: routes, marks: marks, lines: lines };
}
// Laydown yard contents: containers, pipe and material stacks, in the yard's own frame (centre 0,0). Same in both looks.
