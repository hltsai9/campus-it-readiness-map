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
    var self = this, whole = m === 'edit' && this.atFit(), prev = this.state.mode, sel = this.state.sel;
    var wasFocused = prev === 'track' && sel && sel.t === 'b';
    if (m === 'present') sel = null;
    if (m === 'track' || m === 'inside') sel = null;
    this.setState({ mode: m, inB: null, inSel: [], inPlace: null, inDraft: null, sel: sel, extra: [], guides: null, modal: null, confirmReset: false, filter: null, poUp: null, pastePick: false, pasteAt: null, placing: null, carBox: null, fly: '', viewOpen: false });
    // The tools and the panel take room: show the whole map again beside them, unless you had moved the view.
    this._fitSoon = m === 'edit' && (whole || !!wasFocused); // the panel is still changing its width: fit once more when it is done, unless you click first
    if (whole) requestAnimationFrame(function () { self.fitView(self._fitAngles, false, 'edit'); });
    else if ((wasFocused && m !== 'track') || (prev === 'inside' && this.state.inB)) {
      requestAnimationFrame(function () { self.fitView(null, false, m); });
    }
  }

}
