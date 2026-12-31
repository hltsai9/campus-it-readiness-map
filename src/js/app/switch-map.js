class Component extends DCLogic { // one part of the app class, see src/README.md
  resetMapUi() {
    var self = this;
    this.zcEnd(); this.followStop();
    this.setState({ carBox: null, inB: null, inSel: [], inPlace: null, inDraft: null, sel: null, extra: [], filter: null, confirmDelMap: false, pastePick: false, pasteAt: null, trTool: null, trDraft: null, trSel: null, trView: 'cur', trCmp: '', trHide: {}, pkFor: '', pkHide: {}, placing: null, fly: '', szDraft: null, sugDraft: null, sugSel: null, sugAsk: '' });
    requestAnimationFrame(function () { if (self.state.mode !== 'present' || !self.introPlay()) self.fitView(null, true); }); // at once: another map, so there is nothing to keep in sight on the way
  }
  switchMap(id, sure) {
    var d = this.state.data;
    if (id === d.activeMapId) return;
    var p = pack(d), tm = p.maps.filter(function (m) { return m.id === id; })[0];
    if (!sure && tm && isTouchDev() && isBigMap(tm.mapW, tm.mapD)) { this.setState({ bigAsk: { id: id, name: tm.name, w: Math.round(tm.mapW / U_PER_M), d: Math.round(tm.mapD / U_PER_M), n: (tm.buildings || []).length + (tm.roads || []).length } }); return; }
    p.activeMapId = id;
    this.markOpening(id);
    this.setState({ data: unpack(p), lookNote: false, openNote: '', bigAsk: null });
    this.queueSave();
    this.resetMapUi();
  }
}
