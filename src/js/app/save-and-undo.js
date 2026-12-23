class Component extends DCLogic { // one part of the app class, see src/README.md
  queueSave() {
    var self = this;
    clearTimeout(this._saveT);
    this._saveT = setTimeout(function () {
      try { window.localStorage.setItem(LS_KEY, JSON.stringify(pack(self.state.data))); } catch (e) {}
    }, 300);
  }
  setData(fn) {
    var self = this;
    this.setState(function (s) {
      var nd = fn(s.data);
      if (!nd || nd === s.data) return null;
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
    var cur = this.state.data, nd = from.pop();
    to.push(cur);
    this._hTok = null;
    var self = this, mapChanged = nd.activeMapId !== cur.activeMapId;
    var keep = this.selList().filter(function (o) {
      var arr = nd[self.listKey(o.t)] || [];
      for (var i = 0; i < arr.length; i++) if (arr[i].id === o.id) return true;
      return false;
    });
    this.setState({ data: nd, histU: this._undo.length, histR: this._redo.length, sel: mapChanged ? null : keep[0] || null, extra: mapChanged ? [] : keep.slice(1), guides: null, setDelAsk: '', confirmDelMap: false, confirmReset: false });
    this.queueSave();
    if (mapChanged) this.resetMapUi();
  }
  undo() { this.histStep(true); }
  redo() { this.histStep(false); }
  undoKey(e) {
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
    var k = String(e.key).toLowerCase();
    if (k !== 'z' && k !== 'y') return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    if (tag === 'INPUT' && !/^(checkbox|radio|button|submit|range|color)$/i.test(t.type || '')) return;
    if (this.state.mode === 'present' || this.state.modal || this.drag) return;
    e.preventDefault();
    if (k === 'y' || e.shiftKey) this.redo(); else this.undo();
  }

}
