class Component extends DCLogic { // one part of the app class, see src/README.md
  // ---- object sets ----
  // The selection's objects, with positions relative to the selection's top-left corner.
  setFromSel(name) {
    var self = this, list = this.selList(), d = this.state.data;
    var items = list.filter(function (o) { return o.t !== 'k'; });
    if (!items.length) return null;
    var L = Infinity, R = -Infinity, T = Infinity, B = -Infinity;
    items.forEach(function (o) {
      var it = self.findObj(o), e = self.ext(o.t, it);
      if (o.t === 'g') { var gh = greenHalf(it.kind, it.s); e = { hw: gh, hd: gh }; }
      L = Math.min(L, Number(it.x) - e.hw); R = Math.max(R, Number(it.x) + e.hw);
      T = Math.min(T, Number(it.y) - e.hd); B = Math.max(B, Number(it.y) + e.hd);
    });
    var rel = function (it) {
      var o = Object.assign(JSON.parse(JSON.stringify(it)), { x: r1(Number(it.x) - L), y: r1(Number(it.y) - T) });
      if (o.area) { o.area.x = r1(o.area.x - L); o.area.y = r1(o.area.y - T); } // the box a car stays in moves along
      return o;
    };
    var pick = function (t) { return items.filter(function (o) { return o.t === t; }).map(function (o) { return rel(self.findObj(o)); }); };
    var bs = pick('b'), ids = {};
    bs.forEach(function (b) { ids[b.id] = true; });
    var ks = (d.skybridges || []).filter(function (k) { return ids[k.a] && ids[k.b]; }).map(function (k) { return JSON.parse(JSON.stringify(k)); });
    return { id: uid('set'), name: String(name || '').trim() || 'My set ' + ((d.objSets || []).length + 1), w: r1(Math.max(1, R - L)), d: r1(Math.max(1, B - T)),
      buildings: bs, roads: pick('r'), greens: pick('g'), movers: pick('m'), skybridges: ks };
  }
  saveObjSet(name) {
    var st = this.setFromSel(name);
    if (!st) return;
    this.setData(function (d) { return Object.assign({}, d, { objSets: (d.objSets || []).concat([st]) }); });
    var n = st.buildings.length + st.roads.length + st.greens.length + st.movers.length;
    this.setState({ setNaming: false, setName: '', setInfo: '“' + st.name + '” saved with ' + n + (n === 1 ? ' object' : ' objects') + '. Find it under My sets, on the left of the map.' });
  }
  renameObjSet(id, name) {
    this.setData(function (d) { return Object.assign({}, d, { objSets: (d.objSets || []).map(function (st) { return st.id === id ? Object.assign({}, st, { name: name }) : st; }) }); });
  }
  deleteObjSet(id) {
    this.setData(function (d) { return Object.assign({}, d, { objSets: (d.objSets || []).filter(function (st) { return st.id !== id; }) }); });
    this.setState({ setDelAsk: '' });
  }
  // Puts a copy of a set in the middle of the view (or the closest free spot), and selects it so it can be dragged as one.
  placeObjSet(id, pt) {
    var d = this.state.data, st = null;
    (d.objSets || []).forEach(function (x) { if (x.id === id) st = x; });
    if (!st) return;
    var at = pt ? { x: pt[0], y: pt[1] } : this.viewCenterOnMap();
    if (!pt) at = this.freeSpotNear(at.x, at.y, st.w / 2, st.d / 2, 0);
    var known = {}; (d.phases || []).forEach(function (p) { known[p.id] = true; });
    var ox = at.x - st.w / 2, oy = at.y - st.d / 2, map = {}, now = new Date().toISOString();
    var at2 = keepIn(st.buildings.concat(st.roads, st.greens, st.movers), ox, oy, d.mapW, d.mapD); ox = at2[0]; oy = at2[1];
    var place = function (it) { return { x: clamp(r1(Number(it.x) + ox), 0, d.mapW), y: clamp(r1(Number(it.y) + oy), 0, d.mapD) }; };
    var nb = st.buildings.map(function (b) {
      var nid = uid('b'); map[b.id] = nid;
      return Object.assign(JSON.parse(JSON.stringify(b)), place(b), {
        id: nid, parts: (b.parts || []).map(function (p) { return Object.assign({}, p, { done: [] }); }), blocked: false, blockNote: '', updatedAt: now, lock: undefined, phaseId: known[b.phaseId] ? b.phaseId : '',
        budget: { tranches: [], pos: [] }, logos: (b.logos || []).map(function (lg) { return Object.assign({}, lg, { id: uid('lg') }); }),
        milestones: (b.milestones || []).map(function (m) { return Object.assign({}, m, { id: uid('m'), done: false }); })
      });
    });
    var nr = st.roads.map(function (r) { return Object.assign({}, r, place(r), { id: uid('r'), lock: undefined }); });
    var ng = st.greens.map(function (g) { return Object.assign({}, g, place(g), { id: uid('g'), lock: undefined }); });
    var nm = st.movers.map(function (m) { return Object.assign({}, m, place(m), { id: uid('m'), lock: undefined, area: m.area ? Object.assign({}, m.area, { x: r1(m.area.x + ox), y: r1(m.area.y + oy) }) : undefined }); });
    var nk = st.skybridges.filter(function (k) { return map[k.a] && map[k.b]; }).map(function (k) { return Object.assign({}, k, { id: uid('k'), a: map[k.a], b: map[k.b] }); });
    this.setData(function (dd) {
      return Object.assign({}, dd, {
        buildings: dd.buildings.concat(nb), roads: dd.roads.concat(nr), greens: dd.greens.concat(ng), movers: (dd.movers || []).concat(nm),
        skybridges: (dd.skybridges || []).concat(nk)
      });
    });
    var sel = nb.map(function (b) { return { t: 'b', id: b.id }; }).concat(nr.map(function (r) { return { t: 'r', id: r.id }; }), ng.map(function (g) { return { t: 'g', id: g.id }; }), nm.map(function (m) { return { t: 'm', id: m.id }; }));
    this.setState({ sel: sel[0] || null, extra: sel.slice(1), showTplPick: false, bridgeHint: false, setInfo: '', clipInfo: '' });
  }
}
