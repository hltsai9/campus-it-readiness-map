class Component extends DCLogic { // one part of the app class, see src/README.md
  // ---- tools on the left, the toolbar beside the picked object, handles and locks ----
  // Pick what to add, then click where it goes. Enter puts it in the middle of the view, Shift-click adds another.
  startPlacing(kind) {
    if (kind === 'bridge') { this.setState({ fly: '', placing: null }); this.addBridge(); return; }
    this.setState({ placing: kind, tool: 'select', sel: null, extra: [], editTab: this.area() === 'suggest' ? 'suggest' : 'layout', sugDraft: null, pastePick: false, pasteAt: null, bridgeHint: false, setInfo: '', clipInfo: '' });
    try { document.querySelector('[data-viewport]').focus({ preventScroll: true }); } catch (e) {}
  }
  placeAt(pt, more) {
    var k = this.state.placing;
    if (!k) return;
    if (this.area() === 'suggest') { this.sugStart(k, pt); this.setState({ placing: null, fly: '' }); return; }
    if (k.indexOf('set:') === 0) this.placeObjSet(k.slice(4), pt); else this.addObj(k, pt);
    this.setState({ placing: more ? k : null, fly: more ? this.state.fly : '' });
  }
  // Locked: one object (lock on the object) or a whole kind on this map (locks: b buildings, r roads and lots, g plants, m cars and people)
  kindLocked(t) { return !!((this.state.data.locks || {})[t === 'k' ? 'b' : t]); }
  isLocked(o) { var it = this.findObj(o); return this.kindLocked(o.t) || !!(it && it.lock); }
  freeSel() { var self = this; return this.selList().filter(function (o) { return !self.isLocked(o); }); }
  toggleLock() {
    var self = this, list = this.selList(), on = list.some(function (o) { var it = self.findObj(o); return !(it && it.lock); }), pick = {};
    list.forEach(function (o) { pick[o.t + ':' + o.id] = true; });
    this.setData(function (d) {
      var o = Object.assign({}, d);
      [['buildings', 'b'], ['roads', 'r'], ['greens', 'g'], ['movers', 'm'], ['skybridges', 'k']].forEach(function (kv) {
        o[kv[0]] = (d[kv[0]] || []).map(function (it) { return pick[kv[1] + ':' + it.id] ? Object.assign({}, it, { lock: on ? true : undefined }) : it; });
      });
      return o;
    });
  }
  toggleKindLock(t) {
    var self = this;
    this.setData(function (d) { var l = Object.assign({}, d.locks); if (l[t]) delete l[t]; else l[t] = true; return Object.assign({}, d, { locks: l }); });
    var keep = this.selList().filter(function (o) { return (o.t === 'k' ? 'b' : o.t) !== t; });
    self.setState({ sel: keep[0] || null, extra: keep.slice(1) });
  }
  dragHandle(dr, e) {
    var s = this.screenPt(e.clientX, e.clientY), d = this.state.data, it = dr.sug ? (this.state.sugDraft || {}).obj : this.findObj(dr.obj);
    var g = s && it && camAt(this.state.view, this.camDeep(), s[0], s[1], dr.h);
    if (!g) return;
    if (!dr.off) { // where on the handle it was taken, so the corner doesn't jump to the pointer
      var s0 = this.screenPt(dr.x0, dr.y0), g0 = s0 && camAt(this.state.view, this.camDeep(), s0[0], s0[1], dr.h), h0 = dr.hk === 't' ? null : handlesFor(dr.obj.t, dr.it0, 0).filter(function (h) { return h.k === dr.hk; })[0];
      dr.off = g0 && h0 ? [h0.x - (Number(d.mapW) || 1400) / 2 - g0.x, h0.y - (Number(d.mapD) || 900) / 2 - g0.y] : [0, 0];
    }
    g = { x: g.x + dr.off[0], y: g.y + dr.off[1] };
    var W = Number(d.mapW) || 1400, D = Number(d.mapD) || 900, p = handleDrag(dr.obj.t, dr.it0, dr.hk, clamp(g.x + W / 2, 0, W), clamp(g.y + D / 2, 0, D), e.altKey ? 0 : this.state.snap || 0);
    if (!p) return;
    if (dr.sug) this.sugDraftSet(p); else this.patchObj(dr.obj.t, dr.obj.id, p, dr.obj.t === 'b');
    if (!this.state.sizing) this.setState({ sizing: true });
  }
  // Everything drawn over the map while editing it, in pixels from the middle of the map area
  toolVals(isEdit) {
    var self = this, s = this.state, d = s.data, v = s.view, layers = isEdit && this.area() === 'layers', sug = isEdit && this.area() === 'suggest', map = isEdit && !layers && !sug, deep = this.camDeep();
    var el = this._wheelEl, vw = el ? el.clientWidth : 1040, vh = el ? el.clientHeight : 790, W = Number(d.mapW) || 1400, D = Number(d.mapD) || 900, touch = isTouchDev();
    var scr = function (x, y, h) { var c = camSee(v, deep, { x: x - W / 2, y: y - D / 2, h: h || 0 }); return [c.x, c.y]; };
    var list = map && s.editTab !== 'sop' && s.editTab !== 'ground' ? this.selList() : [], out = { rail: [], hnd: [] };
    var railBtn = function (key, label, icon, on, pick) { out.rail.push({ key: key, label: label, icon: icon, on: on, cls: on ? 'on' : '', pick: pick }); };
    var done = function () { self.setState({ trTool: null, trDraft: null, placing: null, fly: '', gaRect: null, tool: 'select', editTab: map && self.state.editTab !== 'sop' ? 'layout' : self.state.editTab }); };
    if (map) {
      var grp = s.placing ? (s.placing.indexOf('set:') === 0 ? 'sets' : (ADD_LIST.filter(function (g) { return g.items.some(function (i) { return i.kind === s.placing; }); })[0] || {}).key) : s.fly;
      railBtn('sel', 'Select', TOOL_ICONS.sel, !s.placing && !s.fly && s.editTab !== 'ground' && s.tool !== 'hand', done);
      ADD_LIST.forEach(function (g) { railBtn(g.key, g.label, g.icon, grp === g.key, function () { self.setState({ fly: self.state.fly === g.key ? '' : g.key, placing: null, flyFind: '', editTab: 'layout', trTool: null, trDraft: null }); }); });
      railBtn('ground', 'Ground', TOOL_ICONS.ground, s.editTab === 'ground', function () { self.setState({ fly: '', placing: null }); self.gaStart(); });
      railBtn('sets', 'My sets', TOOL_ICONS.sets, grp === 'sets', function () { self.setState({ fly: self.state.fly === 'sets' ? '' : 'sets', placing: null, flyFind: '', editTab: 'layout', trTool: null, trDraft: null }); });
    } else if (sug) {
      var sgrp = s.placing ? (ADD_LIST.filter(function (g) { return g.items.some(function (i) { return i.kind === s.placing; }); })[0] || {}).key : s.fly;
      railBtn('sel', 'Look', TOOL_ICONS.sel, !s.placing && !s.fly && s.tool !== 'hand', function () { self.setState({ placing: null, fly: '', tool: 'select' }); });
      ADD_LIST.forEach(function (g) { if (g.key !== 'move') railBtn(g.key, g.label, g.icon, sgrp === g.key, function () { self.setState({ fly: self.state.fly === g.key ? '' : g.key, placing: null, flyFind: '', sugDraft: null }); }); });
    } else if (layers && this.trEditable()) {
      railBtn('sel', 'Select', TOOL_ICONS.sel, !s.trTool && s.tool !== 'hand', done);
      var tools = s.editTab === 'parking'
        ? [['pzone', 'Parking', function () { self.pkStart('pzone'); }], ['nzone', 'No parking', function () { self.pkStart('nzone'); }], ['proute', 'Route', function () { self.pkStart('proute'); }]]
        : [['route', 'Route', function () { self.trStartRoute(); }], ['closed', 'Closed', function () { self.trPlace('closed'); }], ['detour', 'Detour', function () { self.trPlace('detour'); }],
          ['cline', 'Cones', function () { self.setState({ trTool: 'cline', trDraft: [], trSel: null, trClMsg: '' }); }], ['clane', 'Close lane', function () { self.setState({ trTool: 'clane', trDraft: null, trSel: null, trClMsg: '' }); }]];
      tools.forEach(function (t) { railBtn(t[0], t[1], TOOL_ICONS[t[0]], s.trTool === t[0], function () { self.setState({ tool: 'select' }); t[2](); try { document.querySelector('[data-viewport]').focus({ preventScroll: true }); } catch (e) {} }); });
    }
    out.hasRail = out.rail.length > 0;
    // the list of things to add
    var find = String(s.flyFind || '').trim().toLowerCase(), cur = ADD_LIST.filter(function (g) { return g.key === s.fly; })[0], items = cur ? cur.items : [];
    var may = function (i, g) { return !sug || (i.kind !== 'bridge' && g.key !== 'move'); };
    if (cur) items = items.filter(function (i) { return may(i, cur); });
    if (cur && find) { items = []; ADD_LIST.forEach(function (g) { g.items.forEach(function (i) { if (may(i, g) && i.label.toLowerCase().indexOf(find) >= 0) items.push(i); }); }); }
    out.fly = (map || sug) && !!cur; out.flySets = map && s.fly === 'sets'; out.flyTitle = cur ? cur.label : 'My sets';
    out.flyItems = items.map(function (i) { return { label: i.label, icon: i.icon, cls: 'btn' + (s.placing === i.kind ? ' primary' : ''), pick: function () { self.startPlacing(i.kind); } }; });
    out.flyNone = !items.length; out.flyFind = s.flyFind || ''; out.setFind = function (e) { self.setState({ flyFind: e.target.value }); };
    out.flyClose = function () { self.setState({ fly: '', placing: null }); };
    // the picked object
    var fd = sug ? s.sugDraft : null, single = fd ? { t: fd.t } : list.length === 1 ? list[0] : null, one = fd ? fd.obj : single && this.findObj(single), locked = list.length > 0 && list.every(function (o) { return self.isLocked(o); }), all = list.length > 0 && list.every(function (o) { return self.kindLocked(o.t); });
    out.locked = locked; out.notLocked = !locked; out.lockedKind = all;
    if (single && one && !locked && !s.zc && !s.pastePick) {
      var gap = clamp(30 / Math.max(0.05, v.zoom), 6, 400), hs = touch ? 26 : 13;
      out.hnd = handlesFor(single.t, one, gap).map(function (h) {
        var p = scr(h.x, h.y, h.h);
        return { k: h.k, st: 'left: calc(50% + ' + r1(p[0] - hs / 2) + 'px); top: calc(50% + ' + r1(p[1] - hs / 2) + 'px); width: ' + hs + 'px; height: ' + hs + 'px', cls: 'ohnd' + (h.k === 't' ? ' turn' : h.k[0] === 'c' ? '' : ' end'),
          title: h.k === 't' ? 'Drag to turn' : h.k[0] === 'e' ? 'Drag this end' : 'Drag to resize' };
      });
      // On something this small the corners would cover it all, and a press meant to move it would resize it
      var cs = handlesFor(single.t, one, 0).filter(function (h) { return h.k[0] !== 't'; }).map(function (h) { return scr(h.x, h.y, h.h); }), wide = 0;
      cs.forEach(function (a) { cs.forEach(function (b) { wide = Math.max(wide, Math.hypot(a[0] - b[0], a[1] - b[1])); }); });
      if (cs.length > 1 && wide < hs * 3 && !(this.drag && this.drag.kind === 'handle')) out.hnd = [];
      var bx = objBox(single.t, one);
      if (bx) {
        var lo = scr(bx.x, bx.y, 0);
        handlesFor(single.t, one, 0).forEach(function (h) { var p = scr(h.x, h.y, 0); if (p[1] > lo[1]) lo = p; });
        out.size = bx.kind === 'line' ? toM(bx.w) + ' m' : bx.kind === 'round' ? toM(bx.w) + ' m across' : bx.kind === 'curve' ? toM(curveGeo(one).rad) + ' m radius' : toM(bx.w) + ' × ' + toM(bx.d) + ' m';
        if (single.t === 'r' && s.sizing && bx.kind !== 'round') out.size += ' · ' + Math.round(bx.ang) + '°';
        out.sizeSt = 'left: calc(50% + ' + r1(clamp(lo[0], -vw / 2 + 60, vw / 2 - 60)) + 'px); top: calc(50% + ' + r1(clamp(lo[1] + 14, -vh / 2, vh / 2 - 30)) + 'px)';
      }
    }
    out.hasHnd = out.hnd.length > 0; out.hasSize = !!out.size;
    if (list.length && !(this.drag && this.drag.moved) && !s.zc && !s.pastePick && !s.pasteAt) {
      var top = Infinity, l = Infinity, r = -Infinity;
      list.slice(0, 60).forEach(function (o) {
        var it = self.findObj(o), pts;
        if (o.t === 'k') { var A = self.findObj({ t: 'b', id: it.a }), B = self.findObj({ t: 'b', id: it.b }); if (!A || !B) return; pts = [[(A.x + B.x) / 2, (A.y + B.y) / 2, Number(it.level) * FLOOR_H]]; }
        else if (o.t === 'g') pts = [[Number(it.x), Number(it.y), 0], [Number(it.x), Number(it.y), greenHalf(it.kind, it.s) * 3]];
        else { var e = self.ext(o.t, it), h = o.t === 'b' ? clamp(Math.round(Number(it.floors) || 1), 1, 40) * FLOOR_H : 0; pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (c) { return [Number(it.x) + c[0] * e.hw, Number(it.y) + c[1] * e.hd, h]; }); }
        pts.forEach(function (q) { var p = scr(q[0], q[1], q[2]); top = Math.min(top, p[1]); l = Math.min(l, p[0]); r = Math.max(r, p[0]); });
      });
      if (isFinite(top)) {
        var small = vw < 620, half = small ? 96 : 84, left0 = small ? 60 : 64, x = clamp((l + r) / 2 + vw / 2, left0 + half, Math.max(left0 + half, vw - half - 12)), y = clamp(top + vh / 2 - 62, 62, vh - 110);
        var rot = !!one && (single.t === 'b' || (single.t === 'r' && one.shape !== 'round')) && !locked;
        out.bar = { st: 'left: ' + Math.round(x) + 'px; top: ' + Math.round(y) + 'px', turn: rot, edit: !locked, lockLabel: list.every(function (o) { var it = self.findObj(o); return !!(it && it.lock); }) ? 'Unlock' : 'Lock', canLock: !all,
          dup: function () { self.copySel(); self.pasteClip(); }, turnIt: function () { self.rotateSel(); }, lock: function () { self.toggleLock(); }, del: function () { self.deleteSel(); }, canDup: !!list.filter(function (o) { return o.t !== 'k'; }).length };
      }
    }
    out.hasBar = !!out.bar && !out.fly && !out.flySets;
    // one line of help at the bottom, with the buttons that finish a drawing, so nobody has to look at the panel for them
    var tool = s.trTool, nPts = (s.trDraft || []).length, need = tool === 'pzone' || tool === 'nzone' || tool === 'garea' ? 3 : 2, draw = tool === 'route' || tool === 'cline' || tool === 'proute' || tool === 'pzone' || tool === 'nzone' || (tool === 'garea' && nPts > 0);
    var text = '', b = null;
    if ((map || sug) && s.placing) text = (touch ? 'Tap' : 'Click') + ' the map where the ' + (s.placing.indexOf('set:') === 0 ? 'set' : addLabel(s.placing).toLowerCase()) + ' goes.' + (touch || sug ? '' : ' Shift-click to add more than one.');
    else if (map && s.bridgeHint) text = 'Shift-click two buildings, then choose Sky bridge under Buildings.';
    else if (draw) text = { route: 'Click along the route, in the order people drive.', cline: 'Click along the line where the cones go.', proute: 'Click along the way people drive to their parking.', pzone: 'Click the corners of the parking zone.', nzone: 'Click the corners of the no-parking zone.', garea: 'Click the corners of the ground area.' }[tool] + (nPts ? ' ' + nPts + (nPts === 1 ? ' point' : ' points') + ' so far.' : '');
    else if (tool === 'closed' || tool === 'detour') text = 'Click where the ' + trSignName(tool) + ' sign goes.';
    else if (tool === 'clane') text = s.trClMsg || 'Click the lane to close, on a straight road.';
    else if (tool === 'garea') text = 'Drag a rectangle, or click the corners one by one.';
    else if (map && s.editTab === 'layout' && single) text = locked ? 'This is locked, so it can’t be moved by accident.' : single.t === 'k' || single.t === 'g' ? (single.t === 'g' ? 'Drag to move it.' : '') : objBox(single.t, one).kind === 'line' ? 'Drag to move it, or drag an end to change its length and direction.' : 'Drag to move it, or drag a handle to resize it.';
    else if (map && s.editTab === 'layout' && !list.length) text = 'Click something on the map to change it, or pick a tool on the left to add to the map.';
    else if (sug && fd) text = 'Drag it into place, then choose Add to the queue.';
    else if (sug) text = 'Pick something on the left to suggest it, or click a dashed outline to see who suggested it.';
    else if (layers && this.trEditable() && !s.trSel) text = this.can('map') ? 'Pick a tool on the left, or click a line on the map to change it.' : 'The map is locked. You draw on top of it.';
    if (draw || ((map || sug) && s.placing) || tool) b = { fin: draw && nPts >= need, undo: draw && nPts > 0, finish: function () { self.trFinishRoute(); }, undoPt: function () { self.trUndoPt(); }, cancel: function () { if (self.state.placing) self.setState({ placing: null, fly: '' }); else self.trCancel(); } };
    out.tip = text; out.hasTip = isEdit && !!text && (!!b || !!s.placing || !!s.bridgeHint) && !s.zc && !s.pastePick && !s.pasteAt; out.act = b || {}; out.hasAct = !!b;
    var LK = [['b', 'Buildings'], ['r', 'Roads and lots'], ['g', 'Plants'], ['m', 'Cars and people']];
    out.locks = LK.map(function (k) { var on = self.kindLocked(k[0]); return { label: k[1], on: on, cls: 'pillsw' + (on ? ' on' : ''), toggle: function () { self.toggleKindLock(k[0]); } }; });
    out.canLocks = map;
    out.done = function () { self.setState({ sel: null, extra: [] }); };
    return out;
  }
}
