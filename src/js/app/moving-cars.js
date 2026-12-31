class Component extends DCLogic { // one part of the app class, see src/README.md
  // Road network for moving cars, rebuilt only when the roads change
  roadNetFor(d) {
    var c = this._netC;
    if (c && c.of === d.roads && c.w === d.mapW && c.d === d.mapD) return c.net;
    var sig = [d.mapW, d.mapD].concat((d.roads || []).filter(function (r) { var sh = r.shape || 'road'; return sh === 'road' || sh === 'curve' || sh === 'round'; })
      .map(function (r) { return [r.id, r.shape || 'road', r.x, r.y, r.w, r.d, r.ang || 0, r.sweep || 0, r.inner || 0, r.lvl || 0, r.hA == null ? '' : r.hA, r.hB == null ? '' : r.hB, r.lanesA == null ? 1 : r.lanesA, r.lanesB == null ? 1 : r.lanesB, r.median ? 1 : 0, r.medianW || 0, r.medianWalk ? 1 : 0, r.walkW || 0, r.walkPos || 0].join(','); })).join('|');
    if (!c || c.sig !== sig) {
      var net;
      try { net = roadNet(d.roads, d.mapW, d.mapD); } catch (e) { net = { nodes: [], edges: [], rings: [] }; }
      c = this._netC = { sig: sig, net: net };
    }
    c.of = d.roads; c.w = d.mapW; c.d = d.mapD;
    return c.net;
  }
  // The drawing of the joined roads, made once for each road network
  roadArtFor(d) {
    var net = this.roadNetFor(d), c = this._netC;
    if (!c.art) { try { c.art = roadArt(net); } catch (e) { c.art = []; } }
    return c.art;
  }
  roadPaintFor(d) {
    var art = this.roadArtFor(d), c = this._netC;
    if (!c.paint) c.paint = roadPaint(art);
    return c.paint;
  }
  // Keep each car's place on the network and run the drive loop while there are cars to move
  netSync() {
    var self = this, inp = this._netIn;
    if (!inp) return;
    var old = this._cars || {}, cars = {};
    if (this._carNet !== inp.net) old = {};
    this._carNet = inp.net;
    inp.cars.forEach(function (c) {
      var o = old[c.id];
      if (o && o.sig === c.sig) { o.color = c.color; o.px = c.px; cars[c.id] = o; return; }
      var car = { id: c.id, sig: c.sig, color: c.color, px: c.px, e: c.start.e, u: c.start.u, dir: c.start.dir, ln: hashN(c.id) % 3, area: c.area };
      netStep(inp.net, car, c.pre, Math.random);
      Object.assign(car, netPos(inp.net, car));
      cars[c.id] = car;
    });
    this._cars = cars;
    this._carEls = this._ringEls = null;
    this.folStep(0);
    this.netDraw();
    var n = Object.keys(cars).length;
    if (n && !this._netRaf) { this._netT = 0; this._netRaf = requestAnimationFrame(function (t) { self.netTick(t); }); }
  }
  netTick(t) {
    var self = this;
    this._netRaf = 0;
    var cars = this._cars || {}, ids = Object.keys(cars), inp = this._netIn;
    if (!ids.length || !inp) return;
    var gone = this._netT ? (t - this._netT) / 1000 : 0, dt = Math.min(gone, 0.1);
    this._netT = t;
    if (this._real && this._real.pace) this._real.pace(gone * 1000);
    if (this._carDid && gone > 0) this._carCost = (this._carCost || 16) * 0.8 + Math.min(1000, gone * 1000) * 0.2; // how long a picture with the cars in it takes
    this._carDid = false;
    if (this.drag && this.drag.moved && !this._fol) { this._netRaf = requestAnimationFrame(function (tt) { self.netTick(tt); }); return; } // the cars wait: all of the computer's time is for the drag
    var still = (this.props.animation ?? true) === false;
    try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) still = true; } catch (e) {}
    if (!still && dt > 0) {
      var net = inp.net;
      ids.forEach(function (id) {
        var c = cars[id];
        if (!net.edges[c.e]) return;
        netStep(net, c, c.px * dt * netPace(net, c), Math.random);
        Object.assign(c, netPos(net, c));
      });
    }
    if (dt > 0) this.folStep(Math.min(gone, 0.5), still); // the view catches up on a slow computer too
    if (dt > 0 && (!still || this._fol)) this.netDraw(true);
    this._netRaf = requestAnimationFrame(function (tt) { self.netTick(tt); });
  }
  netDraw(moving) {
    var cars = this._cars || {}, ids = Object.keys(cars), fol = this._fol;
    if (this.lookNow() === 'real') {
      if (!this._real || !this._real.setCars) return;
      var now = Date.now();
      // About 25 frames a second in the 3D look, more while the view moves along. Outside Presentation a slow computer draws the cars less
      // often, so that more than half of its time stays free for the mouse.
      var gap = fol || this._fly ? 24 : Math.max(40, this.state.mode === 'present' ? 0 : Math.min(500, (this._carCost || 0) * 2.5));
      if (moving && this._carDrawn && now - this._carDrawn < gap) return;
      this._carDrawn = now; this._carDid = true;
      this.folDraw(); this.ringDraw();
      this._real.setCars(ids.filter(function (id) { return !cars[id].low; }).map(function (id) { var c = cars[id]; return { x: c.x, y: c.y, a: Math.atan2(c.hy, c.hx), color: c.color, up: c.lvl, z: c.z || 0, tip: c.tip || 0 }; }));
      if (!this._fly) this._real.render(); // on a camera flight every step of the camera draws the map anyway
      return;
    }
    this.folDraw(); this.ringDraw();
    var els = this._carEls;
    if (!els || els.length !== ids.length || (els[0] && !els[0].isConnected)) {
      els = [];
      try { els = Array.prototype.slice.call(document.querySelectorAll('.ncar[data-ncar]')); } catch (e) { els = []; }
      this._carEls = els;
    }
    els.forEach(function (el) {
      var c = cars[el.getAttribute('data-ncar')];
      if (!c) return;
      el.style.visibility = c.hid ? 'hidden' : ''; // under a bridge
      el.style.transform = 'translate3d(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px,1.2px) rotate(' + (Math.atan2(c.hy, c.hx) * 180 / Math.PI).toFixed(1) + 'deg)';
    });
  }
  // The ring that shows where the picked or followed car is now, never smaller than 30 pixels
  ringDraw() {
    var els = this._ringEls, cars = this._cars || {}, up = this.lookNow() === 'real', z = this._fol ? this._fol.z : this.state.view.zoom;
    if (!els || (els[0] && !els[0].isConnected)) { try { els = Array.prototype.slice.call(document.querySelectorAll('[data-carring]')); } catch (e) { els = []; } this._ringEls = els; }
    els.forEach(function (el) {
      var c = cars[el.getAttribute('data-carring')];
      el.style.display = c ? '' : 'none';
      if (c) el.style.transform = 'translate3d(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px,' + (up ? 1.4 + (c.z || 0) * U_PER_M : 1.4).toFixed(1) + 'px) scale(' + Math.max(1, 30 / 34 / Math.max(z, 0.03)).toFixed(3) + ')';
    });
  }
  // ---- Follow: the view goes along with one car ----
  // _fol: the car, the map point in the middle of the screen now (x, y from the map's middle), and the scale there (z, on its way to goal).
  // Turning and zooming work as always, around the car. Moving the view by hand stops it.
  follow(id) {
    if (!(this._cars || {})[id]) return;
    cancelAnimationFrame(this._anim); this._zGoal = null;
    var v = this.state.view, mid = this.camMid(v), z = v.zoom * camSee(v, this.camDeep(), mid).k;
    this._fol = { id: id, x: mid.x, y: mid.y, z: z, goal: Math.max(z, 1.6), kept: z };
    this.setState({ follow: id });
  }
  // keep = leave the view where it is now; else whoever stops it moves the view
  followStop(keep) {
    var f = this._fol;
    if (!f) return;
    var v = this.folView();
    this._fol = null;
    if (keep !== false) this.state.view = v; // what comes next in the same click counts from what is on screen
    this.setState(keep !== false ? { follow: null, view: v } : { follow: null });
  }
  folView() {
    var f = this._fol, v = this.state.view, deep = this.camDeep(), n = { rot: v.rot, tilt: v.tilt, zoom: f.z, panX: 0, panY: 0, panZ: 0 };
    var c = camSee(n, deep, { x: f.x, y: f.y, h: f.h || 0 });
    n.panX = -c.xr * f.z; n.panY = -c.yt * f.z; if (deep) n.panZ = -c.zt * f.z;
    return n;
  }
  folStep(dt, still) {
    var f = this._fol, d = this.state.data;
    if (!f) return;
    var c = (this._cars || {})[f.id];
    if (!c || this.state.mode === 'inside') { this.followStop(); return; }
    if (this.drag && this.drag.kind !== 'orbit') return; // the map holds still while something is dragged on it
    var k = still ? 1 : 1 - Math.exp(-dt * 4);
    f.h = (f.h || 0) + ((this.lookNow() === 'real' ? (c.z || 0) * U_PER_M : 0) - (f.h || 0)) * k; // only Realistic 3D shows heights
    // the view makes the car's own move along with it, and closes what is left between them smoothly
    var X = c.x - (Number(d.mapW) || 1400) / 2, Y = c.y - (Number(d.mapD) || 900) / 2, mx = X - f.cx, my = Y - f.cy;
    if (Math.hypot(mx, my) < 200) { f.x += mx; f.y += my; }
    f.cx = X; f.cy = Y;
    f.x += (X - f.x) * k; f.y += (Y - f.y) * k;
    f.z = Math.abs(f.goal / f.z - 1) < 0.002 ? f.goal : f.z * Math.pow(f.goal / f.z, k);
    // labels, the scale bar and the drawings' sharpness go by the view in the state: bring it along in steps
    if (Math.abs(f.z / f.kept - 1) > 0.12 || (f.z === f.goal && f.kept !== f.goal)) { f.kept = f.z; this.setState({ view: this.folView() }); }
  }
  // Moves the camera without drawing the whole page again
  folDraw() {
    if (!this._fol) return;
    var v = this.folView(), el = null, d = this.state.data;
    try { el = document.querySelector('[data-cam]'); } catch (e) {}
    if (el) el.style.transform = this.camCss(v);
    if (this._real) this._real.setView({ panX: v.panX, panY: v.panY, panZ: v.panZ, zoom: v.zoom, tilt: v.tilt, rot: v.rot, gLeft: -d.mapW / 2, gTop: -d.mapD / 2 });
  }
  camCss(v) {
    return (this.camDeep() ? 'translate3d(' + r1(v.panX) + 'px, ' + r1(v.panY) + 'px, ' + r1(v.panZ || 0) + 'px) scale3d(' + [v.zoom, v.zoom, v.zoom].map(function (z) { return z.toFixed(4); }).join(', ') + ')'
      : 'translate(' + r1(v.panX) + 'px, ' + r1(v.panY) + 'px) scale(' + v.zoom.toFixed(4) + ')') + ' rotateX(' + r1(v.tilt) + 'deg) rotateZ(' + r1(v.rot) + 'deg)';
  }
  // The moving car under a screen point, or null
  carAt(cx, cy) {
    var s = this.screenPt(cx, cy), v = this._fol ? this.folView() : this.state.view, deep = this.camDeep(), d = this.state.data, up = this.lookNow() === 'real', cars = this._cars || {}, best = null, bd = Infinity;
    if (!s) return null;
    Object.keys(cars).forEach(function (id) {
      var c = cars[id], q = camSee(v, deep, { x: c.x - d.mapW / 2, y: c.y - d.mapD / 2, h: up ? (c.z || 0) * U_PER_M : 0 }), far = Math.hypot(q.x - s[0], q.y - s[1]);
      if (!(up ? c.low : c.hid) && far < bd && far <= clamp(11 * v.zoom * q.k, 9, 40)) { bd = far; best = id; }
    });
    return best;
  }
  // ---- the area a car stays in ----
  areaDraw(id) { this.setState({ carBox: { id: id }, tool: 'select' }); }
  areaDrag(a, b) {
    var cb = this.state.carBox;
    if (cb && a && b) this.setState({ carBox: { id: cb.id, box: { x: r1((a[0] + b[0]) / 2), y: r1((a[1] + b[1]) / 2), w: r1(Math.abs(a[0] - b[0])), d: r1(Math.abs(a[1] - b[1])) } } });
  }
  // The box is drawn: keep it if a road runs through it. A car that starts outside it starts on the nearest road inside.
  areaDone() {
    var cb = this.state.carBox, box = cb && cb.box, m = cb && this.findObj({ t: 'm', id: cb.id }), net = this.roadNetFor(this.state.data);
    if (!m) { this.setState({ carBox: null }); return; }
    var A = box && netArea(net, box);
    if (!A || !A.ok) { this.setState({ carBox: { id: cb.id, bad: true } }); return; }
    var p = { area: box };
    if (Math.abs(m.x - box.x) > box.w / 2 || Math.abs(m.y - box.y) > box.d / 2) {
      var at = netPlace(net, Number(m.x), Number(m.y), Number(m.ang) || 0, !!m.rev, A), q = at && netAt(net, net.edges[at.e], at.u, at.dir, 0);
      if (q) { p.x = r1(q.x); p.y = r1(q.y); p.ang = r1(Math.atan2(q.hy, q.hx) * 180 / Math.PI); p.rev = false; }
    }
    this.patchObj('m', cb.id, p);
    this.setState({ carBox: null });
  }
}
