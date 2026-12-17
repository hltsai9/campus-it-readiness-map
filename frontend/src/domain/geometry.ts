// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.
import { clamp } from './format';

export function bridgeGeom(A, B, kw, off) {
  var ax = Number(A.x), ay = Number(A.y), bx = Number(B.x), by = Number(B.y);
  var ahd = (Number(A.d) || 80) / 2, bhd = (Number(B.d) || 80) / 2, ahw = (Number(A.w) || 100) / 2, bhw = (Number(B.w) || 100) / 2;
  var oy0 = Math.max(ay - ahd, by - bhd), oy1 = Math.min(ay + ahd, by + bhd);
  var ox0 = Math.max(ax - ahw, bx - bhw), ox1 = Math.min(ax + ahw, bx + bhw);
  var maxOff = 0, o = 0, px = 0, py = 0, sx = ax, sy = ay, ex = bx, ey = by;
  if (oy1 - oy0 > 20) { maxOff = Math.max(0, (oy1 - oy0 - kw) / 2 - 2); o = clamp(Number(off) || 0, -maxOff, maxOff); sy = ey = (oy0 + oy1) / 2 + o; }
  else if (ox1 - ox0 > 20) { maxOff = Math.max(0, (ox1 - ox0 - kw) / 2 - 2); o = clamp(Number(off) || 0, -maxOff, maxOff); sx = ex = (ox0 + ox1) / 2 + o; }
  var dx = ex - sx, dy = ey - sy, full = Math.sqrt(dx * dx + dy * dy);
  if (full < 1) return null;
  var ux = dx / full, uy = dy / full;
  if (!(oy1 - oy0 > 20) && !(ox1 - ox0 > 20)) {
    maxOff = Math.max(0, Math.min(ahw, ahd, bhw, bhd) - kw / 2 - 2); o = clamp(Number(off) || 0, -maxOff, maxOff);
    px = -uy * o; py = ux * o; sx += px; sy += py; ex += px; ey += py;
  }
  var exitT = function (qx, qy, cx, cy, hw, hd, vx, vy) {
    var tx = Math.abs(vx) > 1e-6 ? (vx > 0 ? cx + hw - qx : qx - (cx - hw)) / Math.abs(vx) : Infinity;
    var ty = Math.abs(vy) > 1e-6 ? (vy > 0 ? cy + hd - qy : qy - (cy - hd)) / Math.abs(vy) : Infinity;
    return Math.max(0, Math.min(tx, ty));
  };
  var tA = exitT(sx, sy, ax, ay, ahw, ahd, ux, uy), tB = exitT(ex, ey, bx, by, bhw, bhd, -ux, -uy);
  var len = full - tA - tB;
  if (len < 2) return null;
  return { x: sx + ux * tA, y: sy + uy * tA, len: len, deg: Math.atan2(dy, dx) * 180 / Math.PI, maxOff: Math.floor(maxOff), off: Math.round(o) };
}
export function projBox(mapW, mapD, rot, tilt, zoom) {
  var P = 2200, r = rot * Math.PI / 180, t = tilt * Math.PI / 180, hw = mapW / 2, hd = mapD / 2;
  var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].forEach(function (c) {
    [0, 140].forEach(function (h) {
      var xr = c[0] * Math.cos(r) - c[1] * Math.sin(r), yr = c[0] * Math.sin(r) + c[1] * Math.cos(r);
      var yt = yr * Math.cos(t) - h * Math.sin(t), zt = yr * Math.sin(t) + h * Math.cos(t);
      var k = P / Math.max(P - zt, 200);
      var sx = xr * zoom * k, sy = yt * zoom * k;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    });
  });
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}
