class Component extends DCLogic { // one part of the app class, see src/README.md
  queueSave() {
    var self = this;
    this._dirty = true;
    clearTimeout(this._saveT);
    this._saveT = setTimeout(function () { self.saveNow(); }, 300);
  }
  saveNow() {
    clearTimeout(this._saveT);
    if (!this._dirty) return;
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify(pack(this.state.data)));
      this._dirty = false;
      copySave();
      this.setState({ saveBad: false, savedAt: Date.now() });
    } catch (e) { if (!this.state.saveBad) this.setState({ saveBad: true }); } // storage is full or blocked: the page says so
  }
  // The page was opened from disk and localStorage had an older copy (see js/disk-copy.js)
  takeCopy(items) {
    var n = null, cur = this.state.data;
    if (this._dirty) return;
    try { n = normalize(JSON.parse(items[LS_KEY])); } catch (e) { n = null; }
    if (n) {
      var p = pack(n);
      // after a start that didn't finish, stay on the small map that was opened
      if (this._safeStart && p.maps.some(function (m) { return m.id === cur.activeMapId; })) p.activeMapId = cur.activeMapId;
      this.setState({ data: unpack(p) });
    }
    this.setState({ sug: this.sugLoad() });
  }
  takeOtherTab(text) {
    if (document.hidden) { this._tabText = text; return; } // nobody looks: taken over when this tab is looked at again, so open tabs don't slow the one in use
    this._tabText = null;
    if (this._dirty || this.drag) return; // this tab has the newer change, and saves it in a moment
    var n = null, cur = this.state.data;
    try { n = normalize(JSON.parse(text)); } catch (e) { n = null; }
    if (!n) return;
    var p = pack(n), same = function (x) { x = pack(normalize(Object.assign({}, x, { activeMapId: x.maps[0].id }))); return JSON.stringify([x.maps, x.templates, x.objSets]); };
    if (p.maps.some(function (m) { return m.id === cur.activeMapId; })) p.activeMapId = cur.activeMapId;
    if (same(p) === same(pack(cur))) return; // only another map was opened there
    this._undo = []; this._redo = [];
    this.setState({ data: unpack(p), histU: 0, histR: 0, sel: null, extra: [], toast: 'Updated with the changes from your other tab.' });
  }
  setData(fn) {
    var self = this;
    this.setState(function (s) {
      var nd = fn(s.data);
      if (!nd || nd === s.data) return null;
      nd = self.roleAllows(s.data, nd);
      if (!nd) return null;
      var h = self.histNote(s.data);
      return Object.assign({ data: Object.assign({}, nd, { updatedAt: new Date().toISOString() }) }, h);
    });
    this.queueSave();
  }

  // ---- undo / redo ----
  // Every change to the map data goes through setData, which keeps the data as it was before.
  // One drag, one text box being typed in, or several changes made by one click count as one step.
  histNote(prev, force) {
    var ae = typeof document !== 'undefined' ? document.activeElement : null;
    var typing = ae && (ae.tagName === 'TEXTAREA' || (ae.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|file)$/i.test(ae.type || ''))) ? ae : null;
    var tok = this.drag && this.drag.moved ? this.drag : typing;
    if (this._hTick || (tok && tok === this._hTok)) { this._hTok = tok; return null; }
    var self = this;
    this._hTick = true;
    setTimeout(function () { self._hTick = false; }, 0);
    this._hTok = tok;
    this._undo.push(prev);
    if (this._undo.length > 100) this._undo.shift();
    this._redo = [];
    return { histU: this._undo.length, histR: 0 };
  }
  // For changes that replace the data without setData (reset, import, adding or deleting a map tab).
  histPush() {
    this._hTick = false; this._hTok = null;
    var h = this.histNote(this.state.data);
    if (h) this.setState(h);
  }
  histStep(back) {
    var from = back ? this._undo : this._redo, to = back ? this._redo : this._undo;
    if (!from.length) return;
    var cur = this.state.data, nd = from[from.length - 1];
    // A step on the campus isn't seen from inside a building, and the other way round: say so
    var inB = this.state.mode === 'inside' ? this.state.inB : null, by = {}, where = null, jump = {};
    if (nd.activeMapId === cur.activeMapId && nd.buildings !== cur.buildings) { cur.buildings.forEach(function (b) { by[b.id] = b; }); nd.buildings.forEach(function (b) { if (by[b.id] && by[b.id].inside !== b.inside) where = [b, by[b.id]]; }); }
    if (inB && !(where && where[0].id === inB)) { this.setState({ toast: 'The next step to ' + (back ? 'undo' : 'redo') + ' is ' + (where ? 'inside ' + bName(where[0]) : 'on the campus map') + '. Go there first.' }); return; }
    if (inB) {
      var js = function (l) { var o = {}; (l || []).forEach(function (i) { o[i.id] = i; }); return o; }, p = js(where[0].inside), q = js(where[1].inside), fl = [];
      Object.keys(p).concat(Object.keys(q)).forEach(function (id) { if (p[id] !== q[id]) fl.push((p[id] || q[id]).f); });
      if (fl.length && fl.indexOf(this.state.inF) < 0) jump = { inF: fl[0], inSel: [] };
    } else if (where && !(this.state.mode === 'inside')) jump = { toast: (back ? 'Undid' : 'Redid') + ' a change inside ' + bName(where[0]) + '.' };
    from.pop();
    to.push(cur);
    this._hTok = null;
    var self = this, mapChanged = nd.activeMapId !== cur.activeMapId;
    var keep = this.selList().filter(function (o) {
      var arr = nd[self.listKey(o.t)] || [];
      for (var i = 0; i < arr.length; i++) if (arr[i].id === o.id) return true;
      return false;
    });
    this.setState(Object.assign({ data: nd, histU: this._undo.length, histR: this._redo.length, sel: mapChanged ? null : keep[0] || null, extra: mapChanged ? [] : keep.slice(1), setDelAsk: '', confirmDelMap: false, confirmReset: false }, jump));
    this.queueSave();
    if (mapChanged) this.resetMapUi();
  }
  undo() { this.slideEnd(this.drag); this.histStep(true); }
  redo() { this.histStep(false); }
  undoKey(e) {
    if (e.key === 'Escape' && this.state.modal) { this.setState({ modal: null, layIn: null, openP: null }); this.nextFile(); return; }
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
    var k = String(e.key).toLowerCase();
    if (k !== 'z' && k !== 'y') return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    if (tag === 'INPUT' && !/^(checkbox|radio|button|submit|range|color)$/i.test(t.type || '')) return;
    if (this.state.mode === 'present' || !this.can(this.state.mode === 'track' ? 'track' : this.state.mode === 'inside' ? 'inside' : 'layers') || (this.state.mode === 'edit' && this.area() === 'suggest') || this.state.modal || this.drag) return;
    e.preventDefault();
    if (k === 'y' || e.shiftKey) this.redo(); else this.undo();
  }

}
