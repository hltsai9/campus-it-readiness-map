class Component extends DCLogic { // one part of the app class, see src/README.md
  info(b, today) {
    var ord = orderSteps(b.stages, b.steps), n = ord.length;
    var parts = (b.parts && b.parts.length) ? b.parts : [{ id: 'p1', name: 'Whole building', done: [] }];
    var pinfo = parts.map(function (p) {
      var set = {}; p.done.forEach(function (id) { set[id] = true; });
      var doneN = 0, first = -1;
      ord.forEach(function (o, i) { if (set[o.st.id]) doneN++; else if (first < 0) first = i; });
      return { p: p, set: set, doneN: doneN, first: first, pct: n ? Math.round(doneN / n * 100) : 0, complete: n > 0 && doneN === n };
    });
    var doneAll = 0; pinfo.forEach(function (x) { doneAll += x.doneN; });
    var pct = n ? Math.round(pinfo.reduce(function (a, x) { return a + x.pct; }, 0) / pinfo.length) : 0;
    var allDone = n > 0 && pinfo.every(function (x) { return x.complete; });
    var status = allDone ? 'ready' : b.blocked ? 'blocked' : doneAll > 0 ? 'progress' : 'none';
    var lead = null; pinfo.forEach(function (x) { if (!lead && !x.complete) lead = x; });
    var first = lead ? lead.first : -1;
    pinfo.forEach(function (x) {
      x.status = x.complete ? 'ready' : (x === lead && b.blocked) ? 'blocked' : x.doneN > 0 ? 'progress' : 'none';
      x.stage = x.first >= 0 ? ord[x.first].stage.name : '';
    });
    var stageProg = (b.stages || []).map(function (sg) {
      var ids = ord.filter(function (o) { return o.stage.id === sg.id; }).map(function (o) { return o.st.id; });
      var dn = 0; pinfo.forEach(function (x) { ids.forEach(function (id) { if (x.set[id]) dn++; }); });
      var tot = ids.length * pinfo.length;
      return { id: sg.id, name: sg.name, done: dn, total: tot, pct: tot ? Math.round(dn / tot * 100) : 0 };
    });
    var overdue = !!(b.target && b.target < today && status !== 'ready');
    var byId = {}; ord.forEach(function (o) { byId[o.st.id] = o; });
    var split = pinfo.length > 1;
    var ms = (b.milestones || []).map(function (m) {
      var o = m.stepId ? byId[m.stepId] : null;
      var reached = o ? pinfo.every(function (x) { return !!x.set[m.stepId]; }) : !!m.done;
      return { m: m, linked: !!o, num: o ? o.num : '', stepName: o ? o.st.name : '', reached: reached, late: !reached && !!m.date && m.date < today };
    }).sort(function (a, c) { return (a.m.date || '9999') < (c.m.date || '9999') ? -1 : (a.m.date || '9999') > (c.m.date || '9999') ? 1 : 0; });
    var nextMs = null, lateN = 0;
    ms.forEach(function (x) { if (!x.reached) { if (!nextMs) nextMs = x; if (x.late) lateN++; } });
    return { b: b, ord: ord, n: n, parts: pinfo, split: split, doneN: doneAll, pct: pct, status: status, first: first,
      curStage: first >= 0 ? ord[first].stage.name : '', stuckAt: first >= 0 ? ord[first] : null,
      stageProg: stageProg, overdue: overdue, ms: ms, nextMs: nextMs, lateMs: lateN };
  }

  // Money and progress for one phase, from the infos of its member buildings
  phaseInfo(ph, infos, today) {
    var members = infos.filter(function (it) { return it.b.phaseId === ph.id && !it.b.nonIT; });
    var lead = null;
    members.forEach(function (it) { if (!lead && it.b.id === ph.leadId) lead = it; });
    var leadPicked = !!lead;
    if (!lead) members.forEach(function (it) { if (!lead && it.b.type === 'Fab') lead = it; });
    if (!lead) lead = members[0] || null;
    var leadById = {}; if (lead) lead.ord.forEach(function (o) { leadById[o.st.id] = o; });
    var planned = 0, received = 0, recN = 0, overdue = [], early = [], committed = 0, paid = 0;
    var tr = (ph.tranches || []).map(function (t, i) {
      var g = t.gateStepId && leadById[t.gateStepId] ? leadById[t.gateStepId] : null;
      var reached = g ? lead.parts.every(function (x) { return !!x.set[t.gateStepId]; }) : false;
      var due = !g && lead && lead.b.target ? addMonthsStr(lead.b.target, -t.months) : '';
      planned += t.amount;
      if (t.received) { received += t.amount; recN++; }
      var late = !t.received && (g ? reached : (!!due && due < today));
      var isEarly = !!t.received && !!g && !reached;
      var x = { t: t, i: i, label: 'T' + (i + 1), gate: g, gateName: g ? g.st.name : '', reached: reached, due: due, late: late, early: isEarly };
      if (late) overdue.push(x);
      if (isEarly) early.push(x);
      return x;
    });
    var ready = 0, nR = 0;
    members.forEach(function (it) {
      ((it.b.budget || {}).pos || []).forEach(function (o) { committed += o.amount; paid += Math.min(o.paid, o.amount); });
      var ids = it.ord.filter(function (o) { return BUILD_STAGE.test(o.stage.id) || BUILD_STAGE.test(o.stage.name); }).map(function (o) { return o.st.id; });
      if (!ids.length) ids = it.ord.map(function (o) { return o.st.id; });
      if (!ids.length) return;
      var dn = 0; it.parts.forEach(function (x) { ids.forEach(function (id) { if (x.set[id]) dn++; }); });
      ready += dn / (ids.length * it.parts.length); nR++;
    });
    var buildReady = nR ? Math.round(ready / nR * 100) : 0;
    var usedPct = planned > 0 ? Math.round(committed / planned * 100) : 0;
    var next = null; tr.forEach(function (x) { if (!next && !x.t.received) next = x; });
    var budSteps = lead ? lead.ord.filter(function (o) { return BUD_STAGE.test(o.stage.id) || BUD_STAGE.test(o.stage.name); }) : [];
    var budgetGap = recN > 0 && budSteps.length > 0 && !budSteps.every(function (o) { return lead.parts.every(function (x) { return !!x.set[o.st.id]; }); });
    var fabs = members.filter(function (it) { return it.b.type === 'Fab'; }).length;
    return {
      ph: ph, members: members, lead: lead, leadPicked: leadPicked, fabs: fabs, tranches: tr, planned: planned, received: received, recN: recN, n: tr.length,
      overdue: overdue, early: early, committed: committed, paid: paid, buildReady: buildReady, usedPct: usedPct,
      execPct: received > 0 ? Math.round(committed / received * 100) : 0,
      any: planned > 0 || committed > 0, over: committed > 0 && committed > received,
      ahead: planned > 0 && committed > 0 && usedPct > buildReady + 10,
      idle: received > 0 && (received - committed) / received >= 0.25, unspent: received - committed,
      next: next, budgetGap: budgetGap
    };
  }
  phaseFor(b, today) {
    var d = this.state.data, ph = null, self = this;
    (d.phases || []).forEach(function (p) { if (p.id === b.phaseId) ph = p; });
    if (!ph) return null;
    var infos = d.buildings.filter(function (x) { return x.phaseId === ph.id; }).map(function (x) { return self.info(x, today); });
    return this.phaseInfo(ph, infos, today);
  }
  // A building's budget: the money of its phase, plus its own purchase orders
  budgetInfo(b, today, pi) {
    var own = 0, ownPaid = 0;
    ((b.budget || {}).pos || []).forEach(function (o) { own += o.amount; ownPaid += Math.min(o.paid, o.amount); });
    if (pi === undefined) pi = this.phaseFor(b, today);
    if (!pi) return { planned: 0, received: 0, committed: own, paid: ownPaid, tranches: [], overdue: [], early: [], recN: 0, n: 0, over: own > 0, any: own > 0, ownCommitted: own, ownPaid: ownPaid, phase: null, shared: 0, usedPct: 0, buildReady: 0 };
    return { planned: pi.planned, received: pi.received, committed: pi.committed, paid: pi.paid, tranches: pi.tranches, overdue: pi.overdue, early: pi.early,
      recN: pi.recN, n: pi.n, over: pi.over, any: pi.any, ownCommitted: own, ownPaid: ownPaid, phase: pi, shared: pi.members.length, usedPct: pi.usedPct, buildReady: pi.buildReady };
  }
}
