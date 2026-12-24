class Component extends DCLogic { // one part of the app class, see src/README.md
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
    var members = d.buildings.filter(function (b) { return b.phaseId === ph.id && !b.nonIT; });
    var byCode = {}, phByName = {};
    d.buildings.forEach(function (b) { if (b.code) byCode[b.code.trim().toLowerCase()] = byCode[b.code.trim().toLowerCase()] || b; });
    d.buildings.forEach(function (b) { var k = String(b.name || '').trim().toLowerCase(); if (k && !byCode[k]) byCode[k] = b; });
    (d.phases || []).forEach(function (p) { phByName[String(p.name || '').trim().toLowerCase()] = p; });
    var existing = {};
    members.forEach(function (b) { ((b.budget || {}).pos || []).forEach(function (o) { var k = String(o.ref || '').trim().toLowerCase(); if (k) existing[k] = { b: b, o: o }; }); });
    var get = function (r, k) { return col[k] === undefined ? '' : String(r[col[k]] == null ? '' : r[col[k]]).trim(); };
    var keep = {}, adds = [], updates = [], flagged = [], other = 0, otherNames = {}, same = 0;
    rows.slice(1).forEach(function (r, i) {
      var line = i + 2, phTxt = get(r, 'phase');
      if (phTxt && phTxt.toLowerCase() !== String(ph.name || '').trim().toLowerCase()) { other++; otherNames[phTxt] = true; return; }
      var ref = get(r, 'ref'), bTxt = get(r, 'building');
      if (!ref) { flagged.push({ line: line, text: 'No PO / PR number, so this row was left out.' }); return; }
      var b = byCode[bTxt.toLowerCase()];
      if (!b) { flagged.push({ line: line, text: ref + ': building "' + (bTxt || 'blank') + '" is not on this map.' }); return; }
      if (b.phaseId !== ph.id || b.nonIT) { flagged.push({ line: line, text: ref + ': ' + (b.code || b.name) + ' is not in ' + ph.name + '. Add it to this phase first, then upload again.' }); return; }
      var amt = parseMoney(get(r, 'amount')), pd = parsePaid(get(r, 'paid'), amt);
      if (!isFinite(amt) || amt < 0) { flagged.push({ line: line, text: ref + ': the amount "' + get(r, 'amount') + '" is not a number.' }); return; }
      if (!isFinite(pd) || pd < 0) { flagged.push({ line: line, text: ref + ': Paid "' + get(r, 'paid') + '" should be an amount, a percent, or yes / no.' }); return; }
      var key = ref.toLowerCase();
      if (keep[key]) flagged.push({ line: line, text: ref + ' appears more than once. The last row is used.' });
      var po = { pr: col.type === undefined ? (existing[key] && existing[key].o.pr) || undefined : isRequest(get(r, 'type')) || undefined, ref: ref, desc: get(r, 'desc'), amount: amt, paid: pd, source: get(r, 'source'), owner: get(r, 'owner'), supplier: get(r, 'supplier'), notes: get(r, 'notes') };
      var ex = existing[key];
      keep[key] = { b: b, po: po, ex: ex, line: line };
    });
    Object.keys(keep).forEach(function (k) {
      var x = keep[k];
      if (!x.ex) { adds.push(x); return; }
      var o = x.ex.o, ch = [];
      if (x.ex.b.id !== x.b.id) ch.push('moves to ' + (x.b.code || x.b.name));
      if (!!o.pr !== !!x.po.pr) ch.push(x.po.pr ? 'order → request' : 'request → order');
      if (o.amount !== x.po.amount) ch.push('amount ' + money(o.amount, true) + ' → ' + money(x.po.amount, true));
      if (o.paid !== x.po.paid) ch.push('paid ' + money(o.paid, true) + ' → ' + money(x.po.paid, true));
      ['desc', 'source', 'owner', 'supplier', 'notes'].forEach(function (f) { if (String(o[f] || '') !== x.po[f]) ch.push({ desc: 'description', source: 'source', owner: 'owner', supplier: 'supplier', notes: 'notes' }[f] + ' changed'); });
      if (!ch.length) { same++; x.unchanged = true; return; }
      x.changes = ch; updates.push(x);
    });
    var removes = [];
    members.forEach(function (b) { ((b.budget || {}).pos || []).forEach(function (o) { var k = String(o.ref || '').trim().toLowerCase(); if (!k || !keep[k]) removes.push({ b: b, o: o }); }); });
    return { adds: adds, updates: updates, removes: removes, flagged: flagged, other: other, otherNames: Object.keys(otherNames), same: same, keep: keep };
  }
  applyPoPlan(ph) {
    var up = this.state.poUp;
    if (!up || up.phId !== ph.id) return;
    var plan = this.poPlan(ph, up);
    if (plan.err) return;
    var rm = !!up.removeMissing, keep = plan.keep;
    var nAdd = plan.adds.length, nUpd = plan.updates.length, nRm = rm ? plan.removes.length : 0;
    var now = new Date().toISOString();
    this.setData(function (d) {
      var add = {};
      Object.keys(keep).forEach(function (k) { var x = keep[k]; if (x.unchanged) return; (add[x.b.id] = add[x.b.id] || []).push(x); });
      return Object.assign({}, d, { buildings: d.buildings.map(function (b) {
        if (b.phaseId !== ph.id || b.nonIT) return b;
        var pos = ((b.budget || {}).pos || []).slice(), changed = false;
        pos = pos.filter(function (o) {
          var k = String(o.ref || '').trim().toLowerCase(), x = k ? keep[k] : null;
          if (x && !x.unchanged) { changed = true; return false; }
          if (!x && rm) { changed = true; return false; }
          return true;
        });
        (add[b.id] || []).forEach(function (x) { pos.push(Object.assign({ id: x.ex ? x.ex.o.id : uid('po') }, x.po)); changed = true; });
        if (!changed) return b;
        return Object.assign({}, b, { budget: { tranches: [], pos: pos }, updatedAt: now });
      }) });
    });
    var parts = [];
    if (nAdd) parts.push('added ' + nAdd);
    if (nUpd) parts.push('updated ' + nUpd);
    if (nRm) parts.push('removed ' + nRm);
    this.setState({ poUp: { phId: ph.id, done: parts.length ? 'PO list applied: ' + parts.join(', ') + (nAdd + nUpd + nRm === 1 ? ' PO.' : ' POs.') : 'Nothing changed. The file matches the POs already on the map.' } });
  }
  poTemplate(ph) {
    var d = this.state.data, lines = [PO_COLS.map(csvCell).join(',')];
    d.buildings.forEach(function (b) {
      if (b.phaseId !== ph.id || b.nonIT) return;
      ((b.budget || {}).pos || []).forEach(function (o) {
        lines.push([ph.name, b.code || b.name, o.source, o.pr ? 'PR' : 'PO', o.ref, o.owner, o.desc, o.supplier, o.notes, o.amount, o.paid].map(csvCell).join(','));
      });
    });
    var name = String(ph.name || 'phase').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'phase';
    saveText(name + '-po-list.csv', '﻿' + lines.join('\r\n') + '\r\n');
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
      hasAdds: plan.adds.length > 0, adds: cap(plan.adds, function (x) { return { text: x.po.ref + (x.po.pr ? ' (request)' : '') + ' · ' + (x.b.code || x.b.name) + ' · ' + money(x.po.amount, true) + (x.po.supplier ? ' · ' + x.po.supplier : '') }; }),
      hasUpdates: plan.updates.length > 0, updates: cap(plan.updates, function (x) { return { text: x.po.ref + ' · ' + (x.b.code || x.b.name) + ': ' + x.changes.join(', ') }; }),
      hasRemoves: plan.removes.length > 0 && !!up.removeMissing, removes: cap(plan.removes, function (x) { return { text: (x.o.ref || 'PO with no number') + ' · ' + (x.b.code || x.b.name) + ' · ' + money(x.o.amount, true) }; }),
      canRemove: plan.removes.length > 0, removeLabel: 'Remove the ' + plan.removes.length + (plan.removes.length === 1 ? ' PO' : ' POs') + ' in ' + ph.name + ' that are not in this file',
      hasFlagged: plan.flagged.length > 0, flagged: cap(plan.flagged, function (x) { return { text: 'Row ' + x.line + ': ' + x.text }; }),
      flaggedHead: plan.flagged.length + (plan.flagged.length === 1 ? ' row needs a look' : ' rows need a look'),
      hasOther: plan.other > 0, otherText: plan.other + (plan.other === 1 ? ' row is' : ' rows are') + ' for another phase (' + plan.otherNames.join(', ') + ') and ' + (plan.other === 1 ? 'was' : 'were') + ' left out. Upload the file on that phase to bring ' + (plan.other === 1 ? 'it' : 'them') + ' in.',
      nothing: !plan.adds.length && !plan.updates.length && !(up.removeMissing && plan.removes.length),
      applyDisabled: !plan.adds.length && !plan.updates.length && !(up.removeMissing && plan.removes.length)
    });
  }
}
