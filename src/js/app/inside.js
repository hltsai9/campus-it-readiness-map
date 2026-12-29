class Component extends DCLogic { // one part of the app class, see src/README.md
  // ---- inside a building: one floor at a time, as a flat plan to draw on or in 3D (see js/inside.js and js/inside-3d.js) ----
  // state: inB (building), inF (floor), inSel (picked items), inV (the plan's view: z = pixels per metre, cx / cy = the metres in the middle;
  // null = the whole floor), in3 (3D on), inCam (its camera, null = the whole floor), inPlace (what is being added), inDraft, inFly, inHand
  inB() { var s = this.state; return s.mode === 'inside' && s.inB ? this.findObj({ t: 'b', id: s.inB }) : null; }
  inList(floor) { var b = this.inB(), f = floor || this.state.inF; return ((b && b.inside) || []).filter(function (i) { return i.f === f; }); }
  inPicked() { var on = {}; (this.state.inSel || []).forEach(function (id) { on[id] = true; }); return this.inList().filter(function (i) { return on[i.id]; }); }
  openInside(id, floor) {
    var b = this.findObj({ t: 'b', id: id }), s = this.state;
    if (!b) return;
    var drawn = (b.inside || []).map(function (i) { return i.f; }).sort(function (p, q) { return p - q; });
    if (!(s.mode === 'inside' && s.inB)) this._inBack = { mode: s.mode, sel: s.sel, editTab: s.editTab, map: s.data.activeMapId };
    cancelAnimationFrame(this._anim); this.drag = null; this._hTok = null;
    var self = this;
    this.setState({ mode: 'inside', inB: id, inF: floor || drawn[0] || 1, inSel: [], inV: null, inCam: null, inPlace: null, inDraft: null, inFly: '', inCopy: '', inAsk: false, viewOpen: false, placing: null, fly: '', dd: null, modal: null, guides: null }, function () {
      if (self._real) { self._real.dispose(); self._real = null; } // the campus isn't drawn now, so give its memory back
      try { var el = document.querySelector('[data-inview]'); if (el) el.focus({ preventScroll: true }); } catch (e) {}
    });
  }
  leaveInside() {
    var k = this._inBack || { mode: 'inside', sel: null }, ok = k.map === this.state.data.activeMapId && (k.mode !== 'edit' || this.can(k.editTab === 'traffic' || k.editTab === 'parking' ? 'layers' : 'map') || k.editTab === 'suggest');
    this._inBack = null; this.drag = null;
    this.setState({ mode: ok ? k.mode : 'inside', inB: null, sel: ok && k.sel && this.findObj(k.sel) ? k.sel : null, extra: [], editTab: k.editTab || this.state.editTab, inPlace: null, inDraft: null, inSel: [] });
  }
  inFloor(f) { this.setState({ inF: f, inSel: [], inDraft: null, inAsk: false, inCopy: '' }); }
  // Every change to the drawing goes through here, and so through setData
  inPatch(fn) {
    var id = this.state.inB;
    if (!this.can('inside') || !id) return;
    this.setData(function (d) {
      var hit = false, out = d.buildings.map(function (b) {
        if (b.id !== id) return b;
        var was = b.inside || [], now = fn(was);
        if (!now || now === was) return b;
        hit = true; return Object.assign({}, b, { inside: now.length ? now.slice(0, IN_MAX) : undefined });
      });
      return hit ? Object.assign({}, d, { buildings: out }) : d;
    });
  }
  // up: { id: changes }
  inUpdate(up) { this.inPatch(function (l) { return l.map(function (i) { return up[i.id] ? normInsideItem(Object.assign({}, i, up[i.id])) || i : i; }); }); }
  inAddItems(items) {
    var b = this.inB(), room = IN_MAX - ((b && b.inside) || []).length;
    items = items.map(normInsideItem).filter(Boolean);
    if (items.length > room) { this.setState({ toast: 'One building holds up to ' + IN_MAX + ' objects, so this doesn’t fit.' }); return; }
    this.inPatch(function (l) { return l.concat(items); });
    this.setState({ inSel: items.map(function (i) { return i.id; }) });
  }
  inDelete() { var on = {}; this.inPicked().forEach(function (i) { if (!i.lock) on[i.id] = true; }); this.inPatch(function (l) { return l.filter(function (i) { return !on[i.id]; }); }); this.setState({ inSel: [] }); }
  inCopies(items, dx, dy, floor) {
    return items.map(function (i) { var n = Object.assign({}, i, { id: uid('i'), f: floor, x: i.x + dx, y: i.y + dy, lock: undefined }); if (i.pts) n.pts = i.pts.map(function (p) { return [p[0] + dx, p[1] + dy]; }); return n; });
  }
  // The next free row name: A to Z, then AA and so on
  inRowName(extra) {
    var b = this.inB(), used = {}, i, name = function (n) { return (n >= 26 ? String.fromCharCode(64 + Math.floor(n / 26)) : '') + String.fromCharCode(65 + n % 26); };
    ((b && b.inside) || []).concat(extra || []).forEach(function (r) { if (r.k === 'racks') used[r.name] = true; });
    for (i = 0; i < 700; i++) if (!used[name(i)]) return name(i);
    return '';
  }
  inDuplicate() {
    var l = this.inPicked(); if (!l.length) return;
    var b = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity }, self = this, made = [];
    l.forEach(function (i) { var q = inBox(i); b.l = Math.min(b.l, q.l); b.r = Math.max(b.r, q.r); b.t = Math.min(b.t, q.t); b.b = Math.max(b.b, q.b); });
    var wide = b.r - b.l > b.b - b.t, gap = l.some(function (i) { return i.k === 'racks'; }) ? 1.2 : 0.2; // beside its longer side, an aisle away for racks
    this.inCopies(l, wide ? 0 : r2(b.r - b.l + gap), wide ? r2(b.b - b.t + gap) : 0, this.state.inF).forEach(function (i) { if (i.k === 'racks') i.name = self.inRowName(made); made.push(i); });
    this.inAddItems(made);
  }
  inPaste() {
    var c = this._inClip; if (!c) return;
    var same = c.b === this.state.inB && c.f === this.state.inF, d = same ? 0.6 * ++c.n : 0;
    this.inAddItems(this.inCopies(c.items, d, d, this.state.inF));
  }
  inTurn() {
    var up = {}, l = this.inPicked().filter(function (i) { return !i.lock; });
    if (!l.length) return;
    var b = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
    l.forEach(function (i) { var q = inBox(i); b.l = Math.min(b.l, q.l); b.r = Math.max(b.r, q.r); b.t = Math.min(b.t, q.t); b.b = Math.max(b.b, q.b); });
    var cx = (b.l + b.r) / 2, cy = (b.t + b.b) / 2, one = l.length === 1 && l[0].k !== 'tray';
    l.forEach(function (i) {
      var t = insideTurn([i], 0, 0)[0], x = one ? i.x : r2(cx - (i.y - cy)), y = one ? i.y : r2(cy + (i.x - cx));
      if (i.pts) t.pts = i.pts.map(function (p) { return [r2(cx - (p[1] - cy)), r2(cy + (p[0] - cx))]; });
      up[i.id] = Object.assign(t, { x: x, y: y, rev: t.rev });
    });
    this.inUpdate(up);
  }
  inLock() { var l = this.inPicked(), on = !l.every(function (i) { return i.lock; }), up = {}; l.forEach(function (i) { up[i.id] = { lock: on || undefined }; }); this.inUpdate(up); }
  inNudge(dx, dy) { var up = {}; this.inPicked().forEach(function (i) { if (!i.lock) up[i.id] = i.pts ? { pts: i.pts.map(function (p) { return [p[0] + dx, p[1] + dy]; }) } : { x: i.x + dx, y: i.y + dy }; }); this.inUpdate(up); }
  // More or fewer racks: the end where the counting starts stays where it is. end: 1 or -1 keeps that end instead.
  inRow(it, n, rw, end) {
    n = clamp(Math.round(n), 1, 200);
    var keep = end || (inRackNo(it, 0) === it.first ? -1 : 1), p = inAt(it, keep * it.n * it.rw / 2, 0), c = inAt(Object.assign({}, it, { x: p[0], y: p[1] }), -keep * n * rw / 2, 0);
    return { n: n, rw: rw, x: c[0], y: c[1] };
  }
  inCopyFloor() {
    var s = this.state, to = Number(s.inCopy), items = this.inList(), self = this;
    if (!to || !items.length) return;
    if (this.inList(to).length && !s.inAsk) { this.setState({ inAsk: true }); return; }
    var made = this.inCopies(items, 0, 0, to).map(normInsideItem);
    this.inPatch(function (l) { return l.filter(function (i) { return i.f !== to; }).concat(made); });
    var room = IN_MAX - (this.inB().inside || []).filter(function (i) { return i.f !== to; }).length, cut = made.length - Math.max(0, room);
    this.setState({ toast: 'Copied to floor ' + to + '.' + (cut > 0 ? ' ' + cut + ' of its objects didn’t fit: a building holds ' + IN_MAX + '.' : '') + ' Undo takes it back.' }); self.inFloor(to);
  }
  // ---- the view ----
  inWH() { var z = this.state.inSz; return z || [1000, 700]; }
  inFit() {
    var b = this.inB(), q = inWalls(b), s = this.inWH(), ph = s[0] < 620, ed = this.can('inside'), pad = ph ? [ed ? 76 : 12, ed ? 158 : 112, 12, 76] : [ed ? 160 : 80, 72, 24, 76];
    var aw = Math.max(80, s[0] - pad[0] - pad[2]), ah = Math.max(80, s[1] - pad[1] - pad[3]), z = Math.min(aw / q[0], ah / q[1], 60);
    return { z: z, cx: q[0] / 2 - (pad[0] + aw / 2 - s[0] / 2) / z, cy: q[1] / 2 - (pad[1] + ah / 2 - s[1] / 2) / z };
  }
  inView() { return this.state.inV || this.inFit(); }
  inCam3() { var s = this.inWH(), b = this.inB(), q = inWalls(b); return this.state.inCam || (this._in3d ? this._in3d.fit(-28, 48, q[0], q[1], s[0], s[1]) : { rot: -28, tilt: 48, dist: 70, tx: 0, tz: 0 }); }
  inPx(e) { var el = this._inEl; if (!el) return [0, 0]; var r = el.getBoundingClientRect(), f = r.width > 0 ? el.offsetWidth / r.width : 1; return [(e.clientX - r.left) * f, (e.clientY - r.top) * f]; }
  inPt(e) { var p = this.inPx(e), v = this.inView(), s = this.inWH(); return [v.cx + (p[0] - s[0] / 2) / v.z, v.cy + (p[1] - s[1] / 2) / v.z]; }
  inZoom(f, px) {
    var s = this.inWH();
    if (this.state.in3) { var c = this.inCam3(); this.setState({ inCam: Object.assign({}, c, { dist: clamp(c.dist / f, 3, 1500) }) }); return; }
    var v = this.inView(), z = clamp(v.z * f, 0.8, 160), p = px || [s[0] / 2, s[1] / 2], mx = v.cx + (p[0] - s[0] / 2) / v.z, my = v.cy + (p[1] - s[1] / 2) / v.z;
    this.setState({ inV: { z: z, cx: mx - (p[0] - s[0] / 2) / z, cy: my - (p[1] - s[1] / 2) / z } });
  }
  inShow3(on) { this.setState({ in3: on, inPlace: null, inDraft: null, inFly: '' }); try { window.localStorage.setItem('campus-it-readiness:inside3d', on ? '1' : ''); } catch (e) {} }
  // ---- adding ----
  inTool(t) { this.setState({ inPlace: t, inDraft: null, inSel: [], inFly: '' }); try { this._inEl.focus({ preventScroll: true }); } catch (e) {} }
  // The new item from a click (q null) or a drag from p to q
  inMake(tool, p, q) {
    var a = tool.split(':'), k = a[0], K = IN_KIND[k], s = this.state, b = this.inB(), W = inWalls(b), o = { id: s.inNewId || 'draft', f: s.inF, k: k, use: a[1], x: p[0], y: p[1], w: K.w, d: K.d, ang: 0 };
    var dx = q ? q[0] - p[0] : 0, dy = q ? q[1] - p[1] : 0, far = Math.max(Math.abs(dx), Math.abs(dy)) > 0.4, flat = Math.abs(dx) >= Math.abs(dy);
    if (k === 'racks') { o.n = 10; o.name = this.inRowName(); if (far) { var L = flat ? Math.abs(dx) : Math.abs(dy); o.n = Math.max(1, Math.round(L / 0.6)); o.ang = flat ? 0 : 90; var half = o.n * 0.3; if (flat) o.x = p[0] + (dx > 0 ? half : -half); else o.y = p[1] + (dy > 0 ? half : -half); } }
    else if (k === 'wall') { if (far) { if (flat) { o.w = Math.abs(dx); o.x = p[0] + dx / 2; } else { o.w = Math.abs(dy); o.y = p[1] + dy / 2; o.ang = 90; } } }
    else if (k === 'door') { var at = inDoorSpot(this.inList(), W[0], W[1], q ? q[0] : p[0], q ? q[1] : p[1], 1.5); if (at) { o.x = at.x; o.y = at.y; o.ang = at.ang; } else if (q) { o.x = q[0]; o.y = q[1]; } }
    else if (k === 'label') { o.name = 'Label'; if (q) { o.x = q[0]; o.y = q[1]; } }
    else if (k !== 'wifi' && k !== 'column' && Math.abs(dx) > 0.4 && Math.abs(dy) > 0.4) { o.w = Math.abs(dx); o.d = Math.abs(dy); o.x = p[0] + dx / 2; o.y = p[1] + dy / 2; }
    else { // a click: keep all of it inside the walls when it fits
      if (q) { o.x = q[0]; o.y = q[1]; }
      if (o.w <= W[0]) o.x = clamp(o.x, o.w / 2, W[0] - o.w / 2);
      if (o.d <= W[1]) o.y = clamp(o.y, o.d / 2, W[1] - o.d / 2);
    }
    return normInsideItem(o);
  }
  inSnap(p, free, skip) { // a point: to the lines on the floor, else to every 10 cm
    if (free) return [r2(p[0]), r2(p[1])];
    var b = this.inB(), q = inWalls(b), L = inLines(this.inList(), skip || {}, q[0], q[1]), z = this.inView().z, hit = lineUp({ l: p[0], r: p[0], t: p[1], b: p[1] }, L, 90 / z, 5 / z), hx = hit.x, hy = hit.y;
    return [hx ? r2(hx.at) : Math.round(p[0] * 10) / 10, hy ? r2(hy.at) : Math.round(p[1] * 10) / 10, hx ? hx.at : null, hy ? hy.at : null];
  }
  inTrayEnd() {
    var d = this.state.inDraft, pts = d && d.pts || [], out = [];
    pts.forEach(function (p) { var l = out[out.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 0.05) out.push(p); });
    if (out.length > 1) this.inAddItems([{ id: uid('i'), f: this.state.inF, k: 'tray', pts: out }]);
    this.setState({ inDraft: null, inPlace: null });
  }
  // ---- pointer ----
  inDown(e) {
    var s = this.state, hit = function (q) { return e.target && e.target.closest ? e.target.closest(q) : null; }, px = this.inPx(e), ed = this.can('inside');
    this._hTok = null;
    if (e.button === 1 || e.button === 2) e.preventDefault();
    try { e.currentTarget.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId); } catch (x) {}
    var P = this._inPts = this._inPts || {};
    if (e.pointerType !== 'touch') P = this._inPts = {}; // only fingers come in pairs
    P[e.pointerId] = px;
    var ids = Object.keys(P);
    if (ids.length === 2) { // two fingers: zoom and slide
      var a = P[ids[0]], b = P[ids[1]];
      if (this.drag && this.drag.moved && this.drag.kind !== 'inpan' && this.drag.kind !== 'in3') return;
      this.drag = { kind: 'inpinch', moved: true, d0: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), m0: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v0: this.inView(), c0: s.in3 ? this.inCam3() : null };
      this.setState({ inDraft: s.inDraft && s.inDraft.pts ? s.inDraft : null });
      return;
    }
    var dr = { kind: 'inpan', x0: e.clientX, y0: e.clientY, p0: px, moved: false, v0: this.inView(), touch: e.pointerType === 'touch' };
    if (s.in3) { dr.kind = 'in3'; dr.c0 = this.inCam3(); dr.slide = e.button !== 0 || e.shiftKey || s.inHand || s.spaceHand; this.drag = dr; return; }
    var at = dr.at = this.inPt(e), id = hit('[data-ini]'), h = hit('[data-inh]');
    id = id ? id.getAttribute('data-ini') : '';
    if (e.button !== 0 || s.inHand || s.spaceHand) { this.drag = dr; return; }
    if (ed && s.inPlace === 'tray') {
      var q = this.inSnap(at, e.altKey), pts = (s.inDraft && s.inDraft.pts) || [], l = pts[pts.length - 1];
      if (l && !e.altKey) { if (Math.abs(q[0] - l[0]) < Math.abs(q[1] - l[1]) * 0.12) q[0] = l[0]; if (Math.abs(q[1] - l[1]) < Math.abs(q[0] - l[0]) * 0.12) q[1] = l[1]; }
      this.setState({ inDraft: { pts: pts.concat([[q[0], q[1]]]) } }); this.drag = null; return;
    }
    if (ed && s.inPlace) { dr.kind = 'inplace'; dr.a = this.inSnap(at, e.altKey); this.drag = dr; this.setState({ inDraft: { it: this.inMake(s.inPlace, dr.a, null) } }); return; }
    var multi = e.shiftKey || e.metaKey || e.ctrlKey, on = (s.inSel || []).indexOf(id) >= 0, it = id ? this.inList().filter(function (i) { return i.id === id; })[0] : null;
    if (ed && h) { var o = this.inPicked()[0]; if (o && !o.lock) { dr.kind = 'inhandle'; dr.h = h.getAttribute('data-inh'); dr.it0 = o; this.drag = dr; return; } }
    dr.id = id;
    if (!ed) { this.drag = dr; return; }
    if (it && multi) { this.setState({ inSel: on ? s.inSel.filter(function (x) { return x !== id; }) : (s.inSel || []).concat([id]) }); this.drag = null; return; }
    // A room covers the floor, so dragging one that isn't picked draws a box around things instead
    if (it && (on || (it.k !== 'room' && !dr.touch) || (dr.touch && on))) {
      if (!on) this.setState({ inSel: [id] });
      var list = (on ? this.inPicked() : [it]).filter(function (i) { return !i.lock; });
      dr.click = id; if (!list.length) { this.drag = dr; return; }
      var bx = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity }, skip = {}, w = inWalls(this.inB());
      list.forEach(function (i) { var k = inBox(i); skip[i.id] = true; bx.l = Math.min(bx.l, k.l); bx.r = Math.max(bx.r, k.r); bx.t = Math.min(bx.t, k.t); bx.b = Math.max(bx.b, k.b); });
      dr.kind = 'inmove'; dr.list = list; dr.box = bx; dr.lines = inLines(this.inList(), skip, w[0], w[1]);
    } else if (!dr.touch) { dr.kind = 'inbox'; dr.add = multi; dr.base = multi ? s.inSel || [] : []; }
    this.drag = dr;
  }
  inMove(e) {
    var P = this._inPts || {}, dr = this.drag, s = this.state, z, up = {}, p, self = this;
    if (P[e.pointerId]) P[e.pointerId] = this.inPx(e);
    if (!dr) { if (s.inPlace === 'tray' && s.inDraft && s.inDraft.pts) { p = this.inSnap(this.inPt(e), e.altKey); this.setState({ inDraft: { pts: s.inDraft.pts, to: [p[0], p[1]] } }); } return; }
    if (dr.kind === 'inpinch') {
      var ids = Object.keys(P); if (ids.length < 2) return;
      var a = P[ids[0]], b = P[ids[1]], f = Math.hypot(a[0] - b[0], a[1] - b[1]) / dr.d0, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], sz = this.inWH();
      if (dr.c0) { this.setState({ inCam: this.inSlide(Object.assign({}, dr.c0, { dist: clamp(dr.c0.dist / f, 3, 1500) }), m[0] - dr.m0[0], m[1] - dr.m0[1]) }); return; }
      z = clamp(dr.v0.z * f, 0.8, 160);
      var gx = dr.v0.cx + (dr.m0[0] - sz[0] / 2) / dr.v0.z, gy = dr.v0.cy + (dr.m0[1] - sz[1] / 2) / dr.v0.z;
      this.setState({ inV: { z: z, cx: gx - (m[0] - sz[0] / 2) / z, cy: gy - (m[1] - sz[1] / 2) / z } }); return;
    }
    var dx = e.clientX - dr.x0, dy = e.clientY - dr.y0;
    if (!dr.moved && Math.abs(dx) + Math.abs(dy) < (dr.touch ? 8 : 4)) return;
    dr.moved = true;
    if (dr.kind === 'in3') { this.setState({ inCam: dr.slide ? this.inSlide(dr.c0, dx, dy) : Object.assign({}, dr.c0, { rot: dr.c0.rot - dx * 0.35, tilt: clamp(dr.c0.tilt + dy * 0.3, 8, 90) }) }); return; }
    if (dr.kind === 'inpan') { this.setState({ inV: { z: dr.v0.z, cx: dr.v0.cx - dx / dr.v0.z, cy: dr.v0.cy - dy / dr.v0.z } }); return; }
    p = this.inPt(e);
    if (dr.kind === 'inplace') { var q = this.inSnap(p, e.altKey); this.setState({ inDraft: { it: this.inMake(s.inPlace, dr.a, q) } }); return; }
    if (dr.kind === 'inbox') { this.setState({ inMarq: { l: Math.min(dr.at[0], p[0]), r: Math.max(dr.at[0], p[0]), t: Math.min(dr.at[1], p[1]), b: Math.max(dr.at[1], p[1]), cross: p[0] < dr.at[0] } }); return; }
    if (dr.kind === 'inmove') {
      var mx = p[0] - dr.at[0], my = p[1] - dr.at[1], k = dr.box, near = 8 / this.inView().z, gd = {}, one = dr.list[0], w = inWalls(this.inB());
      if (dr.list.length === 1 && one.k === 'door' && !e.altKey) { var sp = inDoorSpot(this.inList(), w[0], w[1], one.x + mx, one.y + my, Math.max(0.8, near * 2)); if (sp) { up[one.id] = { x: sp.x, y: sp.y, ang: sp.ang }; this.inUpdate(up); this.setState({ inGuide: null }); return; } }
      if (!e.altKey) {
        var hit = lineUp({ l: k.l + mx, r: k.r + mx, t: k.t + my, b: k.b + my }, dr.lines, near * 11, near / 2), hx = hit.x, hy = hit.y;
        if (hx) { mx += hx.d; gd.x = hx.at; } else mx = Math.round((k.l + mx) * 10) / 10 - k.l;
        if (hy) { my += hy.d; gd.y = hy.at; } else my = Math.round((k.t + my) * 10) / 10 - k.t;
      }
      dr.list.forEach(function (i) { up[i.id] = i.pts ? { pts: i.pts.map(function (c) { return [c[0] + mx, c[1] + my]; }) } : { x: i.x + mx, y: i.y + my }; });
      this.inUpdate(up); this.setState({ inGuide: gd }); return;
    }
    if (dr.kind === 'inhandle') {
      var it = dr.it0, h = dr.h.split(':'), skip = {}; skip[it.id] = true;
      // from where the handle's own point is, not from where it was grabbed
      var S0 = inSize(it), a0 = h[0] === 'e' ? inAt(it, Number(h[1]) * S0[0] / 2, 0) : h[0] === 'c' ? inAt(it, Number(h[1]) * S0[0] / 2, Number(h[2]) * S0[1] / 2) : null;
      if (a0) p = [p[0] - dr.at[0] + a0[0], p[1] - dr.at[1] + a0[1]];
      var c = this.inSnap(p, e.altKey || (it.ang || 0) % 90 !== 0, skip), S = inSize(it), sx = Number(h[1]), r = (it.ang || 0) * Math.PI / 180;
      var guide = { x: c[2] == null ? undefined : c[2], y: c[3] == null ? undefined : c[3] };
      if (h[0] === 'p' || h[0] === 'm') {
        var pts = it.pts.map(function (t) { return t.slice(); });
        if (h[0] === 'm') pts.splice(sx + 1, 0, [c[0], c[1]]); else pts[sx] = [c[0], c[1]];
        up[it.id] = { pts: pts };
      } else if (h[0] === 'e') {
        var fix = inAt(it, -sx * S[0] / 2, 0), vx = c[0] - fix[0], vy = c[1] - fix[1], along = (vx * Math.cos(r) + vy * Math.sin(r)) * sx;
        if (it.k === 'racks') { up[it.id] = this.inRow(it, along / it.rw, it.rw, -sx); guide = null; }
        else {
          var ang = it.ang || 0;
          if (it.k === 'wall') { ang = Math.atan2(vy * sx, vx * sx) * 180 / Math.PI; var sq = Math.round(ang / 90) * 90; if (!e.altKey && Math.abs(ang - sq) < 5) ang = sq; r = ang * Math.PI / 180; along = Math.hypot(vx, vy) * Math.max(0.05, Math.cos(Math.atan2(vy * sx, vx * sx) - r)); }
          var wl = Math.max(0.3, r2(along)); up[it.id] = { w: wl, ang: inAng(ang), x: fix[0] + Math.cos(r) * sx * wl / 2, y: fix[1] + Math.sin(r) * sx * wl / 2 };
        }
      } else {
        var sy = Number(h[2]), F = inAt(it, -sx * S[0] / 2, -sy * S[1] / 2), ux = c[0] - F[0], uy = c[1] - F[1];
        var nw = Math.max(0.3, r2((ux * Math.cos(r) + uy * Math.sin(r)) * sx)), nd = Math.max(0.2, r2((-ux * Math.sin(r) + uy * Math.cos(r)) * sy)), C = inAt(Object.assign({}, it, { x: F[0], y: F[1] }), sx * nw / 2, sy * nd / 2);
        up[it.id] = { w: nw, d: nd, x: C[0], y: C[1] };
      }
      self.inUpdate(up); this.setState({ inGuide: guide });
    }
  }
  // Slide along the floor in 3D
  inSlide(c, dx, dy) {
    var k = 2 * Math.tan(14 * Math.PI / 180) * c.dist / this.inWH()[1], r = c.rot * Math.PI / 180, a = -dx * k, b = -dy * k / Math.max(0.3, Math.sin(c.tilt * Math.PI / 180));
    return Object.assign({}, c, { tx: c.tx + a * Math.cos(r) + b * Math.sin(r), tz: c.tz - a * Math.sin(r) + b * Math.cos(r) });
  }
  inUp(e) {
    var dr = this.drag, s = this.state, P = this._inPts || {};
    delete P[e.pointerId];
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (x) {}
    if (!dr) return;
    if (dr.kind === 'inpinch') { if (!Object.keys(P).length) this.drag = null; return; }
    this.drag = null;
    if (s.inGuide) this.setState({ inGuide: null });
    if (e.type === 'pointercancel') { this.setState({ inDraft: null, inMarq: null }); return; }
    if (dr.kind === 'in3') {
      if (dr.moved || !this._in3d) return;
      var z = this.inWH(), id3 = this._in3d.pick(dr.p0[0], dr.p0[1], z[0], z[1]); this.setState({ inSel: id3 ? [id3] : [] }); return;
    }
    if (dr.kind === 'inplace') {
      var it = this.inMake(s.inPlace, dr.a, dr.moved ? this.inSnap(this.inPt(e), e.altKey) : null);
      if (it) { it.id = uid('i'); this._hTick = false; this.inAddItems([it]); }
      this.setState({ inDraft: null, inPlace: e.shiftKey ? s.inPlace : null }); return;
    }
    if (dr.kind === 'inbox') {
      var m = s.inMarq; this.setState({ inMarq: null });
      if (dr.moved && m) {
        var hits = dr.base.slice();
        this.inList().forEach(function (i) { var b = inBox(i), touch = b.l < m.r && b.r > m.l && b.t < m.b && b.b > m.t, all = b.l >= m.l && b.r <= m.r && b.t >= m.t && b.b <= m.b; if ((m.cross && i.k !== 'room' ? touch : all) && hits.indexOf(i.id) < 0) hits.push(i.id); });
        this.setState({ inSel: hits }); return;
      }
    }
    if (!dr.moved && dr.kind !== 'inhandle') this.setState({ inSel: dr.id && (dr.kind !== 'inpan' || !s.inHand) ? [dr.id] : dr.kind === 'inmove' ? s.inSel : [] });
  }
  inWheel(e) {
    if (e.target && e.target.closest && e.target.closest('[data-ov]')) return;
    e.preventDefault(); this.inZoom(Math.exp(-e.deltaY * 0.0015), this.inPx(e));
  }
  inKey(e) {
    var s = this.state, t = e.target, tag = t && t.tagName, k = e.key, lk = String(k).toLowerCase(), mod = e.metaKey || e.ctrlKey, ed = this.can('inside');
    if (s.mode !== 'inside' || !s.inB || s.modal || tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !/^(checkbox|radio|button)$/i.test(t.type || ''))) return;
    if (tag === 'BUTTON' && (k === ' ' || k === 'Enter')) return;
    if (k === 'Escape') { if (s.inDraft || s.inPlace || s.inFly) this.setState({ inDraft: null, inPlace: null, inFly: '' }); else if ((s.inSel || []).length) this.setState({ inSel: [] }); else this.leaveInside(); return; }
    if (k === ' ') { e.preventDefault(); if (!s.spaceHand) this.setState({ spaceHand: true }); return; }
    if (!mod && !e.altKey && (lk === 'v' || lk === 'h')) { this.setState({ inHand: lk === 'h' }); return; }
    if (!ed) return;
    if (k === 'Enter' && s.inPlace === 'tray') { e.preventDefault(); this.inTrayEnd(); return; }
    if (mod && lk === 'v' && this._inClip) { e.preventDefault(); this.inPaste(); return; }
    if (mod && lk === 'a' && !s.in3) { e.preventDefault(); this.setState({ inSel: this.inList().map(function (i) { return i.id; }) }); return; }
    var l = this.inPicked(); if (!l.length) return;
    if (mod && lk === 'c') { e.preventDefault(); this._inClip = { items: l, b: s.inB, f: s.inF, n: 0 }; this.setState({ toast: l.length + (l.length === 1 ? ' object' : ' objects') + ' copied. Paste (Ctrl/Cmd+V) works on any floor of any building.' }); return; }
    if (mod && lk === 'd') { e.preventDefault(); this.inDuplicate(); return; }
    if (mod) return;
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); this.inDelete(); return; }
    var st = e.shiftKey ? 1 : 0.1, mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[k];
    if (mv) { e.preventDefault(); this.inNudge(mv[0], mv[1]); }
  }
  // ---- after every drawing: size, mouse wheel, and the 3D picture ----
  syncInside() {
    var el = null, self = this, s = this.state;
    if (s.mode === 'inside' && s.inB) try { el = document.querySelector('[data-inview]'); } catch (e) { el = null; }
    if (el !== this._inEl) {
      if (this._inEl) this._inEl.removeEventListener('wheel', this._inWh);
      if (this._inRo) this._inRo.disconnect();
      this._inEl = el; this._inPts = {};
      if (el) {
        this._inWh = this._inWh || function (e) { self.inWheel(e); };
        el.addEventListener('wheel', this._inWh, { passive: false });
        var size = function () { var z = self.state.inSz || [0, 0]; if (el.isConnected && el.clientWidth && (z[0] !== el.clientWidth || z[1] !== el.clientHeight)) self.setState({ inSz: [el.clientWidth, el.clientHeight] }); };
        if (window.ResizeObserver) { this._inRo = new ResizeObserver(size); this._inRo.observe(el); }
        size();
      }
    }
    var cv = el && s.in3 ? el.querySelector('canvas') : null, b = this.inB();
    if (!cv || !b) { if (this._in3d) { this._in3d.dispose(); this._in3d = null; } return; }
    if (this._in3d && this._in3d.canvas !== cv) { this._in3d.dispose(); this._in3d = null; }
    try {
      if (!this._in3d) { this._in3d = makeInside3d(window.THREE, cv); this._in3k = null; }
      var W = inWalls(b), z = this.inWH(), on = {}; (s.inSel || []).forEach(function (id) { on[id] = true; });
      var key = [b.inside, s.inF, W[0], W[1], (s.inSel || []).join()], was = this._in3k, same = was && key.every(function (v, i) { return v === was[i]; });
      if (!same) { this._in3d.sync(this.inList(), W[0], W[1], on); this._in3k = key; }
      var c = this.inCam3(), ck = JSON.stringify([c, z]);
      if (same && ck === this._in3c) return;
      this._in3c = ck; this._in3d.draw(c, z[0], z[1]);
      // names stand above their rooms and rows. One that would cover an earlier one is left out.
      var took = [], by = {}; this.inList().forEach(function (i) { by[i.id] = i; });
      Array.prototype.forEach.call(el.querySelectorAll('[data-i3l]'), function (t) {
        var i = by[t.getAttribute('data-i3l')], p = i && self._in3d.at(i.x, i.y, i.k === 'room' ? 1.4 : (IN_KIND[i.k].h || 1) + 0.5, z[0], z[1]), w = t.offsetWidth / 2 + 3, h = t.offsetHeight / 2 + 2;
        var hide = !p || p[0] < 0 || p[1] < 0 || p[0] > z[0] || p[1] > z[1] || took.some(function (q) { return Math.abs(q[0] - p[0]) < q[2] + w && Math.abs(q[1] - p[1]) < q[3] + h; });
        t.style.visibility = hide ? 'hidden' : 'visible';
        if (hide) return;
        took.push([p[0], p[1], w, h]); t.style.transform = 'translate(-50%,-50%) translate(' + Math.round(p[0]) + 'px,' + Math.round(p[1]) + 'px)';
      });
    } catch (err) {
      try { if (this._in3d) this._in3d.dispose(); } catch (e2) {}
      this._in3d = null; this.setState({ in3: false, toast: '3D doesn’t work in this browser, so the flat plan is shown.' });
    }
  }
  // ---- what the html files show, as nt ----
  inVals() {
    var self = this, s = this.state, d = s.data, b = this.inB(), ed = this.can('inside'), on = s.mode === 'inside', o = { on: on, view: !!b, out: !b, list: on && !b, can: ed, nav: ed, seg: 'seg' + (on ? ' on' : ''), go: function () { self.setMode('inside'); }, notCan: !ed };
    var drawn = function (x) { var f = {}, n = (x.inside || []).length; (x.inside || []).forEach(function (i) { f[i.f] = true; }); var c = Object.keys(f).length; return { n: n, c: c, text: !n ? 'Nothing drawn yet' : c + ' of ' + Math.max(inFloors(x), c) + (Math.max(inFloors(x), c) === 1 ? ' floor' : ' floors') + ' drawn' }; };
    var pick = on ? null : s.sel && s.sel.t === 'b' ? this.findObj(s.sel) : null; // the button on a building's panel
    o.has = !!pick; o.hint = pick ? drawn(pick).text : ''; o.open = function () { if (pick) self.openInside(pick.id); };
    if (o.list) {
      var q = String(s.inFind || '').trim().toLowerCase(), rows = d.buildings.map(function (x) { var w = drawn(x); return { id: x.id, code: x.code, name: x.name, sub: x.type + ' · ' + w.text, n: w.n, pick: function () { self.openInside(x.id); } }; });
      rows = rows.filter(function (r) { return !q || (r.code + ' ' + r.name).toLowerCase().indexOf(q) >= 0; }).sort(function (x, y) { return (y.n > 0) - (x.n > 0); });
      Object.assign(o, { rows: rows, none: !rows.length, find: s.inFind || '', setFind: function (e) { self.setState({ inFind: e.target.value }); }, listHint: ed ? 'Pick a building here or on the map to draw what is inside.' : 'Pick a building here or on the map to look inside.' });
    }
    if (!b) return o;
    var W = inWalls(b), items = this.inList(), f = s.inF, nf = inFloors(b), sz = this.inWH(), v = this.inView(), z = v.z, sel = this.inPicked(), one = sel.length === 1 ? sel[0] : null, picked = {}, ph = sz[0] < 620;
    sel.forEach(function (i) { picked[i.id] = true; });
    o.plan = !s.in3; o.is3 = !!s.in3; o.segPlan = s.in3 ? '' : 'on'; o.seg3 = s.in3 ? 'on' : ''; o.show2 = function () { self.inShow3(false); }; o.show3 = function () { self.inShow3(true); };
    o.name = b.name || b.code || 'Building'; o.sub = nf + (nf === 1 ? ' floor · ' : ' floors · ') + W[0] + ' × ' + W[1] + ' m'; o.floorText = 'Floor ' + f; o.map = this.curMapName();
    o.back = function () { self.leaveInside(); }; o.all = function () { self._inBack = null; self.setState({ inB: null, inSel: [], inPlace: null, inDraft: null }); };
    o.cls = 'inview' + (s.inPlace ? ' placing' : s.inHand || s.spaceHand || !ed || s.in3 ? ' hand' : '') + (ed && !s.in3 ? ' ed' : '');
    o.down = function (e) { self.inDown(e); }; o.move = function (e) { self.inMove(e); }; o.up = function (e) { self.inUp(e); }; o.dbl = function () { if (s.inPlace === 'tray') self.inTrayEnd(); };
    // floors, the highest first; one that has a drawing but isn't in the building any more stays reachable
    var fl = [], extra = {}, i; for (i = nf; i >= 1; i--) fl.push(i);
    (b.inside || []).forEach(function (x) { if (x.f > nf) extra[x.f] = true; });
    var ex = Object.keys(extra).map(Number).sort(function (p, q) { return q - p; }); fl = ex.concat(fl);
    if (fl.indexOf(f) < 0) fl.unshift(f);
    o.floors = (ph ? fl.slice().reverse() : fl).map(function (n) { return { n: n, on: n === f, cls: (n === f ? 'on' : '') + (n > nf ? ' lost' : ''), title: n > nf ? 'Floor ' + n + ': has a drawing, but the building has only ' + nf + (nf === 1 ? ' floor' : ' floors') : 'Floor ' + n, pick: function () { self.inFloor(n); } }; });
    o.fewFloors = fl.length <= (ph ? 3 : 7); o.manyFloors = !o.fewFloors; o.floor = String(f); o.setFloor = function (e) { self.inFloor(Number(e.target.value)); };
    o.zin = function () { self.inZoom(1.3); }; o.zout = function () { self.inZoom(1 / 1.3); }; o.zfit = function () { self.setState({ inV: null, inCam: null }); };
    o.isHand = !!s.inHand; o.flipHand = function () { self.setState(self.state.inHand ? { inHand: false } : { inHand: true, inPlace: null, inDraft: null }); }; o.handCls = s.inHand ? 'on' : ''; o.arrowCls = s.inHand ? '' : 'on'; o.setHand = function () { self.setState({ inHand: true, inPlace: null, inDraft: null }); }; o.setArrow = function () { self.setState({ inHand: false }); };
    o.empty = !items.length && !s.inDraft; o.emptyText = ed ? 'Nothing is drawn on floor ' + f + ' yet. Start with the rooms on the left.' : 'Nothing is drawn on floor ' + f + ' yet.';
    if (o.plan) {
      var X = function (x) { return r1(sz[0] / 2 + (x - v.cx) * z); }, Y = function (y) { return r1(sz[1] / 2 + (y - v.cy) * z); };
      o.w = sz[0]; o.h = sz[1]; o.tf = 'translate(' + X(0) + ' ' + Y(0) + ') scale(' + Math.round(z * 1000) / 1000 + ')';
      o.wall = inRect(-0.17, -0.17, W[0] + 0.34, W[1] + 0.34); o.floorRect = inRect(0, 0, W[0], W[1]);
      var gs = z > 9 ? 1 : z > 2.2 ? 5 : 20, g = '', k; if (ed) { for (k = gs; k < W[0]; k += gs) g += 'M' + k + ' 0V' + W[1]; for (k = gs; k < W[1]; k += gs) g += 'M0 ' + k + 'H' + W[0]; } o.grid = g;
      var memo = this._inMemo = this._inMemo || new WeakMap(), all = s.inDraft && s.inDraft.it ? items.concat([s.inDraft.it]) : items, texts = [], names = [];
      if (s.inDraft && s.inDraft.pts) { var dp = s.inDraft.pts.concat(s.inDraft.to ? [s.inDraft.to] : []); if (dp.length > 1) { var dt = normInsideItem({ id: 'draft', f: f, k: 'tray', pts: dp }); if (dt) all = items.concat([dt]); } o.dots = s.inDraft.pts.map(function (p) { return { x: p[0], y: p[1], r: 5 / z }; }); }
      var order = all.map(function (it, n) { return [IN_KIND[it.k].layer, n, it]; }).sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
      var text = function (x, y, t, px, col, more) { texts.push({ x: r2(x), y: r2(y), t: t, st: 'font-size:' + Math.round(px / z * 1000) / 1000 + 'px;fill:' + col + ';' + (more || '') }); };
      o.lost = 0;
      o.items = order.map(function (r) {
        var it = r[2], p = !!picked[it.id], bad = inIsOut(it, W[0], W[1]), key = (p ? 1 : 0) + (bad ? 2 : 0), m = memo.get(it); if (bad && it.id !== 'draft') o.lost++;
        if (!m) memo.set(it, m = {});
        if (!m[key]) m[key] = inParts(it, p, bad);
        var S = inSize(it), q = inBox(it), nm = it.k === 'room' ? it.name || (it.use === 'other' ? '' : IN_USE[it.use][0]) : it.name || '', wide = (q.r - q.l) * z, tall = (q.b - q.t) * z;
        if (it.k === 'room' && nm) { var px = Math.min(ph ? 11 : 13, wide / nm.length / 0.58); if (px >= 8.5 && tall > px * 1.5) text(it.x, q.t + (px * 1.15 + 4) / z, nm, px, IN_USE[it.use][2], 'font-weight:600;paint-order:stroke;stroke-width:' + r2(3 / z) + 'px;stroke:' + IN_USE[it.use][1]); }
        else if (it.k === 'racks') {
          var a = inRackNo(it, 0) === it.first ? -1 : 1, e = inAt(it, a * (S[0] / 2 + 10 / z), 0);
          if (nm && it.rd * z > 9.5) text(e[0], e[1] + 4 / z, nm, clamp(it.rd * z * 0.7, 9, 14), p ? '#1D4ED8' : '#0E1726', 'font-weight:700;' + (Math.abs(Math.sin((it.ang || 0) * Math.PI / 180)) > 0.5 ? '' : e[0] < it.x ? 'text-anchor:end' : 'text-anchor:start'));
          if (it.rw * z > 19) for (var j = 0; j < it.n; j++) { var c = inAt(it, -S[0] / 2 + (j + 0.5) * it.rw, 0); if (X(c[0]) > -20 && X(c[0]) < sz[0] + 20 && Y(c[1]) > -20 && Y(c[1]) < sz[1] + 20) text(c[0], c[1] + 3.5 / z, String(inRackNo(it, j)), Math.min(11, it.rw * z * 0.45), '#FFFFFF'); }
        } else if (it.k === 'label') text(it.x, it.y + 4.5 / z, nm || 'Label', 13, p ? '#1D4ED8' : bad ? '#B42318' : '#344054', 'font-weight:600');
        else if ((it.k === 'hot' || it.k === 'cold') && wide > 90 && tall > 13) text(it.x, it.y + 4 / z, nm || IN_KIND[it.k].label, 11, IN_KIND[it.k].line);
        else if (nm && it.k !== 'tray' && wide > nm.length * 6 && tall > 13) text(it.x, it.y + 4 / z, nm, 11, '#344054');
        return { id: it.id, cls: 'ini' + (p ? ' sel' : '') + (it.k === 'room' ? ' rm' : '') + (it.lock ? ' lk' : '') + (it.id === 'draft' ? ' draft' : ''), tf: 'translate(' + it.x + ' ' + it.y + ')' + (it.ang ? ' rotate(' + it.ang + ')' : ''), parts: m[key] };
      });
      o.texts = texts;
      // frames around what is picked, and handles on a single one
      o.frames = sel.map(function (it) { if (it.k === 'tray') return { d: '', tf: '' }; var S = inSize(it); return { d: inRect(-S[0] / 2 - 2 / z, -S[1] / 2 - 2 / z, S[0] + 4 / z, S[1] + 4 / z), tf: 'translate(' + it.x + ' ' + it.y + ')' + (it.ang ? ' rotate(' + it.ang + ')' : '') }; });
      o.hnd = [];
      if (ed && one && !one.lock && !s.inPlace) {
        var sh = IN_KIND[one.k].shape, S1 = inSize(one), put = function (key, p, cls, title) { o.hnd.push({ k: key, st: 'left:' + X(p[0]) + 'px;top:' + Y(p[1]) + 'px', cls: 'inh ' + cls, title: title }); };
        if (sh === 'path') { one.pts.forEach(function (p, n) { put('p:' + n, p, 'round', 'Drag to move this corner'); if (n) put('m:' + (n - 1), [(p[0] + one.pts[n - 1][0]) / 2, (p[1] + one.pts[n - 1][1]) / 2], 'mid', 'Drag to add a corner'); }); }
        else if (sh === 'row' || sh === 'line') [-1, 1].forEach(function (n) { put('e:' + n, inAt(one, n * (S1[0] / 2 + 3 / z), 0), 'round', sh === 'row' ? 'Drag to add or remove racks' : 'Drag to change the length'); });
        else if (sh !== 'text') [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (n) { put('c:' + n[0] + ':' + n[1], inAt(one, n[0] * S1[0] / 2, n[1] * S1[1] / 2), 'sq', 'Drag to resize'); });
      }
      if (s.inMarq) { var M = s.inMarq; o.hasMarq = true; o.marqCls = 'marquee' + (M.cross ? ' cross' : ''); o.marq = 'left:' + X(M.l) + 'px;top:' + Y(M.t) + 'px;width:' + r1((M.r - M.l) * z) + 'px;height:' + r1((M.b - M.t) * z) + 'px'; }
      var gd = s.inGuide || {}; o.gx = gd.x === undefined ? '' : 'M' + r2(gd.x) + ' -2V' + (W[1] + 2); o.gy = gd.y === undefined ? '' : 'M-2 ' + r2(gd.y) + 'H' + (W[0] + 2);
      // size of what is picked or being drawn, and its toolbar
      var big = s.inDraft && s.inDraft.it || one, moving = this.drag && this.drag.moved && this.drag.kind !== 'inpan';
      if (ed && big && big.k !== 'label' && big.k !== 'tray') { var bb = inBox(big), sz1 = inSize(big); o.size = (big.k === 'racks' ? big.n + (big.n === 1 ? ' rack · ' : ' racks · ') : '') + (Math.round(sz1[0] * 10) / 10) + ' × ' + (Math.round(sz1[1] * 10) / 10) + ' m'; o.sizeSt = 'left:' + X((bb.l + bb.r) / 2) + 'px;top:' + clamp(Y(bb.b) + 8, 60, sz[1] - 80) + 'px'; }
      o.hasSize = !!o.size;
      if (ed && sel.length && !s.inPlace && !moving) {
        var sb = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity }; sel.forEach(function (it) { var q = inBox(it); sb.l = Math.min(sb.l, q.l); sb.r = Math.max(sb.r, q.r); sb.t = Math.min(sb.t, q.t); sb.b = Math.max(sb.b, q.b); });
        var half = ph ? 92 : 180, below = Y(sb.b) + 34, lk = sel.every(function (i) { return i.lock; });
        o.hasBar = true; o.barSt = 'left:' + clamp(X((sb.l + sb.r) / 2), half + (ph ? 72 : 98), Math.max(half + (ph ? 72 : 98), sz[0] - half - 8)) + 'px;top:' + (below + 46 < sz[1] - 10 ? Math.max(ph ? 112 : 64, below) : Math.max(ph ? 112 : 64, Math.min(sz[1] - 120, Y(sb.t) - 52))) + 'px';
        o.dup = function () { self.inDuplicate(); }; o.turn = function () { self.inTurn(); }; o.lock = function () { self.inLock(); }; o.lockLabel = lk ? 'Unlock' : 'Lock'; o.del = function () { self.inDelete(); }; o.unlocked = !lk; o.canTurn = !lk && !(one && (one.k === 'label' || one.k === 'door'));
      }
      var nice = [0.5, 1, 2, 5, 10, 20, 50, 100, 200], L = nice[0]; nice.forEach(function (n) { if (n * z <= 130) L = n; }); o.sbPx = Math.round(L * z); o.sbLabel = L + ' m';
      if (ed) {
        o.rail = [{ label: 'Select', icon: 'M5 3l6.5 16 2.2-6.3L20 10.5z', cls: !s.inPlace && !s.inFly ? 'on' : '', on: !s.inPlace && !s.inFly, pick: function () { self.setState({ inPlace: null, inDraft: null, inFly: '', inHand: false }); } }].concat(IN_ADD.map(function (g) {
          var act = s.inFly === g.key || g.items.indexOf(s.inPlace) >= 0;
          return { label: g.label, icon: g.icon, cls: act ? 'on' : '', on: act, pick: function () { if (g.items.length === 1) { self.setState({ inFly: '' }); self.inTool(g.items[0]); } else self.setState({ inFly: s.inFly === g.key ? '' : g.key, inPlace: null, inDraft: null }); } };
        }));
        var G = IN_ADD.filter(function (g) { return g.key === s.inFly; })[0];
        o.fly = !!G; o.flyTitle = G ? G.label : ''; o.flyClose = function () { self.setState({ inFly: '' }); };
        o.flyItems = G ? G.items.map(function (t) { var a = t.split(':'), c = a[1] ? IN_USE[a[1]][1] : IN_KIND[a[0]].fill || '#FFFFFF'; return { label: inToolName(t), cls: 'btn' + (s.inPlace === t ? ' primary' : ''), sw: 'background:' + (c === 'none' ? '#F6E1CC' : c) + ';border:1px solid ' + (a[1] ? IN_USE[a[1]][2] : IN_KIND[a[0]].line === '#FFFFFF' ? '#33475F' : IN_KIND[a[0]].line || '#98A2B3'), pick: function () { self.inTool(t); } }; }) : [];
        var P = s.inPlace, tn = P ? inToolName(P).toLowerCase() : '';
        o.tip = P === 'tray' ? (s.inDraft ? 'Click the next corner. Finish, Enter or a double click ends the tray.' : 'Click where the cable tray starts.')
          : P === 'racks' ? 'Drag along the row to set its length, or click for 10 racks.' : P === 'door' ? 'Click on a wall. The door turns with it.' : P === 'label' || P === 'wifi' || P === 'column' ? 'Click where the ' + (P === 'wifi' ? 'Wi-Fi point' : tn) + ' goes. Hold Shift to add several.'
          : P === 'wall' ? 'Drag from one end of the wall to the other.' : P ? 'Drag from corner to corner, or click for the usual size. Hold Shift to add several.'
          : one && one.lock ? 'This is locked. Unlock it to change it.' : one && one.k === 'racks' ? 'Drag to move the row. Drag an end to add or remove racks.' : one ? 'Drag to move it, or drag a handle to change it.' : sel.length ? 'Drag to move them together.' : '';
        o.hasTip = !!o.tip && !!P; o.trayGo = P === 'tray' && !!s.inDraft; o.trayBad = !(s.inDraft && s.inDraft.pts && s.inDraft.pts.length > 1); o.trayEnd = function () { self.inTrayEnd(); };
        o.trayBack = function () { var p = (self.state.inDraft || {}).pts || []; self.setState({ inDraft: p.length > 1 ? { pts: p.slice(0, -1) } : null }); }; o.placeOn = !!P; o.cancel = function () { self.setState({ inPlace: null, inDraft: null }); };
      }
    } else {
      o.lost = items.filter(function (it) { return inIsOut(it, W[0], W[1]); }).length;
      o.tags = items.filter(function (it) { return it.k === 'label' || (it.k === 'room' && (it.name || it.use !== 'other')); }).concat(items.filter(function (it) { return it.name && it.k === 'racks'; })).map(function (it) { return { id: it.id, t: inName(it), cls: 'i3l' + (picked[it.id] ? ' sel' : '') + (it.k === 'racks' ? ' row' : '') }; });
    }
    // ---- the panel ----
    var inp = function (id, key, conv) { return function (e) { var val = e.target.value, n; if (conv) { n = parseFloat(val); if (!isFinite(n)) return; val = n; } var up = {}; up[id] = {}; up[id][key] = val; self.inUpdate(up); }; };
    o.one = !!one; o.many = sel.length > 1; o.noSel = !sel.length; o.ro = !ed || !!(one && one.lock); o.rw = !o.ro;
    o.done = function () { self.setState({ inSel: [] }); };
    o.manyText = sel.length + ' objects picked'; o.delAll = function () { self.inDelete(); }; o.dupAll = function () { self.inDuplicate(); };
    if (one) {
      var T = one.k, sh2 = IN_KIND[T].shape, home = T === 'room' ? null : items.filter(function (i) { if (i.k !== 'room') return false; var q = inBox(i); return one.x >= q.l && one.x <= q.r && one.y >= q.t && one.y <= q.b; }).pop();
      Object.assign(o, { title: inName(one), kind: inKindName(one) + (home && inName(home) ? ' in ' + inName(home) : ''), nm: one.name, setNm: inp(one.id, 'name'), nmLabel: T === 'racks' ? 'Row name' : T === 'label' ? 'Text' : 'Name', note: one.note || '', setNote: inp(one.id, 'note'), hasNote: ed || !!one.note, locked: !!one.lock, unlock: function () { self.inLock(); }, canUnlock: ed && !!one.lock,
        isRow: T === 'racks', isRoom: T === 'room', isBox: sh2 !== 'row' && sh2 !== 'path' && sh2 !== 'text', isTray: T === 'tray',
        iw: one.w, idp: one.d, setW: inp(one.id, 'w', true), setD: inp(one.id, 'd', true), wLabel: sh2 === 'line' ? 'Length (m)' : 'Width (m)', dLabel: sh2 === 'line' ? 'Thickness (m)' : 'Depth (m)',
        px: one.x, py: one.y, setPx: inp(one.id, 'x', true), setPy: inp(one.id, 'y', true), hasPos: T !== 'tray', hasAng: sh2 !== 'row' && one.ang !== undefined, ang: one.ang || 0, setAng: inp(one.id, 'ang', true) });
      if (o.isRoom) { o.use = one.use; o.setUse = inp(one.id, 'use'); o.uses = Object.keys(IN_USE).map(function (k) { return { id: k, label: k === 'other' ? 'Something else' : IN_USE[k][0] }; }); var rb = inBox(one), inn = items.filter(function (i) { return i.id !== one.id && i.k !== 'room' && i.x >= rb.l && i.x <= rb.r && i.y >= rb.t && i.y <= rb.b; }); o.innText = !inn.length ? '' : inn.length === 1 ? 'Pick the room and the 1 object in it' : 'Pick the room and the ' + inn.length + ' objects in it'; o.hasInn = ed && inn.length > 0; o.pickInn = function () { self.setState({ inSel: [one.id].concat(inn.map(function (i) { return i.id; })) }); }; o.roomSum = this.inSum(inn, true); }
      if (o.isRow) {
        var ends = [one.first, one.first + one.n - 1];
        var face = { 0: 'n', 90: 'e', 180: 's', 270: 'w' }[one.ang];
        Object.assign(o, { n: one.n, first: one.first, rwm: Math.round(one.rw * 1000), rdm: Math.round(one.rd * 1000), firstTag: inRackTag(one, ends[0]), lastTag: inRackTag(one, ends[1]),
          setN: function (e) { var n = parseInt(e.target.value, 10); if (n > 0) { var up = {}; up[one.id] = self.inRow(one, n, one.rw); self.inUpdate(up); } }, setFirst: function (e) { var n = parseInt(e.target.value, 10); if (n >= 0) { var up = {}; up[one.id] = { first: n }; self.inUpdate(up); } },
          setRw: function (e) { var n = parseFloat(e.target.value) / 1000; if (n >= 0.3 && n <= 2) { var up = {}; up[one.id] = self.inRow(one, one.n, n); self.inUpdate(up); } }, setRd: function (e) { var n = parseFloat(e.target.value) / 1000; if (n >= 0.3 && n <= 2) { var up = {}; up[one.id] = { rd: n }; self.inUpdate(up); } },
          flip: function () { var up = {}; up[one.id] = { rev: one.rev ? undefined : true }; self.inUpdate(up); },
          faces: [['n', 'North', 0], ['e', 'East', 90], ['s', 'South', 180], ['w', 'West', 270]].map(function (q) { return { label: q[1], on: face === q[0], cls: 'btn' + (face === q[0] ? ' primary' : ''), pick: function () { var up = {}; up[one.id] = { ang: q[2] }; self.inUpdate(up); } }; }) });
      }
    } else if (!sel.length) {
      o.sum = this.inSum(items); o.hasSum = o.sum.length > 0;
      o.rooms = items.filter(function (i) { return i.k === 'room'; }).map(function (i) { var q = inBox(i), inn = items.filter(function (j) { return j.k !== 'room' && j.x >= q.l && j.x <= q.r && j.y >= q.t && j.y <= q.b; }), c = inCounts(inn), t = [c.racks ? c.racks + (c.racks === 1 ? ' rack' : ' racks') : '', c.power ? c.power + ' power' : '', c.cooling ? c.cooling + ' cooling' : ''].filter(Boolean).slice(0, 2).join(', '); return { name: inName(i), t: t, sw: 'background:' + IN_USE[i.use][1] + ';border:1px solid ' + IN_USE[i.use][2], pick: function () { self.setState({ inSel: [i.id] }); } }; }); o.hasRooms = o.rooms.length > 0;
      o.copyOn = ed && items.length > 0 && fl.length > 1; o.copyTo = s.inCopy || ''; o.copyOpts = fl.filter(function (n) { return n !== f && n <= nf; }).map(function (n) { return { id: String(n), label: 'Floor ' + n + (self.inList(n).length ? ' (has a drawing)' : '') }; }); o.setCopy = function (e) { self.setState({ inCopy: e.target.value, inAsk: false }); }; o.noCopy = !s.inCopy; o.doCopy = function () { self.inCopyFloor(); }; o.copyLabel = s.inAsk ? 'Replace floor ' + s.inCopy : 'Copy'; o.copyAsk = !!s.inAsk; o.copyAskText = 'Floor ' + s.inCopy + ' already has a drawing. Copying replaces it.'; o.copyCls = 'btn' + (s.inAsk ? ' danger' : '');
    }
    o.lostOn = o.lost > 0; o.lostText = o.lost + (o.lost === 1 ? ' object is' : ' objects are') + ' outside the building’s walls, shown in red. The building’s size on the campus map may have changed.' + (ed ? ' Move them in, or ask an admin about the size.' : '');
    o.tooHigh = f > nf; o.tooHighText = 'This building has ' + nf + (nf === 1 ? ' floor' : ' floors') + ' on the campus map now, so floor ' + f + ' is kept here but isn’t part of it.';
    o.hist = ed; o.team = this.team() === 'operation';
    return o;
  }
  inSum(items, small) {
    var c = inCounts(items), out = [], add = function (l, n) { if (n) out.push({ l: l, n: n }); };
    if (!small) add('Rooms', c.rooms); add('Rack rows', c.rows); add('Racks', c.racks); add('Power units', c.power); add('Cooling units', c.cooling); add('Furniture and other', c.other);
    return out;
  }
}
