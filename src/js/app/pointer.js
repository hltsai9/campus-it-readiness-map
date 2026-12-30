class Component extends DCLogic { // one part of the app class, see src/README.md
  onDown(e) {
    this.slideEnd(this.drag);
    this._pid = e.pointerId;
    this.pressed(e);
    if (this.state.mode === 'edit') this.trail('press', e);
  }
  pressed(e) {
    this._hTok = null; this._fitEnd = 0;
    if (e.button === 2 || e.button === 1) e.preventDefault();
    if (this._fol) { this.state.view = this.folView(); this.setState({ view: this.state.view }); } // count from what is on screen
    var tgt = e.target && e.target.closest ? e.target.closest('[data-obj]') : null;
    var obj = null;
    if (tgt) {
      var raw = tgt.getAttribute('data-obj') || '';
      var k = raw.indexOf(':');
      if (k > 0) obj = { t: raw.slice(0, k), id: raw.slice(k + 1) };
    }
    var isEdit = this.state.mode === 'edit' && this.state.editTab !== 'sop' && this.state.editTab !== 'suggest'; // Templates and Suggestions leave the map as it is
    if (this.state.viewOpen) this.setState({ viewOpen: false });
    var hEl = isEdit && e.button === 0 && e.target && e.target.closest ? e.target.closest('[data-ohnd]') : null;
    if (isEdit && obj && this.kindLocked(obj.t)) obj = null;
    try { e.currentTarget.focus({ preventScroll: true }); } catch (err) {}
    if (this.state.zc && this.zcDown(e, obj)) return;
    if (this.state.carBox && e.button === 0) {
      cancelAnimationFrame(this._anim);
      this.drag = { kind: 'carbox', x0: e.clientX, y0: e.clientY, g0: this.groundAt(e.clientX, e.clientY), obj: null, moved: false, view: Object.assign({}, this.state.view) };
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    var handTool = this.state.tool === 'hand' || this.state.spaceHand;
    if (handTool && e.button === 0) {
      cancelAnimationFrame(this._anim);
      this.drag = { kind: 'pan', x0: e.clientX, y0: e.clientY, obj: null, moved: false, hand: true, view: Object.assign({}, this.state.view) };
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    if (this.trTab() && e.button === 0 && !e.altKey) {
      cancelAnimationFrame(this._anim);
      var trd = { kind: 'orbit', x0: e.clientX, y0: e.clientY, obj: null, moved: false, view: Object.assign({}, this.state.view) };
      var hh = this.trEditable() && e.target && e.target.closest ? e.target.closest('[data-trh]') : null;
      var hp = hh ? this.trHandlePt(hh.getAttribute('data-trh')) : null;
      if (hp) {
        var hk = hh.getAttribute('data-trh');
        trd.kind = 'trh'; trd.trh = hk; trd.ox = hp[0]; trd.oy = hp[1];
        if (hk.indexOf('m:') === 0) this.setState({ trSel: hk });
      } else {
        var rr = e.target && e.target.closest ? e.target.closest('[data-trr]') : null;
        var pkh = e.target && e.target.closest ? e.target.closest('[data-pk]') : null;
        trd.trClick = { gp: this.groundPt(e), route: rr ? rr.getAttribute('data-trr') : null, pk: pkh ? pkh.getAttribute('data-pk') : null };
      }
      if (this.gaTab()) this.gaDown(trd, hp ? hk : '');
      this.drag = trd;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    if (this.state.mode === 'edit' && this.state.editTab === 'suggest' && e.button === 0 && !e.altKey) { this.sugDown(e); return; }
    if (hEl && this.selList().length === 1) {
      var ho = this.selList()[0], hi = this.findObj(ho), hb = objBox(ho.t, hi);
      cancelAnimationFrame(this._anim);
      this.drag = { kind: 'handle', x0: e.clientX, y0: e.clientY, obj: ho, it0: Object.assign({}, hi), hk: hEl.getAttribute('data-ohnd'), h: hb ? hb.h : 0, moved: false, view: Object.assign({}, this.state.view) };
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    if (isEdit && this.state.placing && e.button === 0 && !e.altKey) {
      var at = this.groundAt(e.clientX, e.clientY);
      if (at) this.placeAt(at, e.shiftKey);
      return;
    }
    if (isEdit && this.state.pastePick && e.button === 0) {
      var pp = this.groundAt(e.clientX, e.clientY);
      if (!pp) pp = this.groundPt(e);
      if (!pp && obj && this.findObj(obj)) { var po = this.findObj(obj); pp = [Number(po.x), Number(po.y)]; }
      if (pp) {
        this.setState({ pastePick: false, pasteAt: pp });
        requestAnimationFrame(function () { try { var el = document.querySelector('.pasten-inp'); if (el) { el.focus(); el.select(); } } catch (err) {} });
      }
      return;
    }
    var multiKey = e.shiftKey || e.metaKey || e.ctrlKey || !!this.state.zc;
    var onCar = isEdit && !multiKey && e.button === 0 && (!obj || obj.t === 'r' || obj.t === 'm') && !this.kindLocked('m') ? this.carAt(e.clientX, e.clientY) : null; // a click on a moving car picks it
    if (isEdit && obj && obj.t !== 'k' && multiKey && e.button === 0 && this.findObj(obj)) {
      this.toggleSel(obj);
      return;
    }
    if (this.state.mode === 'track' && obj && obj.t === 'b' && multiKey && e.button === 0 && this.findObj(obj) && !this.findObj(obj).nonIT) {
      var before = this.selList().length;
      this.toggleSel(obj);
      var after = this.selList().length, me = this;
      if (before < 2 && after >= 2) requestAnimationFrame(function () { me.fitView(null, false, 'track'); });
      return;
    }
    if (isEdit && !obj && e.button === 0 && !e.altKey) {
      var vr = e.currentTarget.getBoundingClientRect();
      cancelAnimationFrame(this._anim);
      this.drag = { kind: 'box', x0: e.clientX, y0: e.clientY, obj: null, moved: false, car: onCar, add: multiKey, vr: { left: vr.left, top: vr.top },
        base: multiKey ? this.selList() : [], view: Object.assign({}, this.state.view) };
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    var pan = (e.shiftKey && !isEdit) || e.button === 1 || e.button === 2;
    var kind = pan ? 'pan' : (isEdit && obj && !e.altKey ? 'move' : 'orbit');
    var dr = { kind: kind, x0: e.clientX, y0: e.clientY, obj: obj, moved: false, car: onCar, view: Object.assign({}, this.state.view) };
    if (kind === 'move' && obj.t === 'k') { dr.kind = 'orbit'; dr.pickK = true; }
    if (dr.kind === 'move') {
      var self = this;
      if (!this.findObj(obj)) dr.kind = 'orbit';
      else {
        var list = this.selList();
        if (!this.isInSel(list, obj.t, obj.id)) { list = [obj]; dr.fresh = true; this.setState({ sel: obj, extra: [] }); }
        dr.h = obj.t === 'b' ? this.touchHeight(this.findObj(obj), e.clientX, e.clientY) : 0; // where it was touched stays under the pointer
        list = list.filter(function (o) { return !self.isLocked(o); });
        if (!list.length) { this.drag = null; return; } // locked: picked, but it stays where it is
        dr.group = list.map(function (o) { var it = self.findObj(o), ex = self.ext(o.t, it); return { t: o.t, id: o.id, ox: Number(it.x), oy: Number(it.y), hw: ex.hw, hd: ex.hd }; });
        var gl = Infinity, gr = -Infinity, gt = Infinity, gb = -Infinity;
        dr.group.forEach(function (g) { gl = Math.min(gl, g.ox - g.hw); gr = Math.max(gr, g.ox + g.hw); gt = Math.min(gt, g.oy - g.hd); gb = Math.max(gb, g.oy + g.hd); });
        dr.gb = { l: gl, r: gr, t: gt, b: gb };
        var d0 = this.state.data, solid = list.some(function (o) { return o.t === 'b' || o.t === 'r'; }), W0 = Number(d0.mapW), D0 = Number(d0.mapD);
        // What it can line up with: buildings and roads with each other and the map's edges, plants with plants. Cars and people with nothing.
        dr.lines = solid ? [{ l: 0, r: W0, t: 0, b: D0, only: 'edge' }] : [];
        (solid ? [['buildings', 'b'], ['roads', 'r']] : list.some(function (o) { return o.t === 'g'; }) ? [['greens', 'g']] : []).forEach(function (kv) {
          d0[kv[0]].forEach(function (it) {
            if (self.isInSel(list, kv[1], it.id) || (Number(it.ang) || 0) % 90 !== 0) return; // a turned road has no straight edge to line up with
            var ex = self.ext(kv[1], it), x = Number(it.x), y = Number(it.y);
            dr.lines.push({ l: x - ex.hw, r: x + ex.hw, t: y - ex.hd, b: y + ex.hd, only: solid ? '' : 'mid' });
          });
        });
      }
    }
    cancelAnimationFrame(this._anim);
    this.drag = dr;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
  }
  // Suggestions: place, move and resize only your own new object; a click picks a suggestion, a drag turns the map.
  sugDown(e) {
    var f = this.state.sugDraft, at = this.groundAt(e.clientX, e.clientY), hit = function (q) { return e.target && e.target.closest ? e.target.closest(q) : null; };
    if (this.state.placing) { if (at) this.placeAt(at, false); return; }
    cancelAnimationFrame(this._anim);
    var dr = { kind: 'orbit', x0: e.clientX, y0: e.clientY, obj: null, moved: false, view: Object.assign({}, this.state.view) }, h = hit('[data-ohnd]'), m = hit('[data-sug]'), id = m ? m.getAttribute('data-sug') : null;
    if (f && h) { var b = objBox(f.t, f.obj); Object.assign(dr, { kind: 'handle', sug: true, obj: { t: f.t }, it0: Object.assign({}, f.obj), hk: h.getAttribute('data-ohnd'), h: b ? b.h : 0 }); }
    else if (f && id === 'draft') Object.assign(dr, { kind: 'sugmove', g0: at, ox: Number(f.obj.x), oy: Number(f.obj.y) });
    else dr.sugClick = id === 'draft' ? null : id;
    this.drag = dr;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
  }
  onMove(e) {
    var dr = this.drag;
    if (!dr) return;
    // The button was let go where the page couldn't see it: stop here, or the object would follow the pointer around
    if (e.pointerType === 'mouse' && e.buttons === 0 && !dr.wait) { this.onUp(e); return; }
    if (this.state.mode === 'edit') this.trail('move', e);
    if (this.steady(dr, e)) this.onMoveTo(dr, e);
  }
  onMoveTo(dr, e) {
    var dx = e.clientX - dr.x0, dy = e.clientY - dr.y0;
    // A click with an unsteady hand picks an object and leaves it where it is, most of all one that wasn't picked yet
    var far = Math.abs(dx) + Math.abs(dy), hold = dr.kind !== 'move' && dr.kind !== 'handle' ? 4 : e.pointerType === 'touch' ? 14 : dr.fresh ? 12 : 6;
    if (!dr.moved && far < hold) return;
    // It starts from where the hand went past that distance, so it doesn't jump. On a slow page the first news of the pointer comes from
    // much farther on: starting from there would leave the object behind by all of that.
    if (!dr.moved && (dr.kind === 'move' || dr.kind === 'handle')) { dr.x0 += dx * hold / far; dr.y0 += dy * hold / far; dx = e.clientX - dr.x0; dy = e.clientY - dr.y0; }
    dr.moved = true;
    var v = dr.view;
    if (dr.kind === 'zwin') { this.zcDraw(dr, e); return; }
    if (dr.kind === 'carbox') { this.areaDrag(dr.g0, this.groundAt(e.clientX, e.clientY)); return; }
    if (dr.kind === 'pan' && this._fol) this.followStop();
    if (dr.kind === 'handle') { this.dragHandle(dr, e); return; }
    if (dr.kind === 'sugmove') {
      var sg = dr.g0 && this.groundAt(e.clientX, e.clientY), md = this.state.data;
      if (sg) this.sugDraftSet({ x: r1(clamp(dr.ox + sg[0] - dr.g0[0], 0, md.mapW)), y: r1(clamp(dr.oy + sg[1] - dr.g0[1], 0, md.mapD)) });
      return;
    }
    if (dr.kind === 'box') {
      var bx = Math.min(e.clientX, dr.x0), by = Math.min(e.clientY, dr.y0);
      dr.rect = { l: bx, t: by, r: Math.max(e.clientX, dr.x0), b: Math.max(e.clientY, dr.y0) };
      dr.cross = e.clientX < dr.x0;
      this.setState({ marquee: { cls: dr.cross ? 'marquee cross' : 'marquee', x: Math.round(bx - dr.vr.left), y: Math.round(by - dr.vr.top), w: Math.round(dr.rect.r - dr.rect.l), h: Math.round(dr.rect.b - dr.rect.t) } });
      return;
    }
    if (dr.kind === 'garect' || dr.kind === 'gamove') { this.gaDrag(dr, e); return; }
    if (dr.gaIns) { // the middle of a side becomes a new corner
      var gi = dr.gaIns; dr.gaIns = null; dr.trh = 'a:' + gi[0] + ':' + (gi[1] + 1);
      this.gaPatch(gi[0], function (g) { var gp = g.pts.slice(); gp.splice(gi[1] + 1, 0, [dr.ox, dr.oy]); return { pts: gp }; });
    }
    if (dr.kind === 'trh') {
      var gm = this.dragBy(dr, e, 0) || this.screenToMap(dx, dy), grd = e.altKey ? 0 : this.state.snap || 0;
      var gq = dr.gp0 && this.groundAt(e.clientX, e.clientY); // ground areas: stay right under the pointer, however far it moves
      if (gq) gm = [gq[0] - dr.gp0[0], gq[1] - dr.gp0[1]];
      var nx = dr.ox + gm[0], ny = dr.oy + gm[1];
      if (grd > 0) { nx = Math.round(nx / grd) * grd; ny = Math.round(ny / grd) * grd; }
      this.trMoveHandle(dr.trh, nx, ny);
      return;
    }
    if (dr.kind === 'orbit') {
      if (!dr.piv) dr.piv = this.camPivot(v);
      this.setState({ view: this.camTurn(v, dr.piv, v.rot - dx * 0.35, clamp(v.tilt - dy * 0.3, 0, 78)) });
    } else if (dr.kind === 'pan') {
      if (!this.camDeep()) this.setState({ view: Object.assign({}, this.state.view, { panX: v.panX + dx, panY: v.panY + dy }) });
      else {
        // Slide along the ground, not the screen, so the map stays at the same distance however far you pan.
        var pk = camSee(v, true, this.camMid(v)).k;
        this.setState({ view: Object.assign({}, this.state.view, { panX: v.panX + dx / pk, panY: v.panY + dy / pk, panZ: (v.panZ || 0) + dy / pk * Math.tan(v.tilt * Math.PI / 180) }) });
      }
    } else if (dr.kind === 'move') {
      // The object stays under the pointer: it goes as far on the ground as the pointer went on the screen.
      var d = this.state.data, lead = dr.group.filter(function (g) { return g.t === dr.obj.t && g.id === dr.obj.id; })[0] || dr.group[0];
      var by = this.dragBy(dr, e, dr.h);
      if (!by) return; // over the sky
      var gx = by[0], gy = by[1], grid = e.altKey ? 0 : this.state.snap || 0, b = dr.gb, hit = { x: null, y: null };
      if (this.state.smart && !e.altKey) {
        var px = Math.max(0.05, this.state.view.zoom * camSee(this.state.view, this.camDeep(), by[2]).k); // screen pixels to one map unit, there
        hit = lineUp({ l: b.l + gx, r: b.r + gx, t: b.t + gy, b: b.b + gy }, dr.lines, 90 / px, 3 / px);
      }
      if (hit.x) gx += hit.x.d; else if (grid > 0) gx = Math.round((lead.ox + gx) / grid) * grid - lead.ox;
      if (hit.y) gy += hit.y.d; else if (grid > 0) gy = Math.round((lead.oy + gy) / grid) * grid - lead.oy;
      // Everything picked stops together at the map's edge. A big one whose middle is past it already doesn't jump back.
      dr.group.forEach(function (g) { gx = clamp(gx, Math.min(0, -g.ox), Math.max(0, d.mapW - g.ox)); gy = clamp(gy, Math.min(0, -g.oy), Math.max(0, d.mapD - g.oy)); });
      var upd = {};
      dr.group.forEach(function (g) { upd[g.t + ':' + g.id] = { x: r1(g.ox + gx), y: r1(g.oy + gy) }; });
      var gd = this.state.guides, lx = hit.x ? hit.x.at : null, ly = hit.y ? hit.y.at : null;
      if (gd ? gd.x !== lx || gd.y !== ly : lx !== null || ly !== null) this.setState({ guides: { x: lx, y: ly } });
      if (!this.slide(dr, upd)) this.applyUpdates(upd);
    }
  }
  onUp(e) {
    var dr = this.drag;
    if (dr) this.steadyEnd(dr, e);
    this.slideEnd(dr);
    if (dr && this.state.mode === 'edit') this.trail(e.type === 'pointercancel' ? 'broken off' : 'let go', e);
    this.drag = null;
    if (!dr) return;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (err) {}
    if (dr.trh || dr.kind === 'garect') { if (this.gaTab()) { this.drag = dr; var gaDone = this.gaUp(dr, e); this.drag = null; if (gaDone) return; } }
    if (this.state.guides) this.setState({ guides: null });
    if (dr.moved && (dr.kind === 'handle' || dr.kind === 'move')) this.setState({ sizing: false }); // draws the toolbar again
    if (dr.kind === 'handle') return;
    if (dr.kind === 'carbox') { if (dr.moved && e.type !== 'pointercancel') this.areaDone(); return; }
    if (!dr.moved && dr.car) { this.setState({ sel: { t: 'm', id: dr.car }, extra: [] }); return; }
    if (dr.kind === 'zwin') {
      if (e.type === 'pointercancel') { this.zcEnd(); return; }
      if (!dr.moved) { dr.wait = true; this.drag = dr; return; } // clicked, not dragged: the next click is the other corner
      this.zcWindow(dr, e);
      return;
    }
    if (dr.kind === 'box') {
      this.setState({ marquee: null });
      if (!dr.moved) { if (!dr.add) this.setState({ sel: null, extra: [] }); return; }
      this.boxSelect(dr.rect, dr.base, !!dr.cross);
      return;
    }
    if (dr.kind === 'sugmove') return;
    if (!dr.moved && dr.sugClick !== undefined) { this.setState({ sugSel: dr.sugClick }); return; }
    if (!dr.moved && dr.trClick) { this.trClickAt(dr.trClick); return; }
    if (dr.moved || dr.hand) return;
    var m = this.state.mode;
    if (m === 'track' && dr.obj && dr.obj.t === 'b' && !(this.findObj(dr.obj) || {}).nonIT) this.focusBuilding(dr.obj.id);
    else if (m === 'inside' && dr.obj && dr.obj.t === 'b') this.openInside(dr.obj.id);
    else if (m === 'edit' && dr.pickK) this.setState({ sel: dr.obj, extra: [] });
    else if (m === 'edit' && !dr.obj) this.setState({ sel: null, extra: [] });
  }
  onWheel(e) {
    if (e.target && e.target.closest && e.target.closest('[data-ov]')) return;
    e.preventDefault();
    cancelAnimationFrame(this._anim); this._zGoal = null; this._fitEnd = 0;
    var self = this, s = this.screenPt(e.clientX, e.clientY) || [0, 0], f = Math.exp(-e.deltaY * 0.0015);
    if (this._fol) { this._fol.goal = clamp(this._fol.goal * f, 0.05, 6); return; }
    this.setState(function (st) { return { view: self.camZoom(st.view, self.camPick(st.view, s[0], s[1]), f) }; });
  }
}
