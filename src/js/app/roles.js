class Component extends DCLogic { // one part of the app class, see src/README.md
  // ---- who is using the page (see js/roles.js) ----
  can(what) { return !!(ROLE_CAN[this.state.role] || {})[what]; }
  // The team whose work this browser is doing, or '' for a viewer and an admin
  team() { return TEAMS.hasOwnProperty(this.state.role) ? this.state.role : ''; }
  // What of a change this role may make. Every edit goes through setData, so nothing slips past here.
  roleAllows(prev, next) {
    if (this.can('map')) return next;
    return this.team() ? teamOnly(this.team(), prev, next) : null;
  }
  setRole(r) {
    r = roleFrom(r);
    if (!r || r === this.state.role) return;
    try { window.localStorage.setItem(ROLE_KEY, r); } catch (e) {}
    this.saveNow();
    // Undo starts fresh, so nobody undoes work that their role can't do.
    this._undo = []; this._redo = [];
    var s = this.state, can = ROLE_CAN[r], was = s.role, sug = s.editTab === 'suggest', out = s.mode === 'edit' && !can.layers && !sug;
    var self = this, t0 = this.team();
    // A team member who looks in as Admin and comes back keeps their unsent work: only what was changed as Admin counts as the map's
    if (can.map && t0) this._asTeam = { team: t0, maps: pack(s.data).maps };
    var back = this._asTeam && this._asTeam.team === r && was === 'admin' ? this._asTeam.maps : null;
    this.setState({ role: r, histU: 0, histR: 0, sel: null, extra: [], placing: null, fly: '', modal: null, stepEdit: false, msEdit: false, budEdit: false, phEdit: null, poUp: null, showTplPick: false,
      inSel: [], inPlace: null, inDraft: null, inFly: '', inV: null, trTool: null, trDraft: null, trSel: null, mode: out ? 'present' : s.mode, editTab: s.mode === 'edit' && !can.map && !sug && s.editTab !== 'parking' ? 'traffic' : s.editTab }, function () {
      if (back) self.baseSkip(r, back); else self.baseKeep(was === 'admin'); // what an admin did here is part of the map, not of the team's work
      if (can.track && !can.map) self.setMode('track'); // the budget and construction teams work there
      if (can.inside && !can.map && self.state.mode !== 'inside') self.setMode('inside'); // and the operation team there
    });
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
