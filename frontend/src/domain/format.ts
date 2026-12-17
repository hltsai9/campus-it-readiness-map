// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.

export function shortStep(n) { n = String(n || '').replace(/\s*\(.*?\)\s*/g, ' ').trim(); return n.length > 26 ? n.slice(0, 25) + '…' : n; }
export function pctStr(a, b) { return b > 0 ? Math.round(a / b * 100) + '%' : '0%'; }
export function money(n, full) {
  n = Number(n) || 0;
  if (full) return '$' + Math.round(n).toLocaleString('en-US');
  var a = Math.abs(n);
  if (a >= 1e6) return '$' + (n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + 'M';
  if (a >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
  return '$' + Math.round(n);
}
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
export function r1(v) { return Math.round(v * 10) / 10; }
export function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
export function todayStr() {
  var t = new Date();
  var m = String(t.getMonth() + 1); if (m.length < 2) m = '0' + m;
  var d = String(t.getDate()); if (d.length < 2) d = '0' + d;
  return t.getFullYear() + '-' + m + '-' + d;
}
export function fmtStamp(iso) {
  try {
    var dt = new Date(iso);
    if (isNaN(dt.getTime())) return '—';
    return dt.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch (e) { return '—'; }
}
export function daysBetween(a, b) {
  var p = function (x) { var q = String(x).split('-'); return Date.UTC(+q[0], +q[1] - 1, +q[2]); };
  return Math.round((p(b) - p(a)) / 86400000);
}
export function shortDay(s) {
  if (!s) return '';
  var p = String(s).split('-'); if (p.length !== 3) return String(s);
  var dt = new Date(+p[0], +p[1] - 1, +p[2]);
  return isNaN(dt.getTime()) ? String(s) : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export function fmtDay(s) {
  if (!s) return 'Not set';
  var p = String(s).split('-');
  if (p.length !== 3) return String(s);
  var dt = new Date(+p[0], +p[1] - 1, +p[2]);
  if (isNaN(dt.getTime())) return String(s);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
