// Laydown yard contents: containers, pipe and material stacks, in the yard's own frame (centre 0,0). Same in both looks.
var YARD_COLS = ['#B0482F', '#2F6E8E', '#D7D2C4', '#8A7B5E', '#5D6B55', '#C08A2E', '#6E737A'];
function yardItems(r) {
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
// Walkway on a median: walkW (map units) if set, else about half the median. Leaves at least a little kerb/grass each side.
// Inline style for the walkway on a Road median object (current look). Side A is the top of a long east–west median, the right of a north–south one.
function medWalkSt(w, d, r) {
  var S = Math.min(w, d), ww = walkWidth(S, r.walkW), o = walkOff(S, ww, r.walkPos), hw = ww / 2;
  return w >= d ? 'top:calc(50% - ' + r1(hw - o) + 'px);bottom:auto;height:' + ww + 'px' : 'left:calc(50% - ' + r1(hw + o) + 'px);right:auto;width:' + ww + 'px';
}
// Inline style for a parking lot's two stall rows (current look): row depth and stall line spacing.
function lotRowSt(r, w, d, b) {
  var ls = lotStalls({ w: w, d: d, stallW: r.stallW, stallD: r.stallD, lineW: r.lineW, stallAng: r.stallAng, rows: r.rows, rowSide: r.rowSide });
  if (ls.one && (ls.side === 'b') !== !!b) return 'display:none';
  var gp = r1(ls.sw * Math.sin(ls.ang * Math.PI / 180)), dir = (ls.tall ? 90 + ls.ang : ls.ang) + 'deg', ln = 'rgba(255,255,255,.8)';
  if (b) dir = (ls.tall ? 270 - ls.ang : 180 - ls.ang) + 'deg';
  return (ls.tall ? 'width:' : 'height:') + r1(ls.sd - 4) + 'px;border-width:' + ls.lw + 'px;background-image:repeating-linear-gradient(' + dir + ',' + ln + ' 0 ' + ls.lw + 'px,transparent ' + ls.lw + 'px ' + gp + 'px)';
}
// Where a median's walkway sits: walkPos 'a' / 'b' = along that side's edge, else the middle. Returns the offset of the
// walkway's centre from the median's centre, measured from side A towards side B (map units).
function walkOff(med, ww, pos) { var m = Math.max(0, (Number(med) - Number(ww)) / 2 - 0.4); return pos === 'a' ? -m : pos === 'b' ? m : 0; }
function walkWidth(med, walkW) { var m = Number(med) || 0, w = Number(walkW); return r1(clamp(isFinite(w) && w > 0 ? w : m * 0.52, Math.min(1, m), Math.max(Math.min(1, m), m - 1))); }
// Solar parking panels (map units): panD = size of each panel across its row (default 20), panGap = gap between panels (default 7).
// As many whole panels as fit go in the lot. Without either field the rows start at the edge, as they always did; otherwise they are centred.
function solarRows(r) {
  var w = Number(r.w) || 30, d = Number(r.d) || 30, S = Math.min(w, d), custom = r.panD != null || r.panGap != null, max = Math.max(3, r1(S - 10));
  var pD = custom ? clamp(Number(r.panD) || 20, 3, max) : 20, gap = r.panGap != null ? clamp(Number(r.panGap) || 0, 0, 400) : 7;
  var n = Math.max(1, Math.floor((S - 10 + gap) / (pD + gap) + 1e-6)), span = n * pD + (n - 1) * gap;
  return { tall: d > w, pD: pD, gap: gap, n: n, span: span, start: custom ? (S - span) / 2 : 5, max: max, custom: custom };
}
// Inline style for the panels (or their shadow) in the current look; '' = the default CSS.
function solarSt(so, shadow) {
  if (!so.custom) return '';
  var f = function (n) { return +n.toFixed(2) + 'px'; }, p = so.pD, end = f(p) + ' ' + f(p + so.gap), dir = so.tall ? 'right' : 'bottom';
  var box = (so.tall ? 'right:auto;left:' + f(so.start) + ';width:' : 'bottom:auto;top:' + f(so.start) + ';height:') + f(so.span) + ';background-image:repeating-linear-gradient(to ' + dir + ',';
  if (shadow) return box + 'rgba(14,23,38,.22) 0 ' + f(p) + ',transparent ' + end + ')';
  var m0 = f(p / 2 - 0.5), m1 = f(p / 2 + 0.5);
  return box + '#243A63 0 ' + m0 + ',#4D6A9A ' + m0 + ' ' + m1 + ',#1E3156 ' + m1 + ' ' + f(p) + ',transparent ' + end + ')';
}
// Parking lot stall lines (map units): stallW = stall width along the rows (default 2.6 m), stallD = stall length into the lot
// (default 40% of the short side), lineW = line thickness (default 0.4 m), stallAng = angle of the stall lines to the row (90 = square, down to 30).
// rows = 1 for a single row of stalls along one side (rowSide 'b' = bottom / right side, else top / left); missing = 2 rows facing an aisle.
function lotStalls(r) { var w = Number(r.w) || 30, d = Number(r.d) || 30, S = Math.min(w, d), sw = Number(r.stallW), sd = Number(r.stallD), lw = Number(r.lineW), a = Number(r.stallAng), one = Number(r.rows) === 1;
  return { L: Math.max(w, d), S: S, tall: d > w, one: one, side: one && r.rowSide === 'b' ? 'b' : 'a', sw: r1(clamp(isFinite(sw) && sw > 0 ? sw : 2.6 * U_PER_M, 3, 80)), sd: r1(clamp(isFinite(sd) && sd > 0 ? sd : S * (one ? 0.5 : 0.4), 2, Math.max(2, one ? S - 3 : S / 2 - 1))),
    lw: r1(clamp(isFinite(lw) && lw > 0 ? lw : 1.5, 0.3, 6)), ang: Math.round(clamp(isFinite(a) && a > 0 ? a : 90, 30, 90)),
    custom: one || r.stallW != null || r.stallD != null || r.lineW != null || r.stallAng != null }; }
function curveGeo(r) {
  // a curved road: w = size across the outside of the curve, d = road width, sweep = how far it bends (degrees)
  var box = clamp(Number(r.w) || 260, 40, 4000), cw = clamp(Number(r.d) || 28, 6, box / 2 - 6);
  var rad = box / 2 - cw / 2, sweep = clamp(Number(r.sweep) || 90, 15, 270);
  var k = 100 / box, R = rad * k, a = sweep * Math.PI / 180;
  var x1 = 50 + R * Math.cos(a), y1 = 50 + R * Math.sin(a);
  var path = 'M ' + (50 + R).toFixed(2) + ' 50 A ' + R.toFixed(2) + ' ' + R.toFixed(2) + ' 0 ' + (sweep > 180 ? 1 : 0) + ' 1 ' + x1.toFixed(2) + ' ' + y1.toFixed(2);
  return { box: box, cw: cw, rad: rad, sweep: sweep, path: path, sw: +(cw * k).toFixed(2) };
}
