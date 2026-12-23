function projBox(mapW, mapD, rot, tilt, zoom) {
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
// Fit the whole map plate (with room for buildings) into the free map area, perspective included.
// The CSS camera: perspective 2200px; translate(pan) · scale(zoom) · rotateX · rotateZ. scale() is 2D, so depth
// is not scaled by zoom (the Realistic 3D camera does scale it: depthScale), and the pan is magnified by the
// perspective too. Large maps get strong perspective, so their middle is not the middle of what you see.
// cssDepth < 1 marks a map over 3600 units. There the Current look scales depth by zoom, like Realistic 3D (scale3d), or the
// near edge would come past the camera (perspective 2200px) and the far side would be squeezed into a sliver.
// Phones and tablets: a map over ~1.1 km a side is too heavy for the Current look (each road and lot becomes its own
// graphics layer, and the ground layer gets huge), which can make the page crash on iPhone and iPad. There they ask first, and
// in the Current look their roads are painted on one canvas (drawFlatRoads).
var BIG_MAP = 4000;
function isBigMap(mapW, mapD) { return Math.max(Number(mapW) || 0, Number(mapD) || 0) > BIG_MAP; }
function isTouchDev() {
  try {
    if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '')) return true;
    if (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent || '')) return true;
    return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(pointer: fine)').matches);
  } catch (e) { return false; }
}
// Opening a map: a mark is kept while it opens. If the page dies before the mark is cleared, the next start opens another map.
var OPENING_KEY = 'campus-it-readiness:opening';
// Big maps on phones and tablets, Current look: roads, walkways, lots and yards are painted on one picture (drawFlatRoads)
// instead of one graphics layer each. The road elements stay, unpainted, so clicking and selecting still work.
var FLAT_PX = 3072; // keeps the canvas well under iOS's 16.7 million pixel limit
function drawFlatRoads(cv, mapW, mapD, roads, ground) {
  var k = Math.min(1, FLAT_PX / Math.max(mapW, mapD, 1));
  cv.width = Math.max(1, Math.round(mapW * k)); cv.height = Math.max(1, Math.round(mapD * k));
  var c = cv.getContext('2d'); if (!c) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = ground && ground.base ? GROUND_DEF[ground.base].c : '#E3E6EA'; c.fillRect(0, 0, cv.width, cv.height);
  c.scale(k, k);
  (ground ? ground.areas : []).forEach(function (a) {
    c.beginPath(); a.pts.forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath();
    c.fillStyle = GROUND_DEF[a.surf].c; c.fill();
  });
  var Z = { yard: 0.45, lot: 0.5, solar: 0.52, road: 0.6, curve: 0.6, walk: 0.65, fence: 0.66, pond: 0.7, round: 0.9, median: 1.4 };
  var list = roads.slice().sort(function (a, b) { return (Z[a.shape || 'road'] || 0.6) - (Z[b.shape || 'road'] || 0.6); });
  var px = 1 / k;
  list.forEach(function (r) {
    var sh = r.shape || 'road', x = Number(r.x) || 0, y = Number(r.y) || 0;
    c.save(); c.translate(x, y);
    if (sh === 'curve') {
      var g = curveGeo(r), a0 = (Number(r.ang) || 0) * Math.PI / 180;
      c.rotate(a0); c.lineCap = 'butt';
      c.beginPath(); c.arc(0, 0, g.rad, 0, g.sweep * Math.PI / 180);
      c.strokeStyle = '#4A515C'; c.lineWidth = g.cw + 2; c.stroke();
      c.strokeStyle = '#5B6370'; c.lineWidth = Math.max(g.cw - 2, 1); c.stroke();
      var cl = roadLanes(r);
      if (!cl.plain) {
        var cArc = function (cc, lw, col, dash) { c.beginPath(); c.arc(0, 0, g.rad + g.cw / 2 - cc, 0, g.sweep * Math.PI / 180); c.strokeStyle = col; c.lineWidth = Math.max(lw, px * 0.6); c.setLineDash(dash ? [9, 9] : []); c.stroke(); c.setLineDash([]); };
        flatLanes(cl, cArc);
      }
      c.restore(); return;
    }
    var w = clamp(Number(r.w) || 30, 2, 4000), d = clamp(Number(r.d) || 30, 2, 4000);
    if (sh === 'round') d = w;
    if (sh !== 'round') c.rotate((Number(r.ang) || 0) * Math.PI / 180);
    var fill = '#5B6370', edge = '#6C7480', ew = 2;
    if (sh === 'lot') { fill = '#7A828E'; edge = '#D7DCE2'; }
    else if (sh === 'walk') { fill = '#D9D3C5'; edge = '#B8AE98'; ew = 1; }
    else if (sh === 'yard') { fill = '#C9A67A'; edge = null; }
    else if (sh === 'solar') { fill = '#717884'; edge = '#C9CED6'; }
    else if (sh === 'median') { fill = '#7FA65A'; edge = '#D8D4CA'; ew = 1.5; }
    else if (sh === 'fence') { fill = 'rgba(14,23,38,.22)'; edge = null; }
    else if (sh === 'pond') { fill = '#8DB9D6'; edge = '#B9A47A'; }
    if (sh === 'round' || sh === 'pond') {
      c.beginPath(); c.ellipse(0, 0, w / 2, d / 2, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
      if (sh === 'round') { var ri = rbInner(r) / 2; c.beginPath(); c.arc(0, 0, ri, 0, Math.PI * 2); c.fillStyle = '#7FA65A'; c.fill(); }
      c.restore(); return;
    }
    c.fillStyle = fill; c.fillRect(-w / 2, -d / 2, w, d);
    if (edge && Math.min(w, d) * k > 3) { c.strokeStyle = edge; c.lineWidth = Math.max(ew, px * 0.6); c.strokeRect(-w / 2 + ew / 2, -d / 2 + ew / 2, w - ew, d - ew); }
    if (sh === 'yard') yardItems({ id: r.id, w: w, d: d }).forEach(function (it) { c.fillStyle = it.c; c.fillRect(it.x - it.w / 2, it.y - it.d / 2, it.w, it.d); });
    if (sh === 'median' && r.walk && Math.min(w, d) >= 4) { var mws = walkWidth(Math.min(w, d), r.walkW), mwo = walkOff(Math.min(w, d), mws, r.walkPos); c.fillStyle = '#D9D3C5'; if (w >= d) c.fillRect(-w / 2, mwo - mws / 2, w, mws); else c.fillRect(-mwo - mws / 2, -d / 2, mws, d); }
    var sl = sh === 'road' ? roadLanes(r) : null;
    if (sl && !sl.plain) {
      var hz2 = w >= d, L2 = Math.max(w, d);
      var sLine = function (cc, lw, col, dash) {
        var p = hz2 ? cc - sl.W / 2 : sl.W / 2 - cc; // side A is the top of an east–west road and the right of a north–south one
        c.beginPath(); if (hz2) { c.moveTo(-L2 / 2 + 4, p); c.lineTo(L2 / 2 - 4, p); } else { c.moveTo(p, -L2 / 2 + 4); c.lineTo(p, L2 / 2 - 4); }
        c.strokeStyle = col; c.lineWidth = Math.max(lw, px * 0.6); c.setLineDash(dash ? [10, 10] : []); c.stroke(); c.setLineDash([]);
      };
      flatLanes(sl, sLine);
    } else if (sh === 'road' && Math.min(w, d) >= 18) {
      var L = Math.max(w, d), hz = w >= d;
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(2, px * 0.8); c.setLineDash([14, 14]);
      c.beginPath(); if (hz) { c.moveTo(-L / 2 + 8, 0); c.lineTo(L / 2 - 8, 0); } else { c.moveTo(0, -L / 2 + 8); c.lineTo(0, L / 2 - 8); } c.stroke(); c.setLineDash([]);
    }
    c.restore();
  });
}

// lane lines, centre line and median for the flat road canvas; line(c, width, colour, dashed) draws one line c in from side A
function flatLanes(ln, line) {
  var j;
  for (j = 1; j < ln.nA; j++) line(j * ln.lw, 1.4, 'rgba(255,255,255,.8)', true);
  for (j = 1; j < ln.nB; j++) line(ln.nA * ln.lw + ln.med + j * ln.lw, 1.4, 'rgba(255,255,255,.8)', true);
  if (ln.med > 0) { var mc = ln.nA * ln.lw + ln.med / 2; line(mc, ln.med, '#D8D4CA'); line(mc, Math.max(0.5, ln.med - 2), '#7FA65A'); if (ln.walk) line(mc + ln.wo, ln.ww, '#D9D3C5'); }
  else if (ln.nA > 0 && ln.nB > 0) { line(ln.nA * ln.lw - 1.1, 1.1, '#E9B949'); line(ln.nA * ln.lw + 1.1, 1.1, '#E9B949'); }
}
function cssDepth(mapW, mapD) { return Math.min(1, 3600 / Math.max(Number(mapW) || 1400, Number(mapD) || 900, 1)); }
function fitBox(mapW, mapD, rot, tilt, zoom, panX, panY, depthScale) {
  var P = 2200, r = rot * Math.PI / 180, t = tilt * Math.PI / 180, hw = mapW / 2, hd = mapD / 2;
  var b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].forEach(function (c) {
    [0, 140].forEach(function (h) {
      var xr = c[0] * Math.cos(r) - c[1] * Math.sin(r), yr = c[0] * Math.sin(r) + c[1] * Math.cos(r);
      var yt = yr * Math.cos(t) - h * Math.sin(t), zt = yr * Math.sin(t) + h * Math.cos(t);
      var k = P / Math.max(P - zt * (depthScale === true ? zoom : typeof depthScale === 'number' ? depthScale : 1), 200);
      var sx = (panX + xr * zoom) * k, sy = (panY + yt * zoom) * k;
      b.x0 = Math.min(b.x0, sx); b.x1 = Math.max(b.x1, sx); b.y0 = Math.min(b.y0, sy); b.y1 = Math.max(b.y1, sy);
    });
  });
  return b;
}
function fitCamera(o) {
  var mapW = Math.max(Number(o.mapW) || 1400, 1), mapD = Math.max(Number(o.mapD) || 900, 1);
  var availW = Math.max(o.vw - o.side - 40, 50), availH = Math.max(o.vh - 80, 50);
  var tx = o.side / 2, ty = o.dy || 0, ds = o.depthScale === true ? true : typeof o.depthScale === 'number' ? o.depthScale : false;
  var box = function (z, px, py) { return fitBox(mapW, mapD, o.rot, o.tilt, z, px, py, ds); };
  var zoom = 1, panX = 0, panY = 0;
  // Size and position depend on each other through the perspective, so settle them in a few rounds.
  for (var i = 0; i < 8; i++) {
    var b = box(zoom, panX, panY);
    var next = clamp(zoom * 0.84 * Math.min(availW / Math.max(b.x1 - b.x0, 1), availH / Math.max(b.y1 - b.y0, 1)), 0.03, 3);
    var nb = box(next, panX, panY), pb = box(next, panX + 1, panY + 1);
    var kx = ((pb.x0 - nb.x0) + (pb.x1 - nb.x1)) / 2 || 1, ky = ((pb.y0 - nb.y0) + (pb.y1 - nb.y1)) / 2 || 1;
    zoom = next;
    panX += (tx - (nb.x0 + nb.x1) / 2) / kx;
    panY += (ty - (nb.y0 + nb.y1) / 2) / ky;
  }
  return { zoom: zoom, panX: panX, panY: panY };
}

