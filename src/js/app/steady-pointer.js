class Component extends DCLogic { // one part of the app class, see src/README.md
  // While something on the map is moved or resized, one wrong report of where the pointer is (another pointing device, a remote
  // screen, a browser extension) would throw it to a corner of the map. A sudden leap has to be borne out by the next report:
  // one that is near the leap says it was a quick hand, one that is back where the pointer was says it was a stray.
  // True = go on with e. False = wait for the next report.
  steady(dr, e) {
    var x = e.clientX, y = e.clientY, self = this;
    if (e.pointerId != null && this._pid != null && e.pointerId !== this._pid) { this.trail('other pointer', e); return false; }
    if (dr.kind !== 'move' && dr.kind !== 'handle' && dr.kind !== 'sugmove') return true;
    var gap = function (p) { return Math.hypot(x - p.x, y - p.y); }, was = dr.at || (dr.p0 = { x: dr.x0, y: dr.y0 }), h = dr.held;
    clearTimeout(dr.heldT); dr.held = null;
    if (!isFinite(x) || !isFinite(y)) return false;
    if (gap(was) <= 80) { if (h) this.trail('stray left out', h.e); dr.at = { x: x, y: y }; return true; }
    if (h && gap(h) < gap(was)) { dr.at = { x: x, y: y }; return true; }
    dr.held = { x: x, y: y, e: e };
    // A quick hand that stops dead sends no next report. The mouse's own count of how far it went bears it out then.
    if (dr.moved && Math.hypot(e.movementX || 0, e.movementY || 0) > gap(was) * 0.4) dr.heldT = setTimeout(function () { if (self.drag === dr && dr.held) { dr.at = { x: x, y: y }; dr.held = null; self.onMoveTo(dr, e); } }, 90);
    return false;
  }
  // The button is let go: where that happened is where the pointer really is. Back at the press, everything stays where it was.
  steadyEnd(dr, e) {
    var h = dr.held, x = e.clientX, y = e.clientY, self = this, off = function (p) { return p ? Math.hypot(x - p.x, y - p.y) : 0; };
    clearTimeout(dr.heldT); dr.held = null;
    if (e.type !== 'pointerup' || !isFinite(x) || !isFinite(y)) return;
    if (h && off(h) > 80) this.trail('stray left out', h.e);
    if (dr.moved && dr.p0 && off(dr.p0) < 12 && dr.kind === 'move') {
      var upd = {}; dr.group.forEach(function (g) { upd[g.t + ':' + g.id] = { x: g.ox, y: g.oy }; });
      if (!this.slide(dr, upd)) this.applyUpdates(upd);
    } else if (dr.moved && dr.p0 && off(dr.p0) < 6 && dr.kind === 'handle' && !dr.sug) self.patchObj(dr.obj.t, dr.obj.id, { x: dr.it0.x, y: dr.it0.y, w: dr.it0.w, d: dr.it0.d, ang: dr.it0.ang, len: dr.it0.len });
    else if ((h && off(h) <= 80) || (dr.at && dr.moved && off(dr.at) > 80)) this.onMoveTo(dr, e);
  }
  // The last things the pointer did on the map while editing, to find out why something moved. They stay on the page until somebody
  // presses "Copy what the mouse did" under the question mark at the bottom right.
  trail(what, e) {
    var l = this._trail = this._trail || [], o = this.drag && this.drag.obj && this.drag.obj.t !== 'k' ? this.findObj(this.drag.obj) : null, n = function (v) { return Math.round((Number(v) || 0) * 10) / 10; };
    l.push([Math.round(performance.now()), what, n(e.clientX), n(e.clientY), n(e.screenX), n(e.screenY), n(e.movementX), n(e.movementY), e.buttons, e.pointerType + ' ' + e.pointerId, this.drag ? this.drag.kind : '', o ? this.drag.obj.t + ':' + this.drag.obj.id + ' ' + n(o.x) + ',' + n(o.y) + ' ' + n(o.w) + 'x' + n(o.d) : '']);
    if (l.length > 80) l.splice(0, l.length - 80);
  }
  trailText() {
    var s = this.state, d = s.data, el = this._wheelEl, r = el ? el.getBoundingClientRect() : {}, v = s.view;
    return JSON.stringify({
      browser: navigator.userAgent, window: [window.innerWidth, window.innerHeight, window.outerWidth, window.outerHeight], scale: window.devicePixelRatio, pinch: window.visualViewport ? window.visualViewport.scale : 1, scrolled: [window.scrollX, window.scrollY, el ? el.scrollLeft : 0, el ? el.scrollTop : 0],
      area: [r.left, r.top, r.width, r.height].map(Math.round), look: this.lookNow(), map: [d.mapW, d.mapD, d.buildings.length], view: [v.rot, v.tilt, v.zoom, v.panX, v.panY, v.panZ || 0].map(function (n) { return Math.round(n * 1000) / 1000; }), steps: s.snap, lineUp: !!s.smart, tool: s.tool, tab: s.editTab,
      columns: 'ms, what, x, y, screen x, screen y, went x, went y, buttons, pointer, doing, object', trail: this._trail || []
    });
  }
  copyTrail() {
    var self = this, done = function (ok) { self.setState({ trailMsg: ok ? 'Copied. You can paste it in a message now.' : 'This browser didn’t allow copying.' }); };
    try { navigator.clipboard.writeText(this.trailText()).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
  }
}
