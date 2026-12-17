// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.
import { buildingInfo, phaseInfo } from '../../domain/progress';
import { buildingPoMoney, parsePoBuildings, poBuildingsText } from '../../domain/funding';
import { defaultTranches } from '../../domain/budget';
import { money, uid } from '../../domain/format';
import { PO_COLS, csvCell, parseCsv, parseMoney, parsePaid, poColKey, saveText } from '../../domain/poCsv';

export class BudgetActions {
  info(b, today) { return buildingInfo(b, today); }
  phaseInfo(ph, infos, today) { return phaseInfo(ph, infos, today, this.state.data.pos); }
  // One funding phase of a building (the first one unless phId names another)
  phaseFor(b, today, phId) {
    var d = this.state.data, ph = null, self = this, id = phId || (b.phaseIds || [])[0];
    (d.phases || []).forEach(function (p) { if (p.id === id) ph = p; });
    if (!ph) return null;
    var infos = d.buildings.filter(function (x) { return (x.phaseIds || []).indexOf(ph.id) >= 0; }).map(function (x) { return self.info(x, today); });
    return this.phaseInfo(ph, infos, today);
  }
  // A building's budget: the money of the phases that fund it, plus its share of the POs that serve it.
  // pis: the phase infos to count (all of the building's phases when left out).
  budgetInfo(b, today, pis) {
    var self = this;
    var pm = buildingPoMoney(this.state.data.pos || [], b.id), own = pm.committed, ownPaid = pm.paid;
    if (pis === undefined) pis = (b.phaseIds || []).map(function (id) { return self.phaseFor(b, today, id); });
    if (!Array.isArray(pis)) pis = pis ? [pis] : [];
    pis = pis.filter(Boolean);
    if (!pis.length) return { planned: 0, received: 0, committed: own, paid: ownPaid, tranches: [], overdue: [], early: [], recN: 0, n: 0, over: own > 0, any: own > 0, ownCommitted: own, ownPaid: ownPaid, phase: null, phases: [], shared: 0, usedPct: 0, buildReady: 0 };
    if (pis.length === 1) {
      var pi = pis[0];
      return { planned: pi.planned, received: pi.received, committed: pi.committed, paid: pi.paid, tranches: pi.tranches, overdue: pi.overdue, early: pi.early,
        recN: pi.recN, n: pi.n, over: pi.over, any: pi.any, ownCommitted: own, ownPaid: ownPaid, phase: pi, phases: pis, shared: pi.members.length, usedPct: pi.usedPct, buildReady: pi.buildReady };
    }
    // Several phases fund this building: add them up. Tranche labels name their phase.
    var sum = function (k) { return pis.reduce(function (a, p) { return a + p[k]; }, 0); };
    var named = function (k) { return [].concat.apply([], pis.map(function (p) { return p[k].map(function (x) { return Object.assign({}, x, { label: p.ph.name + ' ' + x.label }); }); })); };
    var planned = sum('planned'), received = sum('received'), committed = sum('committed');
    return { planned: planned, received: received, committed: committed, paid: sum('paid'), tranches: named('tranches'), overdue: named('overdue'), early: named('early'),
      recN: sum('recN'), n: sum('n'), over: committed > 0 && committed > received, any: pis.some(function (p) { return p.any; }), ownCommitted: own, ownPaid: ownPaid,
      phase: pis[0], phases: pis, shared: pis[0].members.length, usedPct: planned > 0 ? Math.round(committed / planned * 100) : 0,
      buildReady: Math.round(sum('buildReady') / pis.length) };
  }
  // PO upload for one phase: read the file, then show what would change until Apply
  readPoFile(phId, file) {
    var self = this;
    if (!file) return;
    var rd = new FileReader();
    rd.onload = function () { self.setState({ poUp: { phId: phId, fileName: file.name, text: String(rd.result || ''), removeMissing: false, done: '' } }); };
    rd.onerror = function () { self.setState({ poUp: { phId: phId, fileName: file.name, text: '', err: 'This file could not be read.', removeMissing: false, done: '' } }); };
    rd.readAsText(file);
  }
  poPlan(ph, up) {
    var d = this.state.data;
    var rows = parseCsv(up.text);
    if (up.err) return { err: up.err };
    if (rows.length < 1) return { err: 'The file is empty.' };
    var head = rows[0].map(poColKey), col = {};
    head.forEach(function (k, i) { if (k && col[k] === undefined) col[k] = i; });
    if (col.ref === undefined) return { err: 'No PO / PR number column was found. The first row needs column names, like the template.' };
    if (col.building === undefined) return { err: 'No Building column was found. The first row needs column names, like the template.' };
    if (col.amount === undefined) return { err: 'No Amount column was found. The first row needs column names, like the template.' };
    var byCode = {}, byId = {};
    d.buildings.forEach(function (b) { byId[b.id] = b; if (b.code) byCode[b.code.trim().toLowerCase()] = byCode[b.code.trim().toLowerCase()] || b; });
    d.buildings.forEach(function (b) { var k = String(b.name || '').trim().toLowerCase(); if (k && !byCode[k]) byCode[k] = b; });
    var nameOf = function (id) { var b = byId[id]; return b ? (b.code || b.name) : id; };
    // POs belong to the phase that pays them, so the phase's own POs are what this file updates
    var existing = {};
    (d.pos || []).forEach(function (o) { if (o.phaseId !== ph.id) return; var k = String(o.ref || '').trim().toLowerCase(); if (k) existing[k] = o; });
    var get = function (r, k) { return col[k] === undefined ? '' : String(r[col[k]] == null ? '' : r[col[k]]).trim(); };
    var keep = {}, adds = [], updates = [], flagged = [], other = 0, otherNames = {}, same = 0;
    rows.slice(1).forEach(function (r, i) {
      var line = i + 2, phTxt = get(r, 'phase');
      if (phTxt && phTxt.toLowerCase() !== String(ph.name || '').trim().toLowerCase()) { other++; otherNames[phTxt] = true; return; }
      var ref = get(r, 'ref'), bTxt = get(r, 'building');
      if (!ref) { flagged.push({ line: line, text: 'No PO / PR number, so this row was left out.' }); return; }
      var cells = parsePoBuildings(bTxt), bl = [], bad = '';
      if (!cells.length) bad = ref + ': the Building cell is blank.';
      cells.forEach(function (c) {
        if (bad) return;
        var b = byCode[c.key];
        if (!b) { bad = ref + ': building "' + c.key + '" is not on this map.'; return; }
        if ((b.phaseIds || []).indexOf(ph.id) < 0 || b.nonIT) { bad = ref + ': ' + (b.code || b.name) + ' is not in ' + ph.name + '. Add it to this phase first, then upload again.'; return; }
        if (!bl.some(function (x) { return x.id === b.id; })) bl.push({ id: b.id, share: c.share });
      });
      if (bad) { flagged.push({ line: line, text: bad }); return; }
      var amt = parseMoney(get(r, 'amount')), pd = parsePaid(get(r, 'paid'), amt);
      if (!isFinite(amt) || amt < 0) { flagged.push({ line: line, text: ref + ': the amount "' + get(r, 'amount') + '" is not a number.' }); return; }
      if (!isFinite(pd) || pd < 0) { flagged.push({ line: line, text: ref + ': Paid "' + get(r, 'paid') + '" should be an amount, a percent, or yes / no.' }); return; }
      var shareSum = bl.reduce(function (a, x) { return a + (x.share || 0); }, 0);
      if (shareSum > 100.5) flagged.push({ line: line, text: ref + ': the building shares add up to ' + Math.round(shareSum) + '%. They are used as given.' });
      var key = ref.toLowerCase();
      if (keep[key]) flagged.push({ line: line, text: ref + ' appears more than once. The last row is used.' });
      var po = { ref: ref, desc: get(r, 'desc'), amount: amt, paid: pd, source: get(r, 'source'), owner: get(r, 'owner'), supplier: get(r, 'supplier'), notes: get(r, 'notes'), phaseId: ph.id, buildings: bl };
      keep[key] = { b: byId[bl[0].id], po: po, ex: existing[key], line: line, where: poBuildingsText(po, nameOf) };
    });
    Object.keys(keep).forEach(function (k) {
      var x = keep[k];
      if (!x.ex) { adds.push(x); return; }
      var o = x.ex, ch = [];
      var was = poBuildingsText(o, nameOf);
      if (was !== x.where) ch.push('buildings ' + (was || 'none') + ' → ' + x.where);
      if (o.amount !== x.po.amount) ch.push('amount ' + money(o.amount, true) + ' → ' + money(x.po.amount, true));
      if (o.paid !== x.po.paid) ch.push('paid ' + money(o.paid, true) + ' → ' + money(x.po.paid, true));
      ['desc', 'source', 'owner', 'supplier', 'notes'].forEach(function (f) { if (String(o[f] || '') !== x.po[f]) ch.push({ desc: 'description', source: 'source', owner: 'owner', supplier: 'supplier', notes: 'notes' }[f] + ' changed'); });
      if (!ch.length) { same++; x.unchanged = true; return; }
      x.changes = ch; updates.push(x);
    });
    var removes = [];
    Object.keys(existing).forEach(function (k) { if (!keep[k]) removes.push({ o: existing[k], where: poBuildingsText(existing[k], nameOf) }); });
    (d.pos || []).forEach(function (o) { if (o.phaseId === ph.id && !String(o.ref || '').trim()) removes.push({ o: o, where: poBuildingsText(o, nameOf) }); });
    return { adds: adds, updates: updates, removes: removes, flagged: flagged, other: other, otherNames: Object.keys(otherNames), same: same, keep: keep };
  }
  applyPoPlan(ph) {
    var up = this.state.poUp;
    if (!up || up.phId !== ph.id) return;
    var plan = this.poPlan(ph, up);
    if (plan.err) return;
    var rm = !!up.removeMissing, keep = plan.keep;
    var nAdd = plan.adds.length, nUpd = plan.updates.length, nRm = rm ? plan.removes.length : 0;
    this.setData(function (d) {
      var pos = (d.pos || []).filter(function (o) {
        if (o.phaseId !== ph.id) return true;
        var k = String(o.ref || '').trim().toLowerCase(), x = k ? keep[k] : null;
        if (x && !x.unchanged) return false;
        if (!x && rm) return false;
        return true;
      });
      Object.keys(keep).forEach(function (k) { var x = keep[k]; if (x.unchanged) return; pos.push(Object.assign({ id: x.ex ? x.ex.id : uid('po') }, x.po)); });
      return Object.assign({}, d, { pos: pos });
    });
    var parts = [];
    if (nAdd) parts.push('added ' + nAdd);
    if (nUpd) parts.push('updated ' + nUpd);
    if (nRm) parts.push('removed ' + nRm);
    this.setState({ poUp: { phId: ph.id, done: parts.length ? 'PO list applied: ' + parts.join(', ') + (nAdd + nUpd + nRm === 1 ? ' PO.' : ' POs.') : 'Nothing changed. The file matches the POs already on the map.' } });
  }
  poTemplate(ph) {
    var d = this.state.data, lines = [PO_COLS.map(csvCell).join(',')], byId = {};
    d.buildings.forEach(function (b) { byId[b.id] = b; });
    // The Building cell lists every building the PO serves: "FAB-A; FAB-B", with shares when set ("FAB-A 60%; FAB-B 40%")
    var cell = function (o) { return (o.buildings || []).map(function (x) { var b = byId[x.id]; return (b ? b.code || b.name : x.id) + (x.share === null || x.share === undefined ? '' : ' ' + x.share + '%'); }).join('; '); };
    (d.pos || []).forEach(function (o) {
      if (o.phaseId !== ph.id) return;
      lines.push([ph.name, cell(o), o.source, o.ref, o.owner, o.desc, o.supplier, o.notes, o.amount, o.paid].map(csvCell).join(','));
    });
    var name = String(ph.name || 'phase').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'phase';
    saveText(name + '-po-list.csv', '\ufeff' + lines.join('\r\n') + '\r\n');
  }
  poUploadVals(ph, p) {
    var self = this, up = this.state.poUp && this.state.poUp.phId === ph.id ? this.state.poUp : null;
    var out = {
      onFile: function (e) { var f = e.target.files && e.target.files[0]; self.readPoFile(ph.id, f); try { e.target.value = ''; } catch (er) {} },
      download: function () { self.poTemplate(ph); },
      open: !!up, hasDone: !!(up && up.done), doneText: up ? up.done || '' : '', closeDone: function () { self.setState({ poUp: null }); },
      preview: false, err: false, errText: '', fileName: up ? up.fileName || '' : '',
      cancel: function () { self.setState({ poUp: null }); }
    };
    if (!up || up.done) return out;
    var plan = this.poPlan(ph, up);
    if (plan.err) return Object.assign(out, { err: true, errText: plan.err });
    var cap = function (list, fn) { return list.slice(0, 40).map(fn); };
    return Object.assign(out, {
      preview: true, removeMissing: !!up.removeMissing,
      toggleRemove: function (e) { self.setState({ poUp: Object.assign({}, self.state.poUp, { removeMissing: !!e.target.checked }) }); },
      apply: function () { self.applyPoPlan(ph); },
      summary: plan.adds.length + ' to add · ' + plan.updates.length + ' to update · ' + (up.removeMissing ? plan.removes.length + ' to remove' : plan.removes.length + ' not in the file (kept)') + (plan.same ? ' · ' + plan.same + ' unchanged' : ''),
      hasAdds: plan.adds.length > 0, adds: cap(plan.adds, function (x) { return { text: x.po.ref + ' · ' + x.where + ' · ' + money(x.po.amount, true) + (x.po.supplier ? ' · ' + x.po.supplier : '') }; }),
      hasUpdates: plan.updates.length > 0, updates: cap(plan.updates, function (x) { return { text: x.po.ref + ' · ' + x.where + ': ' + x.changes.join(', ') }; }),
      hasRemoves: plan.removes.length > 0 && !!up.removeMissing, removes: cap(plan.removes, function (x) { return { text: (x.o.ref || 'PO with no number') + ' · ' + (x.where || 'no building') + ' · ' + money(x.o.amount, true) }; }),
      canRemove: plan.removes.length > 0, removeLabel: 'Remove the ' + plan.removes.length + (plan.removes.length === 1 ? ' PO' : ' POs') + ' in ' + ph.name + ' that are not in this file',
      hasFlagged: plan.flagged.length > 0, flagged: cap(plan.flagged, function (x) { return { text: 'Row ' + x.line + ': ' + x.text }; }),
      flaggedHead: plan.flagged.length + (plan.flagged.length === 1 ? ' row needs a look' : ' rows need a look'),
      hasOther: plan.other > 0, otherText: plan.other + (plan.other === 1 ? ' row is' : ' rows are') + ' for another phase (' + plan.otherNames.join(', ') + ') and ' + (plan.other === 1 ? 'was' : 'were') + ' left out. Upload the file on that phase to bring ' + (plan.other === 1 ? 'it' : 'them') + ' in.',
      nothing: !plan.adds.length && !plan.updates.length && !(up.removeMissing && plan.removes.length),
      applyDisabled: !plan.adds.length && !plan.updates.length && !(up.removeMissing && plan.removes.length)
    });
  }
  editPhases(fn) {
    this.setData(function (d) { var nx = fn((d.phases || []).slice()); return nx ? Object.assign({}, d, { phases: nx }) : null; });
  }
  editPhase(phId, fn) {
    this.editPhases(function (list) { return list.map(function (p) { return p.id === phId ? fn(Object.assign({}, p, { tranches: (p.tranches || []).slice() })) : p; }); });
  }
  addPhase() {
    var d = this.state.data, n = (d.phases || []).length + 1, id = uid('ph');
    this.editPhases(function (list) { return list.concat([{ id: id, name: 'Phase ' + n, leadId: '', tranches: defaultTranches() }]); });
    this.setState({ phEdit: id, listTab: 'phases' });
  }
  deletePhase(phId) {
    this.setData(function (d) {
      return Object.assign({}, d, {
        phases: (d.phases || []).filter(function (p) { return p.id !== phId; }),
        buildings: d.buildings.map(function (b) { return (b.phaseIds || []).indexOf(phId) >= 0 ? Object.assign({}, b, { phaseIds: b.phaseIds.filter(function (x) { return x !== phId; }) }) : b; }),
        // Its POs stay on the map without a phase, so no money is lost
        pos: (d.pos || []).map(function (o) { return o.phaseId === phId ? Object.assign({}, o, { phaseId: '' }) : o; })
      });
    });
    this.setState({ phEdit: null, confirmDelPh: false });
  }
  // A building can be funded by several phases: on = true adds the phase, false removes it
  setBuildingPhase(bid, phId, on) {
    var b = this.findObj({ t: 'b', id: bid });
    if (!b || !phId) return;
    var ids = (b.phaseIds || []).filter(function (x) { return x !== phId; });
    if (on) ids.push(phId);
    this.patchObj('b', bid, { phaseIds: ids }, true);
  }
  // Edit the map's POs
  editPos(fn) {
    this.setData(function (d) { var nx = fn((d.pos || []).slice()); return nx ? Object.assign({}, d, { pos: nx }) : null; });
  }
  patchPo(poId, patch) {
    this.editPos(function (list) { return list.map(function (o) { return o.id === poId ? Object.assign({}, o, patch) : o; }); });
  }
  // Add or remove a building on a PO, or set its share (null = even split of the rest)
  setPoBuilding(poId, bid, on, share) {
    this.editPos(function (list) {
      return list.map(function (o) {
        if (o.id !== poId) return o;
        var bl = (o.buildings || []).filter(function (x) { return x.id !== bid; });
        if (on) {
          var was = (o.buildings || []).filter(function (x) { return x.id === bid; })[0];
          var idx = (o.buildings || []).indexOf(was);
          var item = { id: bid, share: share === undefined ? (was ? was.share : null) : share };
          if (idx >= 0) bl.splice(idx, 0, item); else bl.push(item);
        }
        return Object.assign({}, o, { buildings: bl });
      });
    });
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
