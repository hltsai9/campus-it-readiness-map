// PO list upload: CSV with these columns (header names are matched loosely)
var PO_COLS = ['Phase', 'Building', 'Source', 'Type', 'PO / PR number', 'Owner', 'Description / category', 'Supplier', 'Notes', 'Amount', 'Paid'];
function parseCsv(text) {
  text = String(text || '').replace(/^﻿/, '');
  var first = text.split(/\r?\n/)[0] || '';
  var delim = [',', ';', '\t'].map(function (c) { return [c, first.split(c).length]; }).sort(function (a, b) { return b[1] - a[1]; })[0][0];
  var rows = [], row = [], cell = '', q = false, from = 0;
  for (var i = 0; i < text.length; i++) {
    var ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"' && cell.trim() === '') { q = true; cell = ''; from = rows.length + 1; } // a quote inside a cell, as in 4" conduit, is only a letter
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  var out = rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  if (q) out.openQuote = from;
  return out;
}
// A CSV file as text. Excel's plain "CSV" on Windows isn't UTF-8 but the computer's own older way of writing letters.
function readCsvBytes(buf) {
  var b = new Uint8Array(buf || 0);
  if (b[0] === 255 && b[1] === 254) return { text: new TextDecoder('utf-16le').decode(b), old: false };
  try { return { text: new TextDecoder('utf-8', { fatal: true }).decode(b), old: false }; } catch (e) {}
  var lang = ''; try { lang = navigator.language || ''; } catch (e) {}
  return { text: new TextDecoder(/^zh-(tw|hk|hant)/i.test(lang) ? 'big5' : /^zh/i.test(lang) ? 'gbk' : 'windows-1252').decode(b), old: true };
}
function poColKey(h) {
  var k = String(h || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!k) return '';
  if (/^phase/.test(k)) return 'phase';
  if (/^(building|bldg|bld)/.test(k)) return 'building';
  if (/^source/.test(k)) return 'source';
  if (/^(type|poorpr|prorpo|popr|prpo)$/.test(k)) return 'type';
  if (/^(po|pr)(no|num|number|pr|po)?(number|no|num)?$|^purchase(order|requisition)?(number|no)?$|^ordernumber$/.test(k)) return 'ref';
  if (/^owner/.test(k)) return 'owner';
  if (/^(description|desc|category|item)/.test(k)) return 'desc';
  if (/^(supplier|vendor)/.test(k)) return 'supplier';
  if (/^(note|comment|remark)/.test(k)) return 'notes';
  if (/^(amount|total|percent|pct)?paid(amount|amt|todate|percent|pct|value|usd|ntd|twd)?$/.test(k)) return 'paid'; // not "Unpaid" or "Paid date"
  if (/^(amount|poamount|povalue|value|total|cost)/.test(k)) return 'amount';
  return '';
}
function parseMoney(v) {
  var t = String(v == null ? '' : v).trim();
  if (!t) return 0;
  t = t.replace(/[\s\u00a0'$\u20ac\u00a3\u00a5]/g, '').replace(/\u2212/g, '-').replace(/^(\(?-?)[A-Za-z]{3}/, '$1').replace(/[A-Za-z]{3}(\)?-?)$/, '$1');
  if (/^\(?-+\)?$/.test(t)) return 0; // Excel writes zero as "$ -"
  var neg = /^\(.*\)$/.test(t) || /^-|-$/.test(t);
  t = t.replace(/^\((.*)\)$/, '$1').replace(/^-|-$/g, '');
  var lc = t.lastIndexOf(','), ld = t.lastIndexOf('.');
  if (lc >= 0 && ld >= 0) t = lc > ld ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (lc >= 0) t = /^\d+,\d{1,2}$/.test(t) ? t.replace(',', '.') : t.replace(/,/g, '');
  else if (/^\d{1,3}(\.\d{3}){2,}$/.test(t)) t = t.replace(/\./g, '');
  if (!/^\d*\.?\d*$/.test(t) || t === '' || t === '.') return NaN;
  var n = parseFloat(t);
  return neg ? -n : n;
}
// The Paid column takes an amount, a percent of the amount, or yes / no.
function parsePaid(v, amt) {
  var t = String(v == null ? '' : v).trim().toLowerCase();
  if (!t) return 0;
  if (/^(yes|y|true|paid|done|x|\u2713|\u2714|ja|si|s\u00ed|oui|full|fully paid)$/.test(t)) return amt;
  if (/^(no|n|false|unpaid|not paid|open|-|nein|non)$/.test(t)) return 0;
  var pm = /^(\d+(?:[.,]\d+)?)\s*%$/.exec(t);
  if (pm) return Math.round(amt * parseFloat(pm[1].replace(',', '.'))) / 100;
  return parseMoney(t);
}
// The Type column: a purchase request, or an order when it says anything else or nothing
function isRequest(v) { return /^(pr|purchase\s*req.*|req.*)$/i.test(String(v == null ? '' : v).trim()); }
function csvCell(v) { v = String(v == null ? '' : v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function saveText(name, text, type) {
  try {
    var blob = new Blob([text], { type: type || 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  } catch (e) {}
}

