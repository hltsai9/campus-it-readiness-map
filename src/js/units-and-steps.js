var DEFAULT_STAGES = [['bu', 'Budgeting'], ['bi', 'Bidding'], ['po', 'Purchase ordering'], ['co', 'Construction'], ['de', 'Deployment'], ['op', 'Operation']];
// steps in stage order, each with its stage and a "stage.step" number
function orderSteps(stages, steps) {
  var out = [];
  (stages || []).forEach(function (sg, si) {
    var k = 0;
    (steps || []).forEach(function (st) { if (st.stageId === sg.id) { k++; out.push({ st: st, stage: sg, si: si, num: (si + 1) + '.' + k }); } });
  });
  return out;
}
// Map scale: 3.6 map units = 1 metre (the same scale the Realistic 3D look builds with). Sizes shown in the panel are metres.
var U_PER_M = 3.6;
// Largest map side in map units (5000 m). Imported campuses can be large.
var MAP_MAX = 18000;
function toM(u) { var n = Number(u); return isFinite(n) ? Math.round(n / U_PER_M * 10) / 10 : 0; }
function fromM(m) { return Number(m) * U_PER_M; }
// A number box that shows metres but feeds map units to the handler behind it.
function mIn(fn) { return typeof fn !== 'function' ? fn : function (e) { var t = e && e.target, n = t ? parseFloat(t.value) : NaN; if (!isFinite(n)) return; fn({ target: { value: String(fromM(n)), checked: t.checked } }); }; }
function mLen(m) { return m >= 1000 ? (m / 1000).toFixed(m % 1000 ? 1 : 0) + ' km' : Math.round(m) + ' m'; }
// The last choice under Lining things up, kept in this browser: { grid, smart }
function snapPref() { try { var v = JSON.parse(window.localStorage.getItem('campus-it-readiness:snap')); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
function keepSnap(patch) { try { window.localStorage.setItem('campus-it-readiness:snap', JSON.stringify(Object.assign(snapPref(), patch))); } catch (e) {} return patch; }
var SNAP_LIST = [[0, 'Off'], [0.36, 'Every 0.1 m'], [1.8, 'Every 0.5 m'], [3.6, 'Every 1 m'], [9, 'Every 2.5 m'], [18, 'Every 5 m'], [36, 'Every 10 m'], [90, 'Every 25 m']];
var SORT_RANK = { blocked: 0, progress: 1, none: 2, ready: 3 };
var DEFAULT_STEPS = [
  'IT room design and layout approved',
  'MDF / IDF rooms handed over by facility',
  'Power and UPS circuits energized',
  'Racks and cabinets installed',
  'Grounding and bonding verified',
  'Backbone fiber pulled and terminated (out-of-rack)',
  'Horizontal copper cabling certified (out-of-rack)',
  'In-rack patching and cable management',
  'Network switches installed and configured',
  'Servers and compute installed',
  'Wi-Fi access points deployed and surveyed',
  'Security network ready (CCTV, access control)',
  'Acceptance testing and as-built documents',
  'IT handover / go-live'
];

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function r1(v) { return Math.round(v * 10) / 10; }
function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function todayStr() {
  var t = new Date();
  var m = String(t.getMonth() + 1); if (m.length < 2) m = '0' + m;
  var d = String(t.getDate()); if (d.length < 2) d = '0' + d;
  return t.getFullYear() + '-' + m + '-' + d;
}
function fmtStamp(iso) {
  try {
    var dt = new Date(iso);
    if (isNaN(dt.getTime())) return '—';
    return dt.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch (e) { return '—'; }
}
function daysBetween(a, b) {
  var p = function (x) { var q = String(x).split('-'); return Date.UTC(+q[0], +q[1] - 1, +q[2]); };
  return Math.round((p(b) - p(a)) / 86400000);
}
function shortDay(s) {
  if (!s) return '';
  var p = String(s).split('-'); if (p.length !== 3) return String(s);
  var dt = new Date(+p[0], +p[1] - 1, +p[2]);
  return isNaN(dt.getTime()) ? String(s) : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function fmtDay(s) {
  if (!s) return 'Not set';
  var p = String(s).split('-');
  if (p.length !== 3) return String(s);
  var dt = new Date(+p[0], +p[1] - 1, +p[2]);
  if (isNaN(dt.getTime())) return String(s);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

