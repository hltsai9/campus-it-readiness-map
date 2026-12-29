class Component extends DCLogic { // one part of the app class, see src/README.md
  editPhases(fn) {
    this.setData(function (d) { var nx = fn((d.phases || []).slice()); return nx ? Object.assign({}, d, { phases: nx }) : null; });
  }
  editPhase(phId, fn) {
    this.editPhases(function (list) { return list.map(function (p) { return p.id === phId ? fn(Object.assign({}, p, { tranches: (p.tranches || []).slice() })) : p; }); });
  }
  addPhase() {
    var d = this.state.data, n = (d.phases || []).length + 1, id = uid('ph'), used = {};
    (d.phases || []).forEach(function (p) { used[String(p.name || '').trim().toLowerCase()] = true; });
    while (used['phase ' + n]) n++; // PO files find their phase by its name
    this.editPhases(function (list) { return list.concat([{ id: id, name: 'Phase ' + n, leadId: '', tranches: defaultTranches() }]); });
    this.setState({ phEdit: id, listTab: 'phases' });
  }
  deletePhase(phId) {
    this.setData(function (d) {
      return Object.assign({}, d, {
        phases: (d.phases || []).filter(function (p) { return p.id !== phId; }),
        buildings: d.buildings.map(function (b) { return b.phaseId === phId ? Object.assign({}, b, { phaseId: '' }) : b; })
      });
    });
    this.setState({ phEdit: null, confirmDelPh: false });
  }
  setBuildingPhase(bid, phId) {
    this.patchObj('b', bid, { phaseId: phId || '' }, true);
  }
  editBudget(bid, fn) {
    var b = this.findObj({ t: 'b', id: bid });
    if (!b) return;
    var bg = b.budget || { tranches: [], pos: [] };
    this.patchObj('b', bid, { budget: fn({ tranches: [], pos: (bg.pos || []).slice() }) }, true);
  }

  tplSummary(b, tplById) {
    var t = b.templateId ? tplById[b.templateId] : null;
    var sig = function (sop) { return (sop.stages || []).map(function (g) { return g.id + '|' + g.name; }).join('~') + '#' + (sop.steps || []).map(function (st) { return st.id + '|' + st.name + '|' + st.stageId; }).join('~'); };
    var customized = !!t && sig(t) !== sig(b);
    return {
      tplLabel: t ? t.name : (b.templateId ? 'Template deleted' : 'No template'),
      customized: customized,
      tplNote: t ? (customized ? 'Steps customized for this building' : 'Same steps as the template') : 'Steps set up for this building only'
    };
  }

}
