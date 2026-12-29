class Component extends DCLogic { // one part of the app class, see src/README.md
  // A milestone whose step goes away is from then on marked by hand, and stays reached if it was
  freeMs(b, keep) {
    return (b.milestones || []).map(function (m) { return !m.stepId || keep[m.stepId] ? m : Object.assign({}, m, { stepId: '', done: (b.parts || []).length > 0 && b.parts.every(function (p) { return p.done.indexOf(m.stepId) >= 0; }) }); });
  }
  // owner = { k: 't', id } for a template, { k: 'b', id } for a building on the open map
  // fn receives { stages, steps } and returns the new pair
  mutateSop(owner, fn) {
    var self = this;
    if (owner.k === 't') {
      this.setData(function (d) { return Object.assign({}, d, { templates: d.templates.map(function (t) { return t.id === owner.id ? Object.assign({}, t, fn({ stages: t.stages || [], steps: t.steps || [] })) : t; }) }); });
    } else {
      this.setData(function (d) {
        return Object.assign({}, d, { buildings: d.buildings.map(function (b) {
          if (b.id !== owner.id) return b;
          var ns = fn({ stages: b.stages || [], steps: b.steps || [] }), keep = {};
          ns.steps.forEach(function (st) { keep[st.id] = true; });
          return Object.assign({}, b, ns, { milestones: self.freeMs(b, keep), parts: (b.parts || []).map(function (p) { return Object.assign({}, p, { done: p.done.filter(function (x) { return keep[x]; }) }); }), updatedAt: new Date().toISOString() });
        }) });
      });
    }
  }
  mutateSteps(owner, fn) { this.mutateSop(owner, function (sop) { return { stages: sop.stages, steps: fn(sop.steps) }; }); }
  renameStep(owner, id, name) { this.mutateSteps(owner, function (ss) { return ss.map(function (st) { return st.id === id ? Object.assign({}, st, { name: name }) : st; }); }); }
  editLinks(owner, stepId, fn) { this.mutateSteps(owner, function (ss) { return ss.map(function (st) { return st.id === stepId ? Object.assign({}, st, { links: fn(st.links || []) }) : st; }); }); }
  addLink(owner, stepId) { this.editLinks(owner, stepId, function (ls) { return ls.concat([{ id: uid('l'), label: '', url: '' }]); }); }
  setLink(owner, stepId, linkId, patch) { this.editLinks(owner, stepId, function (ls) { return ls.map(function (l) { return l.id === linkId ? Object.assign({}, l, patch) : l; }); }); }
  removeLink(owner, stepId, linkId) { this.editLinks(owner, stepId, function (ls) { return ls.filter(function (l) { return l.id !== linkId; }); }); }
  moveStep(owner, id, dir) {
    this.mutateSteps(owner, function (ss) {
      var arr = ss.slice(), i = arr.findIndex(function (st) { return st.id === id; });
      if (i < 0) return ss;
      var j = i + dir;
      while (j >= 0 && j < arr.length && arr[j].stageId !== arr[i].stageId) j += dir;
      if (j < 0 || j >= arr.length) return ss;
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      return arr;
    });
  }
  removeStep(owner, id) { this.mutateSteps(owner, function (ss) { return ss.filter(function (st) { return st.id !== id; }); }); }
  addStep(owner, stageId) { this.mutateSteps(owner, function (ss) { return ss.concat([{ id: uid('s'), name: 'New step', links: [], stageId: stageId }]); }); }
  addStage(owner) { this.mutateSop(owner, function (sop) { return { stages: sop.stages.concat([{ id: uid('st'), name: 'New stage' }]), steps: sop.steps }; }); }
  renameStage(owner, id, name) { this.mutateSop(owner, function (sop) { return { stages: sop.stages.map(function (g) { return g.id === id ? Object.assign({}, g, { name: name }) : g; }), steps: sop.steps }; }); }
  moveStage(owner, id, dir) {
    this.mutateSop(owner, function (sop) {
      var arr = sop.stages.slice(), i = arr.findIndex(function (g) { return g.id === id; }), j = i + dir;
      if (i < 0 || j < 0 || j >= arr.length) return sop;
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      return { stages: arr, steps: sop.steps };
    });
  }
  removeStage(owner, id) { this.mutateSop(owner, function (sop) { return { stages: sop.stages.filter(function (g) { return g.id !== id; }), steps: sop.steps.filter(function (st) { return st.stageId !== id; }) }; }); }

  // templates
  addTemplate(dupId) {
    var d = this.state.data, src = null;
    d.templates.forEach(function (t) { if (t.id === dupId) src = t; });
    var nt = src ? { id: uid('t'), name: src.name + ' (copy)', stages: JSON.parse(JSON.stringify(src.stages || [])), steps: JSON.parse(JSON.stringify(src.steps)) }
      : { id: uid('t'), name: 'New template', stages: DEFAULT_STAGES.map(function (x) { return { id: uid('st'), name: x[1] }; }), steps: [] };
    this.setData(function (dd) { return Object.assign({}, dd, { templates: dd.templates.concat([nt]) }); });
    this.setState({ tplSel: nt.id, confirmDelTpl: false });
  }
  renameTemplate(id, name) { this.setData(function (d) { return Object.assign({}, d, { templates: d.templates.map(function (t) { return t.id === id ? Object.assign({}, t, { name: name }) : t; }) }); }); }
  deleteTemplate(id) {
    this.setData(function (d) { return Object.assign({}, d, { templates: d.templates.filter(function (t) { return t.id !== id; }) }); });
    this.setState({ tplSel: null, confirmDelTpl: false });
  }
  editMs(bid, fn) {
    var b = this.findObj({ t: 'b', id: bid });
    if (!b) return;
    this.patchObj('b', bid, { milestones: fn(b.milestones || []) }, true);
  }
  applyTemplate(bid, tplId) {
    var self = this, d = this.state.data, tpl = null;
    d.templates.forEach(function (t) { if (t.id === tplId) tpl = t; });
    var steps = tpl ? JSON.parse(JSON.stringify(tpl.steps)) : [];
    var stages = tpl ? JSON.parse(JSON.stringify(tpl.stages || [])) : DEFAULT_STAGES.map(function (x) { return { id: uid('st'), name: x[1] }; });
    this.setData(function (dd) {
      return Object.assign({}, dd, { buildings: dd.buildings.map(function (b) {
        if (b.id !== bid) return b;
        var keep = {}; steps.forEach(function (st) { keep[st.id] = true; });
        return Object.assign({}, b, { templateId: tpl ? tpl.id : '', stages: stages, steps: steps, milestones: self.freeMs(b, keep), parts: (b.parts || []).map(function (p) { return Object.assign({}, p, { done: p.done.filter(function (x) { return keep[x]; }) }); }), updatedAt: new Date().toISOString() });
      }) });
    });
    this.setState({ showTplPick: false });
  }

}
