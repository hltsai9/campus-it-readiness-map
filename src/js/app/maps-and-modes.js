class Component extends DCLogic { // one part of the app class, see src/README.md
  addMap(dup) {
    if (!this.can('map')) return;
    var p = pack(this.state.data), cur = null;
    p.maps.forEach(function (m) { if (m.id === p.activeMapId) cur = m; });
    var nm = dup && cur
      ? Object.assign(JSON.parse(JSON.stringify(cur)), { id: uid('m'), name: cur.name + ' (copy)' })
      : { id: uid('m'), name: 'New map ' + (p.maps.length + 1), mapW: 1400, mapD: 900, buildings: [], roads: [], greens: [], skybridges: [], movers: [], phases: [] };
    p.maps = p.maps.concat([nm]); p.activeMapId = nm.id; p.updatedAt = new Date().toISOString();
    this.histPush();
    this.setState({ data: unpack(p) });
    this.queueSave();
    this.resetMapUi();
  }
  // Change a road's lanes or median. Lanes keep their width, so the road gets wider or narrower.
  setRoadLanes(id, ch) {
    var r = this.findObj({ t: 'r', id: id });
    if (!r) return;
    var ln = roadLanes(r);
    var nA = ch.nA != null ? clamp(Math.round(ch.nA), 0, 6) : ln.nA, nB = ch.nB != null ? clamp(Math.round(ch.nB), 0, 6) : ln.nB;
    if (nA + nB === 0) return;
    var medOn = ch.median != null ? !!ch.median : !!r.median;
    var medW = clamp(Math.round(ch.medW != null ? ch.medW : (Number(r.medianW) || 12)), 4, 80);
    var W = r1(Math.max(6, ln.lw) * (nA + nB) + (medOn ? medW : 0));
    var p = { lanesA: nA, lanesB: nB, median: medOn, medianW: medW };
    if (r.shape === 'curve') {
      // keep the bend's centre line where it is; only the road width changes
      var cg = curveGeo(r); p.d = W; p.w = r1(2 * Math.max(cg.rad, W / 2 + 6) + W);
    } else if ((Number(r.w) || 100) >= (Number(r.d) || 30)) { p.d = W; if (W > (Number(r.w) || 100)) p.w = W + 10; }
    else { p.w = W; if (W > (Number(r.d) || 30)) p.d = W + 10; }
    this.patchObj('r', id, p);
  }
  // The heights a road has now at its two ends and its steepest slope (in %), also where it only comes up to meet another road
  roadHeights(id) {
    var net = this.roadNetFor(this.state.data), es = net.edges.filter(function (e) { return e.id === id; }), r = this.findObj({ t: 'r', id: id }) || {}, f = function (n) { return Math.round(n * 10) / 10; };
    if (!es.length) return { a: Number(r.hA) || 0, b: Number(r.hB) || 0, slope: 0 };
    // a roundabout stays on the ground, so an end that runs into one does too
    return { ringA: !!net.nodes[es[0].a].ring, ringB: !!net.nodes[es[es.length - 1].b].ring, a: f(es[0].za), b: f(es[es.length - 1].zb), hi: f(Math.max.apply(null, es.map(function (e) { return Math.max(e.za, e.zb); }))), slope: Math.round(Math.max.apply(null, es.map(function (e) { return e.up ? Math.abs(e.zb - e.za) / (e.L / U_PER_M) * 100 : e.hi > 0.05 ? ROAD_RAMP * 100 : 0; })) * 10) / 10 };
  }
  // Set the height of one end of a road. Roads with a height of their own that end at the same place change along, so there is
  // no step between them.
  setRoadHeight(id, end, v) {
    var r = this.findObj({ t: 'r', id: id }), net = this.roadNetFor(this.state.data), now = this.roadHeights(id);
    if (!r || (end === 'a' ? now.ringA : now.ringB)) return;
    var h = roadHeight(v), upd = {}, set = function (o, a, b) { upd[o.id] = { hA: a, hB: b, lvl: Math.max(a, b) >= ROAD_GAP ? 1 : undefined }; };
    set(r, end === 'a' ? h : now.a, end === 'b' ? h : now.b);
    var es = net.edges.filter(function (e) { return e.id === id; }), n = es.length ? (end === 'a' ? es[0].a : es[es.length - 1].b) : -1;
    (this.state.data.roads || []).forEach(function (o) {
      if (o.id === id || o.hA == null) return;
      var q = net.edges.filter(function (e) { return e.id === o.id; }); if (!q.length) return;
      var a = q[0].a === n, b = q[q.length - 1].b === n;
      if (a || b) set(o, a ? h : o.hA, b ? h : o.hB);
    });
    var d0 = this.state.data, next = d0.roads.map(function (o) { return upd[o.id] ? Object.assign({}, o, upd[o.id]) : o; });
    if (!upd[id].hA && !upd[id].hB) { // both ends on the ground, and nothing would lift it: a plain road again
      var plain = next.map(function (o) { return o.id === id ? Object.assign({}, o, { hA: undefined, hB: undefined }) : o; });
      if (roadNet(plain, d0.mapW, d0.mapD).edges.every(function (e) { return e.id !== id || e.hi < 0.05; })) next = plain;
    }
    this.setData(function (d) { return Object.assign({}, d, { roads: next }); });
  }
  renameMap(name) {
    this.setData(function (d) { return Object.assign({}, d, { maps: d.maps.map(function (m) { return m.id === d.activeMapId ? Object.assign({}, m, { name: name }) : m; }) }); });
  }
  deleteMap() {
    if (!this.can('map')) return;
    var p = pack(this.state.data);
    if (p.maps.length < 2) return;
    p.maps = p.maps.filter(function (m) { return m.id !== p.activeMapId; });
    p.activeMapId = p.maps[0].id; p.updatedAt = new Date().toISOString();
    this.histPush();
    this.setState({ data: unpack(p) });
    this.queueSave();
    this.resetMapUi();
  }

  setMode(m, area) {
    if (m === 'edit' && area !== 'suggest' && !this.can('layers')) return;
    this.zcEnd();
    var self = this, flew = this.introStop(), whole = m === 'edit' && (flew || this.atFit() || performance.now() < (this._fitEnd || 0)), prev = this.state.mode, sel = this.state.sel;
    var wasFocused = prev === 'track' && sel && sel.t === 'b';
    if (m === 'present') sel = null;
    if (m === 'track' || m === 'inside') sel = null;
    this._fitNow = null; this._flyNow = m === 'present' && prev !== 'present' && !!this.introOf(); // the camera route opens the presentation
    this.setState({ mode: m, inB: null, inSel: [], inPlace: null, inDraft: null, sel: sel, extra: [], modal: null, confirmReset: false, filter: null, poUp: null, pastePick: false, pasteAt: null, placing: null, carBox: null, fly: '', viewOpen: false });
    // The tools and the panel take room: show the whole map again beside them, unless you had moved the view. In Edit map that happens at
    // once, before the screen shows anything: a map that glides there takes the building away under the mouse.
    var back = (wasFocused && m !== 'track') || (prev === 'inside' && this.state.inB) || (flew && m !== 'present');
    if (m === 'edit') { cancelAnimationFrame(this._anim); this._zGoal = null; if (whole || back) this._fitNow = { angles: whole ? this._fitAngles : null }; }
    else if (back) requestAnimationFrame(function () { if (!self._fly) self.fitView(null, false, m); });
  }

}
