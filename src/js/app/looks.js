class Component extends DCLogic { // one part of the app class, see src/README.md
  setLook(patch) {
    var self = this;
    // The two looks draw perspective differently, so refit when switching if the camera is still at the fit.
    var refit = patch.look && patch.look !== this.lookNow() && this.atFit();
    var v = this.state.view, was = this.camDeep(), mid = this.camMid(v), at = camSee(v, was, mid);
    this.setState(patch, function () {
      if (refit) self.fitView(self._fitAngles, false);
      else if (self.camDeep() !== was) {
        // Keep the middle of the screen in place at the same scale.
        var deep = self.camDeep(), n = Object.assign({}, v, { zoom: v.zoom * at.k, panX: 0, panY: 0, panZ: 0 }), c = camSee(n, deep, mid);
        if (deep) n.panZ = -c.zt * n.zoom; else n.zoom = clamp(n.zoom / c.k, 0.03, 6);
        self.setState({ view: camHold(n, deep, mid, at.x, at.y, {}) });
      }
      try { window.localStorage.setItem(LOOK_KEY, JSON.stringify({ look: self.state.look, light: self.state.light })); } catch (e) {}
    });
  }
  // The look in use: Realistic 3D is forced for big maps on phones and tablets (see isBigMap).
  lookNow() {
    var s = this.state, d = s.data || {};
    if (s.look === 'real') return 'real';
    return 'current';
  }
  heavyCur() { var d = this.state.data || {}; return isTouchDev() && isBigMap(d.mapW, d.mapD); }
  flatOn() { return this.heavyCur() && this.lookNow() !== 'real'; }
  syncFlat() {
    if (!this.flatOn()) { this._flatKey = null; return; }
    var cv = null; try { cv = document.querySelector('[data-roadcv]'); } catch (e) { cv = null; }
    var d = this.state.data;
    if (!cv || (this._flatKey === d.roads && this._flatGa === d.ground && this._flatCv === cv)) return;
    this._flatKey = d.roads; this._flatGa = d.ground; this._flatCv = cv;
    try { drawFlatRoads(cv, d.mapW, d.mapD, d.roads || [], d.ground, this.roadPaintFor(d)); } catch (e) {}
  }
  // The roads and the ground areas are two drawings as big as the map. The browser keeps such a drawing as a picture at its
  // own size, whatever the zoom, and a map of 2 km would need more memory than it has: parts would stay empty. So the
  // drawings are made at the size they are seen at (in steps, once the camera rests), and stretched over the map.
  sizeArt() {
    var self = this, d = this.state.data, v = this.state.view, els = [];
    try { els = Array.prototype.slice.call(document.querySelectorAll('.mapart')); } catch (e) {}
    if (!els.length || !d) return;
    var dpr = 1; try { dpr = Math.min(window.devicePixelRatio || 1, 3); } catch (e) {}
    var want = clamp(Math.pow(2, Math.ceil(Math.log(v.zoom * dpr * 1.1) / Math.log(2) * 2) / 2), 0.1, 3);
    var put = function (k) {
      els.forEach(function (el) {
        var key = [d.mapW, d.mapD, k].join('|'); if (el._size === key) return;
        el._size = key; el.style.width = d.mapW * k + 'px'; el.style.height = d.mapD * k + 'px';
        el.style.transform = 'translateZ(' + (el.classList.contains('rdsvg') ? 0.6 : 0.2) + 'px) scale(' + 1 / k + ')';
      });
      self._artK = k;
    };
    clearTimeout(this._artT);
    // on the way: only when it would look far too coarse, or be needlessly fine; a new map or drawing at once
    if (!this._artK || want / this._artK > 3 || want / this._artK < 0.2) put(want);
    else { put(this._artK); if (want !== this._artK) this._artT = setTimeout(function () { put(want); }, 160); }
  }
  markOpening(id) {
    var self = this;
    try { window.localStorage.setItem(OPENING_KEY, JSON.stringify({ map: id, t: Date.now() })); } catch (e) {}
    clearTimeout(this._openTm);
    this._openTm = setTimeout(function () { try { window.localStorage.removeItem(OPENING_KEY); } catch (e) {} }, 6000);
  }
  // Realistic 3D: keep the three.js scene and camera matched to the CSS map after every update
  syncReal() {
    var self = this, s = this.state, inp = this._realIn;
    if (this.lookNow() !== 'real') {
      if (this._real) { this._real.dispose(); this._real = null; }
      return;
    }
    var cv = null;
    try { cv = document.querySelector('[data-realcv]'); } catch (e) { cv = null; }
    if (!cv || !inp) return;
    if (this._real && this._real.canvas !== cv) { this._real.dispose(); this._real = null; }
    if (!this._real) {
      var T3 = window.THREE;
      if (!T3 || !T3.WebGLRenderer) {
        this._realTries = (this._realTries || 0) + 1;
        clearTimeout(this._realT);
        if (this._realTries > 40) { this.setLook({ look: 'current', realErr: true }); return; }
        this._realT = setTimeout(function () { self.syncReal(); }, 250);
        return;
      }
      try { this._real = makeRealMap(T3, cv); } catch (e) { this._real = null; this.setLook({ look: 'current', realErr: true }); return; }
    }
    try {
      this._real.setLight(s.light);
      this._real.sync(inp.scene); this.slideReal();
      this._real.setView(inp.cam);
      this._real.frame();
    } catch (e) {
      try { this._real.dispose(); } catch (e2) {}
      this._real = null;
      this.setLook({ look: 'current', realErr: true });
    }
  }
}
