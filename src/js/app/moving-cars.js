class Component extends DCLogic { // one part of the app class, see src/README.md
  // Road network for moving cars, rebuilt only when the roads change
  roadNetFor(d) {
    var sig = [d.mapW, d.mapD].concat((d.roads || []).filter(function (r) { var sh = r.shape || 'road'; return sh === 'road' || sh === 'curve' || sh === 'round'; })
      .map(function (r) { return [r.shape || 'road', r.x, r.y, r.w, r.d, r.ang || 0, r.sweep || 0, r.inner || 0, r.lanesA == null ? 1 : r.lanesA, r.lanesB == null ? 1 : r.lanesB, r.median ? 1 : 0, r.medianW || 0].join(','); })).join('|');
    if (!this._netC || this._netC.sig !== sig) {
      var net;
      try { net = roadNet(d.roads, d.mapW, d.mapD); } catch (e) { net = { nodes: [], edges: [] }; }
      this._netC = { sig: sig, net: net };
    }
    return this._netC.net;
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
      var car = { id: c.id, sig: c.sig, color: c.color, px: c.px, e: c.start.e, u: c.start.u, dir: c.start.dir, ln: hashN(c.id) % 3 };
      netStep(inp.net, car, c.pre, Math.random);
      var p = netAt(inp.net, inp.net.edges[car.e], car.u, car.dir, car.ln);
      car.x = p.x; car.y = p.y; car.hx = p.hx; car.hy = p.hy; car.jump = false;
      cars[c.id] = car;
    });
    this._cars = cars;
    this._carEls = null;
    this.netDraw();
    var n = Object.keys(cars).length;
    if (n && !this._netRaf) { this._netT = 0; this._netRaf = requestAnimationFrame(function (t) { self.netTick(t); }); }
  }
  netTick(t) {
    var self = this;
    this._netRaf = 0;
    var cars = this._cars || {}, ids = Object.keys(cars), inp = this._netIn;
    if (!ids.length || !inp) return;
    var dt = this._netT ? Math.min((t - this._netT) / 1000, 0.1) : 0;
    this._netT = t;
    var still = (this.props.animation ?? true) === false;
    try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) still = true; } catch (e) {}
    if (!still && dt > 0) {
      var net = inp.net, k = Math.min(1, dt * 10);
      ids.forEach(function (id) {
        var c = cars[id];
        if (!net.edges[c.e]) return;
        netStep(net, c, c.px * dt, Math.random);
        var p = netAt(net, net.edges[c.e], c.u, c.dir, c.ln);
        if (c.jump) { c.x = p.x; c.y = p.y; c.hx = p.hx; c.hy = p.hy; c.jump = false; return; }
        var nx = c.x + (p.x - c.x) * k, ny = c.y + (p.y - c.y) * k, mx = nx - c.x, my = ny - c.y, ml = Math.hypot(mx, my);
        if (ml > 0.02) { c.hx = mx / ml; c.hy = my / ml; }
        c.x = nx; c.y = ny;
      });
      this.netDraw(true);
    }
    this._netRaf = requestAnimationFrame(function (tt) { self.netTick(tt); });
  }
  netDraw(moving) {
    var cars = this._cars || {}, ids = Object.keys(cars);
    if (this.lookNow() === 'real') {
      if (!this._real || !this._real.setCars) return;
      var now = Date.now();
      if (moving && this._carDrawn && now - this._carDrawn < 40) return; // about 25 frames a second in the 3D look
      this._carDrawn = now;
      this._real.setCars(ids.map(function (id) { var c = cars[id]; return { x: c.x, y: c.y, a: Math.atan2(c.hy, c.hx), color: c.color }; }));
      this._real.render();
      return;
    }
    var els = this._carEls;
    if (!els || els.length !== ids.length || (els[0] && !els[0].isConnected)) {
      els = [];
      try { els = Array.prototype.slice.call(document.querySelectorAll('.ncar[data-ncar]')); } catch (e) { els = []; }
      this._carEls = els;
    }
    els.forEach(function (el) {
      var c = cars[el.getAttribute('data-ncar')];
      if (!c) return;
      el.style.transform = 'translate3d(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px,1.2px) rotate(' + (Math.atan2(c.hy, c.hx) * 180 / Math.PI).toFixed(1) + 'deg)';
    });
  }
}
