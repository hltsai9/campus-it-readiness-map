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
export function defaultBudget() { return { tranches: [], pos: [] }; }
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
export function fixPhases(m, raw) {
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
  var known = {}, inPh = {};
  phases.forEach(function (p) { known[p.id] = true; });
  m.buildings.forEach(function (b) {
    if (!known[b.phaseId]) b.phaseId = '';
    b.budget = { tranches: [], pos: (b.budget && b.budget.pos) || [] };
    inPh[b.id] = b.phaseId;
  });
  phases.forEach(function (p) { if (inPh[p.leadId] !== p.id) p.leadId = ''; });
  m.phases = phases;
  return m;
}
export function addMonthsStr(s, n) {
  var p = String(s || '').split('-'); if (p.length !== 3) return '';
  var y = +p[0], m = +p[1] - 1 + n, d = +p[2];
  var yy = y + Math.floor(m / 12), mm = ((m % 12) + 12) % 12;
  var last = new Date(yy, mm + 1, 0).getDate(), dt = Math.min(d, last);
  return yy + '-' + (mm < 9 ? '0' : '') + (mm + 1) + '-' + (dt < 10 ? '0' : '') + dt;
}
