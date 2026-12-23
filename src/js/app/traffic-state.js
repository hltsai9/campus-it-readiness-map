class Component extends DCLogic { // one part of the app class, see src/README.md
  // ---- traffic layer ----
  // the Traffic and Parking edit tabs share map drawing: clicks add points, round handles move them
  trTab() { return this.state.mode === 'edit' && (this.state.editTab === 'traffic' || this.state.editTab === 'parking' || this.state.editTab === 'ground'); }
  trEditable() { var s = this.state; if (this.pkTab() || this.gaTab()) return true; return s.mode === 'edit' && s.editTab === 'traffic' && (s.trView || 'cur') === 'cur' && !s.trCmp; }
  trData() { return this.state.data.traffic || emptyTraffic(); }
  trSet(fn) {
    this.setData(function (d) {
      var t = d.traffic || emptyTraffic(), nt = fn(t);
      if (!nt || nt === t) return null;
      return Object.assign({}, d, { traffic: nt });
    });
  }
  setTrOn(on) {
    this.setState({ trOn: !!on });
    try { window.localStorage.setItem(TR_KEY, on ? '1' : '0'); } catch (e) {}
  }
}
