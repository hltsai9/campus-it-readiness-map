class Component extends DCLogic { // one part of the app class, see src/README.md
  // The map point under the middle of the map area (the map area already leaves out the right panel),
  // Kept inside the map, snapped to 5, and nudged so repeated adds don't land on top of each other.
  viewCenterOnMap() {
    var d = this.state.data, mapW = Number(d.mapW) || 1400, mapD = Number(d.mapD) || 900;
    var c = this.camMid(this.state.view), x = c.x, y = c.y;
    var m = 40;
    var snap = function (n, lo, hi) { return Math.round(clamp(n, lo, hi) / 5) * 5; };
    var cx = snap(x + mapW / 2, m, mapW - m), cy = snap(y + mapD / 2, m, mapD - m);
    return { x: cx, y: cy };
  }
  // Footprints (center, half sizes, angle) of what is already on the map, for finding a free spot.
  // Cars and people move along their paths, and sky bridges sit above the ground, so they don't block a spot.
  mapFootprints() {
    var d = this.state.data, out = [];
    (d.buildings || []).forEach(function (b) { out.push(footBox(b.x, b.y, (Number(b.w) || 100) / 2, (Number(b.d) || 80) / 2, 0)); });
    (d.roads || []).forEach(function (r) { var round = r.shape === 'round' || r.shape === 'curve'; out.push(footBox(r.x, r.y, (Number(r.w) || 100) / 2, (round ? Number(r.w) || 100 : Number(r.d) || 30) / 2, round ? 0 : Number(r.ang) || 0)); });
    (d.greens || []).forEach(function (g) { var h = greenHalf(g.kind, g.s); out.push(footBox(g.x, g.y, h, h, 0)); });
    return out;
  }
  // The closest spot to (cx, cy) where a box of half sizes hw × hd (turned ang degrees) overlaps nothing on the map,
  // searched in growing rings and kept inside the map. Falls back to (cx, cy) when the map has no room.
  freeSpotNear(cx, cy, hw, hd, ang) {
    var d = this.state.data, mapW = Number(d.mapW) || 1400, mapD = Number(d.mapD) || 900, gap = 6;
    var obs = this.mapFootprints();
    var probe = footBox(0, 0, hw + gap / 2, hd + gap / 2, ang);
    var ex = probe.bx, ey = probe.by;
    var loX = Math.min(ex + 4, mapW / 2), hiX = Math.max(mapW - ex - 4, mapW / 2), loY = Math.min(ey + 4, mapD / 2), hiY = Math.max(mapD - ey - 4, mapD / 2);
    var fits = function (x, y) {
      var me = footBox(x, y, hw + gap / 2, hd + gap / 2, ang);
      for (var i = 0; i < obs.length; i++) if (footHit(me, obs[i])) return false;
      return true;
    };
    var sx = Math.round(clamp(cx, loX, hiX) / 5) * 5, sy = Math.round(clamp(cy, loY, hiY) / 5) * 5;
    if (fits(sx, sy)) return { x: sx, y: sy };
    var maxR = Math.sqrt(mapW * mapW + mapD * mapD), seen = {};
    for (var rad = 10; rad <= maxR; rad += 10) {
      var n = Math.max(8, Math.ceil(2 * Math.PI * rad / 10)), best = null, bd = Infinity;
      for (var k = 0; k < n; k++) {
        var a = k / n * 2 * Math.PI;
        var x = Math.round(clamp(cx + Math.cos(a) * rad, loX, hiX) / 5) * 5, y = Math.round(clamp(cy + Math.sin(a) * rad, loY, hiY) / 5) * 5;
        var key = x + ',' + y;
        if (seen[key]) continue;
        seen[key] = 1;
        var dd = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        if (dd < bd && fits(x, y)) { best = { x: x, y: y }; bd = dd; }
      }
      if (best) return best;
    }
    return { x: sx, y: sy };
  }
  addObj(kind, pt) {
    var m = this.makeObj(kind, pt), key = this.listKey(m.t);
    this.setData(function (dd) { var o = Object.assign({}, dd); o[key] = dd[key].concat([m.obj]); return o; });
    this.setState({ sel: { t: m.t, id: m.obj.id }, extra: [], showTplPick: m.t === 'b', bridgeHint: false });
  }
  // A new object, not on the map yet. pt = the map point that was clicked. Without it, the middle of the view is used.
  makeObj(kind, pt) {
    var d = this.state.data;
    // New objects appear in the middle of what you see on screen.
    // If something is already there, it goes to the closest spot nearby that overlaps nothing.
    var at = pt ? { x: pt[0], y: pt[1] } : this.viewCenterOnMap(), grid = this.state.snap || 0;
    if (pt && grid > 0) at = { x: clamp(Math.round(at.x / grid) * grid, 0, d.mapW), y: clamp(Math.round(at.y / grid) * grid, 0, d.mapD) };
    var size = { building: [70, 50], road: [150, 14], roundabout: [55, 55], lot: [100, 30], solar: [120, 60], yard: [110, 80], pond: [80, 55], walk: [100, 7], fence: [80, 3], person: [6, 6] }[kind];
    // A person walks along the nearest walkway when the map has one.
    var walkSnap = kind === 'person' ? this.roadLane(at.x, at.y, false, true) : null;
    if (walkSnap && pt && Math.hypot(walkSnap.x - at.x, walkSnap.y - at.y) > Math.max(60, walkSnap.len / 2 + 20)) walkSnap = null; // clicked far from any walkway
    if (walkSnap) size = null;
    if (!size && kind !== 'car') { var gh = greenHalf(kind, 1); size = [gh, gh]; }
    if (size && !pt) at = this.freeSpotNear(at.x, at.y, size[0], size[1], 0);
    var cx = at.x, cy = at.y;
    var obj, t;
    if (kind === 'building') {
      t = 'b';
      obj = { id: uid('b'), code: 'NEW-' + (d.buildings.length + 1), name: 'New building', type: 'Office', x: cx, y: cy, w: 140, d: 100, floors: 3, bstate: 'built', budget: defaultBudget(), phaseId: '', templateId: '', stages: [], steps: [], parts: [{ id: 'p1', name: 'Whole building', done: [] }], milestones: [], target: '', owner: 'IT Infrastructure', blocked: false, blockNote: '', updatedAt: new Date().toISOString() };
    } else if (kind === 'road') {
      t = 'r'; obj = { id: uid('r'), x: cx, y: cy, w: 300, d: 28, ang: 0, shape: 'road' };
    } else if (kind === 'roundabout') {
      t = 'r'; obj = { id: uid('r'), x: cx, y: cy, w: 110, d: 110, ang: 0, shape: 'round' };
    } else if (kind === 'lot') {
      t = 'r'; obj = { id: uid('r'), x: cx, y: cy, w: 200, d: 60, ang: 0, shape: 'lot' };
    } else if (kind === 'pond') {
      t = 'r'; obj = { id: uid('r'), x: cx, y: cy, w: 160, d: 110, ang: 0, shape: 'pond' };
    } else if (kind === 'curve') {
      t = 'r'; obj = { id: uid('r'), x: cx, y: cy, w: 260, d: 28, ang: 0, sweep: 90, shape: 'curve' };
    } else if (kind === 'solar') {
      t = 'r'; obj = { id: uid('r'), x: cx, y: cy, w: 240, d: 120, ang: 0, shape: 'solar' };
    } else if (kind === 'yard') {
      t = 'r'; obj = { id: uid('r'), x: cx, y: cy, w: 220, d: 160, ang: 0, shape: 'yard' };
    } else if (kind === 'median') {
      t = 'r'; obj = { id: uid('r'), x: cx, y: cy, w: 160, d: 8, ang: 0, shape: 'median' };
    } else if (kind === 'fence') {
      t = 'r'; obj = { id: uid('r'), x: cx, y: cy, w: 160, d: 4, ang: 0, shape: 'fence' };
    } else if (kind === 'walk') {
      t = 'r'; obj = { id: uid('r'), x: cx, y: cy, w: 200, d: 14, ang: 0, shape: 'walk' };
    } else {
      if (kind === 'car' || kind === 'person') {
        t = 'm'; obj = { id: uid('m'), kind: kind, x: cx, y: cy, ang: 0, len: kind === 'car' ? 300 : 80, speed: 'normal', rev: (d.movers || []).length % 2 === 1, color: kind === 'car' ? CAR_COLORS[(d.movers || []).length % CAR_COLORS.length] : '#285A99' };
        if (kind === 'car') { var snap = this.roadLane(cx, cy, obj.rev); if (snap) Object.assign(obj, snap); }
        if (walkSnap) Object.assign(obj, walkSnap, { len: Math.max(20, walkSnap.len) });
      } else {
        t = 'g'; obj = { id: uid('g'), kind: kind, x: cx, y: cy, s: 1 };
      }
    }
    return { t: t, obj: obj };
  }
  deleteSel() {
    var list = this.freeSel();
    if (!list.length) return;
    var self = this;
    this.setData(function (d) {
      var o = Object.assign({}, d);
      [['buildings', 'b'], ['roads', 'r'], ['greens', 'g'], ['skybridges', 'k'], ['movers', 'm']].forEach(function (kv) {
        o[kv[0]] = (d[kv[0]] || []).filter(function (x) { return !self.isInSel(list, kv[1], x.id); });
      });
      o.skybridges = o.skybridges.filter(function (k) { return !self.isInSel(list, 'b', k.a) && !self.isInSel(list, 'b', k.b); });
      return o;
    });
    this.setState({ sel: null, extra: [] });
  }
  addBridge() {
    var bs = this.selList().filter(function (o) { return o.t === 'b'; });
    if (bs.length !== 2 || this.selList().length !== 2) { this.setState({ bridgeHint: true }); return; }
    this.addBridgeBetween(bs[0].id, bs[1].id, null);
  }
  // A new sky bridge between two buildings. If they already have bridges, the new one goes beside them
  // on the same floor (or the next floor up when the walls are full), so each stays visible and can be picked.
  addBridgeBetween(aId, bId, like) {
    var A = this.findObj({ t: 'b', id: aId }), B = this.findObj({ t: 'b', id: bId });
    if (!A || !B) return;
    var maxL = Math.max(1, Math.min(Math.round(Number(A.floors) || 1), Math.round(Number(B.floors) || 1)));
    var w = like ? clamp(Number(like.w) || 14, 6, 60) : 14, level = like ? clamp(Math.round(Number(like.level) || 1), 1, maxL) : Math.min(2, maxL);
    var same = (this.state.data.skybridges || []).filter(function (k) { return (k.a === aId && k.b === bId) || (k.a === bId && k.b === aId); });
    var off = 0, gm = bridgeGeom(A, B, w, 0), maxOff = gm ? gm.maxOff : 0, found = false;
    for (var tries = 0; tries < maxL && !found; tries++) {
      var lv = ((level - 1 + tries) % maxL) + 1;
      var taken = same.filter(function (k) { return clamp(Math.round(Number(k.level) || 1), 1, maxL) === lv; }).map(function (k) { var g = bridgeGeom(A, B, clamp(Number(k.w) || 14, 6, 60), k.off); return { o: g ? g.off : 0, w: clamp(Number(k.w) || 14, 6, 60) }; });
      var step = w + 8;
      for (var n = 0; n <= 2 * Math.ceil(maxOff / step); n++) {
        var cand = n === 0 ? 0 : (n % 2 ? 1 : -1) * Math.ceil(n / 2) * step;
        if (Math.abs(cand) > maxOff) continue;
        if (taken.every(function (t) { return Math.abs(t.o - cand) >= (t.w + w) / 2 + 4; })) { off = cand; level = lv; found = true; break; }
      }
    }
    var k = { id: uid('k'), a: aId, b: bId, level: level, w: w, off: off };
    this.setData(function (d) { return Object.assign({}, d, { skybridges: (d.skybridges || []).concat([k]) }); });
    this.setState({ sel: { t: 'k', id: k.id }, extra: [], bridgeHint: false });
  }
  rotateSel() {
    var sel = this.state.sel, o = this.findObj(sel);
    if (!o || this.isLocked(sel) || sel.t === 'g' || sel.t === 'k' || (sel.t === 'r' && o.shape === 'round')) return;
    if (sel.t === 'r' && o.shape === 'curve') { var na2 = (((Number(o.ang) || 0) + 90) % 360 + 540) % 360 - 180; this.patchObj('r', sel.id, { ang: Math.round(na2) }); return; }
    var W = inWalls(o);
    this.patchObj(sel.t, sel.id, o.inside ? { w: o.d, d: o.w, inside: insideTurn(o.inside, W[0], W[1]) } : { w: o.d, d: o.w });
  }
  setMap(field, val) {
    var n = parseFloat(val);
    if (!isFinite(n)) return;
    this.setData(function (d) {
      var o = Object.assign({}, d);
      o[field] = n;
      var W = field === 'mapW' ? clamp(n, 400, MAP_MAX) : d.mapW, D = field === 'mapD' ? clamp(n, 400, MAP_MAX) : d.mapD;
      var fit = function (it) { return Object.assign({}, it, { x: clamp(it.x, 0, W), y: clamp(it.y, 0, D) }); };
      o.buildings = d.buildings.map(fit); o.roads = d.roads.map(fit); o.greens = d.greens.map(fit); o.movers = (d.movers || []).map(fit);
      return o;
    });
  }

}
