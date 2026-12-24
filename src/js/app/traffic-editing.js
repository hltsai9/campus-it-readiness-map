class Component extends DCLogic { // one part of the app class, see src/README.md
  trStartRoute() { this.setState({ trTool: 'route', trDraft: [], trSel: null }); }
  trPlace(kind) { this.setState({ trTool: kind, trDraft: null, trSel: null }); }
  trCancel() { this.setState({ trTool: null, trDraft: null, gaRect: null }); }
  trUndoPt() { this.setState({ trDraft: (this.state.trDraft || []).slice(0, -1) }); }
  trFinishRoute() {
    if (this.pkTab()) { this.pkFinish(); return; }
    if (this.gaTab()) { this.gaFinish(); return; }
    var pts = this.state.trDraft || [];
    if (this.state.trTool === 'cline') {
      if (pts.length < 2) { this.setState({ trTool: null, trDraft: null }); return; }
      var cid = uid('cl'), cn = (this.trData().closures || []).length;
      this.trSet(function (t) { return Object.assign({}, t, { closures: (t.closures || []).concat([{ id: cid, name: 'Cone line ' + (cn + 1), kind: 'line', pts: pts, sp: 3, periods: [] }]) }); });
      this.setState({ trTool: null, trDraft: null, trSel: 'c:' + cid });
      return;
    }
    if (pts.length < 2) { this.setState({ trTool: null, trDraft: null }); return; }
    var id = uid('tr'), n = this.trData().routes.length;
    this.trSet(function (t) { return Object.assign({}, t, { routes: t.routes.concat([{ id: id, name: 'Route ' + (n + 1), color: TR_COLORS[n % TR_COLORS.length], pts: pts }]) }); });
    this.setState({ trTool: null, trDraft: null, trSel: 'r:' + id });
  }
  trClickAt(c) {
    var s = this.state;
    if (this.pkTab()) { this.pkClickAt(c); return; }
    if (this.gaTab()) { this.gaClickAt(c); return; }
    if (!this.trEditable()) return;
    var gp = c.gp;
    if (s.trTool === 'route' || s.trTool === 'cline') { if (gp) this.setState({ trDraft: (s.trDraft || []).concat([gp]) }); return; }
    if (s.trTool === 'clane') {
      var hit = gp ? laneAt(this.state.data, gp[0], gp[1]) : null;
      if (!hit) { this.setState({ trClMsg: 'That is not on a straight road. Click on the lane to close.' }); return; }
      var cid = uid('cl'), n = (this.trData().closures || []).length;
      this.trSet(function (t) { return Object.assign({}, t, { closures: (t.closures || []).concat([{ id: cid, name: 'Lane closure ' + (n + 1), kind: 'lane', road: hit.road, side: hit.side, lane: hit.lane, cx: gp[0], cy: gp[1], len: 40, sp: 6, periods: [] }]) }); });
      this.setState({ trTool: null, trSel: 'c:' + cid, trClMsg: '' });
      return;
    }
    if (s.trTool === 'closed' || s.trTool === 'detour') {
      if (!gp) return;
      var id = uid('tm'), kind = s.trTool;
      this.trSet(function (t) { return Object.assign({}, t, { marks: t.marks.concat([{ id: id, kind: kind, x: gp[0], y: gp[1], note: '' }]) }); });
      this.setState({ trTool: null, trSel: 'm:' + id });
      return;
    }
    this.setState({ trSel: c.route ? 'r:' + c.route : null });
  }
  trHandlePt(key) {
    var a = String(key).split(':'), t = this.trData();
    if (a[0] === 'd') { var dp = (this.state.trDraft || [])[Number(a[1])]; return dp ? dp.slice() : null; }
    if (a[0] === 'm') { var mk = t.marks.filter(function (m) { return m.id === a[1]; })[0]; return mk ? [mk.x, mk.y] : null; }
    if (a[0] === 'c') {
      var cl = (t.closures || []).filter(function (c) { return c.id === a[1]; })[0];
      if (!cl) return null;
      if (cl.kind === 'lane') { var g = closureGeom(cl, this.state.data); return g ? g.mid.slice() : [cl.cx, cl.cy]; }
      var cq = cl.pts[Number(a[2])]; return cq ? cq.slice() : null;
    }
    if (a[0] === 'p') { var rt = t.routes.filter(function (r) { return r.id === a[1]; })[0]; var q = rt && rt.pts[Number(a[2])]; return q ? q.slice() : null; }
    if (a[0] === 'z' || a[0] === 'q') { var pk = this.pkData(), it = (a[0] === 'z' ? pk.zones : pk.routes).filter(function (x) { return x.id === a[1]; })[0], pq = it && it.pts[Number(a[2])]; return pq ? pq.slice() : null; }
    if (a[0] === 'a' || a[0] === 'i') { // a corner of a ground area, or the middle of a side (i), where a new corner starts
      var ga = this.gaArea(a[1]), n = ga && ga.pts.length, g0 = ga && ga.pts[Number(a[2])], g1 = ga && ga.pts[(Number(a[2]) + 1) % n];
      return !g0 ? null : a[0] === 'a' ? g0.slice() : [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2];
    }
    return null;
  }
  trMoveHandle(key, x, y) {
    var a = String(key).split(':'), d = this.state.data;
    x = clamp(r1(x), 0, d.mapW); y = clamp(r1(y), 0, d.mapD);
    if (a[0] === 'd') { var dr = (this.state.trDraft || []).slice(); dr[Number(a[1])] = [x, y]; this.setState({ trDraft: dr }); return; }
    if (a[0] === 'm') { this.trPatchMark(a[1], { x: x, y: y }); return; }
    if (a[0] === 'c') {
      var ck = Number(a[2]);
      this.trSet(function (t) { return Object.assign({}, t, { closures: (t.closures || []).map(function (c) {
        if (c.id !== a[1]) return c;
        if (c.kind === 'lane') return Object.assign({}, c, { cx: x, cy: y });
        var pts = c.pts.slice(); pts[ck] = [x, y]; return Object.assign({}, c, { pts: pts });
      }) }); });
      return;
    }
    if (a[0] === 'a') { var gk = Number(a[2]); this.gaPatch(a[1], function (g) { var gp = g.pts.slice(); gp[gk] = [x, y]; return { pts: gp }; }); return; }
    if (a[0] === 'z' || a[0] === 'q') {
      var kk = Number(a[2]), lk = a[0] === 'z' ? 'zones' : 'routes';
      this.pkSet(function (p) { var o = {}; o[lk] = p[lk].map(function (it) { if (it.id !== a[1]) return it; var pts = it.pts.slice(); pts[kk] = [x, y]; return Object.assign({}, it, { pts: pts }); }); return Object.assign({}, p, o); });
      return;
    }
    if (a[0] === 'p') {
      var k = Number(a[2]);
      this.trSet(function (t) { return Object.assign({}, t, { routes: t.routes.map(function (r) { if (r.id !== a[1]) return r; var pts = r.pts.slice(); pts[k] = [x, y]; return Object.assign({}, r, { pts: pts }); }) }); });
    }
  }
  trPatchRoute(id, patch) { this.trSet(function (t) { return Object.assign({}, t, { routes: t.routes.map(function (r) { return r.id === id ? Object.assign({}, r, patch) : r; }) }); }); }
  trDelRoute(id) { this.trSet(function (t) { return Object.assign({}, t, { routes: t.routes.filter(function (r) { return r.id !== id; }) }); }); if (this.state.trSel === 'r:' + id) this.setState({ trSel: null }); }
  trPatchMark(id, patch) { this.trSet(function (t) { return Object.assign({}, t, { marks: t.marks.map(function (m) { return m.id === id ? Object.assign({}, m, patch) : m; }) }); }); }
  trDelMark(id) { this.trSet(function (t) { return Object.assign({}, t, { marks: t.marks.filter(function (m) { return m.id !== id; }) }); }); if (this.state.trSel === 'm:' + id) this.setState({ trSel: null }); }
  trPatchClosure(id, patch) { this.trSet(function (t) { return Object.assign({}, t, { closures: (t.closures || []).map(function (c) { return c.id === id ? Object.assign({}, c, patch) : c; }) }); }); }
  trDelClosure(id) { this.trSet(function (t) { return Object.assign({}, t, { closures: (t.closures || []).filter(function (c) { return c.id !== id; }) }); }); if (this.state.trSel === 'c:' + id) this.setState({ trSel: null }); }
  trToggleClosurePeriod(cid, pid) {
    this.trSet(function (t) {
      return Object.assign({}, t, { closures: (t.closures || []).map(function (c) {
        if (c.id !== cid) return c;
        var ps = (c.periods || []).slice(), k = ps.indexOf(pid);
        if (k >= 0) ps.splice(k, 1); else ps.push(pid);
        return Object.assign({}, c, { periods: ps });
      }) });
    });
  }
  trDelSel() {
    var k = this.state.trSel || '';
    if (k.indexOf('r:') === 0) this.trDelRoute(k.slice(2));
    else if (k.indexOf('m:') === 0) this.trDelMark(k.slice(2));
    else if (k.indexOf('c:') === 0) this.trDelClosure(k.slice(2));
    else if (k.indexOf('z:') === 0) this.pkDelZone(k.slice(2));
    else if (k.indexOf('q:') === 0) this.pkDelRoute(k.slice(2));
    else if (k.indexOf('a:') === 0) this.gaDel(k.slice(2));
  }
  trAddPeriod() {
    var id = uid('tp'), pers = this.trData().periods || [];
    var next = [['Morning arrival', '06:00', '09:00'], ['Daytime', '09:00', '15:00'], ['Evening departure', '15:00', '19:00'], ['Night', '19:00', '06:00']][pers.length] || ['Time ' + (pers.length + 1), '12:00', '13:00'];
    this.trSet(function (t) { return Object.assign({}, t, { periods: (t.periods || []).concat([{ id: id, name: next[0], from: next[1], to: next[2] }]) }); });
  }
  trPatchPeriod(id, patch) { this.trSet(function (t) { return Object.assign({}, t, { periods: (t.periods || []).map(function (p) { return p.id === id ? Object.assign({}, p, patch) : p; }) }); }); }
  trDelPeriod(id) {
    this.trSet(function (t) {
      return Object.assign({}, t, { periods: (t.periods || []).filter(function (p) { return p.id !== id; }),
        routes: t.routes.map(function (r) { return (r.periods || []).indexOf(id) < 0 ? r : Object.assign({}, r, { periods: r.periods.filter(function (x) { return x !== id; }) }); }),
        closures: (t.closures || []).map(function (c) { return (c.periods || []).indexOf(id) < 0 ? c : Object.assign({}, c, { periods: c.periods.filter(function (x) { return x !== id; }) }); }) });
    });
    if (this.state.trTime === id) this.setState({ trTime: 'now' });
  }
  trToggleRoutePeriod(rid, pid) {
    this.trSet(function (t) {
      return Object.assign({}, t, { routes: t.routes.map(function (r) {
        if (r.id !== rid) return r;
        var ps = (r.periods || []).slice(), k = ps.indexOf(pid);
        if (k >= 0) ps.splice(k, 1); else ps.push(pid);
        return Object.assign({}, r, { periods: ps });
      }) });
    });
  }
  trSaveVersion() {
    var note = String(this.state.trNote || '').trim(), id = uid('tv'), at = new Date().toISOString();
    this.trSet(function (t) { return Object.assign({}, t, { versions: t.versions.concat([{ id: id, at: at, note: note, routes: trClone(t.routes), marks: trClone(t.marks), closures: trClone(t.closures || []), periods: trClone(t.periods || []) }]).slice(-80) }); });
    this.setState({ trNote: '' });
  }
  trRestore(vid) {
    var v = this.trData().versions.filter(function (x) { return x.id === vid; })[0];
    if (!v) return;
    this.trSet(function (t) { return Object.assign({}, t, { routes: trClone(v.routes), marks: trClone(v.marks) }, v.closures ? { closures: trClone(v.closures), periods: trClone(v.periods || []) } : {}); }); // versions from before December 24, 2026 have no closures
    this.setState({ trView: 'cur', trCmp: '', trSel: null, trTool: null, trDraft: null });
  }
  trOnKey(e) {
    var s = this.state, k = e.key;
    if (s.trTool === 'route' || s.trTool === 'cline' || s.trTool === 'garea' || PK_TOOLS[s.trTool]) {
      if (k === 'Enter') { e.preventDefault(); this.trFinishRoute(); return true; }
      if (k === 'Escape') { this.trCancel(); return true; }
      if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); this.trUndoPt(); return true; }
      return true;
    }
    if (s.trTool) { if (k === 'Escape') this.trCancel(); return true; }
    if (k === 'Escape') { this.setState({ trSel: null }); return true; }
    if ((k === 'Delete' || k === 'Backspace') && s.trSel && this.trEditable()) { e.preventDefault(); this.trDelSel(); return true; }
    return true;
  }
}
