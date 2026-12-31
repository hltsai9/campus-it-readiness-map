class Component extends DCLogic { // one part of the app class, see src/README.md
  // ---- the camera route: the camera flies through the map's views, then shows the whole map ----
  // _fly: the flight that is on. Anything else that moves the view ends it (introStop).
  introOf() { var d = this.state.data; return (d.maps.filter(function (m) { return m.id === d.activeMapId; })[0] || {}).intro; }
  introSize() { var el = this._wheelEl; return [el && el.clientWidth || 1100, el && el.clientHeight || 800]; }
  introSet(fn) {
    if (!this.can('map')) return;
    this.setData(function (d) { return Object.assign({}, d, { maps: d.maps.map(function (m) { return m.id === d.activeMapId ? Object.assign({}, m, { intro: normIntro(fn(m.intro || { views: [] })) }) : m; }) }); });
  }
  introShot() { var v = this.state.view, z = this.introSize(); return shotOf(v, this.camDeep(), this.camMid(v), z[0], z[1]); }
  // Starts the flight. False when this map has no route, or when the computer asks for less motion (asked = somebody pressed Play).
  introPlay(asked) {
    var self = this, it = this.introOf(), z = this.introSize();
    if (!it) return false;
    try { if (!asked && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false; } catch (e) {}
    this.introStop(); this.followStop(); cancelAnimationFrame(this._anim); this._zGoal = null; this._fitEnd = 0;
    var whole = this.fitTarget(null, this.state.mode), end = shotOf(whole, this.camDeep(), this.camMid(whole), z[0], z[1]);
    var f = this._fly = { path: shotPath(it.views.concat([end])), ms: introSecs(it) * 1000, t: 0, at: 0, n: 0 };
    var see = function () { var q = self.introSize(); return shotView(f.path.at(f.t / f.ms), self.camDeep(), q[0], q[1]); };
    var step = function (now) {
      if (self._fly !== f) return;
      var gap = f.at ? now - f.at : 0; f.at = now;
      if (self.lookNow() === 'real' && !self._real && (f.wait = (f.wait || 0) + gap) < 9000) gap = 0; // Realistic 3D is still being made
      else if (f.n < 4) { f.n++; gap = 0; } // the first pictures take long: the flight starts after them
      f.t += Math.min(gap, 400);
      if (f.t >= f.ms) { self._fly = null; self.setState({ flying: false }); self.fitView(null, true); return; }
      self.setState({ view: see() });
      requestAnimationFrame(step);
    };
    this.setState({ flying: true, viewOpen: false, hintOpen: false, view: see() });
    requestAnimationFrame(step);
    return true;
  }
  // whole = go on to the whole map right away
  introStop(whole) {
    if (!this._fly) return false;
    this._fly = null; this.setState({ flying: false });
    if (whole) { this._flewAt = performance.now(); this.fitView(null, false); }
    return true;
  }
  introKey(e) {
    if (!this._fly || (e.key !== 'Escape' && e.key !== 'Enter' && e.key !== ' ')) return false;
    e.preventDefault(); this.introStop(true);
    return true;
  }
  introVals() {
    var self = this, s = this.state, it = this.introOf(), views = it ? it.views : [], now = s.mode === 'edit' && !s.flying && views.length ? this.introShot() : null;
    var near = function (a) { return !!now && Math.abs(a.x - now.x) + Math.abs(a.y - now.y) < now.span * 0.02 && Math.abs(a.span / now.span - 1) < 0.02 && Math.abs(((a.rot - now.rot) % 360 + 540) % 360 - 180) < 1 && Math.abs(a.tilt - now.tilt) < 1; };
    return {
      any: views.length > 0, none: !views.length, full: views.length >= INTRO_MAX, room: views.length < INTRO_MAX, on: !!s.flying, again: s.mode === 'present' && views.length > 0 && !s.flying,
      rows: views.map(function (v, i) {
        return { n: i + 1, first: !i, cls: 'rtrow' + (near(v) ? ' on' : ''),
          go: function () { var z = self.introSize(); self.animateTo(shotView(v, self.camDeep(), z[0], z[1]), 700); },
          put: function () { var q = self.introShot(); self.introSet(function (o) { return Object.assign({}, o, { views: o.views.map(function (x, k) { return k === i ? q : x; }) }); }); },
          up: function () { self.introSet(function (o) { var l = o.views.slice(); if (i) { l[i] = l[i - 1]; l[i - 1] = v; } return Object.assign({}, o, { views: l }); }); },
          del: function () { self.introSet(function (o) { return Object.assign({}, o, { views: o.views.filter(function (x, k) { return k !== i; }) }); }); } };
      }),
      add: function () { var q = self.introShot(); self.introSet(function (o) { return Object.assign({}, o, { views: o.views.concat([q]).slice(0, INTRO_MAX) }); }); },
      secs: it ? introSecs(it) : 0, secsText: it ? introSecs(it) + ' seconds' : '',
      setSecs: function (e) { var n = Number(e.target.value); if (isFinite(n)) self.introSet(function (o) { return Object.assign({}, o, { secs: Math.round(n) }); }); },
      play: function () { self.introPlay(true); }, skip: function () { self.introStop(true); }
    };
  }
}
