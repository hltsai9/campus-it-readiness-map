class Component extends DCLogic { // one part of the app class, see src/README.md
  // The + and - buttons: around the middle of the selection, which glides to the middle of the map area; else around the middle of the view.
  zoomBy(f) {
    this.introStop();
    if (this._fol) { this._fol.goal = clamp(this._fol.goal * f, 0.05, 6); return; }
    var p = this.selCenter(), going = this._zGoal, v = going && going.anim === this._anim ? going.to : this.state.view;
    if (p) { this.camGlide(this.camZoom(v, p, f, [0, 0]), p, 260); return; }
    cancelAnimationFrame(this._anim); this._zGoal = null;
    this.setState({ view: this.camZoom(v, this.camMid(v), f) });
  }
  // Move to a view with the same rot and tilt. Point p goes straight to its new place while the scale changes evenly.
  camGlide(to, p, dur) {
    this.followStop(); this.introStop();
    var self = this, v = this.state.view, deep = this.camDeep();
    cancelAnimationFrame(this._anim); this._zGoal = null;
    if (this.props.animation === false) { this.setState({ view: to }); return; }
    var a = camSee(v, deep, p), b = camSee(to, deep, p), m = to.zoom * b.k / (v.zoom * a.k), t0 = performance.now(), goal = this._zGoal = { to: to };
    var step = function (now) {
      var k = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
      self.setState({ view: k < 1 ? camHold(v, deep, p, a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, { zoom: v.zoom * Math.pow(m, e) }) : to });
      if (k < 1) goal.anim = self._anim = requestAnimationFrame(step); else self._zGoal = null;
    };
    goal.anim = this._anim = requestAnimationFrame(step);
  }
  // Glide to where these points just fill the free map area (fill = 1: edge to edge).
  zoomToPts(pts, fill) {
    var el = this._wheelEl, vw = el ? el.clientWidth : 1100, vh = el ? el.clientHeight : 800, deep = this.camDeep(), v = this.state.view;
    var side = (this.props.leftCards ?? true) !== false && this.state.mode !== 'edit' && vw > 900 ? 330 : 0;
    var c = { x: 0, y: 0, h: 0 }, rad = 1;
    ['x', 'y', 'h'].forEach(function (a) { var q = pts.map(function (p) { return p[a] || 0; }); c[a] = (Math.min.apply(null, q) + Math.max.apply(null, q)) / 2; });
    pts.forEach(function (p) { rad = Math.max(rad, Math.hypot(p.x - c.x, p.y - c.y)); });
    // Start well back from the points, then settle size and place in a few rounds, because perspective ties them together.
    var n = Object.assign({}, v, { zoom: clamp(Math.min(vw, vh) * 0.3 / rad, 0.03, 6), panX: 0, panY: 0, panZ: 0 });
    if (deep) n.panZ = -camSee(n, deep, c).zt * n.zoom;
    n = camHold(n, deep, c, side / 2, 0, {});
    for (var i = 0; i < 12; i++) {
      var b = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
      pts.forEach(function (p) { var q = camSee(n, deep, p); b.l = Math.min(b.l, q.x); b.r = Math.max(b.r, q.x); b.t = Math.min(b.t, q.y); b.b = Math.max(b.b, q.y); });
      var f = fill * Math.min((vw - side) / Math.max(b.r - b.l, 1), vh / Math.max(b.b - b.t, 1)), z = clamp(n.zoom * f, 0.03, 6), at = camSee(n, deep, c);
      f = z / n.zoom;
      n = camHold(n, deep, c, side / 2 + (at.x - (b.l + b.r) / 2) * f, (at.y - (b.t + b.b) / 2) * f, { zoom: z });
    }
    this.camGlide(n, c, 450);
  }
  zoomToObjs(list) {
    var self = this, d = this.state.data, W = Number(d.mapW) || 1400, D = Number(d.mapD) || 900, pts = [];
    var add = function (t, it) {
      if (!it) return;
      var e = self.ext(t, it), g = t === 'g' ? greenHalf(it.kind, it.s) : 0, hw = e.hw + g, hd = e.hd + g;
      [0, t === 'b' ? clamp(Math.round(Number(it.floors) || 1), 1, 40) * FLOOR_H : g * 2].forEach(function (h) {
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { pts.push({ x: Number(it.x) + q[0] * hw - W / 2, y: Number(it.y) + q[1] * hd - D / 2, h: h }); });
      });
    };
    list.forEach(function (o) {
      var it = self.findObj(o);
      if (o.t === 'k' && it) { add('b', self.findObj({ t: 'b', id: it.a })); add('b', self.findObj({ t: 'b', id: it.b })); } else add(o.t, it);
    });
    if (pts.length) this.zoomToPts(pts, 0.85);
  }

  // ---- typed zoom commands, like AutoCAD: Z Enter, then W / O / E Enter (Space works as Enter, Esc cancels) ----
  // state.zc: st = 'z' (Z typed), 'opt' (choosing), 'win' (drawing the window), 'obj' (picking objects); ch = letter typed.
  zcEnd() {
    if (this.drag && this.drag.kind === 'zwin') this.drag = null;
    if (this.state.zc) this.setState({ zc: null, marquee: null });
  }
  zcKey(e) {
    if (this.state.inB) return; // inside a building the map's zoom keys don't work
    var tag = e.target && e.target.tagName, zc = this.state.zc, k = String(e.key || '').toLowerCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || this.state.modal) return;
    if (!zc) {
      if (k !== 'z' || this.drag || this.state.pastePick || this.state.pasteAt) return;
      try { this._wheelEl.focus({ preventScroll: true }); } catch (err) {} // so Enter doesn't press the last clicked button
      this.setState({ zc: { st: 'z' } });
      return;
    }
    if (k === 'escape') { this.zcEnd(); return; }
    var go = k === 'enter' || k === ' ';
    if (go) e.preventDefault();
    if (zc.st === 'z') { if (go) this.setState({ zc: { st: 'opt' } }); else if (k.length === 1 && k !== 'z') this.zcEnd(); return; }
    if (zc.st === 'opt') {
      if (k === 'a') k = 'e';
      if (k === 'w' || k === 'o' || k === 'e') this.setState({ zc: { st: 'opt', ch: k } });
      else if (k === 'backspace') this.setState({ zc: { st: 'opt' } });
      else if (go && zc.ch === 'w') this.setState({ zc: { st: 'win' } });
      else if (go && zc.ch === 'e') { this.zcEnd(); this.fitView(this._fitAngles); }
      else if (go && zc.ch === 'o') { if (this.selList().length) this.zcObjects(this.selList()); else this.setState({ zc: { st: 'obj' } }); }
      return;
    }
    if (zc.st === 'obj' && go && this.selList().length) this.zcObjects(this.selList());
  }
  zcObjects(list) { this.zcEnd(); this.zoomToObjs(list); }
  // True when the press belongs to the running command.
  zcDown(e, obj) {
    var st = this.state.zc.st, dr = this.drag;
    if (dr && dr.kind === 'zwin') { if (e.button === 0) { this.drag = null; this.zcWindow(dr, e); } return true; }
    if (e.button !== 0 || st === 'z') { if (st === 'z') this.zcEnd(); return false; }
    if (st !== 'obj') {
      var r = e.currentTarget.getBoundingClientRect();
      cancelAnimationFrame(this._anim);
      this.drag = { kind: 'zwin', x0: e.clientX, y0: e.clientY, moved: false, vr: { left: r.left, top: r.top, right: r.right, bottom: r.bottom } };
      this.setState({ zc: { st: 'win' } });
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
      return true;
    }
    var pick = this.state.mode === 'edit' && !this.trTab();
    if (obj && this.findObj(obj)) { if (pick) this.toggleSel(obj); else this.zcObjects([obj]); return true; }
    return !pick && this.trTab();
  }
  zcDraw(dr, e) {
    var x = clamp(e.clientX, dr.vr.left, dr.vr.right), y = clamp(e.clientY, dr.vr.top, dr.vr.bottom);
    dr.rect = { l: Math.min(x, dr.x0), t: Math.min(y, dr.y0), r: Math.max(x, dr.x0), b: Math.max(y, dr.y0) };
    this.setState({ marquee: { cls: 'marquee', x: Math.round(dr.rect.l - dr.vr.left), y: Math.round(dr.rect.t - dr.vr.top), w: Math.round(dr.rect.r - dr.rect.l), h: Math.round(dr.rect.b - dr.rect.t) } });
  }
  zcWindow(dr, e) {
    this.zcDraw(dr, e);
    var self = this, c = dr.rect;
    if (c.r - c.l < 8 || c.b - c.t < 8) { this.setState({ marquee: null }); return; } // too small: draw it again
    var pts = [[c.l, c.t], [c.r, c.t], [c.r, c.b], [c.l, c.b]].map(function (q) { var s = self.screenPt(q[0], q[1]); return self.camGround(self.state.view, s[0], s[1]); });
    this.zcEnd();
    this.zoomToPts(pts, 1);
  }

}
