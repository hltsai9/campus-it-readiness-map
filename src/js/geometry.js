function footBox(x, y, hw, hd, ang) {
  var a = (Number(ang) || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return { x: Number(x) || 0, y: Number(y) || 0, hw: hw, hd: hd, c: c, s: s, bx: Math.abs(c) * hw + Math.abs(s) * hd, by: Math.abs(s) * hw + Math.abs(c) * hd };
}
// True when two footprints overlap (separating axis test on the two boxes' edges).
function footHit(A, B) {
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
function greenHalf(kind, s) {
  var def = GREEN_DEF[kind], w = def && def.w ? def.w : kind === 'tree' ? 30 : 22;
  return Math.max(2, w * clamp(Number(s) || 1, 0.5, 2) * greenK(kind) * 0.4);
}
// Where a sky bridge runs between buildings A and B. Buildings side by side get a straight bridge across their shared span;
// off shifts it along that span (map px from the middle), kept inside the walls. Returns null when they touch or overlap.
function bridgeGeom(A, B, kw, off) {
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
// Sky bridge k between buildings A and B as it is drawn: from where to where, how high up, how wide and how thick. Null when they are too close.
function skyBridge(k, A, B) {
  var kw = clamp(Number(k.w) || 14, 6, 60), gm = bridgeGeom(A, B, kw, k.off);
  if (!gm) return null;
  var maxL = Math.max(1, Math.min(Math.round(Number(A.floors) || 1), Math.round(Number(B.floors) || 1))), lvl = clamp(Math.round(Number(k.level) || 1), 1, maxL);
  return { id: k.id, gm: gm, x: r1(gm.x), y: r1(gm.y), z: (lvl - 1) * FLOOR_H + 2, ang: r1(gm.deg), len: r1(gm.len), w: kw, t: FLOOR_H - 4 };
}
// How far a group may really be moved so that all of it stays on the map, keeping its shape: [dx, dy]
function keepIn(list, dx, dy, W, D) {
  var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  list.forEach(function (o) { if (!o) return; var x = Number(o.x) || 0, y = Number(o.y) || 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  if (x1 < x0) return [dx, dy];
  if (x1 - x0 <= W) dx = Math.max(Math.min(dx, W - x1), -x0);
  if (y1 - y0 <= D) dy = Math.max(Math.min(dy, D - y1), -y0);
  return [dx, dy];
}
