var TR_KEY = 'campus-it-readiness:traffic';
var PK_KEY = 'campus-it-readiness:parking';
var STAT = {
  ready:    { label: 'IT ready',    text: '#1E6B4E', soft: '#E6F0EB', roof: '#4E9A7C', edge: '#3A7F64' },
  progress: { label: 'In progress', text: '#285A99', soft: '#E6EDF6', roof: '#6F95C6', edge: '#5379AD' },
  blocked:  { label: 'Blocked',     text: '#A4461C', soft: '#F7EAE2', roof: '#D4774A', edge: '#B85E33' },
  none:     { label: 'Not started', text: '#4A5565', soft: '#EEF0F3', roof: '#C3C9D1', edge: '#A7AFBA' }
};
var STAT_ORDER = ['ready', 'progress', 'blocked', 'none'];
var TYPE_KEY = { 'Fab': 'fab', 'Office': 'office', 'Utility': 'util', 'Data center': 'dc', 'Warehouse': 'wh', 'Lab / test': 'lab', 'Support': 'sup' };
var TYPE_TONE = { fab: [30, 7, 5], office: [208, 30, -9], util: [210, 7, -7], dc: [218, 16, -36], wh: [38, 12, -3], lab: [195, 10, -1], sup: [32, 14, 2] };
var TYPE_LIST = [
  { label: 'Fab', hint: 'Windowless panels, rooftop exhaust fans' },
  { label: 'Office', hint: 'Glass curtain wall' },
  { label: 'Utility', hint: 'Corrugated metal, cooling towers' },
  { label: 'Data center', hint: 'Dark louvred walls, rooftop units' },
  { label: 'Warehouse', hint: 'Ribbed roof, loading doors' },
  { label: 'Lab / test', hint: 'Ribbon windows' },
  { label: 'Support', hint: 'Plain walls, small windows' }
];
var CAR_COLORS = ['#2F5D9C', '#C4473A', '#E8E4DA', '#3C4452', '#D9A62E', '#7A8794', '#1E6B4E'];
var SPEED = { car: { slow: 40, normal: 70, fast: 120 }, person: { slow: 6, normal: 10, fast: 16 } };
function hashN(str) { var h = 0; str = String(str); for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h); }
var BSTATE_LABEL = { construction: 'Under construction', built: 'Built, not yet in use', operation: 'In operation' };
var TRANCHE_MONTHS = [24, 18, 17, 12, 1];
var BSTAT = {
  done: { label: 'Fully paid', text: '#1E6B4E', roof: '#4E9A7C', edge: '#3A7F64' },
  ok:   { label: 'On track', text: '#285A99', roof: '#6F95C6', edge: '#5379AD' },
  late: { label: 'Late tranche', text: '#7A4D0B', roof: '#D9A441', edge: '#B7861F' },
  over: { label: 'Over budget', text: '#A4461C', roof: '#D4774A', edge: '#B85E33' },
  none: { label: 'Not set', text: '#4A5565', roof: '#C3C9D1', edge: '#A7AFBA' }
};
var BSTAT_ORDER = ['done', 'ok', 'late', 'over', 'none'];
function budgetStatus(bi) {
  if (!bi.any) return 'none';
  if (bi.over) return 'over';
  if (bi.overdue.length) return 'late';
  if (bi.recN === bi.n && bi.committed > 0 && bi.paid >= bi.committed) return 'done';
  return 'ok';
}
function defaultBudget() { return { tranches: [], pos: [] }; }
function defaultTranches() { return TRANCHE_MONTHS.map(function (m) { return { id: uid('tr'), months: m, amount: 0, received: false, gateStepId: '' }; }); }
var OVSTAT = {
  blocked: { label: 'Blocked', text: '#A4461C', soft: '#FBEAE1', roof: '#D4774A', edge: '#B85E33' },
  over:    { label: 'Over budget', text: '#8F2F22', soft: '#F6E0DC', roof: '#B04A3A', edge: '#913A2C' },
  ahead:   { label: 'Spend ahead', text: '#7A5400', soft: '#FBF1DC', roof: '#D9A441', edge: '#B7861F' },
  late:    { label: 'Late', text: '#4F3F80', soft: '#EEEAF6', roof: '#8C7AB8', edge: '#6F5E9C' },
  ok:      { label: 'On track', text: '#285A99', soft: '#E4ECF6', roof: '#6F95C6', edge: '#5379AD' },
  done:    { label: 'Done', text: '#1E6B4E', soft: '#E3F1EB', roof: '#4E9A7C', edge: '#3A7F64' },
  none:    { label: 'Not started', text: '#4A5565', soft: '#EEF0F3', roof: '#C3C9D1', edge: '#A7AFBA' }
};
var OVSTAT_ORDER = ['blocked', 'over', 'ahead', 'late', 'ok', 'done', 'none'];
var BUILD_STAGE = /^(co|de|op)$|construct|deploy|operat/i;
var PO_STAGE = /^po$|purchas/i;
var BUD_STAGE = /^bu$|budget/i;
// Overview color for one building; the first rule that matches wins
function ovStatus(it) {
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
// pr: a purchase request, asked for but not ordered yet. It never counts as used, so the execution rate (used ÷ received) stays about orders.
function poOrders(b) { return ((b.budget || {}).pos || []).filter(function (o) { return !o.pr; }); }
function poRequests(list) { var n = 0, sum = 0; list.forEach(function (b) { ((b.budget || {}).pos || []).forEach(function (o) { if (o.pr) { n++; sum += o.amount; } }); }); return { n: n, sum: sum, text: n ? money(sum) + ' requested in ' + n + (n === 1 ? ' purchase request' : ' purchase requests') + ', not ordered yet. Not counted as used.' : '' }; }
function normPo(o, num) {
  return { id: String(o.id), pr: o.pr ? true : undefined, ref: String(o.ref || ''), desc: String(o.desc || ''), amount: Math.max(0, num(o.amount, 0)), paid: Math.max(0, num(o.paid, 0)),
    source: String(o.source || ''), owner: String(o.owner || ''), supplier: String(o.supplier || ''), notes: String(o.notes || '') };
}
function normTranche(t, num) { return { id: String(t.id), months: clamp(num(t.months, 12), 0, 120), amount: Math.max(0, num(t.amount, 0)), received: !!t.received, gateStepId: String(t.gateStepId || '') }; }
// Phases hold the tranches; buildings point to one phase. Older files: each building's own tranches become a phase of one building.
function fixPhases(m, raw) {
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
function addMonthsStr(s, n) {
  var p = String(s || '').split('-'); if (p.length !== 3) return '';
  var y = +p[0], m = +p[1] - 1 + n, d = +p[2];
  var yy = y + Math.floor(m / 12), mm = ((m % 12) + 12) % 12;
  var last = new Date(yy, mm + 1, 0).getDate(), dt = Math.min(d, last);
  return yy + '-' + (mm < 9 ? '0' : '') + (mm + 1) + '-' + (dt < 10 ? '0' : '') + dt;
}
function shortStep(n) { n = String(n || '').replace(/\s*\(.*?\)\s*/g, ' ').trim(); return n.length > 26 ? n.slice(0, 25) + '…' : n; }
function pctStr(a, b) { return b > 0 ? Math.round(a / b * 100) + '%' : '0%'; }
// The day of a saved time, where the person is
function localDay(iso) { var t = new Date(iso), p = function (n) { return (n < 10 ? '0' : '') + n; }; return isNaN(t) ? String(iso).slice(0, 10) : t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()); }
function money(n, full) {
  n = Number(n) || 0;
  if (full) return '$' + Math.round(n).toLocaleString('en-US');
  var a = Math.abs(n);
  if (a >= 999500) return '$' + (n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + 'M';
  if (a >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
  return '$' + Math.round(n);
}
