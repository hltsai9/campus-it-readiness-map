class Component extends DCLogic { // one part of the app class, see src/README.md
  listKey(t) { return t === 'b' ? 'buildings' : t === 'r' ? 'roads' : t === 'k' ? 'skybridges' : t === 'm' ? 'movers' : 'greens'; }
  findObj(obj) {
    if (!obj) return null;
    var arr = this.state.data[this.listKey(obj.t)] || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === obj.id) return arr[i];
    return null;
  }
  patchObj(t, id, patch, touch) {
    var key = this.listKey(t);
    this.setData(function (d) {
      var out = Object.assign({}, d);
      out[key] = d[key].map(function (o) {
        if (o.id !== id) return o;
        var n = Object.assign({}, o, patch);
        if (touch) n.updatedAt = new Date().toISOString();
        return n;
      });
      return out;
    });
  }

  patchParts(bid, fn) {
    var b = this.findObj({ t: 'b', id: bid });
    if (!b) return;
    this.patchObj('b', bid, { parts: (b.parts || []).map(fn) }, true);
  }
  toggleStep(bid, pid, sid) {
    this.patchParts(bid, function (p) {
      if (p.id !== pid) return p;
      var has = p.done.indexOf(sid) >= 0;
      return Object.assign({}, p, { done: has ? p.done.filter(function (x) { return x !== sid; }) : p.done.concat([sid]) });
    });
  }
  setAllSteps(bid, pid, on) {
    var b = this.findObj({ t: 'b', id: bid });
    var ids = on && b ? (b.steps || []).map(function (s) { return s.id; }) : [];
    this.patchParts(bid, function (p) { return p.id === pid ? Object.assign({}, p, { done: ids }) : p; });
  }
  setSplit(bid, on) {
    var b = this.findObj({ t: 'b', id: bid });
    if (!b) return;
    var p1 = (b.parts || [])[0] || { id: 'p1', done: [] }, p2 = (b.parts || [])[1];
    var parts = on ? [{ id: 'p1', name: 'First half', done: p1.done }, p2 ? Object.assign({}, p2, { name: p2.name || 'Second half' }) : { id: 'p2', name: 'Second half', done: [] }]
      : [{ id: 'p1', name: 'Whole building', done: p1.done }];
    this.patchObj('b', bid, { parts: parts }, true);
    this.setState({ partSel: 0 });
  }
  renamePart(bid, pid, name) { this.patchParts(bid, function (p) { return p.id === pid ? Object.assign({}, p, { name: name }) : p; }); }

}
