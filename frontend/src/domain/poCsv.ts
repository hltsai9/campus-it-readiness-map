// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.

export var PO_COLS = ['Phase', 'Building', 'Source', 'PO / PR number', 'Owner', 'Description / category', 'Supplier', 'Notes', 'Amount', 'Paid'];
export function parseCsv(text) {
  text = String(text || '').replace(/^﻿/, '');
  var first = text.split(/\r?\n/)[0] || '';
  var delim = [',', ';', '\t'].map(function (c) { return [c, first.split(c).length]; }).sort(function (a, b) { return b[1] - a[1]; })[0][0];
  var rows = [], row = [], cell = '', q = false;
  for (var i = 0; i < text.length; i++) {
    var ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
}
export function poColKey(h) {
  var k = String(h || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!k) return '';
  if (/^phase/.test(k)) return 'phase';
  if (/^(building|bldg|bld)/.test(k)) return 'building';
  if (/^source/.test(k)) return 'source';
  if (/^(po|pr)(no|num|number|pr|po)?(number|no|num)?$|^purchase(order|requisition)?(number|no)?$|^ordernumber$/.test(k)) return 'ref';
  if (/^owner/.test(k)) return 'owner';
  if (/^(description|desc|category|item)/.test(k)) return 'desc';
  if (/^(supplier|vendor)/.test(k)) return 'supplier';
  if (/^(note|comment|remark)/.test(k)) return 'notes';
  if (/paid/.test(k)) return 'paid';
  if (/^(amount|poamount|povalue|value|total|cost)/.test(k)) return 'amount';
  return '';
}
export function parseMoney(v) {
  var t = String(v == null ? '' : v).trim();
  if (!t) return 0;
  var neg = /^\(.*\)$/.test(t) || /^-/.test(t);
  t = t.replace(/[()\s\u00a0'-]/g, '').replace(/^[A-Za-z]{3}|[A-Za-z]{3}$/g, '').replace(/[$\u20ac\u00a3\u00a5]/g, '');
  var lc = t.lastIndexOf(','), ld = t.lastIndexOf('.');
  if (lc >= 0 && ld >= 0) t = lc > ld ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (lc >= 0) t = /^\d+,\d{1,2}$/.test(t) ? t.replace(',', '.') : t.replace(/,/g, '');
  else if (/^\d{1,3}(\.\d{3}){2,}$/.test(t)) t = t.replace(/\./g, '');
  if (!/^\d*\.?\d*$/.test(t) || t === '' || t === '.') return NaN;
  var n = parseFloat(t);
  return neg ? -n : n;
}
// The Paid column takes an amount, a percent of the amount, or yes / no.
export function parsePaid(v, amt) {
  var t = String(v == null ? '' : v).trim().toLowerCase();
  if (!t) return 0;
  if (/^(yes|y|true|paid|done|x|\u2713|\u2714|ja|si|s\u00ed|oui|full|fully paid)$/.test(t)) return amt;
  if (/^(no|n|false|unpaid|not paid|open|-|nein|non)$/.test(t)) return 0;
  var pm = /^(\d+(?:[.,]\d+)?)\s*%$/.exec(t);
  if (pm) return Math.round(amt * parseFloat(pm[1].replace(',', '.'))) / 100;
  return parseMoney(t);
}
export function csvCell(v) { v = String(v == null ? '' : v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
export function saveText(name, text, type) {
  try {
    var blob = new Blob([text], { type: type || 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  } catch (e) {}
}

// Realistic 3D look: a three.js scene drawn under the CSS map, using the same camera.
// World units are map pixels: x east, y up, z south. About 3.6 px is one metre.
