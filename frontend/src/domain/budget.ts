// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.
import { TRANCHE_MONTHS } from './constants';
import { clamp, uid } from './format';

export function budgetStatus(bi) {
  if (!bi.any) return 'none';
  if (bi.over) return 'over';
  if (bi.overdue.length) return 'late';
  if (bi.recN === bi.n && bi.committed > 0 && bi.paid >= bi.committed) return 'done';
  return 'ok';
}
export function defaultTranches() { return TRANCHE_MONTHS.map(function (m) { return { id: uid('tr'), months: m, amount: 0, received: false, gateStepId: '' }; }); }
// Overview color for one building; the first rule that matches wins
export function ovStatus(it) {
  var bi = it.bi, pi = bi.phase, hasPo = bi.ownCommitted > 0;
  if (it.status === 'blocked') return 'blocked';
  // A finished building with all its POs paid shows as Done, even when its phase is spending ahead.
  if (it.status === 'ready' && bi.ownPaid >= bi.ownCommitted) return 'done';
  if (pi && hasPo && pi.over) return 'over';
  if (pi && hasPo && pi.ahead) return 'ahead';
  if ((pi && pi.overdue.length) || it.lateMs > 0 || it.overdue) return 'late';
  if (it.status === 'none' && !hasPo) return 'none';
  return 'ok';
}
export function normPo(o, num) {
  return { id: String(o.id), ref: String(o.ref || ''), desc: String(o.desc || ''), amount: Math.max(0, num(o.amount, 0)), paid: Math.max(0, num(o.paid, 0)),
    source: String(o.source || ''), owner: String(o.owner || ''), supplier: String(o.supplier || ''), notes: String(o.notes || '') };
}
export function normTranche(t, num) { return { id: String(t.id), months: clamp(num(t.months, 12), 0, 120), amount: Math.max(0, num(t.amount, 0)), received: !!t.received, gateStepId: String(t.gateStepId || '') }; }
// Phases hold the tranches; buildings point to one phase. Older files: each building's own tranches become a phase of one building.
// Funding: phases, their tranches, and the POs they pay for. Also moves old data to the current shape:
//  - very old maps kept tranches on a building: each such building becomes its own phase;
//  - schema 1 kept a single phaseId on a building and the POs on the building (budget.pos);
//  - schema 2 (now): a building lists every phase that funds it (phaseIds), and POs live on the map,
//    each linked to the phase that pays it and to the buildings it serves, with an optional share.
//    An old PO moves to its building's phase and serves that one building in full.
export function fixPhases(m, raw, rawPos) {
  var num = function (v, def) { var n = Number(v); return isFinite(n) ? n : def; };
  var phases;
  if (Array.isArray(raw)) {
    phases = raw.filter(function (p) { return p && p.id; }).map(function (p) {
      return { id: String(p.id), name: String(p.name || 'Untitled phase'), leadId: String(p.leadId || ''),
        tranches: (Array.isArray(p.tranches) ? p.tranches : []).filter(function (t) { return t && t.id; }).map(function (t) { return normTranche(t, num); }) };
    });
  } else {
    phases = [];
    m.buildings.forEach(function (b) {
      var tr = (b.budget && b.budget.tranches) || [];
      if (!tr.length) return;
      var id = 'ph-' + b.id;
      phases.push({ id: id, name: (b.code || b.name || 'Building') + ' budget', leadId: b.id,
        tranches: tr.slice().sort(function (a, c) { return c.months - a.months; }).map(function (t) { return normTranche(t, num); }) });
      b.phaseId = id;
    });
  }
  var known = {}, byId = {};
  phases.forEach(function (p) { known[p.id] = true; });
  m.buildings.forEach(function (b) {
    var ids = Array.isArray(b.phaseIds) ? b.phaseIds : (b.phaseId ? [b.phaseId] : []);
    b.phaseIds = ids.filter(function (id, i) { return known[id] && ids.indexOf(id) === i; });
    byId[b.id] = b;
  });
  phases.forEach(function (p) { var lb = byId[p.leadId]; if (!lb || lb.phaseIds.indexOf(p.id) < 0) p.leadId = ''; });
  var pos = [];
  if (Array.isArray(rawPos)) {
    rawPos.filter(function (o) { return o && o.id; }).forEach(function (o) {
      var seen = {};
      var bl = (Array.isArray(o.buildings) ? o.buildings : []).map(function (x) { return typeof x === 'string' ? { id: x } : x; })
        .filter(function (x) { return x && byId[x.id] && !seen[x.id] && (seen[x.id] = true); })
        .map(function (x) { var sh = x.share === null || x.share === undefined || x.share === '' ? null : num(x.share, null); return { id: String(x.id), share: sh === null ? null : clamp(sh, 0, 100) }; });
      pos.push(Object.assign(normPo(o, num), { phaseId: known[o.phaseId] ? String(o.phaseId) : '', buildings: bl }));
    });
  } else {
    m.buildings.forEach(function (b) {
      ((b.budget && b.budget.pos) || []).filter(function (o) { return o && o.id; }).forEach(function (o) {
        pos.push(Object.assign(normPo(o, num), { phaseId: b.phaseIds[0] || '', buildings: [{ id: b.id, share: null }] }));
      });
    });
  }
  m.buildings.forEach(function (b) { delete b.budget; delete b.phaseId; });
  m.phases = phases;
  m.pos = pos;
  return m;
}
export function addMonthsStr(s, n) {
  var p = String(s || '').split('-'); if (p.length !== 3) return '';
  var y = +p[0], m = +p[1] - 1 + n, d = +p[2];
  var yy = y + Math.floor(m / 12), mm = ((m % 12) + 12) % 12;
  var last = new Date(yy, mm + 1, 0).getDate(), dt = Math.min(d, last);
  return yy + '-' + (mm < 9 ? '0' : '') + (mm + 1) + '-' + (dt < 10 ? '0' : '') + dt;
}
