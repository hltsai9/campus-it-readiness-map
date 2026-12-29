class Component extends DCLogic { // one part of the app class, see src/README.md
  onKey(e) {
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
    if (this.state.carBox && e.key === 'Escape') { this.setState({ carBox: null }); return; }
    if (this.state.zc) return; // a typed zoom command is running (zcKey)
    var k = e.key;
    if (k === ' ') { e.preventDefault(); if (!this.state.spaceHand) this.setState({ spaceHand: true }); return; }
    if (!e.metaKey && !e.ctrlKey && !e.altKey) {
      if (k === 'v' || k === 'V') { this.setState({ tool: 'select' }); return; }
      if (k === 'h' || k === 'H') { this.setState({ tool: 'hand' }); return; }
    }
    if (this.state.mode !== 'edit') return;
    if (this.state.placing) {
      if (k === 'Escape') this.setState({ placing: null, fly: '' });
      if (k === 'Enter') { e.preventDefault(); this.placeAt(null, false); }
      return;
    }
    if (this.state.editTab === 'traffic' || this.state.editTab === 'parking' || this.state.editTab === 'ground') { this.trOnKey(e); return; }
    if (this.state.editTab === 'suggest') { if (k === 'Escape') this.setState({ sugDraft: null, sugSel: null }); return; }
    if (this.state.editTab === 'sop') return; // templates: keys must not change the map behind the panel
    if ((this.state.pastePick || this.state.pasteAt) && k === 'Escape') { this.cancelPaste(); return; }
    var list = this.selList();
    var mod = e.metaKey || e.ctrlKey, lk = String(k).toLowerCase();
    if (mod && lk === 'c' && list.length) { e.preventDefault(); this.copySel(); return; }
    if (mod && lk === 'v' && this.clip) { e.preventDefault(); this.startPastePick(); return; }
    if (mod && lk === 'd' && list.length) { e.preventDefault(); this.copySel(); this.pasteClip(); return; }
    if (k === 'Escape') { this.setState({ sel: null, extra: [] }); return; }
    if (!list.length) return;
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); this.deleteSel(); return; }
    var step = Math.max(this.state.snap || 0, 1.8) * (e.shiftKey ? 10 : 1);
    var mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[k];
    if (mv) { e.preventDefault(); this.nudge(mv[0], mv[1]); }
  }

  // AutoCAD rules: left-to-right = window (object must be fully inside),
  // right-to-left = crossing (object only has to touch the box).
  copySel() {
    var self = this, list = this.selList(), d = this.state.data;
    if (!list.length) return;
    var pick = function (t) { return list.filter(function (o) { return o.t === t; }).map(function (o) { return JSON.parse(JSON.stringify(self.findObj(o))); }); };
    var bs = pick('b'), ids = {};
    bs.forEach(function (b) { ids[b.id] = true; });
    var ks = pick('k').concat((d.skybridges || []).filter(function (k) { return ids[k.a] && ids[k.b]; }).map(function (k) { return JSON.parse(JSON.stringify(k)); }));
    var seen = {}; ks = ks.filter(function (k) { if (seen[k.id] || !ids[k.a] || !ids[k.b]) return false; seen[k.id] = true; return true; });
    if (!list.some(function (o) { return o.t !== 'k'; })) { this.setState({ clipInfo: 'A sky bridge is copied together with its two buildings. Pick those too.' }); return; }
    this.clip = { b: bs, r: pick('r'), g: pick('g'), m: pick('m'), k: ks, n: 0 };
    var n = bs.length + this.clip.r.length + this.clip.g.length + this.clip.m.length;
    this.setState({ clipInfo: n + (n === 1 ? ' object' : ' objects') + ' copied' + (ks.length ? ' with ' + ks.length + (ks.length === 1 ? ' sky bridge' : ' sky bridges') : '') + '. Paste (Ctrl/Cmd+V) lets you click where the copies go.' });
  }
  // Duplicate (Ctrl/Cmd+D): one copy right next to the original.
  pasteClip() {
    var c = this.clip;
    if (!c) return;
    c.n += 1;
    var off = 30 * c.n;
    this.pasteCopies([[off, off]], true);
  }
  // Paste (Ctrl/Cmd+V): first pick where the last copy goes, then say how many copies.
  startPastePick() {
    if (!this.clip) return;
    this.setState({ pastePick: true, pasteAt: null, clipInfo: '', setInfo: '' });
  }
  cancelPaste() { this.setState({ pastePick: false, pasteAt: null }); }
  // Middle of the copied objects' outer bounds, on the map.
  clipCenter() {
    var self = this, c = this.clip, L = Infinity, R = -Infinity, T = Infinity, B = -Infinity;
    [['b', c.b], ['r', c.r], ['g', c.g], ['m', c.m || []]].forEach(function (kv) {
      kv[1].forEach(function (it) {
        var e = self.ext(kv[0], it);
        if (kv[0] === 'g') { var gh = greenHalf(it.kind, it.s); e = { hw: gh, hd: gh }; }
        L = Math.min(L, Number(it.x) - e.hw); R = Math.max(R, Number(it.x) + e.hw);
        T = Math.min(T, Number(it.y) - e.hd); B = Math.max(B, Number(it.y) + e.hd);
      });
    });
    return isFinite(L) ? [(L + R) / 2, (T + B) / 2] : null;
  }
  // N copies spaced evenly from the original to the picked spot; the last copy is centred on the spot.
  pasteMany(nRaw) {
    var at = this.state.pasteAt, c0 = this.clipCenter();
    var n = Math.round(Number(nRaw));
    if (!at || !c0 || !isFinite(n) || n < 1) return;
    n = Math.min(n, 200);
    var offs = [];
    for (var i = 1; i <= n; i++) offs.push([(at[0] - c0[0]) * i / n, (at[1] - c0[1]) * i / n]);
    this.setState({ pastePick: false, pasteAt: null, pasteN: String(n) });
    this.pasteCopies(offs, false);
  }
  pasteCopies(offs, dupNames) {
    var c = this.clip;
    if (!c || !offs.length) return;
    var d = this.state.data, now = new Date().toISOString();
    var nb = [], nr = [], ng = [], nm = [], nk = [], known = {};
    (d.phases || []).forEach(function (p) { known[p.id] = true; }); // a copy on another map leaves the first map's budget phase behind
    offs.forEach(function (off, k) {
      var map = {};
      off = keepIn(c.b.concat(c.r, c.g, c.m || []), off[0], off[1], d.mapW, d.mapD);
      var place = function (it) { return { x: clamp(r1(Number(it.x) + off[0]), 0, d.mapW), y: clamp(r1(Number(it.y) + off[1]), 0, d.mapD) }; };
      var tag = dupNames || offs.length === 1 ? ' (copy)' : ' (copy ' + (k + 1) + ')';
      c.b.forEach(function (b) {
        var id = uid('b'); map[b.id] = id;
        nb.push(Object.assign(JSON.parse(JSON.stringify(b)), place(b), {
          id: id, code: (b.code || 'BLD') + '-COPY' + (tag === ' (copy)' ? '' : k + 1), name: (b.name || 'Building') + tag,
          parts: (b.parts || []).map(function (p) { return Object.assign({}, p, { done: [] }); }), blocked: false, blockNote: '', updatedAt: now, lock: undefined, phaseId: known[b.phaseId] ? b.phaseId : '',
          budget: { tranches: [], pos: [] },
          milestones: (b.milestones || []).map(function (m) { return Object.assign({}, m, { id: uid('m'), done: false }); })
        }));
      });
      c.r.forEach(function (r) { nr.push(Object.assign({}, r, place(r), { id: uid('r'), lock: undefined })); });
      c.g.forEach(function (g) { ng.push(Object.assign({}, g, place(g), { id: uid('g'), lock: undefined })); });
      (c.m || []).forEach(function (m) { nm.push(Object.assign({}, m, place(m), { id: uid('m'), lock: undefined, area: m.area ? Object.assign({}, m.area, { x: r1(m.area.x + off[0]), y: r1(m.area.y + off[1]) }) : undefined })); });
      c.k.forEach(function (kk) { nk.push(Object.assign({}, kk, { id: uid('k'), a: map[kk.a], b: map[kk.b] })); });
    });
    this.setData(function (dd) {
      return Object.assign({}, dd, {
        buildings: dd.buildings.concat(nb), roads: dd.roads.concat(nr), greens: dd.greens.concat(ng), movers: (dd.movers || []).concat(nm),
        skybridges: (dd.skybridges || []).concat(nk)
      });
    });
    var sel = nb.map(function (b) { return { t: 'b', id: b.id }; }).concat(nr.map(function (r) { return { t: 'r', id: r.id }; }), ng.map(function (g) { return { t: 'g', id: g.id }; }), nm.map(function (m) { return { t: 'm', id: m.id }; }));
    this.setState({ sel: sel[0] || null, extra: sel.slice(1), clipInfo: '' });
  }
  boxSelect(rc, base, cross) {
    var self = this, hits = base.slice(), nodes = [];
    try { nodes = document.querySelectorAll('.bld[data-obj], .road[data-obj], .gwrap[data-obj], .mpath[data-obj]'); } catch (err) { nodes = []; }
    var unite = function (a, r) {
      if (!r || (r.right - r.left < 0.5 && r.bottom - r.top < 0.5)) return a;
      if (!a) return { l: r.left, t: r.top, r: r.right, b: r.bottom };
      return { l: Math.min(a.l, r.left), t: Math.min(a.t, r.top), r: Math.max(a.r, r.right), b: Math.max(a.b, r.bottom) };
    };
    Array.prototype.forEach.call(nodes, function (el) {
      var raw = el.getAttribute('data-obj') || '', k = raw.indexOf(':');
      if (k < 1) return;
      var o = { t: raw.slice(0, k), id: raw.slice(k + 1) };
      if (self.isInSel(hits, o.t, o.id) || !self.findObj(o) || (self.state.mode === 'edit' && self.isLocked(o))) return;
      var box = null, parts = [];
      if (o.t === 'b') { box = unite(box, el.getBoundingClientRect()); try { parts = el.querySelectorAll('.face, .roof'); } catch (err) { parts = []; } }
      else if (o.t === 'g') { try { parts = el.querySelectorAll('.bill-in'); } catch (err) { parts = []; } }
      else box = unite(box, el.getBoundingClientRect());
      Array.prototype.forEach.call(parts, function (pe) { box = unite(box, pe.getBoundingClientRect()); });
      if (!box) return;
      var inside = box.l >= rc.l && box.r <= rc.r && box.t >= rc.t && box.b <= rc.b;
      var touch = box.l <= rc.r && box.r >= rc.l && box.t <= rc.b && box.b >= rc.t;
      if (cross ? touch : inside) hits.push(o);
    });
    this.setState({ sel: hits[0] || null, extra: hits.slice(1) });
  }
  onKeyUp(e) {
    if (e.key === ' ' && this.state.spaceHand) this.setState({ spaceHand: false });
  }

  // nearest straight road to a point, as a lane (centre, angle, length) for a car; with walk, the nearest walkway's middle for a person
  roadLane(px, py, rev, walk) {
    var best = null, bd = Infinity;
    (this.state.data.roads || []).forEach(function (r) {
      if ((r.shape || 'road') !== (walk ? 'walk' : 'road')) return;
      var a = (Number(r.ang) || 0) * Math.PI / 180, w = Number(r.w) || 100, d = Number(r.d) || 30;
      var along = w >= d ? a : a + Math.PI / 2, L = Math.max(w, d), W = Math.min(w, d);
      var dx = px - r.x, dy = py - r.y, t = dx * Math.cos(along) + dy * Math.sin(along), q = -dx * Math.sin(along) + dy * Math.cos(along);
      var dist = Math.abs(q) + Math.max(0, Math.abs(t) - L / 2);
      if (dist < bd) { bd = dist; best = { r: r, along: along, L: L, W: W }; }
    });
    if (!best) return null;
    var off = walk ? 0 : best.W / 4 * (rev ? -1 : 1); // keep right (US traffic)
    return { x: r1(best.r.x - Math.sin(best.along) * off), y: r1(best.r.y + Math.cos(best.along) * off), ang: Math.round(best.along * 180 / Math.PI), len: Math.round(best.L * 0.94) };
  }
}
