class Component extends DCLogic { // one part of the app class, see src/README.md
  componentWillUnmount() {
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    if (this._onUndoKey) window.removeEventListener('keydown', this._onUndoKey);
    if (this._onHistDown) window.removeEventListener('pointerdown', this._onHistDown, true);
    window.removeEventListener('pagehide', this._onHide); document.removeEventListener('visibilitychange', this._onHide); document.removeEventListener('visibilitychange', this._onSeen); window.removeEventListener('storage', this._onStore);
    window.removeEventListener('keyup', this._onSpaceUp);
    if (this._inRo) this._inRo.disconnect();
    if (this._in3d) { this._in3d.dispose(); this._in3d = null; }
    clearInterval(this._clock); clearTimeout(this._fitT); clearTimeout(this._artT);
    clearTimeout(this._realT);
    if (this._real) { this._real.dispose(); this._real = null; }
    if (this._wheelEl) this._wheelEl.removeEventListener('wheel', this.onWheel);
    if (this._ro) this._ro.disconnect();
    clearTimeout(this._saveT);
    cancelAnimationFrame(this._anim);
    cancelAnimationFrame(this._netRaf); this._netRaf = 0; this._cars = null;
  }

  // piv: turn around this point all the way (see camPivot). eye: the point the camera flies to, which goes straight to its new place on the screen.
  animateTo(target, dur, piv, eye) {
    var self = this;
    if (!piv) this.followStop();
    this.introStop();
    cancelAnimationFrame(this._anim);
    if (this.props.animation === false) { this.setState({ view: Object.assign({}, target) }); return; }
    var from = Object.assign({}, this.state.view);
    var dRot = target.rot - from.rot;
    dRot = ((dRot % 360) + 540) % 360 - 180;
    var deep = this.camDeep(); eye = eye || this.camMid(target.zoom >= from.zoom ? target : from);
    var t0 = performance.now(), D = dur || 700;
    var step = function (now) {
      var k = clamp((now - t0) / D, 0, 1);
      var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      if (k >= 1 && !piv) { self.setState({ view: Object.assign({}, target) }); return; }
      if (piv) self.setState({ view: self.camTurn(from, piv, from.rot + dRot * e, from.tilt + (target.tilt - from.tilt) * e) });
      else self.setState({ view: camFly(from, target, deep, eye, dRot, e) });
      if (k < 1) self._anim = requestAnimationFrame(step);
    };
    this._anim = requestAnimationFrame(step);
  }

  focusBuilding(id) {
    var b = this.findObj({ t: 'b', id: id });
    if (!b) return;
    this.setState({ sel: { t: 'b', id: id }, extra: [], filter: null, stepEdit: false, msEdit: false, budEdit: false, showTplPick: false, partSel: 0 });
    var me = this;
    requestAnimationFrame(function () { me.flyTo(b); });
  }
  flyTo(b) {
    var el = this._wheelEl;
    var vw = el ? el.clientWidth : 1000, vh = el ? el.clientHeight : 800;
    var d = this.state.data, v = this.state.view;
    var w = clamp(Number(b.w) || 100, 20, 1200), dd = clamp(Number(b.d) || 80, 20, 1200);
    var h = clamp(Math.round(Number(b.floors) || 1), 1, 40) * FLOOR_H;
    var rot = v.rot, tilt = 50;
    var zoom = clamp(Math.min(vw, vh) * 0.42 / Math.max(w, dd, 120), 0.12, 2.6); // whole in the map area, however big it is
    var r = rot * Math.PI / 180, t = tilt * Math.PI / 180;
    var gx = b.x - clamp(d.mapW, 400, MAP_MAX) / 2, gy = b.y - clamp(d.mapD, 400, MAP_MAX) / 2;
    var px = gx * Math.cos(r) - gy * Math.sin(r);
    var py = gx * Math.sin(r) + gy * Math.cos(r);
    var sy = py * Math.cos(t) - (h * 0.5) * Math.sin(t);
    this.animateTo({ rot: rot, tilt: tilt, zoom: zoom, panX: -px * zoom, panY: -sy * zoom + 70, panZ: this.camDeep() ? -(py * Math.sin(t) + h * 0.5 * Math.cos(t)) * zoom : 0 }, 800, null, { x: gx, y: gy, h: h });
  }

  backToCampus() {
    this.setState({ sel: null, extra: [] });
    var self = this;
    requestAnimationFrame(function () { self.fitView(null, false, 'track'); });
  }

  attachWheel() {
    var el = null, self = this;
    try { el = document.querySelector('[data-viewport]'); } catch (e) { el = null; }
    if (el && el !== this._wheelEl) {
      if (this._wheelEl) { this._wheelEl.removeEventListener('wheel', this.onWheel); requestAnimationFrame(function () { self.forceUpdate(); }); } // back from inside a building: place the tools again
      el.addEventListener('wheel', this.onWheel, { passive: false });
      this._wheelEl = el;
      if (this._ro) this._ro.disconnect();
      if (window.ResizeObserver) {
        var last = el.clientWidth + 'x' + el.clientHeight;
        this._ro = new ResizeObserver(function () {
          if (!el.isConnected || !el.clientWidth) return; // the inside of a building took its place
          var now = el.clientWidth + 'x' + el.clientHeight;
          if (now === last) return;
          last = now;
          self.forceUpdate(); // Realistic 3D draws at the size of the map area: without this its picture stayed stretched until the next click, and then jumped
          if (self.atFit()) self.fitView(self._fitAngles, true);
        });
        this._ro.observe(el);
      }
    }
  }

  // True while the camera still sits where the last "fit" put it (not moved by hand, no building in focus).
  atFit() {
    var f = this._fitView, v = this.state.view;
    if (!f || !v || this.state.mode === 'edit' || this._fly) return false; // on a camera flight the view belongs to the route, also where the two are the same
    if (this.state.sel && this.state.sel.t === 'b') return false;
    return Math.abs(f.panX - v.panX) < 1 && Math.abs(f.panY - v.panY) < 1 && Math.abs((f.panZ || 0) - (v.panZ || 0)) < 1 && Math.abs(f.zoom - v.zoom) < 0.002 && Math.abs(f.rot - v.rot) < 0.5 && Math.abs(f.tilt - v.tilt) < 0.5;
  }
  fitView(angles, instant, modeHint) {
    this.introStop();
    var target = this.fitTarget(angles, modeHint || this.state.mode);
    this._fitView = target; this._fitAngles = angles || null;
    this._fitEnd = instant ? 0 : performance.now() + 650; // on its way there until then
    if (instant) { cancelAnimationFrame(this._anim); this.setState({ view: target }); }
    else this.animateTo(target, 650);
  }
  // The view that shows the whole map in the free map area
  fitTarget(angles, m) {
    var el = this._wheelEl;
    var vw = el ? el.clientWidth : 1100, vh = el ? el.clientHeight : 800;
    var d = this.state.data;
    var a = angles || { rot: -28, tilt: 56 };
    var leftOn = (this.props.leftCards ?? true) !== false;
    var side = (leftOn && m !== 'edit' && vw > 900) ? 330 : m === 'edit' && vw > 620 ? 90 : 0;
    // Center what you see in the free map area, perspective included, so large maps are centered like small ones.
    // In a narrow map area the cards sit above the map instead of beside it: push the map down a little.
    var dy = (leftOn && m !== 'edit' && !side) ? 40 : 0;
    var fit = fitCamera({ mapW: d.mapW, mapD: d.mapD, rot: a.rot, tilt: a.tilt, vw: vw, vh: vh, side: side, dy: dy, depthScale: this.lookNow() === 'real' || cssDepth(d.mapW, d.mapD) < 1 ? true : 1 });
    return { rot: a.rot, tilt: a.tilt, zoom: fit.zoom, panX: fit.panX, panY: fit.panY };
  }

}
