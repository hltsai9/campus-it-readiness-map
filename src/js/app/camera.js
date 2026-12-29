class Component extends DCLogic { // one part of the app class, see src/README.md
  groundPt(e) {
    var g = e.target && e.target.closest ? e.target.closest('.ground') : null;
    if (!g || e.target !== g) return null;
    var d = this.state.data;
    var at = this.groundAt(e.clientX, e.clientY);
    if (at) return at;
    return [clamp(r1(e.offsetX), 0, d.mapW), clamp(r1(e.offsetY), 0, d.mapD)];
  }
  // The map point under a screen point, from the camera itself: Safari reports wrong offsetX/offsetY on 3D-turned elements,
  // and measuring the ground's corners fails once a corner is behind the viewer. Null at the horizon.
  groundAt(cx, cy) {
    var s = this.screenPt(cx, cy), g = s && camAt(this.state.view, this.camDeep(), s[0], s[1], 0);
    if (!g) return null;
    var d = this.state.data, W = Number(d.mapW) || 1400, D = Number(d.mapD) || 900;
    return [clamp(r1(g.x + W / 2), 0, W), clamp(r1(g.y + D / 2), 0, D)];
  }
  camDeep() { var d = this.state.data; return this.lookNow() === 'real' || cssDepth(d.mapW, d.mapD) < 1; }
  // A mouse position as pixels from the middle of the map area (also when the page itself is shown scaled).
  screenPt(cx, cy) {
    var el = this._wheelEl;
    if (!el || !isFinite(cx) || !isFinite(cy)) return null;
    var r = el.getBoundingClientRect(), f = r.width > 0 ? el.offsetWidth / r.width : 1;
    return [(cx - r.left - r.width / 2) * f, (cy - r.top - r.height / 2) * f];
  }
  // The ground point under a screen point, kept on the map (over the sky: the map's far edge).
  camGround(v, sx, sy) {
    var d = this.state.data, hw = (Number(d.mapW) || 1400) / 2, hd = (Number(d.mapD) || 900) / 2, deep = this.camDeep();
    var g = camAt(v, deep, sx, sy, 0);
    if (!g) { var r = v.rot * Math.PI / 180, far = Math.hypot(hw, hd); g = { x: -far * Math.sin(r), y: -far * Math.cos(r) }; }
    return { x: clamp(g.x, -hw, hw), y: clamp(g.y, -hd, hd), h: 0 };
  }
  camMid(v) { return this.camGround(v, 0, 0); }
  // What the cursor is on: the nearest building the line of sight meets, else the ground.
  camPick(v, sx, sy) {
    var d = this.state.data, deep = this.camDeep(), W = Number(d.mapW) || 1400, D = Number(d.mapD) || 900;
    var a = camAt(v, deep, sx, sy, 0), b = camAt(v, deep, sx, sy, 100), best = 0;
    if (!a || !b) return this.camGround(v, sx, sy);
    // Along the line of sight x and y change evenly with height, and higher is closer to the viewer.
    var dx = (b.x - a.x) / 100, dy = (b.y - a.y) / 100;
    (d.buildings || []).forEach(function (o) {
      var lo = 0, hi = clamp(Math.round(Number(o.floors) || 1), 1, 40) * FLOOR_H;
      var hw = clamp(Number(o.w) || 100, 20, 1200) / 2, hd = clamp(Number(o.d) || 80, 20, 1200) / 2;
      [[a.x, dx, o.x - W / 2, hw], [a.y, dy, o.y - D / 2, hd]].forEach(function (s) {
        if (Math.abs(s[1]) < 1e-9) { if (Math.abs(s[0] - s[2]) > s[3]) hi = -1; return; }
        var p = (s[2] - s[3] - s[0]) / s[1], q = (s[2] + s[3] - s[0]) / s[1];
        lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q));
      });
      if (hi >= lo && hi > best) best = hi;
    });
    return best > 0 ? { x: a.x + dx * best, y: a.y + dy * best, h: best } : this.camGround(v, sx, sy);
  }
  // Zoom by f with point p staying where it is on screen, or moving to screen point "to".
  camZoom(v, p, f, to) {
    var deep = this.camDeep(), s = camSee(v, deep, p), mid = this.camMid(v);
    var z = deep ? v.zoom * camSee(v, deep, mid).k : v.zoom;
    var n = camHold(v, deep, p, to ? to[0] : s.x, to ? to[1] : s.y, { zoom: v.zoom * clamp(z * f, 0.03, 6) / z });
    return camNorm(n, deep, this.camMid(n));
  }
  // The point to turn around: the middle of the map while it is in view, else what is in the middle of the screen.
  camPivot(v) {
    var el = this._wheelEl, c = camSee(v, this.camDeep(), { x: 0, y: 0, h: 0 });
    var on = !el || (Math.abs(c.x) < el.clientWidth / 2 && Math.abs(c.y) < el.clientHeight / 2 && c.k < 40);
    return on ? { x: 0, y: 0, h: 0 } : this.camMid(v);
  }
  camTurn(v, p, rot, tilt) {
    var deep = this.camDeep(), s = camSee(v, deep, p);
    return camHold(v, deep, p, s.x, s.y, { rot: rot, tilt: tilt });
  }
  // The middle of everything selected (half way up when it is all buildings), or null.
  selCenter() {
    var self = this, d = this.state.data, l = Infinity, r = -Infinity, t = Infinity, b = -Infinity, h = Infinity;
    var add = function (tp, it) {
      if (!it) return;
      var e = self.ext(tp, it), x = Number(it.x), y = Number(it.y);
      l = Math.min(l, x - e.hw); r = Math.max(r, x + e.hw); t = Math.min(t, y - e.hd); b = Math.max(b, y + e.hd);
      h = Math.min(h, tp === 'b' ? clamp(Math.round(Number(it.floors) || 1), 1, 40) * FLOOR_H / 2 : 0);
    };
    this.selList().forEach(function (o) {
      var it = self.findObj(o);
      if (o.t === 'k') { add('b', self.findObj({ t: 'b', id: it.a })); add('b', self.findObj({ t: 'b', id: it.b })); } else add(o.t, it);
    });
    return l > r ? null : { x: (l + r) / 2 - (Number(d.mapW) || 1400) / 2, y: (t + b) / 2 - (Number(d.mapD) || 900) / 2, h: h };
  }
  // How far on the map the pointer has gone since drag dr began, at height h: what was taken at that height stays exactly
  // under the pointer, however big the object is and wherever its middle may be. Null over the sky.
  dragBy(dr, e, h) {
    var v = this.state.view, deep = this.camDeep(), a = this.screenPt(dr.x0, dr.y0), b = this.screenPt(e.clientX, e.clientY);
    var p = a && camAt(v, deep, a[0], a[1], h), q = b && camAt(v, deep, b[0], b[1], h);
    return p && q ? [q.x - p.x, q.y - p.y, q] : null;
  }
  // The height at which a press on building b touched it: its roof, or somewhere down a wall
  touchHeight(b, cx, cy) {
    var d = this.state.data, v = this.state.view, deep = this.camDeep(), s = this.screenPt(cx, cy), H = clamp(Math.round(Number(b.floors) || 1), 1, 40) * FLOOR_H, e = this.ext('b', b);
    var x = Number(b.x) - (Number(d.mapW) || 1400) / 2, y = Number(b.y) - (Number(d.mapD) || 900) / 2;
    for (var k = 0; s && k <= 24; k++) { var h = H * (1 - k / 24), p = camAt(v, deep, s[0], s[1], h); if (p && Math.abs(p.x - x) <= e.hw + 1 && Math.abs(p.y - y) <= e.hd + 1) return h; }
    return 0;
  }
  screenToMap(dx, dy) {
    var cur = this.state.view, t = cur.tilt * Math.PI / 180, r = cur.rot * Math.PI / 180;
    var sx = dx / cur.zoom, sy = dy / (cur.zoom * Math.max(0.25, Math.cos(t)));
    return [sx * Math.cos(r) + sy * Math.sin(r), -sx * Math.sin(r) + sy * Math.cos(r)];
  }
}
