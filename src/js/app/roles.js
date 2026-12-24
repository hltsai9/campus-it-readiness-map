class Component extends DCLogic { // one part of the app class, see src/README.md
  // ---- who is using the page (see js/roles.js) ----
  can(what) { return !!(ROLE_CAN[this.state.role] || {})[what]; }
  // What of a change this role may make. Every edit goes through setData, so nothing slips past here.
  roleAllows(prev, next) {
    if (this.can('map')) return next;
    if (!this.can('layers') || (next.traffic === prev.traffic && next.parking === prev.parking)) return null;
    return Object.assign({}, prev, { traffic: next.traffic, parking: next.parking });
  }
  setRole(r) {
    r = roleFrom(r);
    if (!r || r === this.state.role) return;
    try { window.localStorage.setItem(ROLE_KEY, r); } catch (e) {}
    this.saveNow();
    // Undo starts fresh, so nobody undoes work that their role can't do.
    this._undo = []; this._redo = [];
    var s = this.state, can = ROLE_CAN[r], sug = s.editTab === 'suggest', out = s.mode === 'edit' && !can.layers && !sug;
    var self = this;
    this.setState({ role: r, histU: 0, histR: 0, sel: null, extra: [], placing: null, fly: '', modal: null, stepEdit: false, msEdit: false, budEdit: false, phEdit: null, poUp: null, showTplPick: false,
      trTool: null, trDraft: null, trSel: null, mode: out ? 'present' : s.mode, editTab: s.mode === 'edit' && !can.map && !sug && s.editTab !== 'parking' ? 'traffic' : s.editTab }, function () { if (r === 'security') self.baseKeep(); });
  }
  // The two editing areas: the map itself, and the traffic and parking layers on top of it.
  // And suggestions, which anyone may make.
  area() { var t = this.state.editTab; return t === 'suggest' ? 'suggest' : t === 'traffic' || t === 'parking' ? 'layers' : 'map'; }
  goArea(a) {
    if (a !== 'suggest' && !this.can(a)) return;
    this.setState({ editTab: a === 'layers' ? 'traffic' : a === 'suggest' ? 'suggest' : 'layout', trTool: null, trDraft: null, trSel: null, sugDraft: null, sel: null, extra: [], fileMsg: '', fileErr: '' });
    this.setMode('edit', a);
  }
}
