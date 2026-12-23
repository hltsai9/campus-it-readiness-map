class Component extends DCLogic { // one part of the app class, see src/README.md
  // ---- ground areas ----
  gaTab() { return this.state.mode === 'edit' && this.state.editTab === 'ground'; }
  gaArea(id) { return (this.state.data.ground || emptyGround()).areas.filter(function (a) { return a.id === id; })[0] || null; }
  gaSet(fn) { this.setData(function (d) { return Object.assign({}, d, { ground: fn(d.ground || emptyGround()) }); }); }
  gaPatch(id, fn) { this.gaSet(function (g) { return Object.assign({}, g, { areas: g.areas.map(function (a) { return a.id === id ? Object.assign({}, a, fn(a)) : a; }) }); }); }
  gaDel(id) {
    this.gaSet(function (g) { return Object.assign({}, g, { areas: g.areas.filter(function (a) { return a.id !== id; }) }); });
    this.setState({ trSel: null });
  }
  gaTop(id) { this.gaSet(function (g) { var me = g.areas.filter(function (a) { return a.id === id; }); return Object.assign({}, g, { areas: g.areas.filter(function (a) { return a.id !== id; }).concat(me) }); }); }
  gaStart(surf) { this.setState({ mode: 'edit', editTab: 'ground', sel: null, extra: [], gaSurf: surf || this.state.gaSurf, trTool: 'garea', trDraft: [], trSel: null, gaRect: null }); }
  gaAdd(pts) {
    var id = uid('ga'), surf = this.state.gaSurf;
    this.gaSet(function (g) { return Object.assign({}, g, { areas: g.areas.concat([{ id: id, surf: surf, pts: pts }]) }); });
    this.setState({ trTool: null, trDraft: null, gaRect: null, trSel: 'a:' + id });
  }
  gaFinish() {
    var pts = this.state.trDraft || [];
    if (pts.length < 3) this.trCancel(); else this.gaAdd(pts);
  }
  gaSnap(p) {
    var gr = this.state.snap || 0, d = this.state.data;
    return !p || !(gr > 0) ? p : [clamp(Math.round(p[0] / gr) * gr, 0, d.mapW), clamp(Math.round(p[1] / gr) * gr, 0, d.mapD)];
  }
  gaHit(p) {
    var hit = null;
    if (p) (this.state.data.ground || emptyGround()).areas.forEach(function (a) { if (gaInside(a.pts, p[0], p[1])) hit = a; });
    return hit;
  }
  gaClickAt(c) {
    if (this.state.trTool === 'garea') {
      var p = this.gaSnap(c.gp), dp = this.state.trDraft || [];
      if (!p) return;
      if (dp.length > 2 && Math.hypot(c.gp[0] - dp[0][0], c.gp[1] - dp[0][1]) < 14 / Math.max(this.state.view.zoom, 0.15)) { this.gaFinish(); return; } // back at the first corner
      this.setState({ trDraft: dp.concat([p]) });
      return;
    }
    var hit = this.gaHit(c.gp);
    this.setState({ trSel: hit ? 'a:' + hit.id : null });
  }
  // What a press starts in the Ground tab: a rectangle, moving the selected area, or (as elsewhere) turning the map.
  gaDown(dr, key) {
    var s = this.state;
    if (key) {
      var a = key.split(':');
      if (a[0] === 'i') dr.gaIns = [a[1], Number(a[2])];
      dr.gp0 = this.groundAt(dr.x0, dr.y0);
      return;
    }
    dr.trClick.gp = dr.gp0 = this.groundAt(dr.x0, dr.y0);
    if (!dr.gp0) return;
    if (s.trTool === 'garea') { if (!(s.trDraft || []).length) dr.kind = 'garect'; return; }
    var hit = this.gaHit(dr.gp0);
    if (hit && s.trSel === 'a:' + hit.id) { dr.kind = 'gamove'; dr.gaId = hit.id; dr.gaPts = hit.pts; }
  }
  gaDrag(dr, e) {
    var p = this.groundAt(e.clientX, e.clientY);
    if (!p) return;
    if (dr.kind === 'garect') { this.setState({ gaRect: [this.gaSnap(dr.gp0), this.gaSnap(p)] }); return; }
    var d = this.state.data, gr = this.state.snap || 0, dx = p[0] - dr.gp0[0], dy = p[1] - dr.gp0[1];
    var xs = dr.gaPts.map(function (q) { return q[0]; }), ys = dr.gaPts.map(function (q) { return q[1]; }), x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys);
    if (gr > 0) { dx = Math.round((x0 + dx) / gr) * gr - x0; dy = Math.round((y0 + dy) / gr) * gr - y0; }
    dx = clamp(dx, Math.min(0, -x0), Math.max(0, d.mapW - Math.max.apply(null, xs))); dy = clamp(dy, Math.min(0, -y0), Math.max(0, d.mapD - Math.max.apply(null, ys)));
    this.gaPatch(dr.gaId, function () { return { pts: dr.gaPts.map(function (q) { return [r1(q[0] + dx), r1(q[1] + dy)]; }) }; });
  }
  // Returns true when the release was handled here. dr is still this.drag, so a change made here joins the drag's undo step.
  gaUp(dr, e) {
    if (dr.kind === 'garect' && dr.moved) {
      var q = this.state.gaRect;
      this.setState({ gaRect: null });
      if (e.type !== 'pointercancel' && q && Math.abs(q[1][0] - q[0][0]) >= 2 && Math.abs(q[1][1] - q[0][1]) >= 2) this.gaAdd([[q[0][0], q[0][1]], [q[1][0], q[0][1]], [q[1][0], q[1][1]], [q[0][0], q[1][1]]]);
      return true;
    }
    if (!dr.trh) return false;
    if (!dr.moved) return true;
    var a = dr.trh.split(':'), ar = a[0] === 'a' ? this.gaArea(a[1]) : null, k = Number(a[2]);
    if (ar && ar.pts.length > 3) {
      var n = ar.pts.length, me = ar.pts[k], near = 10 / Math.max(this.state.view.zoom, 0.15);
      if ([ar.pts[(k + 1) % n], ar.pts[(k + n - 1) % n]].some(function (o) { return Math.hypot(o[0] - me[0], o[1] - me[1]) < near; })) this.gaPatch(a[1], function (g) { return { pts: g.pts.filter(function (x, i) { return i !== k; }) }; });
    }
    return true;
  }
  gaRender(d, s, v, isEdit, flat) {
    var self = this, g = d.ground || emptyGround(), tab = isEdit && s.editTab === 'ground', W = d.mapW, D = d.mapD;
    var z = Math.max(v.zoom, 0.15), lw = clamp(2.5 / z, 1.2, 12), hs = clamp(15 / z, 5, 60), outs = [], hnd = [], shapes = [];
    var tool = tab && s.trTool === 'garea', dp = s.trDraft || [], selId = tab && !tool && (s.trSel || '').indexOf('a:') === 0 ? s.trSel.slice(2) : '';
    var closed = function (p) { return trPathD(p) + ' Z'; }, shape = function (surf, dd, noEdge) { var k = GROUND_DEF[surf]; return { d: dd, c: k.c, pat: 'url(#gap-' + surf + ')', edge: noEdge ? 'none' : k.edge }; };
    var out = function (dd, dash) { outs.push({ d: dd, w: r1(lw), w2: r1(lw * 2.2), dash: dash ? r1(lw * 4) + ' ' + r1(lw * 2.6) : 'none' }); };
    var dot = function (key, p, k, cls) { var q = hs * k; hnd.push({ key: key, x: r1(p[0] - q / 2), y: r1(p[1] - q / 2), s: r1(q), cls: cls }); };
    if (g.base) shapes.push(shape(g.base, 'M 0 0 H ' + W + ' V ' + D + ' H 0 Z', true));
    g.areas.forEach(function (a) { shapes.push(shape(a.surf, closed(a.pts))); });
    var sa = selId ? g.areas.filter(function (a) { return a.id === selId; })[0] : null;
    if (sa) {
      out(closed(sa.pts));
      sa.pts.forEach(function (p, i) { var q = sa.pts[(i + 1) % sa.pts.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > hs * 2.6) dot('i:' + sa.id + ':' + i, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], 0.66, 'trh gam'); });
      sa.pts.forEach(function (p, i) { dot('a:' + sa.id + ':' + i, p, 1, 'trh'); });
    }
    if (tool && s.gaRect) { var a0 = s.gaRect[0], b0 = s.gaRect[1]; out(closed([a0, [b0[0], a0[1]], b0, [a0[0], b0[1]]]), true); }
    if (tool && dp.length) { if (dp.length > 1) out(dp.length > 2 ? closed(dp) : trPathD(dp), true); dp.forEach(function (p, i) { dot('d:' + i, p, i ? 0.8 : 1.15, 'trh dr'); }); }
    var opt = function (k, on, pick) { return { name: k ? GROUND_DEF[k].label : 'Default', sw: 'gasw ' + (k || 'none'), on: on, pick: pick }; };
    var nm = tool ? GROUND_DEF[s.gaSurf].label.toLowerCase() : '';
    return {
      tab: tab, tabCls: 'tab' + (s.editTab === 'ground' ? ' on' : ''), show: !flat && shapes.length > 0, shapes: shapes, outs: outs, hnd: hnd,
      tabPick: function () { self.setState({ editTab: 'ground', sel: null, extra: [], trTool: null, trDraft: null, trSel: null, gaRect: null }); },
      begin: function () { self.gaStart(); },
      picks: GROUND_KINDS.map(function (k) { return opt(k, tool && s.gaSurf === k, function () { if (tool && dp.length) self.setState({ gaSurf: k }); else self.gaStart(k); }); }),
      bases: [''].concat(GROUND_KINDS).map(function (k) { return opt(k, g.base === k, function () { if (g.base !== k) self.gaSet(function (x) { return Object.assign({}, x, { base: k }); }); }); }),
      toolOn: tool, hasDraft: tool && dp.length > 0, canFinish: tool && dp.length > 2, stopLabel: 'Cancel',
      tip: !dp.length ? 'Drag on the map to draw a ' + nm + ' rectangle, or click the corners one by one for any other shape. Esc cancels.'
        : dp.length + (dp.length === 1 ? ' corner' : ' corners') + ' of the ' + nm + ' area so far. Keep clicking around it, then click the first corner, or press Enter or Finish. Backspace undoes a corner.',
      finish: function () { self.gaFinish(); }, undo: function () { self.trUndoPt(); }, cancel: function () { self.trCancel(); },
      none: !g.areas.length, some: g.areas.length > 0,
      list: g.areas.map(function (a, i) {
        var on = a.id === selId;
        return { id: a.id, title: GROUND_DEF[a.surf].label, sw: 'gasw sm ' + a.surf, size: Math.round(gaSize(a.pts)).toLocaleString('en-US') + ' m²', on: on, cls: 'tritem' + (on ? ' on' : ''), pickLabel: on ? 'Done' : 'Edit',
          pick: function () { self.setState({ trSel: on ? null : 'a:' + a.id, trTool: null, trDraft: null }); },
          surfs: GROUND_KINDS.map(function (k) { return opt(k, a.surf === k, function () { if (a.surf !== k) self.gaPatch(a.id, function () { return { surf: k }; }); }); }),
          canUp: i < g.areas.length - 1, up: function () { self.gaTop(a.id); }, del: function () { self.gaDel(a.id); } };
      }).reverse()
    };
  }
}
