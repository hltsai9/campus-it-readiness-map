class Component extends DCLogic { // one part of the app class, see src/README.md
  // While buildings or plants are dragged, only they and their sky bridges move on the page. Drawing the whole page again takes
  // several times as long as the screen gives it, so the picture fell behind the pointer and then hopped after it.
  // The map data follows as soon as the pointer rests, and when the button is let go.
  // upd: where each object belongs, as for applyUpdates. False when this drag can't be done this way (roads change the whole network).
  slide(dr, upd) {
    var self = this, d = this.state.data, vp = this._wheelEl;
    if (dr.slides === undefined) {
      dr.slides = !!vp && dr.group.every(function (g) { return g.t === 'b' || g.t === 'g'; });
      if (dr.slides) {
        dr.els = {}; dr.was = new Map(); vp.querySelectorAll('[data-obj]').forEach(function (el) { var k = el.getAttribute('data-obj'); (dr.els[k] = dr.els[k] || []).push(el); });
        var mine = {}; dr.group.forEach(function (g) { if (g.t === 'b') mine[g.id] = true; });
        dr.ks = (d.skybridges || []).filter(function (k) { return mine[k.a] || mine[k.b]; });
        dr.slides = dr.group.every(function (g) { return !!dr.els[g.t + ':' + g.id]; });
      }
    }
    if (!dr.slides) return false;
    vp.classList.add('sliding'); // hides the corners, the size and the toolbar, which come back in the new place
    dr.to = upd;
    var at = {};
    dr.group.forEach(function (g) {
      var it = self.findObj(g), p = upd[g.t + ':' + g.id]; if (!it) return;
      if (g.t === 'b') at[g.id] = Object.assign({}, it, p);
      dr.els[g.t + ':' + g.id].forEach(function (el) { el.style.translate = r1(p.x - it.x) + 'px ' + r1(p.y - it.y) + 'px'; });
    });
    dr.kNow = dr.ks.map(function (k) {
      var A = at[k.a] || self.findObj({ t: 'b', id: k.a }), B = at[k.b] || self.findObj({ t: 'b', id: k.b }), el = (dr.els['k:' + k.id] || [])[0], b = A && B ? skyBridge(k, A, B) : null;
      if (el) {
        var fs = [el].concat(Array.prototype.slice.call(el.querySelectorAll('.kf')));
        fs.forEach(function (f) { if (!dr.was.has(f)) dr.was.set(f, f.getAttribute('style')); });
        el.style.display = b ? '' : 'none';
        if (b) { el.style.left = b.x + 'px'; el.style.top = b.y + 'px'; el.style.transform = 'translateZ(' + b.z + 'px) rotateZ(' + b.ang + 'deg)'; fs.slice(1).forEach(function (f) { f.style.width = b.len + 'px'; }); }
      }
      return [k.id, b];
    });
    if (this._real) { this.slideReal(); this._real.frame(); }
    clearTimeout(dr.rest); dr.rest = setTimeout(function () { self.slideEnd(dr); }, 160);
    return true;
  }
  // The same in Realistic 3D. Also called after each sync, which puts everything back to where the map data has it.
  slideReal() {
    var dr = this.drag, r = this._real;
    if (!r || !dr || !dr.to) return;
    dr.group.forEach(function (g) { var p = dr.to[g.t + ':' + g.id]; r.slide(g.t, g.id, p.x, p.y); });
    dr.kNow.forEach(function (k) { r.bridge(k[0], k[1]); });
  }
  // Puts the new place into the map data, takes the shift off and draws the page again, all before the screen shows anything.
  slideEnd(dr) {
    if (!dr || !dr.to) return;
    clearTimeout(dr.rest);
    var upd = dr.to; dr.to = null; dr.slides = undefined;
    dr.group.forEach(function (g) { dr.els[g.t + ':' + g.id].forEach(function (el) { el.style.translate = ''; }); });
    dr.was.forEach(function (st, el) { el.setAttribute('style', st || ''); });
    if (this._wheelEl) this._wheelEl.classList.remove('sliding');
    this.applyUpdates(upd);
    this.forceUpdate();
  }
}
