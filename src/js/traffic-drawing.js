function trClone(x) { return JSON.parse(JSON.stringify(x)); }
function trPathD(pts) { return pts.map(function (q, i) { return (i ? 'L ' : 'M ') + r1(q[0]) + ' ' + r1(q[1]); }).join(' '); }
// small arrowheads along a route, pointing the way it runs, and a larger one at the end
function trArrowD(pts, step, size) {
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
// Demo closures on Main campus: an outer eastbound lane of the main road closed in the daytime for trenching,
// and a cone line down the middle of the east service road for the evening departure.
var DEMO_CLOSURES_M1 = [
  { id: 'cl-demo1', name: 'Trenching: outer eastbound lane closed', kind: 'lane', road: 'r1', side: 'B', lane: 1, cx: 420, cy: 490, len: 50, sp: 6, periods: ['tp2'] },
  { id: 'cl-demo2', name: 'Evening departure: cones split the east road', kind: 'line', pts: [[1150, 560], [1150, 780]], sp: 4, periods: ['tp3'] }
];
var DEMO_CL_KEY = 'campus-it-readiness:demo-closures';
function trSignName(k) { return k === 'detour' ? 'Detour' : 'Road closed'; }
